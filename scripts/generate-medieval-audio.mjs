import fs from 'node:fs';
import path from 'node:path';

const OUT_DIR = path.resolve('public/audio/packs');
fs.mkdirSync(OUT_DIR, { recursive: true });

const SAMPLE_RATE = 44100;
const CHANNELS = 2;

const midiToFreq = (m) => 440 * Math.pow(2, (m - 69) / 12);

// Simple seeded PRNG for consistent acoustic texture
function mulberry32(a) {
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function writeWav(filePath, left, right) {
  const numFrames = left.length;
  const dataSize = numFrames * CHANNELS * 2;
  const buffer = Buffer.alloc(44 + dataSize);

  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16); // PCM
  buffer.writeUInt16LE(1, 20); // linear PCM
  buffer.writeUInt16LE(CHANNELS, 22);
  buffer.writeUInt32LE(SAMPLE_RATE, 24);
  buffer.writeUInt32LE(SAMPLE_RATE * CHANNELS * 2, 28);
  buffer.writeUInt16LE(CHANNELS * 2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataSize, 40);

  let offset = 44;
  for (let i = 0; i < numFrames; i++) {
    const l = Math.max(-1, Math.min(1, left[i]));
    const r = Math.max(-1, Math.min(1, right[i]));
    buffer.writeInt16LE(Math.round(l * 32767), offset);
    buffer.writeInt16LE(Math.round(r * 32767), offset + 2);
    offset += 4;
  }
  fs.writeFileSync(filePath, buffer);
  return buffer.length;
}

// Karplus-Strong-like plucked lute/harp synthesis
function addLuteNote(left, right, startSec, freq, durSec, amp, pan, rng) {
  const start = Math.floor(startSec * SAMPLE_RATE);
  const len = Math.floor(durSec * SAMPLE_RATE);
  const gainL = amp * Math.cos(((pan + 1) * Math.PI) / 4);
  const gainR = amp * Math.sin(((pan + 1) * Math.PI) / 4);
  const attack = Math.floor(0.006 * SAMPLE_RATE);
  const w1 = (2 * Math.PI * freq) / SAMPLE_RATE;

  for (let i = 0; i < len; i++) {
    const idx = (start + i) % left.length;
    const t = i / SAMPLE_RATE;
    const env = (i < attack ? i / attack : 1) * Math.exp(-t * 3.4);
    const body =
      0.58 * Math.sin(w1 * i) +
      0.26 * Math.sin(2 * w1 * i + 0.3) * Math.exp(-t * 5.2) +
      0.12 * Math.sin(3 * w1 * i + 0.7) * Math.exp(-t * 7.5) +
      0.04 * (rng() * 2 - 1) * Math.exp(-t * 35);
    const s = body * env;
    left[idx] += s * gainL;
    right[idx] += s * gainR;
  }
}

// Breath-infused wooden medieval flute / recorder
function addFluteNote(left, right, startSec, freq, durSec, amp, pan, rng) {
  const start = Math.floor(startSec * SAMPLE_RATE);
  const len = Math.floor(durSec * SAMPLE_RATE);
  const gainL = amp * Math.cos(((pan + 1) * Math.PI) / 4);
  const gainR = amp * Math.sin(((pan + 1) * Math.PI) / 4);
  const attack = Math.min(Math.floor(0.08 * SAMPLE_RATE), Math.floor(len * 0.25));
  const release = Math.min(Math.floor(0.12 * SAMPLE_RATE), Math.floor(len * 0.3));
  let phase = 0;

  for (let i = 0; i < len; i++) {
    const idx = (start + i) % left.length;
    const t = i / SAMPLE_RATE;
    const vib = 1 + 0.0055 * Math.sin(2 * Math.PI * 5.2 * t) * Math.min(1, t * 4);
    phase += (2 * Math.PI * freq * vib) / SAMPLE_RATE;
    let env = 1;
    if (i < attack) env = i / attack;
    else if (i > len - release) env = (len - i) / release;
    const breath = (rng() * 2 - 1) * 0.06 * env;
    const tone = (0.78 * Math.sin(phase) + 0.16 * Math.sin(2 * phase) + 0.06 * Math.sin(3 * phase)) * env + breath;
    left[idx] += tone * gainL;
    right[idx] += tone * gainR;
  }
}

