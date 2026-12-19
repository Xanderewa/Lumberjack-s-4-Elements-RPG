import { GachaCompanion, GachaPullResult, GachaRarity, PlayerStats } from './types';
import { SWORDS_DATABASE } from './rules';

export const SHARD_EXCHANGE_GOLD_COST = 120;
export const GACHA_PITY_MAX = 40;
export const MAX_COMPANION_STARS = 6;

export const GACHA_COMPANIONS: GachaCompanion[] = [
  {
    id: 'companion_crimson_phoenix',
    name: 'Fénix Carmesí',
    title: 'Avatar de la Llama Eterna',
    rarity: 5,
    element: 'fire',
    icon: '🔥🦅',
    color: '#fb923c',
    description: '+24% Ataque, +10% Crítico y +4 HP/s en combate.',
    atkPct: 0.24,
    critPct: 0.1,
    hpRegen: 4,
    mpRegen: 2,
    goldMult: 0.15,
    xpMult: 0.15,
    speedBonus: 12,
  },
  {
    id: 'companion_star_valkyrie',
    name: 'Valquiria Estelar',
    title: 'Soberana del Vacío Luminoso',
    rarity: 5,
    element: 'astral',
    icon: '🌟⚔️',
    color: '#e879f9',
    description: '+22% Ataque, +14% Crítico, +5 MP/s y +25% EXP.',
    atkPct: 0.22,
    critPct: 0.14,
    hpRegen: 2,
    mpRegen: 5,
    goldMult: 0.2,
    xpMult: 0.25,
    speedBonus: 20,
  },
  {
    id: 'companion_astral_owl',
    name: 'Búho Astral',
    title: 'Sabio de la Academia',
    rarity: 4,
    element: 'astral',
    icon: '🦉✨',
    color: '#818cf8',
    description: '+12% Ataque, +4 MP/s y +20% EXP de misiones y combate.',
    atkPct: 0.12,
    critPct: 0.06,
    hpRegen: 1,
    mpRegen: 4,
    goldMult: 0.1,
    xpMult: 0.2,
    speedBonus: 10,
  },
  {
    id: 'companion_jade_turtle',
    name: 'Tortuga de Jade',
    title: 'Guardián del Puerto Imperial',
    rarity: 4,
    element: 'ice',
    icon: '🐢💠',
    color: '#2dd4bf',
    description: '+10% Ataque, +5 HP/s y +25% Oro de enemigos y cofres.',
    atkPct: 0.1,
    critPct: 0.04,
    hpRegen: 5,
    mpRegen: 2,
    goldMult: 0.25,
    xpMult: 0.1,
    speedBonus: 4,
  },
  {
    id: 'companion_sakura_fox',
    name: 'Zorro de Cerezo',
    title: 'Espíritu Veloz del Bosque',
    rarity: 3,
    element: 'fire',
    icon: '🦊🌸',
    color: '#f472b6',
    description: '+8% Ataque, +6% Crítico y +18 de Velocidad.',
    atkPct: 0.08,
    critPct: 0.06,
    hpRegen: 1,
    mpRegen: 1,
    goldMult: 0.08,
    xpMult: 0.08,
    speedBonus: 18,
  },
  {
    id: 'companion_golden_golem',
    name: 'Gólem Dorado',
    title: 'Autómata de la Forja',
    rarity: 3,
    element: 'lava',
    icon: '🪨🪙',
    color: '#facc15',
    description: '+9% Ataque, +2 HP/s y +18% Oro adicional.',
    atkPct: 0.09,
    critPct: 0.03,
    hpRegen: 2,
    mpRegen: 0,
    goldMult: 0.18,
    xpMult: 0.05,
    speedBonus: 0,
  },
];

export function getCompanionById(id: string | null | undefined): GachaCompanion | null {
  if (!id) return null;
  return GACHA_COMPANIONS.find((c) => c.id === id) || null;
}

export function getCompanionBonuses(stats: PlayerStats): {
  atkPct: number;
  critPct: number;
  hpRegen: number;
  mpRegen: number;
  goldMult: number;
  xpMult: number;
  speedBonus: number;
} {
  const comp = getCompanionById(stats.equippedCompanionId);
  if (!comp) {
    return { atkPct: 0, critPct: 0, hpRegen: 0, mpRegen: 0, goldMult: 0, xpMult: 0, speedBonus: 0 };
  }
  const stars = Math.min(MAX_COMPANION_STARS, Math.max(0, stats.companionStars?.[comp.id] || 0));
  const starScale = 1 + stars * 0.15; // Each Constellation star C1..C6 adds +15% power
  return {
    atkPct: comp.atkPct * starScale,
    critPct: comp.critPct * starScale,
    hpRegen: Math.round(comp.hpRegen * starScale * 10) / 10,
    mpRegen: Math.round(comp.mpRegen * starScale * 10) / 10,
    goldMult: comp.goldMult * starScale,
    xpMult: comp.xpMult * starScale,
    speedBonus: Math.round(comp.speedBonus * (1 + stars * 0.08)),
  };
}

function rollRarity(nextPity: number, forceFourStar: boolean, rng: () => number): GachaRarity {
  if (nextPity >= GACHA_PITY_MAX) return 5;
  const fiveChance = nextPity >= 30 ? 0.16 : 0.05;
  const roll = rng();
  if (roll < fiveChance) return 5;
  if (forceFourStar || roll < fiveChance + 0.22) return 4;
  return 3;
}

