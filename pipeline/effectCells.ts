import { directions, type Cell, type Direction, type LevelMap } from "../src/level/index.ts";
import type {
  RawCharacter,
  RawCharacterTable,
  RawEnum,
  RawRangeTable,
  RawSkillTable,
  RawTalentCandidate,
  RawTokenInst,
} from "./raw.ts";

export interface EffectTables {
  characters: RawCharacterTable;
  skills: RawSkillTable;
  ranges: RawRangeTable;
}

export const noEffectTables: EffectTables = { characters: {}, skills: {}, ranges: {} };

export type UnknownRangeIdHandler = (rangeId: string, key: string) => void;

export const warnUnknownRangeId: UnknownRangeIdHandler = (rangeId, key) =>
  console.warn(`裝置 ${key} 的作用範圍 id ${rangeId} 不在範圍表,當作沒有作用範圍`);

export const phases = ["PHASE_0", "PHASE_1", "PHASE_2"] as const;

/** A 階段 as its index in `phases`; undefined for a 階段 with no known name. */
export type PhaseIndex = (phase: RawEnum) => number | undefined;

export interface EffectContext {
  tables: EffectTables;
  map: Pick<LevelMap, "width" | "height">;
  phaseIndex: PhaseIndex;
  onUnknownPhase: (phase: RawEnum) => void;
  onUnknownRangeId: UnknownRangeIdHandler;
}

function talentRangeIds(
  character: RawCharacter,
  token: RawTokenInst,
  phase: number,
  phaseIndex: PhaseIndex,
): (string | null)[] {
  const level = token.inst.level ?? 1;
  const unlocked = ({ unlockCondition: c }: RawTalentCandidate) => {
    const at = phaseIndex(c.phase);
    return at !== undefined && (at < phase || (at === phase && c.level <= level));
  };
  return (character.talents ?? []).map(
    (talent) => (talent.candidates ?? []).filter(unlocked).at(-1)?.rangeId ?? null,
  );
}

function rangeIdCandidates(
  tables: EffectTables,
  token: RawTokenInst,
  phaseIndex: PhaseIndex,
): (string | null)[] {
  const character = tables.characters[token.inst.characterKey];
  if (!character) return [];
  const phase = phaseIndex(token.inst.phase ?? "PHASE_0");
  if (phase === undefined) return [];
  const byPhase = character.phases ?? [];
  const phaseRange = byPhase[phase] ?? byPhase.at(-1);
  return [
    phaseRange?.rangeId ?? null,
    skillRangeId(tables.skills, character, token),
    ...talentRangeIds(character, token, phase, phaseIndex),
  ];
}

function skillRangeId(
  skills: RawSkillTable,
  character: RawCharacter,
  { skillIndex = 0, mainSkillLvl = 1 }: RawTokenInst,
): string | null {
  if (skillIndex === -1) return null;
  const skillId = character.skills?.[skillIndex]?.skillId;
  const levels = (skillId && skills[skillId]?.levels) || [];
  return (levels[mainSkillLvl - 1] ?? levels.at(-1))?.rangeId ?? null;
}

/**
 * The range id the device takes: the first candidate whose range reaches past its own cell, or
 * that the range table lacks.
 */
function chosenRangeId(
  tables: EffectTables,
  token: RawTokenInst,
  phaseIndex: PhaseIndex,
): string | null {
  const reaches = (id: string | null) => {
    if (id === null) return false;
    const range = tables.ranges[id];
    return !range || range.grids.some((g) => g.row !== 0 || g.col !== 0);
  };
  return rangeIdCandidates(tables, token, phaseIndex).find(reaches) ?? null;
}

interface Offset {
  row: number;
  col: number;
}

type KnownDirection = (typeof directions)[number];

const isKnownDirection = (direction: Direction): direction is KnownDirection =>
  (directions as readonly string[]).includes(direction);

function rotate({ row, col }: Offset, direction: KnownDirection): Offset {
  switch (direction) {
    case "RIGHT":
      return { row, col };
    case "UP":
      return { row: col, col: -row };
    case "DOWN":
      return { row: -col, col: row };
    case "LEFT":
      return { row: -row, col: -col };
  }
}

export interface DeviceEffect {
  cells: Cell[];
  /** A 朝向 or 階段 with no known name hides or changes the range the device would take. */
  unclear: boolean;
}

export function deviceEffect(
  context: EffectContext,
  token: RawTokenInst,
  direction: Direction,
): DeviceEffect {
  const { tables, map, phaseIndex } = context;
  const guesses = phases.map((_, guess) =>
    chosenRangeId(tables, token, (phase) => phaseIndex(phase) ?? guess),
  );
  if (!isKnownDirection(direction)) {
    const ids = [chosenRangeId(tables, token, phaseIndex), ...guesses];
    return { cells: [], unclear: ids.some((id) => id !== null) };
  }
  const reportedPhaseIndex: PhaseIndex = (phase) => {
    const index = phaseIndex(phase);
    if (index === undefined) context.onUnknownPhase(phase);
    return index;
  };
  const id = chosenRangeId(tables, token, reportedPhaseIndex);
  const range = id === null ? undefined : tables.ranges[id];
  if (id !== null && !range) context.onUnknownRangeId(id, token.inst.characterKey);
  const cells = (range?.grids ?? [])
    .map((offset) => rotate(offset, direction))
    .map((d) => ({ row: token.position.row + d.row, col: token.position.col + d.col }))
    .filter(({ row, col }) => row >= 0 && row < map.height && col >= 0 && col < map.width);
  return { cells, unclear: guesses.some((guess) => guess !== id) };
}