// Warm bodhran frame drum hit
function addDrum(left, right, startSec, freq, amp, pan) {
  const start = Math.floor(startSec * SAMPLE_RATE);
  const len = Math.floor(0.32 * SAMPLE_RATE);
  const gainL = amp * Math.cos(((pan + 1) * Math.PI) / 4);
  const gainR = amp * Math.sin(((pan + 1) * Math.PI) / 4);
  let phase = 0;
  for (let i = 0; i < len; i++) {
    const idx = (start + i) % left.length;
    const t = i / SAMPLE_RATE;
    const f = freq * (0.65 + 0.75 * Math.exp(-t * 28));
    phase += (2 * Math.PI * f) / SAMPLE_RATE;
    const env = Math.exp(-t * 11.5);
    const s = Math.sin(phase) * env;
    left[idx] += s * gainL;
    right[idx] += s * gainR;
  }
}

// Subtle medieval hurdy-gurdy fifth drone
function addDrone(left, right, rootFreq, fifthFreq, amp) {
  const total = left.length;
  for (let i = 0; i < total; i++) {
    const t = i / SAMPLE_RATE;
    const swell = 0.72 + 0.28 * Math.sin((2 * Math.PI * i) / (total / 2));
    const r = 0.55 * Math.sin(2 * Math.PI * rootFreq * t) + 0.2 * Math.sin(4 * Math.PI * rootFreq * t);
    const f = 0.35 * Math.sin(2 * Math.PI * fifthFreq * t) + 0.12 * Math.sin(4 * Math.PI * fifthFreq * t);
    const s = (r + f) * amp * swell;
    left[i] += s * 0.9;
    right[i] += s * 0.85;
  }
}

// Simple stereo Schroeder-like comb delay reverb
function applyWarmReverb(left, right, delayMs = 140, wet = 0.24) {
  const dL = Math.floor((delayMs * SAMPLE_RATE) / 1000);
  const dR = Math.floor(((delayMs + 37) * SAMPLE_RATE) / 1000);
  const n = left.length;
  const outL = new Float32Array(n);
  const outR = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const pL = (i - dL + n) % n;
    const pR = (i - dR + n) % n;
    outL[i] = left[i] + wet * (left[pL] * 0.65 + right[pR] * 0.35);
    outR[i] = right[i] + wet * (right[pR] * 0.65 + left[pL] * 0.35);
  }
  // Soft limiter + DC polish
  let peak = 0.01;
  for (let i = 0; i < n; i++) {
    const al = Math.abs(outL[i]);
    const ar = Math.abs(outR[i]);
    if (al > peak) peak = al;
    if (ar > peak) peak = ar;
  }
  const norm = peak > 0.92 ? 0.9 / peak : 1;
  for (let i = 0; i < n; i++) {
    outL[i] *= norm;
    outR[i] *= norm;
  }
  return [outL, outR];
}

