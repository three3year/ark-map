// The level model: the site's level JSON, written by the data pipeline and read by the
// browser. Vocabulary follows GLOSSARY.md.
import type { EnemyAttributeFields } from "./enemyAttributes.ts";
import type { ActionType, CheckpointType, Direction } from "./enums.ts";

/** 格: row 0 is the bottom row, col 0 the left column. */
export interface Cell {
  row: number;
  col: number;
}

/** 座標: cell centres sit on integer points, x = col, y = row. */
export interface Vec2 {
  x: number;
  y: number;
}

export interface Tile {
  tileKey: string;
  /** "LOWLAND" | "HIGHLAND" */
  heightType: string;
  /** "ALL" | "WALK_ONLY" | "FLY_ONLY" | "NONE" */
  passableMask: string;
  buildableType: string;
}

export interface LevelMap {
  width: number;
  height: number;
  /** Row-major from the bottom row: the tile of (row, col) is `tiles[row * width + col]`. */
  tiles: Tile[];
}

/** 移動模式. "E_NUM" marks a placeholder route that never spawns anything. */
export type MotionMode = "WALK" | "FLY" | "E_NUM";

export interface Checkpoint {
  type: CheckpointType;
  time: number;
  position: Cell;
  reachOffset: Vec2;
  reachDistance: number;
}

export interface Route {
  motionMode: MotionMode;
  start: Cell;
  end: Cell;
  spawnOffset: Vec2;
  checkpoints: Checkpoint[];
  allowDiagonalMove: boolean;
  visitEveryTileCenter: boolean;
  visitEveryNodeCenter: boolean;
  visitEveryCheckPoint: boolean;
}

/** 出兵動作, or a non-spawn action (story, preview...) kept for fragment timing. */
export interface Action {
  actionType: ActionType;
  /** Enemy id for SPAWN actions. */
  key: string;
  count: number;
  preDelay: number;
  interval: number;
  routeIndex: number;
  hiddenGroup: string | null;
  randomSpawnGroupKey: string | null;
  randomSpawnGroupPackKey: string | null;
  weight: number;
  /** isUnharmfulAndAlwaysCountAsKilled */
  harmless: boolean;
}

/** 片段 */
export interface Fragment {
  preDelay: number;
  actions: Action[];
}

/** 波次 */
export interface Wave {
  preDelay: number;
  postDelay: number;
  /** 限時: seconds before the next wave starts anyway; null = wait until this wave is cleared. */
  timeLimit: number | null;
  fragments: Fragment[];
}

/**
 * 條件出兵: a branch of the level file, run when a device or an enemy skill triggers it. Its
 * phases run like a wave's fragments from the trigger second; SPAWN actions' `routeIndex`
 * points into `Level.extraRoutes`.
 */
export interface Branch {
  key: string;
  phases: Fragment[];
  /** No SPAWN action (devices such as ballistae, or previews): listed, never on the snapshot. */
  deviceOnly: boolean;
}

export type ApplyWay = "MELEE" | "RANGED" | "ALL" | "NONE";

/** An 敵人 (kind + level) after level fallback and the level's `overwrittenData`. */
export interface EnemyRef {
  id: string;
  level: number;
  /** TW name when the TW handbook has one, else the CN name. */
  name: string;
  /** 屬性移速 */
  moveSpeed: number;
  motion: string;
  levelType: string;
  maxHp: number;
  atk: number;
  def: number;
  magicResistance: number;
  /** 攻擊間隔, seconds. */
  baseAttackTime: number;
  attackSpeed: number;
  /** 攻擊範圍, cells. */
  rangeRadius: number;
  applyWay: ApplyWay;
  massLevel: number;
  /** 扣除生命: life points lost when it gets through. */
  lifePointReduce: number;
  notCountInTotal: boolean;
  /**
   * 原始數值: the 敵人資料庫's numbers at its level, without the level's overwrites; null when
   * the level does not take it from the database (`useDb` false).
   */
  original: EnemyAttributeFields | null;
  /** TW handbook code, e.g. "B1"; shown in place of a missing avatar. */
  code: string | null;
  /** Site-relative avatar path, or null when no avatar was found. */
  avatar: string | null;
}

