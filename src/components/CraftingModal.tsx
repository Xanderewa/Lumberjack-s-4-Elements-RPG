import React, { useEffect, useMemo, useState } from 'react';
import {
  ArmorItem,
  ArtifactItem,
  AxeTier,
  CraftingStationMode,
  FishingRodTier,
  InventorySlot,
  PickaxeTier,
  PlayerStats,
  SwordItem,
} from '../game/types';
import {
  ARMORS_DATABASE,
  ARTIFACTS_DATABASE,
  AXE_TIERS,
  ExtendedForgeCost,
  FISHING_ROD_TIERS,
  PICKAXE_TIERS,
  SWORDS_DATABASE,
  canAffordForgeCost,
} from '../game/rules';
import {
  BOSS_DROP_META,
  MAX_GEAR_UPGRADE_LEVEL,
  calculateArmorUpgradeBonus,
  calculateWeaponUpgradeBonus,
  getGearUpgradeCost,
} from '../game/prologue';
import {
  ESSENTIAL_RECIPES,
  EssentialRecipe,
  SMELTING_RECIPES,
  SmeltingRecipe,
  canStartSmelt,
  getBackpackCapacity,
  getSmeltProgress,
} from '../game/smelting';
import { hasBaseStation } from '../game/survivalBase';
import {
  ItemRarity,
  MAX_DURABILITY,
  RARITY_META,
  RARITY_ORDER,
  ToolKey,
  canAffordRepair,
  getArmorDurability,
  getArmorRarity,
  getArtifactRarity,
  getRepairCost,
  getSwordRarity,
  getToolDurability,
  getToolRarity,
  getWeaponDurability,
} from '../game/progression';
import {
  ARMOR_PIECES_DATABASE,
  ARMOR_SLOT_META,
  ArmorSlot,
  CARPENTRY_RECIPES,
  CarpentryRecipe,
  DYE_RECIPES,
  DyeCraftRecipe,
  POTIONS_DATABASE,
  PotionRecipe,
  RECYCLING_RECIPES,
  REPAIR_BENCH_DISCOUNT,
  RecyclingRecipe,
  canAffordArmorPieceCost,
  getArmorPieceById,
  getArmorPieceDurability,
  getWeaponSilhouette,
} from '../game/equipmentData';
import {
  getSalvageYieldForSlot,
  getStationAllowedTabs,
  StationPanelTab,
} from '../game/resourceInventory';
import {
  ArtKind,
  InventorySlotArtIcon,
  ItemArtIcon,
  resolveInventorySlotVisual,
} from './ItemArtIcon';

export type ForgeTab = StationPanelTab;

interface CraftingModalProps {
  isOpen: boolean;
  onClose: () => void;
  stationMode?: CraftingStationMode;
  stats: PlayerStats;
  inventory?: (InventorySlot | null)[];
  onCraftSword: (sword: SwordItem) => void;
  onUpgradeAxe: (nextTier: AxeTier) => void;
  onUpgradePickaxe: (nextTier: PickaxeTier) => void;
  onUpgradeFishingRod: (nextTier: FishingRodTier) => void;
  onCraftArmor: (armor: ArmorItem) => void;
  onCraftArmorPiece?: (pieceId: string) => void;
  onEquipArmorPiece?: (pieceId: string) => void;
  onCraftArtifact: (artifact: ArtifactItem) => void;
  onCraftPotion: (type: 'hp' | 'mp' | 'shield') => void;
  onCraftPotionRecipe?: (recipe: PotionRecipe) => void;
  onCraftDyeRecipe?: (recipe: DyeCraftRecipe) => void;
  onCraftCarpentryRecipe?: (recipe: CarpentryRecipe) => void;
  onRecycleRecipe?: (recipe: RecyclingRecipe) => void;
  onSalvageInventorySlot?: (invIndex: number) => void;
  onUpgradeGear: (kind: 'weapon' | 'armor', id: string) => void;
  onRepairGear?: (
    category: 'weapon' | 'armor' | 'armor_piece' | 'tool',
    id: string,
    rarity: ItemRarity
  ) => void;
  onCraftEssentialRecipe?: (recipe: EssentialRecipe) => void;
  onStartSmelt?: (recipe: SmeltingRecipe, fuelKey: 'coal' | 'wood') => void;
  onCollectSmelt?: () => void;
  onDepositChestItem?: (invIndex: number) => void;
  onWithdrawChestItem?: (chestIndex: number) => void;
  onOpenBuildMode?: () => void;
  initialTab?: ForgeTab;
  openKey?: number;
}

interface ForgeCardEntry {
  id: string;
  name: string;
  icon: string;
  artKind?: ArtKind;
  flaskShape?: PotionRecipe['flaskShape'];
  liquidColor?: string;
  glowColor?: string;
  rarity: ItemRarity;
  primaryStat: string;
  secondaryStat?: string;
  durability?: number;
  maxDurability?: number;
  owned?: boolean;
  equipped?: boolean;
  lockedText?: string;
  cost?: ExtendedForgeCost & { planks?: number; scrap?: number; coal?: number; fish?: number };
  canAction: boolean;
  actionLabel: string;
  repairCategory?: 'weapon' | 'armor' | 'armor_piece' | 'tool';
  repairId?: string;
  upgradeKind?: 'weapon' | 'armor';
  upgradeId?: string;
  upgradeLv?: number;
  upgradeCost?: ExtendedForgeCost;
  onAction: () => void;
}

const STATION_META: Record<CraftingStationMode, { title: string; subtitle: string; icon: string }> = {
  pocket: { title: 'Forja Imperial de Bolsillo', subtitle: 'Armas, armaduras, herramientas y alquimia de campo', icon: '⚒️' },
  furnace: { title: 'Horno de Fundición Imperial', subtitle: 'Refina mineral bruto en lingotes y carbón', icon: '🔥' },
  carpentry: { title: 'Mesa de Carpintería', subtitle: 'Tablones, madera tratada y muebles de base', icon: '🪚' },
  recycler: { title: 'Reciclador Imperial', subtitle: 'Desarma equipo y transforma materiales en chatarra útil', icon: '⚙️' },
  repair: { title: 'Mesa de Compostura', subtitle: 'Repara armas, armaduras y herramientas (-40% coste)', icon: '🛠️' },
  storage: { title: 'Cofre Almacén de Base', subtitle: 'Transfiere objetos entre tu Mochila y el Cofre Imperial', icon: '📦' },
};

const TAB_LABELS: Record<ForgeTab, { label: string; icon: string }> = {
  swords: { label: 'Armas', icon: '⚔️' },
  gear: { label: 'Armaduras', icon: '🛡️' },
  tools: { label: 'Herramientas', icon: '⛏️' },
  alchemy: { label: 'Alquimia', icon: '🧪' },
  recipes: { label: 'Recetas', icon: '📋' },
  furnace: { label: 'Fundición', icon: '🔥' },
  carpentry: { label: 'Carpintería', icon: '🪚' },
  recycler: { label: 'Reciclador', icon: '⚙️' },
  repair: { label: 'Compostura', icon: '🛠️' },
  storage: { label: 'Cofre Base', icon: '📦' },
};

