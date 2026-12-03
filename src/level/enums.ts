// Names the level model uses for action and checkpoint types: every value in the CN level files
// (2,713 files, ticket 14). The pipeline writes any other value as `UNKNOWN_<value>` and warns.

export const actionTypes = [
  "SPAWN",
  "PREVIEW_CURSOR",
  "STORY",
  "PLAY_BGM",
  "DISPLAY_ENEMY_INFO",
  "ACTIVATE_PREDEFINED",
  "TRIGGER_PREDEFINED",
  "WITHDRAW_PREDEFINED",
  "PLAY_OPERA",
  "DIALOG",
  "BATTLE_EVENTS",
  "EMPTY",
] as const;

export const checkpointTypes = [
  "MOVE",
  "PATROL_MOVE",
  "MAP_OFFSET_MOVE",
  "WAIT_FOR_SECONDS",
  "WAIT_CURRENT_FRAGMENT_TIME",
  "WAIT_CURRENT_WAVE_TIME",
  "WAIT_BOSSRUSH_WAVE",
  "DISAPPEAR",
  "APPEAR_AT_POS",
] as const;

export const directions = ["UP", "RIGHT", "DOWN", "LEFT"] as const;

/** A value with no known name: a number of the older numeric files, or a new name. */
export type UnknownEnum = `UNKNOWN_${string}`;

/** The raw enum fields the pipeline decodes, by its names for them. */
export type NumericEnumField =
  | "heightType"
  | "passableMask"
  | "buildableType"
  | "motionMode"
  | "checkpointType"
  | "actionType"
  | "enemyLevelType"
  | "enemyMotion"
  | "direction"
  | "phase"
  | "difficultyMask";

/**
 * 朝向 and 階段 only shape a device's 作用範圍: an unknown one is that device's 作用範圍不明, not a
 * 不認得的列舉值.
 */
const effectEnumFields = ["direction", "phase"] as const satisfies readonly NumericEnumField[];

/** The fields whose unknown values are 不認得的列舉值. */
export type GapEnumField = Exclude<NumericEnumField, (typeof effectEnumFields)[number]>;

export const isGapEnumField = (field: NumericEnumField): field is GapEnumField =>
  !(effectEnumFields as readonly NumericEnumField[]).includes(field);

export type ActionType = (typeof actionTypes)[number] | UnknownEnum;
export type CheckpointType = (typeof checkpointTypes)[number] | UnknownEnum;
export type Direction = (typeof directions)[number] | UnknownEnum;