// Define 6 rich ~60s stereo medieval soundtracks (~10-11 MB each => ~65 MB total audio)
const TRACKS = [
  {
    name: 'theme_base_hearth.wav',
    seed: 101,
    bpm: 96,
    bars: 24, // 24 * 4 beats @ 96 bpm = 60s
    root: 50, // D3
    chords: [
      [50, 57, 62, 65],
      [48, 55, 60, 64],
      [53, 57, 60, 65],
      [50, 57, 62, 66],
    ],
    melody: [69, 72, 74, 72, 69, 67, 69, 72, 74, 76, 74, 72, 69, 67, 65, 62],
    drumStyle: 'hearth',
    droneAmp: 0.08,
    fluteAmp: 0.24,
  },
  {
    name: 'theme_forest_valley.wav',
    seed: 202,
    bpm: 108,
    bars: 27, // ~60s
    root: 52, // E3
    chords: [
      [52, 59, 64, 67],
      [55, 62, 67, 71],
      [50, 57, 62, 66],
      [52, 59, 64, 66],
    ],
    melody: [71, 74, 76, 79, 76, 74, 71, 67, 69, 71, 74, 71, 69, 67, 66, 64],
    drumStyle: 'walk',
    droneAmp: 0.06,
    fluteAmp: 0.26,
  },
  {
    name: 'theme_cliffs_mine.wav',
    seed: 303,
    bpm: 84,
    bars: 21, // ~60s
    root: 45, // A2
    chords: [
      [45, 52, 57, 60],
      [43, 50, 55, 59],
      [41, 48, 53, 57],
      [40, 47, 52, 55],
    ],
    melody: [64, 67, 69, 64, 62, 60, 62, 64, 69, 71, 69, 64, 60, 59, 57, 60],
    drumStyle: 'mine',
    droneAmp: 0.11,
    fluteAmp: 0.19,
  },
  {
    name: 'theme_raid_combat.wav',
    seed: 404,
    bpm: 124,
    bars: 31, // ~60s
    root: 45, // A2 Dorian / Minor
    chords: [
      [45, 52, 57, 60],
      [48, 55, 60, 64],
      [43, 50, 55, 59],
      [45, 52, 57, 64],
    ],
    melody: [69, 69, 72, 74, 76, 74, 72, 69, 71, 71, 69, 67, 64, 67, 69, 69],
    drumStyle: 'battle',
    droneAmp: 0.12,
    fluteAmp: 0.22,
  },
  {
    name: 'theme_mansion_gothic.wav',
    seed: 505,
    bpm: 78,
    bars: 19, // ~58s
    root: 48, // C3 Minor
    chords: [
      [48, 55, 60, 63],
      [46, 53, 58, 62],
      [44, 51, 56, 60],
      [43, 50, 55, 59],
    ],
    melody: [67, 68, 67, 63, 60, 62, 63, 67, 72, 70, 68, 67, 63, 62, 60, 59],
    drumStyle: 'sparse',
    droneAmp: 0.11,
    fluteAmp: 0.21,
  },
  {
    name: 'theme_twilight_dimension.wav',
    seed: 606,
    bpm: 90,
    bars: 22, // ~59s
    root: 54, // F#3 Lydian/mystic
    chords: [
      [54, 61, 66, 69],
      [52, 59, 64, 68],
      [50, 57, 62, 66],
      [49, 56, 61, 64],
    ],
    melody: [73, 76, 78, 81, 78, 76, 73, 71, 69, 71, 73, 76, 74, 73, 69, 66],
    drumStyle: 'mystic',
    droneAmp: 0.09,
    fluteAmp: 0.25,
  },
];