export function performGachaPull(
  stats: PlayerStats,
  count: 1 | 10,
  rng: () => number = Math.random
): { ok: boolean; reason?: string; results: GachaPullResult[]; nextStats: PlayerStats } {
  if ((stats.astralShards || 0) < count) {
    return {
      ok: false,
      reason: `Necesitas ${count} Cristales Astrales.`,
      results: [],
      nextStats: stats,
    };
  }

  let working: PlayerStats = {
    ...stats,
    astralShards: stats.astralShards - count,
    unlockedCompanions: [...(stats.unlockedCompanions || [])],
    unlockedWeapons: [...(stats.unlockedWeapons || [])],
    companionStars: { ...(stats.companionStars || {}) },
    gems: { ...stats.gems },
  };

  const results: GachaPullResult[] = [];
  let pulledHighRarityInMulti = false;

  for (let i = 0; i < count; i++) {
    const pity = (working.gachaPity || 0) + 1;
    const isLastOfTen = count === 10 && i === 9 && !pulledHighRarityInMulti;
    const rarity = rollRarity(pity, isLastOfTen || ((working.gachaPulls || 0) + i + 1) % 10 === 0, rng);

    if (rarity >= 4) pulledHighRarityInMulti = true;
    working.gachaPity = rarity === 5 ? 0 : pity;
    working.gachaPulls = (working.gachaPulls || 0) + 1;

    const poolComp = GACHA_COMPANIONS.filter((c) => c.rarity === rarity);
    const shouldGrantWeapon = rarity === 4 && rng() < 0.28;

    if (shouldGrantWeapon) {
      const swordPool = ['sword_gold', 'sword_diamond', 'sword_ruby', 'sword_sapphire'];
      const swordId = swordPool[Math.floor(rng() * swordPool.length)] || 'sword_ruby';
      const sword = SWORDS_DATABASE.find((s) => s.id === swordId) || SWORDS_DATABASE[4];
      const alreadyOwned = working.unlockedWeapons.includes(sword.id);
      if (!alreadyOwned) {
        working.unlockedWeapons.push(sword.id);
      } else {
        working.gold += 140;
        working.totalGoldEarned = (working.totalGoldEarned || 0) + 140;
      }
      results.push({
        id: `pull_${Date.now()}_${i}_${Math.floor(rng() * 1000)}`,
        rarity,
        kind: 'weapon',
        name: sword.name,
        icon: '⚔️',
        color: sword.bladeColor,
        swordId: sword.id,
        isDuplicate: alreadyOwned,
        description: alreadyOwned
          ? 'Arma repetida convertida en +140 Oro de forja.'
          : `Arma ${rarity}★ desbloqueada: ${sword.damage} Daño.`,
      });
      continue;
    }

    if (rarity >= 4 || rng() < 0.58) {
      const comp = poolComp[Math.floor(rng() * poolComp.length)] || GACHA_COMPANIONS[0];
      const alreadyOwned = working.unlockedCompanions.includes(comp.id);
      let newStar = working.companionStars[comp.id] || 0;
      if (!alreadyOwned) {
        working.unlockedCompanions.push(comp.id);
        if (!working.equippedCompanionId) {
          working.equippedCompanionId = comp.id;
        }
      } else if (newStar < MAX_COMPANION_STARS) {
        newStar += 1;
        working.companionStars[comp.id] = newStar;
      } else {
        working.astralShards += 1;
      }

      results.push({
        id: `pull_${Date.now()}_${i}_${Math.floor(rng() * 1000)}`,
        rarity: comp.rarity,
        kind: 'companion',
        name: comp.name,
        icon: comp.icon,
        color: comp.color,
        companionId: comp.id,
        isDuplicate: alreadyOwned,
        newStarLevel: alreadyOwned ? newStar : 0,
        description: alreadyOwned
          ? `¡Constelación aumentada a C${newStar}! (+15% poder pasivo)`
          : `${comp.title} · ${comp.description}`,
      });
    } else {
      // 3★ rich resource cache
      const variant = Math.floor(rng() * 3);
      if (variant === 0) {
        working.gold += 110;
        working.totalGoldEarned = (working.totalGoldEarned || 0) + 110;
        working.magicEssence += 2;
        results.push({
          id: `pull_${Date.now()}_${i}`,
          rarity: 3,
          kind: 'resources',
          name: 'Cofre Imperial de Oro',
          icon: '🪙✨',
          color: '#facc15',
          description: '+110 Oro y +2 Esencia Mágica.',
        });
      } else if (variant === 1) {
        working.gems.ruby += 2;
        working.gems.sapphire += 2;
        working.gems.emerald += 2;
        results.push({
          id: `pull_${Date.now()}_${i}`,
          rarity: 3,
          kind: 'resources',
          name: 'Estuche de Gemas Reales',
          icon: '💎',
          color: '#38bdf8',
          description: '+2 Rubíes, +2 Zafiros y +2 Esmeraldas.',
        });
      } else {
        working.iron += 12;
        working.stone += 24;
        working.wood += 25;
        results.push({
          id: `pull_${Date.now()}_${i}`,
          rarity: 3,
          kind: 'resources',
          name: 'Suministros de la Forja',
          icon: '⚒️',
          color: '#fb923c',
          description: '+12 Hierro, +24 Piedra y +25 Madera.',
        });
      }
    }
  }

  return { ok: true, results, nextStats: working };
}

export function exchangeGoldForShards(
  stats: PlayerStats,
  shardCount: number
): { ok: boolean; nextStats: PlayerStats } {
  const totalCost = shardCount * SHARD_EXCHANGE_GOLD_COST;
  if (shardCount <= 0 || stats.gold < totalCost) {
    return { ok: false, nextStats: stats };
  }
  return {
    ok: true,
    nextStats: {
      ...stats,
      gold: stats.gold - totalCost,
      astralShards: (stats.astralShards || 0) + shardCount,
    },
  };
}
