import {
  hiddenGroupSwitch,
  type HiddenGroupSource,
  type HiddenGroupSourceKind,
} from "../src/level/index.ts";
import { topicLevelIds, type RawRoguelikeTopic, type RawRoguelikeTopicTable } from "./raw.ts";

export interface HiddenGroupSourceCatalog {
  /** Level file name (no directory, lower case) -> the id of the theme whose stages use it. */
  themeOfLevel: Map<string, string>;
  /** Theme id -> 隱藏組 tag -> its sources, in theme-table order. */
  byTheme: Map<string, Map<string, HiddenGroupSource[]>>;
  /** Theme id -> 隱藏組 tag -> the items switching it that were left out, in theme-table order. */
  skippedByTheme: Map<string, Map<string, SkippedHiddenGroupSource[]>>;
}

/** An item that switches a 隱藏組 but was left out for its kind: TW name, else CN, else its id. */
export type SkippedHiddenGroupSource = Pick<HiddenGroupSource, "item" | "name">;

export const noHiddenGroupSources: HiddenGroupSourceCatalog = {
  themeOfLevel: new Map(),
  byTheme: new Map(),
  skippedByTheme: new Map(),
};

/** Theme tables name levels in mixed case ("Obt/Roguelike/RO4/level_rogue4_1-2"). */
const fileName = (levelId: string) => levelId.toLowerCase().replace(/^.*\//, "");

/** Called once per item that switches a 隱藏組 but has no kind the site knows; it is left out. */
export type UnknownHiddenGroupSourceKindHandler = (item: string, kind: string | null) => void;

export const warnUnknownHiddenGroupSourceKind: UnknownHiddenGroupSourceKindHandler = (item, kind) =>
  console.warn(`[資料管線] 隱藏組來源 ${item} 的種類 ${kind ?? "(無)"} 不在已知清單,略過`);

const hiddenGroupSourceKinds: readonly string[] = [
  "RELIC",
  "COPPER_BUFF",
  "TOTEM_EFFECT",
  "FEATURE",
] satisfies HiddenGroupSourceKind[];

const isHiddenGroupSourceKind = (kind: string): kind is HiddenGroupSourceKind =>
  hiddenGroupSourceKinds.includes(kind);

const add = <T>(byTag: Map<string, T[]>, tag: string, value: T) =>
  byTag.set(tag, [...(byTag.get(tag) ?? []), value]);

function themeSources(
  cn: RawRoguelikeTopic | undefined,
  tw: RawRoguelikeTopic | undefined,
  onUnknownKind: UnknownHiddenGroupSourceKindHandler,
): {
  byTag: Map<string, HiddenGroupSource[]>;
  skippedByTag: Map<string, SkippedHiddenGroupSource[]>;
} {
  const byTag = new Map<string, HiddenGroupSource[]>();
  const skippedByTag = new Map<string, SkippedHiddenGroupSource[]>();
  const ids = new Set([...Object.keys(cn?.relics ?? {}), ...Object.keys(tw?.relics ?? {})]);
  for (const item of ids) {
    const relic = cn?.relics[item] ?? tw!.relics[item]!;
    const info = tw?.items[item] ?? cn?.items[item];
    const known = info && isHiddenGroupSourceKind(info.type) ? info : null;
    let skipped = false;
    for (const buff of relic.buffs) {
      const switched = hiddenGroupSwitch(buff.key);
      if (!switched) continue;
      const tags = buff.blackboard
        .filter((b) => b.key === "key")
        .flatMap((b) => (b.valueStr ?? "").split("|"));
      if (!known) {
        if (!skipped) onUnknownKind(item, info?.type ?? null);
        skipped = true;
        for (const tag of tags) add(skippedByTag, tag, { item, name: info?.name ?? item });
        continue;
      }
      const { name, type: kind } = known;
      for (const tag of tags) add(byTag, tag, { item, opens: switched === "open", name, kind });
    }
  }
  return { byTag, skippedByTag };
}

export function buildHiddenGroupSourceCatalog(
  cn: RawRoguelikeTopicTable,
  tw: RawRoguelikeTopicTable,
  onUnknownKind: UnknownHiddenGroupSourceKindHandler = warnUnknownHiddenGroupSourceKind,
): HiddenGroupSourceCatalog {
  const themeOfLevel = new Map<string, string>();
  const byTheme = new Map<string, Map<string, HiddenGroupSource[]>>();
  const skippedByTheme = new Map<string, Map<string, SkippedHiddenGroupSource[]>>();
  for (const theme of new Set([...Object.keys(cn.details), ...Object.keys(tw.details)])) {
    const [cnTopic, twTopic] = [cn.details[theme], tw.details[theme]];
    const { byTag, skippedByTag } = themeSources(cnTopic, twTopic, onUnknownKind);
    byTheme.set(theme, byTag);
    skippedByTheme.set(theme, skippedByTag);
    for (const id of cnTopic ? topicLevelIds(cnTopic) : []) themeOfLevel.set(fileName(id), theme);
  }
  return { themeOfLevel, byTheme, skippedByTheme };
}

/** The sources of `tags` in the theme of the level `levelId` names; tags without one are absent. */
export function levelHiddenGroupSources(
  catalog: HiddenGroupSourceCatalog,
  levelId: string,
  tags: Iterable<string>,
): Record<string, HiddenGroupSource[]> {
  const theme = catalog.themeOfLevel.get(fileName(levelId));
  const sources = theme === undefined ? undefined : catalog.byTheme.get(theme);
  if (!sources) return {};
  return Object.fromEntries(
    [...tags].flatMap((tag) => {
      const found = sources.get(tag);
      return found ? [[tag, found]] : [];
    }),
  );
}

/**
 * The items left out of `levelHiddenGroupSources` for their kind that switch one of `tags`, in the
 * order of `tags` then the theme table; each item once.
 */
export function levelSkippedHiddenGroupSources(
  catalog: HiddenGroupSourceCatalog,
  levelId: string,
  tags: Iterable<string>,
): SkippedHiddenGroupSource[] {
  const theme = catalog.themeOfLevel.get(fileName(levelId));
  const skipped = theme === undefined ? undefined : catalog.skippedByTheme.get(theme);
  if (!skipped) return [];
  const byItem = new Map<string, SkippedHiddenGroupSource>();
  for (const tag of tags) {
    for (const source of skipped.get(tag) ?? [])
      if (!byItem.has(source.item)) byItem.set(source.item, source);
  }
  return [...byItem.values()];
}
