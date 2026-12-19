import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { resolveAndroidBackAction } from '../utils/androidBridge';

const root = process.cwd();

test('resolveAndroidBackAction closes open modals before pausing or exiting', () => {
  assert.equal(resolveAndroidBackAction({ anyModalOpen: true, gameState: 'playing' }), 'close_modal');
  assert.equal(resolveAndroidBackAction({ anyModalOpen: true, gameState: 'title' }), 'close_modal');
  assert.equal(resolveAndroidBackAction({ anyModalOpen: true, gameState: 'paused' }), 'close_modal');
});

test('resolveAndroidBackAction toggles pause during active gameplay and exits from title/end states', () => {
  assert.equal(resolveAndroidBackAction({ anyModalOpen: false, gameState: 'playing' }), 'pause_game');
  assert.equal(resolveAndroidBackAction({ anyModalOpen: false, gameState: 'paused' }), 'resume_game');
  assert.equal(resolveAndroidBackAction({ anyModalOpen: false, gameState: 'title' }), 'exit_app');
  assert.equal(resolveAndroidBackAction({ anyModalOpen: false, gameState: 'fallen' }), 'exit_app');
  assert.equal(resolveAndroidBackAction({ anyModalOpen: false, gameState: 'victory' }), 'exit_app');
});

test('Android Gradle project, manifest, icons, and PWA assets are present', () => {
  const requiredFiles = [
    'capacitor.config.ts',
    'ANDROID_APK.md',
    'public/icon.svg',
    'public/pwa-192x192.png',
    'public/pwa-512x512.png',
    'public/pwa-maskable-512x512.png',
    'public/apple-touch-icon.png',
    'android/gradlew',
    'android/app/build.gradle',
    'android/app/src/main/AndroidManifest.xml',
    'android/app/src/main/java/com/shywuzar/lumberjacksquest/MainActivity.java',
    'android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png',
    'android/app/src/main/res/mipmap-xxxhdpi/ic_launcher_round.png',
    'android/app/src/main/res/mipmap-xxxhdpi/ic_launcher_foreground.png',
    'android/app/src/main/res/drawable-land-xxhdpi/splash.png',
  ];

  for (const rel of requiredFiles) {
    const full = path.join(root, rel);
    assert.ok(fs.existsSync(full), `Missing expected Android/PWA file: ${rel}`);
    const stat = fs.statSync(full);
    assert.ok(stat.size > 0, `File is empty: ${rel}`);
  }

  const manifest = fs.readFileSync(path.join(root, 'android/app/src/main/AndroidManifest.xml'), 'utf8');
  assert.match(manifest, /android:screenOrientation="sensorLandscape"/);
  assert.match(manifest, /android:hardwareAccelerated="true"/);
  assert.match(manifest, /android:glEsVersion="0x00020000"/);

  const mainActivity = fs.readFileSync(
    path.join(root, 'android/app/src/main/java/com/shywuzar/lumberjacksquest/MainActivity.java'),
    'utf8'
  );
  assert.match(mainActivity, /WindowInsetsControllerCompat/);
  assert.match(mainActivity, /FLAG_KEEP_SCREEN_ON/);
});