export interface Device {
  alias: string | null;
  key: string;
  cell: Cell;
  direction: Direction;
  hidden: boolean;
  blocker: boolean;
  name: string;
  description: string | null;
  image: string | null;
  effectCells: Cell[];
}

declare const deviceIndexBrand: unique symbol;

/** A device's place in `Level.devices`, which names it within its level. */
export type DeviceIndex = number & { readonly [deviceIndexBrand]: true };

export interface IndexedDevice {
  index: DeviceIndex;
  device: Device;
}

export interface LevelOptions {
  characterLimit: number;
  maxLifePoint: number;
  initialCost: number;
  maxCost: number;
  /** Level move-speed multiplier, usually 0.5. */
  moveMultiplier: number;
}

export interface BlackboardEntry {
  key: string;
  value: number;
  valueStr: string | null;
}

/** 難度修正: applies to a variant whose difficulty is in `difficulties`. */
export interface Modifier {
  /** Decoded mask; ALL lists every difficulty, NONE none. */
  difficulties: Difficulty[];
  key: string;
  blackboard: BlackboardEntry[];
}

export interface Level {
  levelId: string;
  options: LevelOptions;
  /** 難度修正 in level-file order, for every difficulty. */
  modifiers: Modifier[];
  map: LevelMap;
  /** Indexed by `Action.routeIndex`; placeholder routes keep their slot. */
  routes: Route[];
  /** Routes of 條件出兵 spawns, indexed by their actions' `routeIndex`. */
  extraRoutes: Route[];
  waves: Wave[];
  /** 條件出兵, in level-file order. */
  branches: Branch[];
  /** Keyed by enemy id (`Action.key`). */
  enemies: Record<string, EnemyRef>;
  devices: Device[];
  /** 隱藏組來源 by 隱藏組 tag, in theme-table order; tags without a source are absent. */
  hiddenGroupSources: Record<string, HiddenGroupSource[]>;
  /** 資料缺口 of the whole level file, in the order the pipeline met them; one per kind and value. */
  dataGaps: DataGap[];
}

/** 資料缺口: something in the level file the site does not know yet, handled by a default. */
export type DataGap =
  | UnknownBlockerGap
  | UnknownEnumGap
  | UnclearEffectGap
  | UnknownModifierGap
  | HiddenGroupSourceMissingGap;

export type DataGapKind = DataGap["kind"];

/** A 資料缺口 about some of the level's devices: selecting one of them shows it. */
export type DeviceDataGap = Extract<DataGap, { devices: DeviceIndex[] }>;

/** 擋路未確認: a device key in neither blocker list, taken as not blocking. */
export interface UnknownBlockerGap {
  kind: "unknownBlocker";
  key: string;
  /** Every device of the level with this key. */
  devices: DeviceIndex[];
}

/**
 * The enum fields a 不認得的列舉值 can be in, by the pipeline's decoding names. 朝向 and 階段
 * are not among them: an unknown one only loses a device's 作用範圍.
 */
export type GapEnumField =
  | "actionType"
  | "checkpointType"
  | "passableMask"
  | "motionMode"
  | "enemyMotion"
  | "difficultyMask"
  | "buildableType"
  | "heightType"
  | "enemyLevelType";

/** 不認得的列舉值: a value of an enum field with no known name, kept as written. */
export interface UnknownEnumGap {
  kind: "unknownEnum";
  field: GapEnumField;
  value: number | string;
}

/**
 * 作用範圍不明: devices whose 作用範圍 may be missing from the map: their key's range id is not in
 * the range table, or their facing or 階段 has no known name.
 */
export interface UnclearEffectGap {
  kind: "unclearEffect";
  key: string;
  /**
   * The devices affected, in level order: every device of the key for a missing range id, only
   * those with the unknown facing or 階段 otherwise.
   */
  devices: DeviceIndex[];
}