let totalBytes = 0;
for (const tr of TRACKS) {
  const rng = mulberry32(tr.seed);
  const beatSec = 60 / tr.bpm;
  const barSec = beatSec * 4;
  const totalSec = tr.bars * barSec;
  const numFrames = Math.floor(totalSec * SAMPLE_RATE);
  const left = new Float32Array(numFrames);
  const right = new Float32Array(numFrames);

  addDrone(left, right, midiToFreq(tr.root - 12), midiToFreq(tr.root - 5), tr.droneAmp);

  for (let b = 0; b < tr.bars; b++) {
    const chord = tr.chords[b % tr.chords.length];
    const barStart = b * barSec;

    // Lute arpeggio pattern across 8 eighth-notes per bar
    for (let s = 0; s < 8; s++) {
      const note = chord[[0, 2, 1, 3, 2, 1, 3, 2][s]];
      const t = barStart + s * (beatSec / 2);
      const pan = (s % 2 === 0 ? -0.35 : 0.35) + (rng() - 0.5) * 0.1;
      addLuteNote(left, right, t, midiToFreq(note), beatSec * 1.4, 0.24 + (s === 0 ? 0.08 : 0), pan, rng);
    }

    // Bass root pluck on beat 1 & 3
    addLuteNote(left, right, barStart, midiToFreq(chord[0] - 12), beatSec * 2.4, 0.28, -0.1, rng);
    addLuteNote(left, right, barStart + beatSec * 2, midiToFreq(chord[1] - 12), beatSec * 2.0, 0.2, 0.12, rng);

    // Expressive flute melody on phrases (with natural rests)
    if (b % 4 !== 3 || tr.drumStyle === 'battle') {
      const offset = (b % 4) * 4;
      for (let m = 0; m < 4; m++) {
        const midi = tr.melody[(offset + m) % tr.melody.length];
        if (m === 3 && rng() < 0.32) continue;
        const dur = beatSec * (m === 2 ? 1.5 : 0.92);
        addFluteNote(
          left,
          right,
          barStart + m * beatSec,
          midiToFreq(midi + (b >= tr.bars / 2 ? 0 : 0)),
          dur,
          tr.fluteAmp * (0.85 + rng() * 0.25),
          0.18 * Math.sin(b + m),
          rng
        );
      }
    }

    // Bodhran frame drum rhythms
    if (tr.drumStyle === 'battle') {
      addDrum(left, right, barStart, 95, 0.34, 0);
      addDrum(left, right, barStart + beatSec * 1, 145, 0.2, -0.2);
      addDrum(left, right, barStart + beatSec * 1.5, 110, 0.22, 0.2);
      addDrum(left, right, barStart + beatSec * 2, 92, 0.3, 0);
      addDrum(left, right, barStart + beatSec * 3, 138, 0.24, 0.18);
      addDrum(left, right, barStart + beatSec * 3.5, 120, 0.19, -0.18);
    } else if (tr.drumStyle === 'hearth' || tr.drumStyle === 'walk') {
      addDrum(left, right, barStart, 88, 0.24, -0.05);
      addDrum(left, right, barStart + beatSec * 2, 115, 0.16, 0.1);
      addDrum(left, right, barStart + beatSec * 3, 98, 0.15, -0.08);
    } else if (tr.drumStyle === 'mine') {
      addDrum(left, right, barStart, 72, 0.26, 0);
      addDrum(left, right, barStart + beatSec * 2.5, 110, 0.15, 0.15);
    } else if (tr.drumStyle === 'mystic') {
      addDrum(left, right, barStart, 82, 0.16, 0);
      addLuteNote(left, right, barStart + beatSec * 1.5, midiToFreq(chord[3] + 12), beatSec * 1.6, 0.11, 0.45, rng);
      addLuteNote(left, right, barStart + beatSec * 3, midiToFreq(chord[2] + 12), beatSec * 1.4, 0.1, -0.45, rng);
    } else {
      addDrum(left, right, barStart, 68, 0.2, 0);
    }
  }

  // Smooth fade-in/out on first/last 0.05s for click-free looping
  const fadeSamples = Math.floor(0.05 * SAMPLE_RATE);
  for (let i = 0; i < fadeSamples; i++) {
    const g = i / fadeSamples;
    left[i] *= g;
    right[i] *= g;
    left[numFrames - 1 - i] *= g;
    right[numFrames - 1 - i] *= g;
  }

  const [outL, outR] = applyWarmReverb(left, right, tr.drumStyle === 'sparse' ? 210 : 145, tr.drumStyle === 'sparse' ? 0.3 : 0.22);
  const bytes = writeWav(path.join(OUT_DIR, tr.name), outL, outR);
  totalBytes += bytes;
  console.log(`Generated ${tr.name}: ${(bytes / (1024 * 1024)).toFixed(2)} MB (${totalSec.toFixed(1)}s)`);
}

console.log(`Total medieval audio pack size: ${(totalBytes / (1024 * 1024)).toFixed(2)} MB`);