export const CraftingModal: React.FC<CraftingModalProps> = ({
  isOpen,
  onClose,
  stationMode = 'pocket',
  stats,
  inventory = [],
  onCraftSword,
  onUpgradeAxe,
  onUpgradePickaxe,
  onUpgradeFishingRod,
  onCraftArmor,
  onCraftArmorPiece,
  onEquipArmorPiece,
  onCraftArtifact,
  onCraftPotion,
  onCraftPotionRecipe,
  onCraftDyeRecipe,
  onCraftCarpentryRecipe,
  onRecycleRecipe,
  onSalvageInventorySlot,
  onUpgradeGear,
  onRepairGear,
  onCraftEssentialRecipe,
  onStartSmelt,
  onCollectSmelt,
  onDepositChestItem,
  onWithdrawChestItem,
  onOpenBuildMode,
  initialTab,
  openKey = 0,
}) => {
  const allowedTabs = useMemo(() => getStationAllowedTabs(stationMode), [stationMode]);
  const [tab, setTab] = useState<ForgeTab>(() =>
    initialTab && allowedTabs.includes(initialTab) ? initialTab : allowedTabs[0]
  );
  const [rarityFilter, setRarityFilter] = useState<'all' | ItemRarity>('all');
  const [selectedId, setSelectedId] = useState<string>('');
  const [recipeCategory, setRecipeCategory] = useState<'todas' | EssentialRecipe['category']>('todas');
  const [nowTick, setNowTick] = useState(() => Date.now());

  useEffect(() => {
    if (!isOpen) return;
    const nextTab = initialTab && allowedTabs.includes(initialTab) ? initialTab : allowedTabs[0];
    setTab(nextTab);
    setSelectedId('');
    setRarityFilter('all');
  }, [isOpen, initialTab, stationMode, openKey, allowedTabs]);

  useEffect(() => {
    if (!isOpen || tab !== 'furnace') return;
    setNowTick(Date.now());
    const id = window.setInterval(() => setNowTick(Date.now()), 500);
    return () => window.clearInterval(id);
  }, [isOpen, tab]);

  const totalGems = stats.gems.ruby + stats.gems.sapphire + stats.gems.emerald;
  const bossDrops = stats.bossDrops || {
    magmaCore: 0,
    emberScale: 0,
    frostHeart: 0,
    soulShard: 0,
    voidCrystal: 0,
  };
  const coalCount = stats.coal ?? 0;
  const ironOreCount = stats.ironOre ?? 0;
  const hasFurnace = hasBaseStation(stats.baseStructures, 'furnace');
  const hasRepairBench = hasBaseStation(stats.baseStructures, 'repair_bench');
  const furnaceQueue = stats.furnaceQueue || [];
  const readySmeltCount = furnaceQueue.filter((j) => nowTick >= j.endsAt).length;
  const storageChest = stats.storageChest || [];
  const chestCapacity = Math.max(24, storageChest.length);
  const backpackCap = getBackpackCapacity(stats.backpackLevel ?? 0);

  const cards: ForgeCardEntry[] = useMemo(() => {
    if (tab === 'swords') {
      return SWORDS_DATABASE.map((sword) => {
        const owned = stats.unlockedWeapons.includes(sword.id);
        const equipped = stats.equippedSwordId === sword.id;
        const rarity = getSwordRarity(sword);
        const dur = getWeaponDurability(stats, sword.id);
        const affordable = canAffordForgeCost(stats, sword.craftCost);
        const upLv = stats.weaponUpgrades?.[sword.id] || 0;
        const upCost = owned && upLv < MAX_GEAR_UPGRADE_LEVEL ? getGearUpgradeCost(sword.tier, upLv, 'weapon') : undefined;
        return {
          id: sword.id,
          name: upLv > 0 ? `${sword.name} +${upLv}` : sword.name,
          icon: sword.isLegendary ? '🗡️' : '⚔️',
          artKind: getWeaponSilhouette(sword),
          rarity,
          primaryStat: `+${Math.round(sword.damage * calculateWeaponUpgradeBonus(upLv).damageMult)} ATQ`,
          secondaryStat: `Crít. ${Math.round((sword.critChance + calculateWeaponUpgradeBonus(upLv).bonusCrit) * 100)}%${sword.passiveDesc ? ` · ${sword.element?.toUpperCase() || 'Especial'}` : ''}`,
          durability: dur,
          maxDurability: MAX_DURABILITY,
          owned,
          equipped,
          cost: sword.craftCost,
          canAction: owned || affordable,
          actionLabel: equipped ? 'EQUIPADA' : owned ? 'EQUIPAR [E]' : 'FORJAR [E]',
          repairCategory: owned ? 'weapon' : undefined,
          repairId: owned ? sword.id : undefined,
          upgradeKind: owned ? 'weapon' : undefined,
          upgradeId: owned ? sword.id : undefined,
          upgradeLv: upLv,
          upgradeCost: upCost,
          onAction: () => {
            if (owned || affordable) onCraftSword(sword);
          },
        };
      });
    }

    if (tab === 'gear') {
      const pieceCards: ForgeCardEntry[] = ARMOR_PIECES_DATABASE.map((piece) => {
        const owned = (stats.unlockedArmorPieces || []).includes(piece.id);
        const equipped = stats.equippedArmorSet?.[piece.slot] === piece.id;
        const dur = getArmorPieceDurability(stats, piece.id);
        const affordable = canAffordArmorPieceCost(stats, piece.craftCost);
        const slotMeta = ARMOR_SLOT_META[piece.slot];
        return {
          id: piece.id,
          name: `${piece.name}`,
          icon: slotMeta.icon,
          artKind: piece.slot,
          rarity: piece.rarity,
          primaryStat: `-${Math.round(piece.defense * 100)}% DEF · +${piece.bonusHp} HP${piece.bonusAtk > 0 ? ` · +${piece.bonusAtk} ATQ` : ''}`,
          secondaryStat: `${slotMeta.label} · Conjunto ${piece.setName}`,
          durability: dur,
          maxDurability: MAX_DURABILITY,
          owned,
          equipped,
          cost: piece.craftCost,
          canAction: owned || affordable,
          actionLabel: equipped ? 'EQUIPADA' : owned ? 'EQUIPAR [E]' : 'FORJAR [E]',
          repairCategory: owned ? 'armor_piece' : undefined,
          repairId: owned ? piece.id : undefined,
          onAction: () => {
            if (owned) onEquipArmorPiece?.(piece.id);
            else onCraftArmorPiece?.(piece.id);
          },
        };
      });

      const legacyArmorCards: ForgeCardEntry[] = ARMORS_DATABASE.map((armor) => {
        const owned = stats.unlockedArmors.includes(armor.id);
        const equipped = stats.equippedArmorId === armor.id;
        const rarity = getArmorRarity(armor);
        const dur = getArmorDurability(stats, armor.id);
        const affordable = canAffordForgeCost(stats, armor.craftCost);
        const upLv = stats.armorUpgrades?.[armor.id] || 0;
        const upCost = owned && upLv < MAX_GEAR_UPGRADE_LEVEL ? getGearUpgradeCost(Math.max(2, armor.tier * 2), upLv, 'armor') : undefined;
        const upBonus = calculateArmorUpgradeBonus(upLv);
        return {
          id: armor.id,
          name: upLv > 0 ? `${armor.name} +${upLv}` : armor.name,
          icon: armor.icon,
          artKind: 'chest',
          rarity,
          primaryStat: `-${Math.round((armor.defense + upBonus.bonusDefense) * 100)}% DEF · +${Math.round(armor.bonusHp * upBonus.hpMult)} HP`,
          secondaryStat: armor.description,
          durability: dur,
          maxDurability: MAX_DURABILITY,
          owned,
          equipped,
          cost: armor.craftCost,
          canAction: owned || affordable,
          actionLabel: equipped ? 'EQUIPADA' : owned ? 'EQUIPAR [E]' : 'FORJAR [E]',
          repairCategory: owned ? 'armor' : undefined,
          repairId: owned ? armor.id : undefined,
          upgradeKind: owned ? 'armor' : undefined,
          upgradeId: owned ? armor.id : undefined,
          upgradeLv: upLv,
          upgradeCost: upCost,
          onAction: () => onCraftArmor(armor),
        };
      });

      const artCards: ForgeCardEntry[] = Object.values(ARTIFACTS_DATABASE)
        .filter((a) => Boolean(a.craftCost))
        .map((art) => {
          const equipped = stats.equippedArtifactId === art.id;
          const rarity = getArtifactRarity(art);
          const affordable = canAffordForgeCost(stats, art.craftCost);
          return {
            id: `art_${art.id}`,
            name: art.name,
            icon: art.icon,
            rarity,
            primaryStat: 'Reliquia Pasiva',
            secondaryStat: art.description,
            equipped,
            cost: art.craftCost,
            canAction: affordable,
            actionLabel: equipped ? 'ACTIVA' : 'FORJAR [E]',
            onAction: () => onCraftArtifact(art),
          };
        });

      return [...pieceCards, ...legacyArmorCards, ...artCards];
    }

    if (tab === 'tools') {
      const list: ForgeCardEntry[] = [];
      const curAxe = AXE_TIERS[Math.min(stats.axeTierIndex, AXE_TIERS.length - 1)];
      const nextAxe = stats.axeTierIndex < AXE_TIERS.length - 1 ? AXE_TIERS[stats.axeTierIndex + 1] : null;
      const axeCost: ExtendedForgeCost | undefined = nextAxe
        ? { wood: nextAxe.woodCost, ...(nextAxe.extraCost || {}) }
        : undefined;
      list.push({
        id: 'tool_axe',
        name: nextAxe ? `${nextAxe.name} (Sig.)` : curAxe.name,
        icon: '🪓',
        artKind: 'axe',
        rarity: getToolRarity(nextAxe ? nextAxe.id : curAxe.id),
        primaryStat: `Tala ${nextAxe ? nextAxe.damage : curAxe.damage}`,
        secondaryStat: nextAxe ? `Actual: ${curAxe.name}` : 'Nivel máximo alcanzado',
        durability: getToolDurability(stats, 'axe'),
        maxDurability: MAX_DURABILITY,
        owned: true,
        cost: axeCost,
        canAction: Boolean(nextAxe && canAffordForgeCost(stats, axeCost)),
        actionLabel: nextAxe ? 'FORJAR [E]' : 'MÁXIMO',
        repairCategory: 'tool',
        repairId: 'axe' as ToolKey,
        onAction: () => nextAxe && onUpgradeAxe(nextAxe),
      });

      const curPick = PICKAXE_TIERS[Math.min(stats.pickaxeTierIndex, PICKAXE_TIERS.length - 1)];
      const nextPick = stats.pickaxeTierIndex < PICKAXE_TIERS.length - 1 ? PICKAXE_TIERS[stats.pickaxeTierIndex + 1] : null;
      list.push({
        id: 'tool_pick',
        name: nextPick ? `${nextPick.name} (Sig.)` : curPick.name,
        icon: '⛏️',
        artKind: 'pickaxe',
        rarity: getToolRarity(nextPick ? nextPick.id : curPick.id),
        primaryStat: `Minería ${nextPick ? nextPick.miningPower : curPick.miningPower}`,
        secondaryStat: nextPick ? `Actual: ${curPick.name}` : 'Nivel máximo alcanzado',
        durability: getToolDurability(stats, 'pickaxe'),
        maxDurability: MAX_DURABILITY,
        owned: true,
        cost: nextPick?.cost,
        canAction: Boolean(nextPick && canAffordForgeCost(stats, nextPick.cost)),
        actionLabel: nextPick ? 'FORJAR [E]' : 'MÁXIMO',
        repairCategory: 'tool',
        repairId: 'pickaxe' as ToolKey,
        onAction: () => nextPick && onUpgradePickaxe(nextPick),
      });

      const curRodIdx = stats.hasFishingRod ? stats.fishingRodTierIndex : -1;
      const curRod = FISHING_ROD_TIERS[Math.max(0, Math.min(curRodIdx, FISHING_ROD_TIERS.length - 1))];
      const nextRod = curRodIdx < FISHING_ROD_TIERS.length - 1 ? FISHING_ROD_TIERS[curRodIdx + 1] : null;
      list.push({
        id: 'tool_rod',
        name: nextRod ? `${nextRod.name}` : curRod.name,
        icon: '🎣',
        artKind: 'fishing_rod',
        rarity: getToolRarity(nextRod ? nextRod.id : curRod.id),
        primaryStat: `+${nextRod ? nextRod.fishBonus : curRod.fishBonus} Peces`,
        secondaryStat: nextRod ? nextRod.description : 'Nivel máximo alcanzado',
        durability: getToolDurability(stats, 'fishing_rod'),
        maxDurability: MAX_DURABILITY,
        owned: stats.hasFishingRod,
        cost: nextRod?.cost,
        canAction: Boolean(nextRod && canAffordForgeCost(stats, nextRod.cost)),
        actionLabel: nextRod ? 'FORJAR [E]' : 'MÁXIMO',
        repairCategory: 'tool',
        repairId: 'fishing_rod' as ToolKey,
        onAction: () => nextRod && onUpgradeFishingRod(nextRod),
      });

      return list;
    }

    if (tab === 'alchemy') {
      const potionCards: ForgeCardEntry[] = POTIONS_DATABASE.map((pot) => {
        const affordable =
          canAffordForgeCost(stats, pot.craftCost) &&
          (stats.fish || 0) >= (pot.craftCost.fish || 0);
        return {
          id: pot.id,
          name: pot.name,
          icon: '🧪',
          artKind: 'potion',
          flaskShape: pot.flaskShape,
          liquidColor: pot.liquidColor,
          glowColor: pot.glowColor,
          rarity: pot.rarity,
          primaryStat: pot.description,
          secondaryStat: `Alquimia · ${RARITY_META[pot.rarity].label}`,
          cost: pot.craftCost,
          canAction: affordable,
          actionLabel: 'DESTILAR [E]',
          onAction: () => {
            if (onCraftPotionRecipe) onCraftPotionRecipe(pot);
            else onCraftPotion(pot.healHp ? 'hp' : pot.restoreMp ? 'mp' : 'shield');
          },
        };
      });

      const dyeArtMap: Record<DyeCraftRecipe['dyeKey'], ArtKind> = {
        dyeRed: 'mat_dye_red',
        dyeGreen: 'mat_dye_green',
        dyeBlue: 'mat_dye_blue',
        dyeGold: 'mat_dye_gold',
        dyePurple: 'mat_dye_purple',
      };

      const dyeCards: ForgeCardEntry[] = DYE_RECIPES.map((dye) => {
        const affordable =
          stats.gold >= (dye.cost.gold || 0) &&
          stats.wood >= (dye.cost.wood || 0) &&
          stats.stone >= (dye.cost.stone || 0) &&
          (stats.coal ?? 0) >= (dye.cost.coal || 0) &&
          (stats.fiber ?? 0) >= (dye.cost.fiber || 0);
        return {
          id: dye.id,
          name: dye.name,
          icon: '🎨',
          artKind: dyeArtMap[dye.dyeKey],
          rarity: dye.rarity,
          primaryStat: dye.description,
          secondaryStat: 'Tinte para Cofres y Estantes',
          cost: dye.cost,
          canAction: Boolean(affordable && onCraftDyeRecipe),
          actionLabel: 'MEZCLAR [E]',
          onAction: () => onCraftDyeRecipe?.(dye),
        };
      });

      return [...potionCards, ...dyeCards];
    }

    if (tab === 'carpentry') {
      return CARPENTRY_RECIPES.map((rec) => {
        const affordable =
          stats.wood >= (rec.cost.wood || 0) &&
          stats.stone >= (rec.cost.stone || 0) &&
          stats.iron >= (rec.cost.iron || 0) &&
          (stats.planks || 0) >= (rec.cost.planks || 0) &&
          (stats.coal || 0) >= (rec.cost.coal || 0) &&
          stats.gold >= (rec.cost.gold || 0);
        return {
          id: rec.id,
          name: rec.name,
          icon: rec.icon,
          artKind: 'carpentry_bench',
          rarity: rec.output.shieldGain ? 'epico' : rec.output.planks && rec.output.planks >= 8 ? 'raro' : 'comun',
          primaryStat: rec.description,
          secondaryStat: `Tablones: ${stats.planks || 0} · Carbón: ${stats.coal || 0}`,
          cost: rec.cost,
          canAction: affordable,
          actionLabel: 'FABRICAR [E]',
          onAction: () => onCraftCarpentryRecipe?.(rec),
        };
      });
    }

    if (tab === 'recycler') {
      const salvageEntries: ForgeCardEntry[] = [];
      inventory.slice(0, backpackCap).forEach((slot, idx) => {
        if (!slot) return;
        if (slot.type === 'material') return;
        // Guard equipped gear so player never accidentally salvages their active weapon/armor
        if (slot.type === 'sword' && slot.itemId === stats.equippedSwordId) return;
        if (slot.type === 'armor' && slot.itemId === stats.equippedArmorId) return;
        if (slot.type === 'artifact' && slot.itemId === stats.equippedArtifactId) return;

        const yieldOut = getSalvageYieldForSlot(slot);
        const vis = resolveInventorySlotVisual(slot);
        const yieldSummary = [
          yieldOut.scrap > 0 ? `⚙️+${yieldOut.scrap}` : '',
          yieldOut.iron > 0 ? `🔩+${yieldOut.iron}` : '',
          yieldOut.wood > 0 ? `🪵+${yieldOut.wood}` : '',
          yieldOut.leather > 0 ? `🧶+${yieldOut.leather}` : '',
          yieldOut.fiber > 0 ? `🌿+${yieldOut.fiber}` : '',
          yieldOut.magicEssence > 0 ? `✨+${yieldOut.magicEssence}` : '',
        ]
          .filter(Boolean)
          .join(' · ');

        salvageEntries.push({
          id: `salvage_inv_${idx}_${slot.itemId}`,
          name: `Desarmar: ${slot.name}${slot.count > 1 ? ` (×${slot.count})` : ''}`,
          icon: slot.icon,
          artKind: vis.kind,
          flaskShape: vis.flaskShape,
          liquidColor: vis.liquidColor,
          rarity: vis.rarity,
          primaryStat: yieldSummary || '⚙️+1 Chatarra',
          secondaryStat: `Ranura #${idx + 1} de tu Mochila`,
          canAction: Boolean(onSalvageInventorySlot),
          actionLabel: 'DESARMAR [E]',
          onAction: () => onSalvageInventorySlot?.(idx),
        });
      });

      const recipeEntries: ForgeCardEntry[] = RECYCLING_RECIPES.map((rec) => {
        const affordable =
          stats.wood >= (rec.cost.wood || 0) &&
          stats.stone >= (rec.cost.stone || 0) &&
          (stats.scrap || 0) >= (rec.cost.scrap || 0) &&
          (stats.coal || 0) >= (rec.cost.coal || 0) &&
          stats.iron >= (rec.cost.iron || 0) &&
          (stats.goldOre || 0) >= (rec.cost.goldOre || 0) &&
          (stats.fish || 0) >= (rec.cost.fish || 0);
        return {
          id: rec.id,
          name: rec.name,
          icon: rec.icon,
          artKind: 'recycler',
          rarity: rec.output.diamonds ? 'legendario' : rec.output.essence ? 'epico' : rec.output.iron ? 'raro' : 'comun',
          primaryStat: rec.description,
          secondaryStat: `Chatarra: ${stats.scrap || 0} · Cuero: ${stats.leather || 0} · Fibra: ${stats.fiber || 0}`,
          cost: rec.cost,
          canAction: affordable,
          actionLabel: 'RECICLAR [E]',
          onAction: () => onRecycleRecipe?.(rec),
        };
      });

      return [...salvageEntries, ...recipeEntries];
    }

    if (tab === 'repair') {
      const discountMult = hasRepairBench ? 1 - REPAIR_BENCH_DISCOUNT : 1;
      const entries: ForgeCardEntry[] = [];
      for (const id of stats.unlockedWeapons) {
        const sw = SWORDS_DATABASE.find((s) => s.id === id);
        if (!sw) continue;
        const rar = getSwordRarity(sw);
        const dur = getWeaponDurability(stats, id);
        const rawCost = getRepairCost(dur, rar);
        const cost = {
          gold: Math.ceil(rawCost.gold * discountMult),
          ...(rawCost.iron ? { iron: Math.max(1, Math.ceil(rawCost.iron * discountMult)) } : {}),
          ...(rawCost.wood ? { wood: Math.max(1, Math.ceil(rawCost.wood * discountMult)) } : {}),
        };
        entries.push({
          id: `rep_w_${id}`,
          name: sw.name,
          icon: '⚔️',
          artKind: getWeaponSilhouette(sw),
          rarity: rar,
          primaryStat: hasRepairBench ? 'Mesa Compostura: -40% coste' : 'Reparación estándar en Base',
          durability: dur,
          maxDurability: MAX_DURABILITY,
          owned: true,
          equipped: stats.equippedSwordId === id,
          cost: dur < MAX_DURABILITY ? cost : undefined,
          canAction: dur < MAX_DURABILITY && canAffordRepair(stats, cost),
          actionLabel: dur >= MAX_DURABILITY ? 'AL 100%' : 'REPARAR [E]',
          onAction: () => onRepairGear?.('weapon', id, rar),
        });
      }
      for (const pieceId of stats.unlockedArmorPieces || []) {
        const piece = getArmorPieceById(pieceId);
        if (!piece) continue;
        const dur = getArmorPieceDurability(stats, pieceId);
        const rawCost = getRepairCost(dur, piece.rarity);
        const cost = {
          gold: Math.ceil(rawCost.gold * discountMult),
          ...(rawCost.iron ? { iron: Math.max(1, Math.ceil(rawCost.iron * discountMult)) } : {}),
          ...(rawCost.wood ? { wood: Math.max(1, Math.ceil(rawCost.wood * discountMult)) } : {}),
        };
        entries.push({
          id: `rep_ap_${pieceId}`,
          name: piece.name,
          icon: ARMOR_SLOT_META[piece.slot].icon,
          artKind: piece.slot,
          rarity: piece.rarity,
          primaryStat: `${ARMOR_SLOT_META[piece.slot].label} · ${hasRepairBench ? '-40% Compostura' : 'Estándar'}`,
          durability: dur,
          maxDurability: MAX_DURABILITY,
          owned: true,
          equipped: stats.equippedArmorSet?.[piece.slot] === pieceId,
          cost: dur < MAX_DURABILITY ? cost : undefined,
          canAction: dur < MAX_DURABILITY && canAffordRepair(stats, cost),
          actionLabel: dur >= MAX_DURABILITY ? 'AL 100%' : 'REPARAR [E]',
          onAction: () => onRepairGear?.('armor_piece', pieceId, piece.rarity),
        });
      }
      for (const armorId of stats.unlockedArmors) {
        const armor = ARMORS_DATABASE.find((a) => a.id === armorId);
        if (!armor) continue;
        const rar = getArmorRarity(armor);
        const dur = getArmorDurability(stats, armorId);
        const rawCost = getRepairCost(dur, rar);
        const cost = {
          gold: Math.ceil(rawCost.gold * discountMult),
          ...(rawCost.iron ? { iron: Math.max(1, Math.ceil(rawCost.iron * discountMult)) } : {}),
        };
        entries.push({
          id: `rep_a_${armorId}`,
          name: armor.name,
          icon: armor.icon,
          artKind: 'chest',
          rarity: rar,
          primaryStat: hasRepairBench ? 'Mesa Compostura: -40% coste' : 'Reparación estándar',
          durability: dur,
          maxDurability: MAX_DURABILITY,
          owned: true,
          equipped: stats.equippedArmorId === armorId,
          cost: dur < MAX_DURABILITY ? cost : undefined,
          canAction: dur < MAX_DURABILITY && canAffordRepair(stats, cost),
          actionLabel: dur >= MAX_DURABILITY ? 'AL 100%' : 'REPARAR [E]',
          onAction: () => onRepairGear?.('armor', armorId, rar),
        });
      }
      for (const tool of ['axe', 'pickaxe', 'fishing_rod'] as ToolKey[]) {
        const dur = getToolDurability(stats, tool);
        const rawCost = getRepairCost(dur, 'raro');
        const cost = {
          gold: Math.ceil(rawCost.gold * discountMult),
          ...(rawCost.iron ? { iron: Math.max(1, Math.ceil(rawCost.iron * discountMult)) } : {}),
        };
        entries.push({
          id: `rep_t_${tool}`,
          name: tool === 'axe' ? 'Hacha' : tool === 'pickaxe' ? 'Pico' : 'Caña de Pescar',
          icon: tool === 'axe' ? '🪓' : tool === 'pickaxe' ? '⛏️' : '🎣',
          artKind: tool,
          rarity: 'raro',
          primaryStat: hasRepairBench ? 'Mesa Compostura: -40% coste' : 'Reparación estándar',
          durability: dur,
          maxDurability: MAX_DURABILITY,
          owned: true,
          cost: dur < MAX_DURABILITY ? cost : undefined,
          canAction: dur < MAX_DURABILITY && canAffordRepair(stats, cost),
          actionLabel: dur >= MAX_DURABILITY ? 'AL 100%' : 'REPARAR [E]',
          onAction: () => onRepairGear?.('tool', tool, 'raro'),
        });
      }
      return entries;
    }

    return [];
  }, [tab, stats, inventory, backpackCap, hasRepairBench, onCraftSword, onCraftArmor, onCraftArmorPiece, onEquipArmorPiece, onCraftArtifact, onUpgradeAxe, onUpgradePickaxe, onUpgradeFishingRod, onCraftPotion, onCraftPotionRecipe, onCraftCarpentryRecipe, onRecycleRecipe, onSalvageInventorySlot, onRepairGear]);

  const filteredCards = useMemo(
    () => cards.filter((c) => rarityFilter === 'all' || c.rarity === rarityFilter),
    [cards, rarityFilter]
  );

  const selectedCard = useMemo(
    () => filteredCards.find((c) => c.id === selectedId) || filteredCards[0] || null,
    [filteredCards, selectedId]
  );

  // Keyboard shortcut [E] to forge / act & [Escape] to close
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.code === 'KeyE' && selectedCard && selectedCard.canAction && tab !== 'furnace' && tab !== 'storage' && tab !== 'recipes') {
        e.preventDefault();
        selectedCard.onAction();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, selectedCard, tab, onClose]);

  if (!isOpen) return null;

  const renderCompactCost = (cost?: ExtendedForgeCost & { planks?: number; scrap?: number; coal?: number; fish?: number }) => {
    if (!cost) return <span className="text-[10px] text-stone-400">Sin costo adicional</span>;
    const dropMeta = cost.bossDrop ? BOSS_DROP_META[cost.bossDrop.key] : null;
    const ownedDrop = cost.bossDrop ? bossDrops[cost.bossDrop.key] || 0 : 0;
    return (
      <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
        {cost.iron ? <span className={stats.iron >= cost.iron ? 'text-slate-200' : 'text-red-400'}>🔩×{cost.iron}</span> : null}
        {cost.wood ? <span className={stats.wood >= cost.wood ? 'text-amber-300' : 'text-red-400'}>🪵×{cost.wood}</span> : null}
        {cost.planks ? <span className={(stats.planks || 0) >= cost.planks ? 'text-amber-200' : 'text-red-400'}>📐×{cost.planks}</span> : null}
        {cost.scrap ? <span className={(stats.scrap || 0) >= cost.scrap ? 'text-stone-300' : 'text-red-400'}>⚙️×{cost.scrap}</span> : null}
        {cost.coal ? <span className={(stats.coal || 0) >= cost.coal ? 'text-neutral-300' : 'text-red-400'}>⚫×{cost.coal}</span> : null}
        {cost.fish ? <span className={(stats.fish || 0) >= cost.fish ? 'text-cyan-300' : 'text-red-400'}>🐟×{cost.fish}</span> : null}
        {cost.stone ? <span className={stats.stone >= cost.stone ? 'text-stone-300' : 'text-red-400'}>🪨×{cost.stone}</span> : null}
        {cost.gold ? <span className={stats.gold >= cost.gold ? 'text-yellow-300' : 'text-red-400'}>🪙×{cost.gold}</span> : null}
        {(cost as { leather?: number }).leather ? <span className={(stats.leather || 0) >= (cost as { leather?: number }).leather! ? 'text-amber-300' : 'text-red-400'}>🧶×{(cost as { leather?: number }).leather}</span> : null}
        {(cost as { fiber?: number }).fiber ? <span className={(stats.fiber || 0) >= (cost as { fiber?: number }).fiber! ? 'text-emerald-300' : 'text-red-400'}>🌿×{(cost as { fiber?: number }).fiber}</span> : null}
        {cost.gems ? <span className={totalGems >= cost.gems ? 'text-pink-300' : 'text-red-400'}>💎×{cost.gems}</span> : null}
        {cost.diamonds ? <span className={(stats.diamonds || 0) >= cost.diamonds ? 'text-cyan-300' : 'text-red-400'}>💠×{cost.diamonds}</span> : null}
        {cost.stars ? <span className={(stats.stars || 0) >= cost.stars ? 'text-amber-200' : 'text-red-400'}>⭐×{cost.stars}</span> : null}
        {cost.essence ? <span className={stats.magicEssence >= cost.essence ? 'text-purple-300' : 'text-red-400'}>✨×{cost.essence}</span> : null}
        {cost.dreamEssence ? <span className={(stats.dreamEssence || 0) >= cost.dreamEssence ? 'text-fuchsia-300' : 'text-red-400'}>🌸×{cost.dreamEssence}</span> : null}
        {cost.bossDrop && dropMeta ? (
          <span className={ownedDrop >= cost.bossDrop.count ? 'text-amber-200 font-bold' : 'text-red-400'}>
            {dropMeta.icon}×{cost.bossDrop.count}
          </span>
        ) : null}
      </div>
    );
  };

  const selectedRepairCost =
    selectedCard?.repairCategory && selectedCard?.repairId && (selectedCard.durability ?? MAX_DURABILITY) < MAX_DURABILITY
      ? getRepairCost(selectedCard.durability ?? MAX_DURABILITY, selectedCard.rarity)
      : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/82 select-none">
      <div
        className="relative w-full max-w-5xl max-h-[94dvh] rounded-lg overflow-hidden flex flex-col shadow-[0_28px_90px_rgba(0,0,0,0.95)] text-stone-100"
        style={{
          background: 'linear-gradient(180deg, #211914 0%, #14100d 100%)',
          border: '2px solid #8a6239',
          boxShadow: 'inset 0 0 0 1px rgba(217, 179, 108, 0.25), 0 28px 90px rgba(0,0,0,0.92)',
        }}
      >
        {/* Top Bronze Header matching mockup with AI Forge chiaroscuro ambiance */}
        <div
          className="relative overflow-hidden px-3 sm:px-4 py-2 flex items-center justify-between gap-2 shrink-0 border-b border-[#6e4c2a]"
          style={{ background: 'linear-gradient(90deg, #2c1f16 0%, #422918 50%, #241912 100%)' }}
        >
          <img
            src={
              stationMode === 'storage' || tab === 'storage'
                ? '/assets/ai/chest_imperial.jpg'
                : tab === 'alchemy'
                  ? '/assets/ai/enchant_banner.jpg'
                  : tab === 'recipes' || stationMode === 'carpentry'
                    ? '/assets/ai/guild_banner.jpg'
                    : '/art/furnace_base_art.jpg'
            }
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover opacity-22 pointer-events-none select-none"
          />
          <div
            className="absolute inset-0 pointer-events-none"
            style={{ background: 'linear-gradient(90deg, rgba(24,16,11,0.92) 0%, rgba(36,24,16,0.72) 52%, rgba(20,14,10,0.92) 100%)' }}
          />

          <div className="relative z-10 flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-md overflow-hidden bg-stone-950 border border-[#a87c4f] flex items-center justify-center shrink-0 shadow-inner text-lg">
              {stationMode === 'storage' || tab === 'storage' ? (
                <img src="/assets/ai/chest_imperial.jpg" alt="Almacén" className="w-full h-full object-cover" />
              ) : tab === 'alchemy' ? (
                <img src="/assets/ai/potion_hp.jpg" alt="Alquimia" className="w-full h-full object-cover" />
              ) : (
                <img src="/art/furnace_base_art.jpg" alt="Forja" className="w-full h-full object-cover" />
              )}
            </div>
            <div className="min-w-0">
              <h2 className="font-serif text-sm sm:text-lg font-bold tracking-[0.09em] text-amber-100 uppercase leading-tight truncate">
                {STATION_META[stationMode].title}
              </h2>
              <p className="text-[10px] text-amber-200/75 truncate hidden sm:block">
                {STATION_META[stationMode].subtitle}
              </p>
            </div>
          </div>

          {/* Compact Resource Bar */}
          <div className="relative z-10 hidden md:flex items-center gap-2 px-2.5 py-1 rounded bg-stone-950/90 border border-[#5d4128] text-[10px] font-mono">
            <span className="text-yellow-300 font-bold">🪙 {stats.gold}</span>
            <span className="text-slate-200">🔩 {stats.iron}</span>
            <span className="text-neutral-300">⚫ {coalCount}</span>
            <span className="text-amber-300">🪵 {stats.wood}</span>
            <span className="text-emerald-300">🪨 {stats.stone}</span>
            <span className="text-purple-300">✨ {stats.magicEssence}</span>
            <span className="text-cyan-300">💠 {stats.diamonds || 0}</span>
          </div>

          <button
            onClick={onClose}
            aria-label="Cerrar Mesa"
            className="relative z-10 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-stone-950 border border-[#a87c4f] text-amber-100 hover:bg-stone-800 text-xs font-bold flex items-center justify-center cursor-pointer shrink-0"
          >
            ✕
          </button>
        </div>

        {/* Mobile Resource Strip */}
        <div className="flex md:hidden items-center gap-2 px-3 py-1 bg-stone-950 border-b border-[#4a3420] text-[10px] font-mono overflow-x-auto whitespace-nowrap shrink-0">
          <span className="text-yellow-300 font-bold">🪙{stats.gold}</span>
          <span className="text-slate-200">🔩{stats.iron}</span>
          <span className="text-neutral-300">⚫{coalCount}</span>
          <span className="text-amber-300">🪵{stats.wood}</span>
          <span className="text-stone-300">🪨{stats.stone}</span>
          <span className="text-purple-300">✨{stats.magicEssence}</span>
          <span className="text-cyan-300">💠{stats.diamonds || 0}</span>
        </div>

        {/* Body: Left Vertical Tabs (strictly filtered by stationMode) + Right Workspace */}
        <div className="flex-1 min-h-0 flex flex-col sm:flex-row overflow-hidden">
          {allowedTabs.length > 1 && (
            <div className="sm:w-40 md:w-44 bg-[#1a1410] border-b sm:border-b-0 sm:border-r border-[#5c3f26] p-1.5 sm:p-2 flex sm:flex-col gap-1 overflow-x-auto sm:overflow-y-auto shrink-0">
              {allowedTabs.map((tId) => {
                const tMeta = TAB_LABELS[tId];
                const active = tab === tId;
                return (
                  <button
                    key={tId}
                    onClick={() => {
                      setTab(tId);
                      setSelectedId('');
                    }}
                    className={`flex items-center gap-2 px-2.5 py-2 rounded-md border text-[11px] font-serif font-semibold whitespace-nowrap cursor-pointer transition-colors shrink-0 ${
                      active
                        ? 'bg-[#5a3b20] border-[#d4a96a] text-amber-100 shadow-inner'
                        : 'bg-[#261e18] border-[#4b3523] text-stone-300 hover:border-[#8c643c] hover:text-amber-100'
                    }`}
                  >
                    <span className="text-sm">{tMeta.icon}</span>
                    <span>{tMeta.label}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Right Workspace */}
          <div className="flex-1 min-h-0 flex flex-col p-2.5 sm:p-3 gap-2 overflow-hidden">
            {/* Forge Grid Tabs */}
            {tab !== 'furnace' && tab !== 'recipes' && tab !== 'storage' && (
              <>
                {/* Rarity Filter Strip */}
                <div className="flex items-center gap-1 overflow-x-auto pb-0.5 shrink-0">
                  <button
                    onClick={() => setRarityFilter('all')}
                    className={`px-2.5 py-1 rounded border text-[10px] font-bold uppercase tracking-wide whitespace-nowrap cursor-pointer ${
                      rarityFilter === 'all'
                        ? 'bg-[#3d2d1d] border-[#d4a96a] text-amber-100'
                        : 'bg-stone-950 border-stone-800 text-stone-400 hover:text-stone-200'
                    }`}
                  >
                    Todos
                  </button>
                  {RARITY_ORDER.map((r) => {
                    const meta = RARITY_META[r];
                    const active = rarityFilter === r;
                    return (
                      <button
                        key={r}
                        onClick={() => setRarityFilter(r)}
                        style={{
                          borderColor: active ? meta.borderColor : '#3a2c20',
                          backgroundColor: active ? meta.bgColor : '#17120e',
                          color: active ? meta.textColor : '#a8a29e',
                        }}
                        className="px-2.5 py-1 rounded border text-[10px] font-bold whitespace-nowrap cursor-pointer flex items-center gap-1 shrink-0"
                      >
                        <span
                          className="w-2 h-2 rotate-45 inline-block"
                          style={{ backgroundColor: meta.borderColor }}
                        />
                        {meta.label}
                      </button>
                    );
                  })}
                </div>

                {/* 2-Column Item Card Grid */}
                <div className="flex-1 min-h-0 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2 pr-0.5 content-start">
                  {filteredCards.length === 0 ? (
                    <div className="col-span-full py-10 text-center text-xs text-stone-400 border border-dashed border-stone-800 rounded-md">
                      Sin objetos de esta rareza en esta pestaña.
                    </div>
                  ) : (
                    filteredCards.map((card) => {
                      const meta = RARITY_META[card.rarity];
                      const active = selectedCard?.id === card.id;
                      return (
                        <button
                          key={card.id}
                          onClick={() => setSelectedId(card.id)}
                          style={{
                            borderColor: active ? meta.textColor : meta.borderColor,
                            background: active
                              ? `linear-gradient(135deg, ${meta.bgColor} 0%, #1c1612 100%)`
                              : 'linear-gradient(135deg, #211a15 0%, #17120e 100%)',
                          }}
                          className="text-left p-2 rounded-md border flex items-center gap-2.5 cursor-pointer transition-colors"
                        >
                          <div
                            className="w-12 h-12 rounded border flex items-center justify-center text-2xl shrink-0 bg-stone-950/90"
                            style={{ borderColor: meta.borderColor }}
                          >
                            {card.artKind ? (
                              <ItemArtIcon
                                kind={card.artKind}
                                rarity={card.rarity}
                                size={40}
                                flaskShape={card.flaskShape}
                                liquidColor={card.liquidColor}
                                glowColor={card.glowColor}
                              />
                            ) : (
                              card.icon
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-xs font-serif font-bold text-stone-100 truncate">
                                {card.name}
                              </span>
                              {card.equipped && (
                                <span className="text-[9px] font-mono px-1 rounded bg-emerald-950 border border-emerald-500 text-emerald-300 shrink-0">
                                  EQ
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] font-bold" style={{ color: meta.textColor }}>
                              {meta.label}
                            </div>
                            <div className="text-[10px] font-mono text-stone-300 truncate">
                              {card.primaryStat}
                            </div>
                            {typeof card.durability === 'number' && (
                              <div className="text-[10px] font-mono text-stone-400 flex items-center gap-1 mt-0.5">
                                <span>⏳</span>
                                <span className={card.durability <= 0 ? 'text-red-400 font-bold' : card.durability <= 25 ? 'text-amber-300' : 'text-stone-300'}>
                                  {Math.round(card.durability)}/{card.maxDurability ?? MAX_DURABILITY}
                                </span>
                              </div>
                            )}
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>

                {/* Bottom Detail & FORJAR [E] Card */}
                {selectedCard && (
                  <div
                    className="rounded-md border p-2.5 flex flex-wrap items-center justify-between gap-2.5 shrink-0"
                    style={{
                      background: 'linear-gradient(90deg, #1d1611 0%, #271d16 100%)',
                      borderColor: RARITY_META[selectedCard.rarity].borderColor,
                    }}
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <div
                        className="w-11 h-11 rounded border flex items-center justify-center text-2xl bg-stone-950 shrink-0"
                        style={{ borderColor: RARITY_META[selectedCard.rarity].borderColor }}
                      >
                        {selectedCard.artKind ? (
                          <ItemArtIcon
                            kind={selectedCard.artKind}
                            rarity={selectedCard.rarity}
                            size={38}
                            flaskShape={selectedCard.flaskShape}
                            liquidColor={selectedCard.liquidColor}
                            glowColor={selectedCard.glowColor}
                          />
                        ) : (
                          selectedCard.icon
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-serif text-xs sm:text-sm font-bold text-stone-100">
                            {selectedCard.name}
                          </span>
                          <span
                            className="text-[10px] font-bold"
                            style={{ color: RARITY_META[selectedCard.rarity].textColor }}
                          >
                            ({RARITY_META[selectedCard.rarity].label})
                          </span>
                          {typeof selectedCard.durability === 'number' && (
                            <span className="text-[10px] font-mono text-stone-300">
                              ⏳ {Math.round(selectedCard.durability)}/{MAX_DURABILITY}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-3 flex-wrap mt-0.5">
                          <span className="text-[11px] font-mono font-bold text-amber-200">
                            {selectedCard.primaryStat}
                          </span>
                          {!selectedCard.owned && renderCompactCost(selectedCard.cost)}
                          {selectedCard.owned && selectedRepairCost && (
                            <span className="text-[10px] font-mono text-amber-300">
                              Reparar: 🪙{selectedRepairCost.gold}
                              {selectedRepairCost.iron ? ` 🔩${selectedRepairCost.iron}` : ''}
                              {selectedRepairCost.wood ? ` 🪵${selectedRepairCost.wood}` : ''}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {selectedCard.upgradeKind && selectedCard.upgradeId && selectedCard.upgradeCost && (
                        <button
                          onClick={() => onUpgradeGear(selectedCard.upgradeKind!, selectedCard.upgradeId!)}
                          disabled={!canAffordForgeCost(stats, selectedCard.upgradeCost)}
                          className="px-2.5 py-2 rounded border border-sky-500/80 bg-sky-950/90 hover:bg-sky-900 disabled:opacity-45 text-sky-200 text-[11px] font-bold uppercase cursor-pointer"
                          title={`Subir a +${(selectedCard.upgradeLv || 0) + 1}`}
                        >
                          +{((selectedCard.upgradeLv || 0) + 1)} Nv
                        </button>
                      )}
                      {onRepairGear && selectedRepairCost && selectedCard.repairCategory && selectedCard.repairId && (
                        <button
                          onClick={() => onRepairGear(selectedCard.repairCategory!, selectedCard.repairId!, selectedCard.rarity)}
                          disabled={!canAffordRepair(stats, selectedRepairCost)}
                          className="px-2.5 py-2 rounded border border-amber-500/80 bg-amber-950/90 hover:bg-amber-900 disabled:opacity-45 text-amber-200 text-[11px] font-bold uppercase cursor-pointer"
                        >
                          Reparar
                        </button>
                      )}
                      <button
                        onClick={selectedCard.onAction}
                        disabled={!selectedCard.canAction || selectedCard.equipped}
                        className="px-4 py-2 rounded border font-serif text-xs font-bold uppercase tracking-wider cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
                        style={{
                          background: selectedCard.equipped
                            ? '#27272a'
                            : 'linear-gradient(180deg, #546634 0%, #374520 100%)',
                          borderColor: selectedCard.equipped ? '#52525b' : '#b4c973',
                          color: selectedCard.equipped ? '#a1a1aa' : '#fef3c7',
                        }}
                      >
                        {selectedCard.actionLabel}
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}

            {/* Tab: Fundición / Horno */}
            {tab === 'furnace' && (
              <div className="flex-1 min-h-0 overflow-y-auto flex flex-col gap-2">
                <div className="rounded-md bg-stone-950 border border-orange-800/70 p-2.5 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <strong className="font-serif text-amber-200 block">Horno de Fundición Imperial</strong>
                    <span className="text-[10px] text-stone-400">
                      Mineral de Hierro: {ironOreCount} · Carbón: {coalCount} · Lingotes: {stats.iron} · Oro bruto: {stats.goldOre}
                    </span>
                  </div>
                  {!hasFurnace && onOpenBuildMode && (
                    <button
                      onClick={onOpenBuildMode}
                      className="px-2.5 py-1.5 rounded bg-amber-600 text-stone-950 text-[10px] font-bold uppercase cursor-pointer shrink-0"
                    >
                      Construir Horno
                    </button>
                  )}
                </div>

                {furnaceQueue.length > 0 && (
                  <div className="rounded-md bg-orange-950/35 border border-orange-700/60 p-2 flex flex-col gap-1.5">
                    <div className="flex items-center justify-between text-[11px] font-bold text-orange-200">
                      <span>Cola activa ({furnaceQueue.length})</span>
                      {readySmeltCount > 0 && onCollectSmelt && (
                        <button
                          onClick={onCollectSmelt}
                          className="px-2.5 py-1 rounded bg-emerald-600 text-white text-[10px] font-black uppercase cursor-pointer"
                        >
                          Recoger ({readySmeltCount})
                        </button>
                      )}
                    </div>
                    {furnaceQueue.map((job) => {
                      const pct = getSmeltProgress(job, nowTick);
                      const ready = nowTick >= job.endsAt;
                      return (
                        <div key={job.id} className="text-[10px] font-mono flex items-center gap-2">
                          <span className="w-28 truncate text-stone-200">
                            {job.recipeId === 'iron_ingot' ? 'Lingote Hierro' : job.recipeId === 'gold_bar' ? 'Lingote Oro' : 'Carbón'}
                          </span>
                          <div className="flex-1 h-1.5 bg-stone-900 rounded overflow-hidden">
                            <div className="h-full bg-orange-400" style={{ width: `${Math.round(pct * 100)}%` }} />
                          </div>
                          <span className={ready ? 'text-emerald-300 font-bold' : 'text-stone-400'}>
                            {ready ? 'LISTO' : `${Math.round(pct * 100)}%`}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {SMELTING_RECIPES.map((rec) => {
                    const checkCoal = canStartSmelt(
                      { ironOre: ironOreCount, goldOre: stats.goldOre, wood: stats.wood, coal: coalCount },
                      rec,
                      'coal'
                    );
                    const checkWood = canStartSmelt(
                      { ironOre: ironOreCount, goldOre: stats.goldOre, wood: stats.wood, coal: coalCount },
                      rec,
                      'wood'
                    );
                    return (
                      <div key={rec.id} className="p-2.5 rounded-md bg-stone-950 border border-[#5c3f26] flex flex-col gap-2">
                        <div className="flex items-center justify-between">
                          <strong className="text-xs font-serif text-amber-100">{rec.icon} {rec.name}</strong>
                          <span className="text-[10px] font-mono text-stone-400">{Math.round(rec.durationMs / 1000)}s</span>
                        </div>
                        <p className="text-[10px] text-stone-400">{rec.description}</p>
                        <div className="flex gap-1.5">
                          <button
                            onClick={() => onStartSmelt?.(rec, 'coal')}
                            disabled={!checkCoal.ok}
                            className="flex-1 py-1.5 rounded bg-stone-800 hover:bg-stone-700 disabled:opacity-40 border border-stone-600 text-[10px] font-bold cursor-pointer"
                          >
                            ⚫ Carbón
                          </button>
                          <button
                            onClick={() => onStartSmelt?.(rec, 'wood')}
                            disabled={!checkWood.ok}
                            className="flex-1 py-1.5 rounded bg-amber-950 hover:bg-amber-900 disabled:opacity-40 border border-amber-700 text-[10px] font-bold cursor-pointer"
                          >
                            🪵 Madera
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Tab: Recetas de Supervivencia */}
            {tab === 'recipes' && (
              <div className="flex-1 min-h-0 flex flex-col gap-2 overflow-hidden">
                <div className="flex items-center gap-1 overflow-x-auto shrink-0">
                  {(['todas', 'herramientas', 'armas', 'armaduras', 'mochila', 'estaciones', 'defensas', 'muebles'] as const).map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setRecipeCategory(cat)}
                      className={`px-2 py-1 rounded text-[10px] font-bold uppercase whitespace-nowrap cursor-pointer border ${
                        recipeCategory === cat
                          ? 'bg-emerald-950 border-emerald-500 text-emerald-200'
                          : 'bg-stone-950 border-stone-800 text-stone-400'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
                <div className="flex-1 min-h-0 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {ESSENTIAL_RECIPES.filter((r) => recipeCategory === 'todas' || r.category === recipeCategory).map((rec) => {
                    const cost = {
                      wood: rec.cost.wood,
                      stone: rec.cost.stone,
                      iron: rec.cost.iron,
                      gold: rec.cost.gold,
                      coal: rec.cost.coal,
                      diamonds: rec.cost.diamonds,
                    };
                    const ok =
                      canAffordForgeCost(stats, cost) &&
                      (stats.coal ?? 0) >= (rec.cost.coal || 0) &&
                      (stats.ironOre ?? 0) >= (rec.cost.ironOre || 0);
                    return (
                      <div key={rec.id} className="p-2.5 rounded-md bg-stone-950 border border-[#5c3f26] flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-xs font-serif font-bold text-stone-100 truncate">{rec.icon} {rec.name}</div>
                          <div className="mt-0.5">{renderCompactCost(cost)}</div>
                        </div>
                        <button
                          onClick={() => onCraftEssentialRecipe?.(rec)}
                          disabled={!ok}
                          className="px-2.5 py-1.5 rounded bg-emerald-800 hover:bg-emerald-700 disabled:opacity-40 text-[10px] font-bold uppercase text-white cursor-pointer shrink-0"
                        >
                          Crear
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Tab: Cofre Base */}
            {tab === 'storage' && (
              <div className="flex-1 min-h-0 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="bg-stone-950 border border-[#5c3f26] rounded-md p-2.5 flex flex-col">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="text-xs font-serif font-bold text-amber-200">
                      Mochila ({inventory.slice(0, backpackCap).filter(Boolean).length}/{backpackCap} ranuras)
                    </h4>
                    <span className="text-[10px] text-stone-400">Toca un ítem para guardar</span>
                  </div>
                  <div className="grid grid-cols-5 gap-1.5">
                    {Array.from({ length: backpackCap }, (_, idx) => {
                      const slot = inventory[idx] ?? null;
                      const vis = slot ? resolveInventorySlotVisual(slot) : null;
                      const meta = vis ? RARITY_META[vis.rarity] : null;
                      return (
                        <button
                          key={idx}
                          onClick={() => slot && onDepositChestItem?.(idx)}
                          disabled={!slot}
                          style={meta ? { borderColor: meta.borderColor, backgroundColor: '#1a1410' } : undefined}
                          className="relative h-14 rounded border border-stone-800 bg-stone-900/90 hover:border-amber-400 flex items-center justify-center cursor-pointer disabled:opacity-45 disabled:cursor-default"
                          title={slot ? `Depositar ${slot.name} (×${slot.count})` : 'Ranura vacía'}
                        >
                          {slot ? (
                            <>
                              <InventorySlotArtIcon slot={slot} size={34} />
                              {slot.count > 1 && (
                                <span className="absolute bottom-0.5 right-1 px-1 rounded bg-black/85 border border-stone-700 text-[9px] font-mono font-bold text-amber-200 leading-tight">
                                  {slot.count}
                                </span>
                              )}
                            </>
                          ) : (
                            <span className="w-2 h-2 rounded-full bg-stone-800/70" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="bg-stone-950 border border-[#5c3f26] rounded-md p-2.5 flex flex-col">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="text-xs font-serif font-bold text-amber-200">
                      Cofre Imperial ({storageChest.slice(0, chestCapacity).filter(Boolean).length}/{chestCapacity} ranuras)
                    </h4>
                    <span className="text-[10px] text-stone-400">Toca un ítem para retirar</span>
                  </div>
                  <div className="grid grid-cols-5 gap-1.5">
                    {Array.from({ length: chestCapacity }, (_, idx) => {
                      const slot = storageChest[idx] ?? null;
                      const vis = slot ? resolveInventorySlotVisual(slot) : null;
                      const meta = vis ? RARITY_META[vis.rarity] : null;
                      return (
                        <button
                          key={idx}
                          onClick={() => slot && onWithdrawChestItem?.(idx)}
                          disabled={!slot}
                          style={meta ? { borderColor: meta.borderColor, backgroundColor: '#1a1410' } : undefined}
                          className="relative h-14 rounded border border-amber-900/60 bg-stone-900/90 hover:border-emerald-400 flex items-center justify-center cursor-pointer disabled:opacity-45 disabled:cursor-default"
                          title={slot ? `Retirar ${slot.name} (×${slot.count})` : 'Hueco vacío'}
                        >
                          {slot ? (
                            <>
                              <InventorySlotArtIcon slot={slot} size={34} />
                              {slot.count > 1 && (
                                <span className="absolute bottom-0.5 right-1 px-1 rounded bg-black/85 border border-stone-700 text-[9px] font-mono font-bold text-emerald-300 leading-tight">
                                  {slot.count}
                                </span>
                              )}
                            </>
                          ) : (
                            <span className="w-2 h-2 rounded-full bg-stone-800/70" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