/** 不認得的難度修正: a 難度修正 key not on the known list, not applied. */
export interface UnknownModifierGap {
  kind: "unknownModifier";
  /** The raw key, as the level file has it. */
  key: string;
}

/**
 * 隱藏組來源缺漏: a 集成戰略 item that opens or closes one of the level's 隱藏組, left out of
 * `Level.hiddenGroupSources` because the site does not know its kind.
 */
export interface HiddenGroupSourceMissingGap {
  kind: "hiddenGroupSourceMissing";
  item: string;
  /** TW name, else CN, else the item id. */
  name: string;
}

/** 隱藏組來源: a 集成戰略 item of the level's theme that opens or closes a 隱藏組. */
export interface HiddenGroupSource {
  /** Item id in the theme table, e.g. "rogue_4_relic_explore_5". */
  item: string;
  opens: boolean;
  /** TW name, else CN. */
  name: string;
  kind: HiddenGroupSourceKind;
}

/** A 隱藏組來源's item kind, as the theme table has it: 收藏品, 通寶, 密文板效果 or 機制. */
export type HiddenGroupSourceKind = "RELIC" | "COPPER_BUFF" | "TOTEM_EFFECT" | "FEATURE";

/** Difficulty a variant runs at; 難度修正 whose mask matches it apply. */
export type Difficulty = "NORMAL" | "FOUR_STAR" | "SIX_STAR" | "EASY";

/**
 * 關卡變體 kinds. Normal, challenge, six-star and easy share one level file; tough has its own.
 */
export type VariantId = "normal" | "challenge" | "sixStar" | "easy" | "tough" | "emergency";

export interface Variant {
  /** Used in URLs; unique within its stage. */
  id: VariantId;
  /** The stage-table entry this variant comes from. */
  sourceStageId: string;
  /** Site-relative path of the level JSON. */
  levelFile: string;
  difficulty: Difficulty;
}

/** One stage in the site's stage index. */
export interface StageEntry {
  /** Stage id used in URLs: the stage-table id of the base variant, e.g. "main_01-07". */
  id: string;
  /** Display code, e.g. "6-16". */
  code: string;
  name: string;
  /** Base variant first. */
  variants: Variant[];
  /** 集成戰略 nodes: their 內容拓展, by ascending number; absent when there are none. */
  expansions?: Expansion[];
}

/** One 內容拓展 of a 集成戰略 node: its own level file, for every variant of the node. */
export interface Expansion {
  number: number;
  /** Site-relative path of the level JSON. */
  levelFile: string;
}

/** A titled run of stages inside an area, e.g. one zone of an activity. */
export interface Section {
  /**
   * null when the area has a single section, and for 集成戰略 stages that belong to no zone
   * (bosses, events, ...).
   */
  name: string | null;
  stages: StageEntry[];
}

export type AreaKind = "MAINLINE" | "ACTIVITY" | "CAMPAIGN" | "ROGUELIKE";

/** 區域: a mainline chapter, an activity, a campaign region or a 集成戰略 theme. */
export interface Area {
  id: string;
  kind: AreaKind;
  /** Short label, e.g. "第六章"; null when the area has none. */
  code: string | null;
  name: string;
  sections: Section[];
}

/** 資料版本: one server's game data version and when the pipeline confirmed it was current. */
export interface DataVersion {
  /** `dataVersion` from `excel/gamedata_const.json`; null when the pipeline could not read it. */
  version: string | null;
  /** ISO 8601. */
  checkedAt: string;
}

/** 伺服器: 陸服 (`cn`) or 台服 (`tw`). */
export type Server = "cn" | "tw";

/** Each 伺服器's 資料版本. */
export type ServerVersions = Record<Server, DataVersion>;

/** Areas in display order: mainline chapters, activities newest first, campaign regions, themes. */
export interface StageIndex {
  areas: Area[];
  versions: ServerVersions;
}
