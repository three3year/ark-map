import { describe, expect, it } from "vitest";
import { fixtureNameTable, loadFixtureLevel } from "../../test-fixtures/load.ts";
import { markedSwitches, spawnPlan } from "../timeline/index.ts";
import {
  variantModifiers,
  type Action,
  type DataGap,
  type DeviceIndex,
  type GapEnumField,
  type Difficulty,
  type Level,
  type Modifier,
} from "../level/index.ts";
import {
  attackRadius,
  branchLabel,
  candidateLabel,
  conditionalText,
  dataGapTooltip,
  deviceDataGapLines,
  hiddenGroupText,
  levelNumbers,
  modifierLines,
  enemyAttributes,
  type EnemyAttribute,
  type ModifierLine,
} from "./panelContent.ts";

describe("隨機出兵組 candidates: 公害 (ro4_n_1_2)", () => {
  const level = loadFixtureLevel("level_rogue4_1-2");
  const plan = spawnPlan(level, "NORMAL");
  const labels = (key: string) =>
    plan.groups.random
      .find((g) => g.key === key)!
      .candidates.map((c) => candidateLabel(level, fixtureNameTable(), c));

  it("names a device candidate by its device, and the empty one 不出兵", () => {
    expect(labels("t1")).toEqual(["不出兵", "裝置 寶箱", "裝置 停滯巧械", "裝置 垂死羽獸"]);
  });

  it("names an enemy candidate by enemy × count", () => {
    expect(labels("d1")).toEqual([
      "不出兵",
      "圓仔 × 1",
      "流淚小子 × 1",
      "鴨爵 × 1",
      "高普尼克 × 1",
    ]);
  });
});

describe("隱藏組", () => {
  it("17-04's raid: on by default in 六星 only", () => {
    const level = loadFixtureLevel("level_main_17-04");
    const variants = [
      { id: "normal", difficulty: "NORMAL" },
      { id: "sixStar", difficulty: "SIX_STAR" },
    ] as const;
    const text = hiddenGroupText(level, fixtureNameTable(), "raid", variants);
    expect(text.note).toBe("六星時開");
    expect(text.badge).toBe("隱藏組・六星時開");
  });

  it("is named by what all its actions put on the field; its tag is the hint", () => {
    const level = loadFixtureLevel("level_main_17-04");
    const text = hiddenGroupText(level, fixtureNameTable(), "raid", []);
    expect(text.content).toBe("實驗樣本A-000 × 1、破石草 × 1");
    expect(text.hint).toBe("raid");
  });

  it("公害's calamity is named by the device it activates", () => {
    const level = loadFixtureLevel("level_rogue4_1-2");
    expect(hiddenGroupText(level, fixtureNameTable(), "calamity", []).content).toBe(
      "裝置 年代之刺",
    );
  });

  it("a file shown by one variant only: no 變體說明, since 預設開 already says it", () => {
    const level = loadFixtureLevel("level_main_17-04");
    const text = hiddenGroupText(level, fixtureNameTable(), "raid", [
      { id: "sixStar", difficulty: "SIX_STAR" },
    ]);
    expect(text.note).toBeNull();
    expect(text.badge).toBe("隱藏組");
  });

  it("公害's calamity: no variant switches it on, so no 說明 and a bare badge", () => {
    const level = loadFixtureLevel("level_rogue4_1-2");
    const text = hiddenGroupText(level, fixtureNameTable(), "calamity", [
      { id: "normal", difficulty: "NORMAL" },
      { id: "emergency", difficulty: "FOUR_STAR" },
    ]);
    expect(text.note).toBeNull();
    expect(text.badge).toBe("隱藏組");
  });

  it("公害's cargo: opened by the 收藏品 牧馱人的搖鈴, which also names its badge", () => {
    const level = loadFixtureLevel("level_rogue4_1-2");
    const text = hiddenGroupText(level, fixtureNameTable(), "cargo", []);
    expect(text.note).toBe("由收藏品「牧馱人的搖鈴」開啟");
    expect(text.badge).toBe("隱藏組・牧馱人的搖鈴");
  });

  it("level_rogue2_1-1's allydonq: one 收藏品 opens it and another closes it", () => {
    const level = loadFixtureLevel("level_rogue2_1-1");
    const text = hiddenGroupText(level, fixtureNameTable(), "allydonq", []);
    expect(text.note).toBe("由收藏品「海潮的氣息」開啟、收藏品「退行的羅辛南特」關閉");
    expect(text.badge).toBe("隱藏組・海潮的氣息");
  });

  it("level_rogue5_2-1_dlc1's copper_r: two 通寶 named 花-鴨爵金幣 read as one", () => {
    const level = loadFixtureLevel("level_rogue5_2-1_dlc1");
    expect(level.hiddenGroupSources["copper_r"]).toHaveLength(2);
    const text = hiddenGroupText(level, fixtureNameTable(), "copper_r", []);
    expect(text.note).toBe("由通寶「花-鴨爵金幣」開啟");
    expect(text.badge).toBe("隱藏組・花-鴨爵金幣");
  });

  it("level_rogue5_2-1_dlc1's copper_d: its closing source, then its 變體說明, which names the badge", () => {
    const level = loadFixtureLevel("level_rogue5_2-1_dlc1");
    const text = hiddenGroupText(level, fixtureNameTable(), "copper_d", [
      { id: "normal", difficulty: "NORMAL" },
      { id: "emergency", difficulty: "FOUR_STAR" },
    ]);
    expect(text.note).toBe("由通寶「花-鴨爵金幣」關閉,各變體都開");
    expect(text.badge).toBe("隱藏組・各變體都開");
  });

  it("level_rogue2_1-1's allydonq activates an alias-less device, named by its kind", () => {
    const level = loadFixtureLevel("level_rogue2_1-1");
    expect(hiddenGroupText(level, fixtureNameTable(), "allydonq", []).content).toBe(
      "裝置 獵潮的騎士",
    );
  });
});

describe("條件出兵", () => {
  const branch = (name: string, key: string) => {
    const level = loadFixtureLevel(name);
    return conditionalText(
      level,
      level.branches.find((b) => b.key === key)!,
    );
  };

  it("level_rogue2_1-1's trap_068_badbox#1, a device's alias, reads as that device", () => {
    expect(branch("level_rogue2_1-1", "trap_068_badbox#1")).toEqual({
      device: "裝置 箱形恐魚",
      hint: "trap_068_badbox#1",
      source: "條件出兵 裝置 箱形恐魚",
    });
  });

  it("公害's mbx1, not a device's alias, shows no key, only the hint has it", () => {
    expect(branch("level_rogue4_1-2", "mbx1")).toEqual({
      device: null,
      hint: "mbx1",
      source: "條件出兵",
    });
  });
});

describe("純機關: 5-10", () => {
  const level = loadFixtureLevel("level_main_05-10");

  it("names ten ballistae once", () => {
    const branch = level.branches.find((b) => b.key === "faust_ballis")!;
    expect(branchLabel(level, fixtureNameTable(), branch)).toBe("裝置 弩炮");
  });
});

describe("a device action whose alias the level lacks", () => {
  const label = (key: string) => {
    const action: Action = {
      actionType: "ACTIVATE_PREDEFINED",
      key,
      count: 1,
      preDelay: 0,
      interval: 1,
      routeIndex: 0,
      hiddenGroup: null,
      randomSpawnGroupKey: null,
      randomSpawnGroupPackKey: null,
      weight: 0,
      harmless: false,
    };
    const branch = {
      key: "made_up",
      phases: [{ preDelay: 0, actions: [action] }],
      deviceOnly: true,
    };
    return branchLabel(loadFixtureLevel("level_main_04-04"), fixtureNameTable(), branch);
  };

  it("reads as the 名稱表's name for its kind", () => {
    expect(label("trap_050_blizzard#9")).toBe("裝置 暴風雪");
  });

  it("reads as the alias as is when the 名稱表 lacks its kind", () => {
    expect(label("trap_made_up#1")).toBe("裝置 trap_made_up#1");
  });
});

describe("敵人屬性", () => {
  const challengeAttributes = (name: string, enemyId: string) => {
    const level = loadFixtureLevel(name);
    const modifiers = variantModifiers(level.modifiers, "FOUR_STAR");
    return enemyAttributes(level.enemies[enemyId]!, modifiers);
  };
  const attribute = (attributes: EnemyAttribute[], label: string) =>
    attributes.find((a) => a.label === label)!;

  it("act10mini 4 突襲: ×1.1 for all and ×2 for one enemy multiply to its HP ×2.2", () => {
    const leader = attribute(
      challengeAttributes("level_act10mini_04", "enemy_1045_hammer_2"),
      "生命值",
    );
    expect(leader).toMatchObject({
      text: "44000",
      modified: true,
      tooltip: "關卡基礎: 20000, 調整: ×2.2",
    });
    const member = attribute(
      challengeAttributes("level_act10mini_04", "enemy_1045_hammer"),
      "生命值",
    );
    expect(member).toMatchObject({
      text: "11000",
      modified: true,
      tooltip: "關卡基礎: 10000, 調整: ×1.1",
    });
  });

  it("4-4 突襲: the soldier's 9 屬性 in order, no 攻速; 移速 ×2 is modified, 攻擊 ×1 is not", () => {
    const attributes = challengeAttributes("level_main_04-04", "enemy_1002_nsabr");
    expect(attributes.map((a) => [a.label, a.text])).toEqual([
      ["生命值", "2200"],
      ["攻擊", "200"],
      ["防禦", "100"],
      ["法術抗性", "0"],
      ["攻擊間隔", "2秒"],
      ["攻擊範圍", "0"],
      ["移速", "2.2"],
      ["重量", "1"],
      ["扣除生命", "1"],
    ]);
    expect(attribute(attributes, "移速")).toMatchObject({
      overwritten: false,
      modified: true,
      tooltip: "關卡基礎: 1.1, 調整: ×2",
    });
    expect(attribute(attributes, "攻擊")).toMatchObject({
      overwritten: false,
      modified: false,
      tooltip: null,
    });
  });

  it("4-4 突襲: the level overwrites the soldier's 生命值 from 1650 to 2200; overwritten, not modified", () => {
    const attributes = challengeAttributes("level_main_04-04", "enemy_1002_nsabr");
    expect(attribute(attributes, "生命值")).toMatchObject({
      text: "2200",
      overwritten: true,
      modified: false,
      tooltip: "原始數值: 1650, 關卡基礎: 2200",
    });
  });

  it("an overwritten and modified 屬性's tooltip reads all three: 原始數值, 關卡基礎, 調整", () => {
    const soldier = loadFixtureLevel("level_main_04-04").enemies["enemy_1002_nsabr"]!;
    const tougher = {
      key: "enemy_attribute_mul",
      difficulties: [],
      blackboard: [{ key: "max_hp", value: 1.1, valueStr: null }],
    };
    expect(attribute(enemyAttributes(soldier, [tougher]), "生命值")).toMatchObject({
      text: "2420",
      overwritten: true,
      modified: true,
      tooltip: "原始數值: 1650, 關卡基礎: 2200, 調整: ×1.1",
    });
  });

  it("act13mini 6 突襲: the enemy the level takes not from the database is never overwritten, its tooltip has no 原始數值", () => {
    const attributes = challengeAttributes("level_act13mini_06", "enemy_1123_spsbr_2_a");
    expect(attributes.filter((a) => a.overwritten)).toEqual([]);
    expect(attribute(attributes, "生命值")).toMatchObject({
      text: "9600",
      modified: true,
      tooltip: "關卡基礎: 4000, 調整: ×2.4",
    });
  });

  it("act11mini 4 突襲: 攻速 ×1.5 shortens 攻擊間隔 from 3 to 2 秒, modified through 攻速", () => {
    const flasrt = challengeAttributes("level_act11mini_04", "enemy_1182_flasrt_3");
    expect(attribute(flasrt, "攻擊間隔")).toMatchObject({
      text: "2秒",
      modified: true,
      tooltip: "關卡基礎: 3秒, 調整: 攻速 ×1.5",
    });
  });

  it("act17mini 3: the sgbow, whose 攻速 the database leaves undefined, attacks every 2.8 秒", () => {
    const level = loadFixtureLevel("level_act17mini_03");
    const sgbow = enemyAttributes(level.enemies["enemy_1278_sgbow"]!, []);
    expect(attribute(sgbow, "攻擊間隔")).toMatchObject({ text: "2.8秒", modified: false });
  });

  it("act27side SP-3: the level slows the fyshp's 攻擊間隔 from 3.5 to 10 秒, overwritten", () => {
    const level = loadFixtureLevel("level_act27side_sp03");
    const fyshp = enemyAttributes(level.enemies["enemy_1347_fyshp"]!, []);
    expect(attribute(fyshp, "攻擊間隔")).toMatchObject({
      text: "10秒",
      overwritten: true,
      modified: false,
      tooltip: "原始數值: 3.5秒, 關卡基礎: 10秒",
    });
  });

  it("rogue6 b-7: the level's 攻速 200 halves the sgass's 攻擊間隔 from 2 to 1 秒, overwritten", () => {
    const level = loadFixtureLevel("level_rogue6_b-7");
    const sgass = enemyAttributes(level.enemies["enemy_10017_sgass_2"]!, []);
    expect(attribute(sgass, "攻擊間隔")).toMatchObject({
      text: "1秒",
      overwritten: true,
      tooltip: "原始數值: 2秒, 關卡基礎: 1秒",
    });
  });

  it("a 原始數值 攻速 of 0 the level overwrites to 100 reads 原始數值: -", () => {
    const soldier = loadFixtureLevel("level_main_04-04").enemies["enemy_1002_nsabr"]!;
    const starts = { ...soldier, original: { ...soldier.original!, attackSpeed: 0 } };
    expect(attribute(enemyAttributes(starts, []), "攻擊間隔")).toMatchObject({
      text: "2秒",
      overwritten: true,
      tooltip: "原始數值: -, 關卡基礎: 2秒",
    });
  });

  it("攻速 +30 makes the 4-4 soldier's 攻擊間隔 1.54 秒; −150 leaves it no attack, '-'", () => {
    const soldier = loadFixtureLevel("level_main_04-04").enemies["enemy_1002_nsabr"]!;
    const faster = (value: number) => ({
      key: "enemy_attribute_add",
      difficulties: [],
      blackboard: [{ key: "attack_speed", value, valueStr: null }],
    });
    expect(attribute(enemyAttributes(soldier, [faster(30)]), "攻擊間隔")).toMatchObject({
      text: "1.54秒",
      modified: true,
      tooltip: "關卡基礎: 2秒, 調整: 攻速 +30",
    });
    expect(attribute(enemyAttributes(soldier, [faster(-150)]), "攻擊間隔")).toMatchObject({
      text: "-",
      modified: true,
      tooltip: "關卡基礎: 2秒, 調整: 攻速 -150",
    });
  });

  it("攻速 ×1.5 and +30 together read 攻速 ×1.5 +30", () => {
    const soldier = loadFixtureLevel("level_main_04-04").enemies["enemy_1002_nsabr"]!;
    const both = ["enemy_attribute_mul", "enemy_attribute_add"].map((key, i) => ({
      key,
      difficulties: [],
      blackboard: [{ key: "attack_speed", value: [1.5, 30][i]!, valueStr: null }],
    }));
    expect(attribute(enemyAttributes(soldier, both), "攻擊間隔").tooltip).toBe(
      "關卡基礎: 2秒, 調整: 攻速 ×1.5 +30",
    );
  });

  it("act20side EX-1 突襲: the enemy the multiplier excludes keeps its base", () => {
    const car = challengeAttributes("level_act20side_ex01", "enemy_1265_durcar");
    expect(attribute(car, "生命值")).toMatchObject({ text: "100", modified: false });
    const member = challengeAttributes("level_act20side_ex01", "enemy_1258_durman_2");
    expect(attribute(member, "生命值")).toMatchObject({ text: "4320", modified: true });
  });

  it("act16mini 3 突襲: 攻擊 ×1.2, rounded, then +300 for the one enemy the addition names", () => {
    const scorpion = challengeAttributes("level_act16mini_03", "enemy_1100_scorpn");
    expect(attribute(scorpion, "攻擊")).toMatchObject({
      text: "756",
      tooltip: "關卡基礎: 380, 調整: ×1.2 +300",
    });
    const warrior = challengeAttributes("level_act16mini_03", "enemy_1093_ccsbr");
    expect(attribute(warrior, "攻擊")).toMatchObject({
      text: "348",
      tooltip: "關卡基礎: 290, 調整: ×1.2",
    });
  });

  it("act50side EX-1 突襲: hp_max counts as 生命值", () => {
    const boss = challengeAttributes("level_act50side_ex01", "enemy_10132_pyceat_2");
    expect(attribute(boss, "生命值")).toMatchObject({
      text: "26100",
      tooltip: "關卡基礎: 14500, 調整: ×1.8",
    });
  });

  it("重量 additions: act25side 10's −5 for all, 2-8 突襲's ebuff_weight +2", () => {
    const level = loadFixtureLevel("level_act25side_10");
    const dog = enemyAttributes(
      level.enemies["enemy_1325_cbgpro"]!,
      variantModifiers(level.modifiers, "NORMAL"),
    );
    expect(attribute(dog, "重量")).toMatchObject({ text: "-4", tooltip: "關卡基礎: 1, 調整: -5" });
    const soldier = challengeAttributes("level_main_02-08", "enemy_1002_nsabr");
    expect(attribute(soldier, "重量")).toMatchObject({
      text: "3",
      tooltip: "關卡基礎: 1, 調整: +2",
    });
  });

  it("rounds the two-decimal 屬性 and drops trailing zeros", () => {
    const level = loadFixtureLevel("level_main_04-04");
    const soldier = level.enemies["enemy_1002_nsabr"]!;
    const slow = {
      key: "enemy_attribute_mul",
      difficulties: [],
      blackboard: [{ key: "move_speed", value: 1.234, valueStr: null }],
    };
    expect(attribute(enemyAttributes(soldier, [slow]), "移速").text).toBe("1.36");
  });

  it("a 關卡基礎 that only differs from the shown value or the 原始數值 before rounding is neither modified nor overwritten", () => {
    const level = loadFixtureLevel("level_main_04-04");
    const enemy = level.enemies["enemy_1002_nsabr"]!;
    const soldier = {
      ...enemy,
      moveSpeed: 1.234,
      original: { ...enemy.original!, moveSpeed: 1.231 },
    };
    expect(attribute(enemyAttributes(soldier, []), "移速")).toMatchObject({
      text: "1.23",
      overwritten: false,
      modified: false,
      tooltip: null,
    });
  });
});

describe("難度修正 lines", () => {
  const lines = (level: Level, modifiers: Modifier[]) =>
    modifierLines(level, modifiers, {
      names: fixtureNameTable(),
      plan: spawnPlan(level, "FOUR_STAR"),
    });
  const challenge = (name: string) => {
    const level = loadFixtureLevel(name);
    return lines(level, variantModifiers(level.modifiers, "FOUR_STAR"));
  };
  /** A line's parameters; undefined for a "名稱 值" line or no line. */
  const paramsOf = (line: ModifierLine | undefined) =>
    line && "params" in line ? line.params : undefined;
  const challengeParams = (name: string, key: string) =>
    paramsOf(challenge(name).find((line) => line.key === key));

  it("4-4 突襲: a lone value reads after the name; ×1 is dropped; move speed has its hint", () => {
    expect(challenge("level_main_04-04")).toEqual([
      {
        key: "gbuff_lifepoint",
        name: "關卡生命值",
        hint: "gbuff_lifepoint",
        value: "1",
        hiddenGroups: [],
      },
      {
        key: "ebuff_attribute",
        name: "敵人屬性倍率",
        hint: "ebuff_attribute",
        hiddenGroups: [],
        params: [{ label: "移速", value: "×2", hint: "已套用到地圖上的移動" }],
      },
    ]);
  });

  it("5-7 突襲: a modifier whose every parameter is ×1 has no line, nor one without parameters", () => {
    expect(challenge("level_main_05-07").map((line) => line.key)).not.toContain("ebuff_attribute");
    expect(challenge("level_main_05-07").map((line) => line.key)).not.toContain("cbuff_excluded");
  });

  it("act15side_ex04 突襲: a modifier left with only 指定敵人 has no line", () => {
    expect(challenge("level_act15side_ex04").map((line) => line.name)).toEqual([
      "關卡生命值",
      "干員屬性倍率",
    ]);
  });

  it("drops an addition of 0", () => {
    const add = {
      key: "enemy_attribute_add",
      difficulties: [],
      blackboard: [
        { key: "atk", value: 0, valueStr: null },
        { key: "def", value: 50, valueStr: null },
      ],
    };
    expect(paramsOf(lines(loadFixtureLevel("level_main_04-04"), [add])[0])).toEqual([
      { label: "防禦", value: "50", hint: null },
    ]);
  });

  it("2-7 突襲: ebuff_attack_radius multiplies, as on the selection card, so its value reads ×2", () => {
    expect(challengeParams("level_main_02-07", "ebuff_attack_radius")).toEqual([
      { label: "範圍倍率", value: "×2", hint: null },
    ]);
  });

  it("drops an ebuff_attack_radius of ×1 and an ebuff_weight of 0, so neither has a line", () => {
    const radius = {
      key: "ebuff_attack_radius",
      difficulties: [],
      blackboard: [{ key: "range_scale", value: 1, valueStr: null }],
    };
    const weight = {
      key: "ebuff_weight",
      difficulties: [],
      blackboard: [{ key: "value", value: 0, valueStr: null }],
    };
    expect(lines(loadFixtureLevel("level_main_04-04"), [radius, weight])).toEqual([]);
  });

  it("5-10 突襲: 指定敵人 reads as the enemy's name", () => {
    const params = challenge("level_main_05-10").flatMap((line) => paramsOf(line) ?? []);
    expect(params).toContainEqual({ label: "指定敵人", value: "梅菲斯特", hint: null });
  });

  it("act46side_ex01 突襲: preset devices read by name and state, the same ones merged", () => {
    expect(challengeParams("level_act46side_ex01", "level_predefines_enable")).toEqual([
      { label: "伊斯貝塔高台", value: "× 9 開", hint: null },
    ]);
  });

  it("act46side_ex01: an 環境機制's target shows only in the name's hint", () => {
    const env = challenge("level_act46side_ex01").find((line) => line.key === "env_system_new")!;
    expect(env.hint).toBe("env_system_new · env_037_act46side");
    expect(paramsOf(env)!.map((p) => p.label)).not.toContain("對象");
    expect(paramsOf(env)!.map((p) => p.value)).not.toContain("env_037_act46side");
  });

  it("act46side_ex01: common parameters read in Chinese, an event's own ones as their key", () => {
    const params = challengeParams("level_act46side_ex01", "env_system_new");
    expect(params).toContainEqual({ label: "暈眩時間", value: "10", hint: null });
    expect(params).toContainEqual({ label: "enemy_avalanche_damage", value: "5000", hint: null });
  });

  it("act49side_01: internal markers do not show", () => {
    const labels = challengeParams("level_act49side_01", "env_system_new")!.map((p) => p.label);
    expect(labels).not.toContain("ui_plugin_name");
    expect(labels).toContain("print_sp");
  });

  it("act50side_ex03: an 環境機制 left with only internal markers has no line", () => {
    expect(challenge("level_act50side_ex03").map((line) => line.key)).not.toContain(
      "env_system_new",
    );
  });

  it("rogue3_4-2 突襲: a 隱藏組 it opens is its 開關標記, numbered as in the 開關面板", () => {
    const level = loadFixtureLevel("level_rogue3_4-2");
    const panel = markedSwitches(level, spawnPlan(level, "FOUR_STAR")).hidden;
    const raid = panel.find(({ group }) => group.name === "raid")!.number;
    const line = challenge("level_rogue3_4-2").find((l) => l.key === "level_hidden_group_enable")!;
    expect(line.hiddenGroups).toEqual([{ name: "raid", number: raid }]);
    expect(paramsOf(line)).toEqual([]);
  });

  it("act50side_ex03 突襲: a 隱藏組 with no action in the level shows nothing, so no line", () => {
    expect(challenge("level_act50side_ex03").map((line) => line.key)).toEqual([
      "global_lifepoint",
      "enemy_attribute_mul",
    ]);
  });

  it("act10mini_02 突襲: forbidden cells read as 格 (row,col) in the file's order", () => {
    expect(challengeParams("level_act10mini_02", "global_forbid_location")).toEqual([
      { label: "格", value: "(5,4)、(5,5)、(5,6)、(3,5)、(3,6)、(3,7)、(3,3)", hint: null },
    ]);
  });

  it("act18mini_02: a tile parameter reads 地形 and each tile's name in the 地形表, repeats kept", () => {
    const level = loadFixtureLevel("level_act18mini_02");
    const params = paramsOf(
      lines(level, variantModifiers(level.modifiers, "NORMAL")).find(
        (line) => line.key === "map_tile_blackb_assign",
      ),
    )!;
    // tile_reed|tile_reedf|tile_reedw: three tiles the 地形表 all names 蘆葦叢.
    expect(params[0]).toEqual({ label: "地形", value: "蘆葦叢、蘆葦叢、蘆葦叢", hint: null });
  });

  it("names a 地形 the 地形表 lacks by its key", () => {
    const tiles = {
      key: "map_tile_blackb_add",
      difficulties: [],
      blackboard: [{ key: "tile", value: 0, valueStr: "tile_reed|tile_made_up" }],
    };
    expect(paramsOf(lines(loadFixtureLevel("level_main_04-04"), [tiles])[0])).toEqual([
      { label: "地形", value: "蘆葦叢、tile_made_up", hint: null },
    ]);
  });

  it("act49side_01: an enemy id in a text value reads as the enemy's name", () => {
    const level = loadFixtureLevel("level_act49side_01");
    const params = paramsOf(
      lines(level, variantModifiers(level.modifiers, "NORMAL")).find(
        (line) => line.key === "env_system_new",
      ),
    )!;
    expect(params).toContainEqual({
      label: "camp_tile_summon_enemy_id",
      value: "操戈",
      hint: null,
    });
  });

  it("names enemies of other levels from the 名稱表, device kinds as devices, the rest as is", () => {
    const env = {
      key: "env_gbuff_new",
      difficulties: [],
      blackboard: [{ key: "spawn", value: 0, valueStr: "enemy_10164_tjgxb|trap_264_xdplat|x_y" }],
    };
    expect(paramsOf(lines(loadFixtureLevel("level_main_04-04"), [env])[0])).toEqual([
      { label: "spawn", value: "操戈、伊斯貝塔高台、x_y", hint: null },
    ]);
  });

  it("names a preset device of another level by its kind, an unknown one by its alias", () => {
    const presets = {
      key: "level_predefines_enable",
      difficulties: [],
      blackboard: [
        { key: "trap_264_xdplat#20", value: 0, valueStr: null },
        { key: "trap_made_up#1", value: 1, valueStr: null },
      ],
    };
    expect(paramsOf(lines(loadFixtureLevel("level_main_04-04"), [presets])[0])).toEqual([
      { label: "伊斯貝塔高台", value: "關", hint: null },
      { label: "trap_made_up#1", value: "開", hint: null },
    ]);
  });

  it("a *_scale parameter named 倍率 gets no ×, and at 1 still shows", () => {
    const env = {
      key: "env_gbuff_new",
      difficulties: [],
      blackboard: [{ key: "damage_scale", value: 1, valueStr: null }],
    };
    expect(paramsOf(lines(loadFixtureLevel("level_main_04-04"), [env])[0])).toEqual([
      { label: "傷害倍率", value: "1", hint: null },
    ]);
  });

  it("names a key it does not know 未知修正", () => {
    const unknown = {
      key: "made_up_modifier",
      difficulties: [],
      blackboard: [{ key: "value", value: 2, valueStr: null }],
    };
    expect(lines(loadFixtureLevel("level_main_04-04"), [unknown])[0]?.name).toBe("未知修正");
  });
});

describe("關卡資訊's numbers", () => {
  it("4-4: the four numbers on one line", () => {
    expect(levelNumbers(loadFixtureLevel("level_main_04-04").options)).toBe(
      "可部署人數 9 · 生命值 3 · 初始費用 10 · 費用上限 99",
    );
  });
});

describe("攻擊範圍", () => {
  const radius = (name: string, enemyId: string, difficulty: Difficulty = "NORMAL") => {
    const level = loadFixtureLevel(name);
    return attackRadius(level.enemies[enemyId]!, variantModifiers(level.modifiers, difficulty));
  };

  it("4-4: the RANGED crossbowman's is drawn; the MELEE soldier's is not", () => {
    expect(radius("level_main_04-04", "enemy_1012_dcross")).toBe(2.2);
    expect(radius("level_main_04-04", "enemy_1002_nsabr")).toBeNull();
  });

  it("2-7 突襲: ebuff_attack_radius ×2 doubles the crossbowman's, as on the selection card", () => {
    expect(radius("level_main_02-07", "enemy_1003_ncbow")).toBe(1.9);
    expect(radius("level_main_02-07", "enemy_1003_ncbow", "FOUR_STAR")).toBe(3.8);
    const level = loadFixtureLevel("level_main_02-07");
    const card = enemyAttributes(
      level.enemies["enemy_1003_ncbow"]!,
      variantModifiers(level.modifiers, "FOUR_STAR"),
    );
    expect(card.find((a) => a.label === "攻擊範圍")!.value).toBe(3.8);
  });

  it("2-10: the ALL 碎骨 (enemy_1500_skulsr) has its 攻擊範圍 drawn", () => {
    expect(radius("level_main_02-10", "enemy_1500_skulsr")).toBe(2.6);
  });

  it("a RANGED enemy with 攻擊範圍 0 or −1 has none drawn", () => {
    const crossbow = loadFixtureLevel("level_main_04-04").enemies["enemy_1012_dcross"]!;
    expect(attackRadius({ ...crossbow, rangeRadius: 0 }, [])).toBeNull();
    expect(attackRadius({ ...crossbow, rangeRadius: -1 }, [])).toBeNull();
  });
});

describe("資料缺口", () => {
  /** WR-EX-6 with its three 障礙物 (trap_001_crate) as if in neither blocker list. */
  const unknownCrates = (): Level => ({
    ...loadFixtureLevel("level_act16d5_ex06"),
    dataGaps: [
      { kind: "unknownBlocker", key: "trap_001_crate", devices: [0, 1, 2] as DeviceIndex[] },
    ],
  });

  it("擋路未確認 only: the opening line, then 可能影響敵人位置 with one line, no 只影響顯示", () => {
    expect(dataGapTooltip(unknownCrates())).toEqual({
      intro: "資料缺口:本站還不認得的資料,先用預設處理,相關結果可能不準。",
      groups: [{ title: "可能影響敵人位置", items: ["是否擋路未確認:障礙物(當作不擋路)"] }],
    });
  });

  it("不認得的列舉值: the action, checkpoint and terrain fields have their own lines; buildable, height and enemy level types only affect display", () => {
    const enumGap = (field: GapEnumField, value: number | string): DataGap => ({
      kind: "unknownEnum",
      field,
      value,
    });
    const level = unknownCrates();
    level.dataGaps = [
      enumGap("heightType", 5),
      enumGap("actionType", "SUMMON"),
      ...level.dataGaps,
      enumGap("checkpointType", 7),
      enumGap("passableMask", 9),
      enumGap("buildableType", 9),
      enumGap("enemyMotion", 7),
      enumGap("enemyLevelType", 2),
      enumGap("difficultyMask", 4),
    ];
    expect(dataGapTooltip(level)?.groups).toEqual([
      {
        title: "可能影響敵人位置",
        items: [
          "是否擋路未確認:障礙物(當作不擋路)",
          "不認得的動作類型:SUMMON(略過這個動作)",
          "不認得的檢查點類型:7",
          "不認得的地形通行設定:9(當作不能走)",
          "不認得的資料:enemyMotion = 7",
          "不認得的資料:difficultyMask = 4",
        ],
      },
      {
        title: "只影響顯示",
        items: [
          "不認得的資料:heightType = 5",
          "不認得的資料:buildableType = 9",
          "不認得的資料:enemyLevelType = 2",
        ],
      },
    ]);
  });

  it("隱藏組來源缺漏 goes under 只影響顯示, after 可能影響敵人位置, by its item's name", () => {
    const level = unknownCrates();
    level.dataGaps = [
      { kind: "hiddenGroupSourceMissing", item: "rogue_6_relic_final_7", name: "谒日之祈" },
      ...level.dataGaps,
    ];
    expect(dataGapTooltip(level)?.groups).toEqual([
      { title: "可能影響敵人位置", items: ["是否擋路未確認:障礙物(當作不擋路)"] },
      { title: "只影響顯示", items: ["隱藏組來源缺漏:谒日之祈"] },
    ]);
    expect(deviceDataGapLines(level, 1 as DeviceIndex)).toEqual(["是否擋路未確認(當作不擋路)"]);
  });

  it("a level with none has no tooltip", () => {
    expect(dataGapTooltip(loadFixtureLevel("level_act16d5_ex06"))).toBeNull();
  });

  it("a selected device a 擋路未確認 lists gets its line", () => {
    expect(deviceDataGapLines(unknownCrates(), 1 as DeviceIndex)).toEqual([
      "是否擋路未確認(當作不擋路)",
    ]);
  });

  it("a selected device no 資料缺口 lists gets none, though it shares their key", () => {
    const level = unknownCrates();
    level.dataGaps = [
      { kind: "unknownBlocker", key: "trap_001_crate", devices: [0] as DeviceIndex[] },
    ];
    expect(deviceDataGapLines(level, 2 as DeviceIndex)).toEqual([]);
    expect(deviceDataGapLines(loadFixtureLevel("level_act16d5_ex06"), 0 as DeviceIndex)).toEqual(
      [],
    );
  });

  /** WR-EX-6 whose second 障礙物 has an unknown facing, given first, then the crates' 擋路未確認. */
  const unclearCrate = (): Level => {
    const level = unknownCrates();
    level.dataGaps = [
      { kind: "unclearEffect", key: "trap_001_crate", devices: [1] as DeviceIndex[] },
      ...level.dataGaps,
    ];
    return level;
  };

  it("作用範圍不明 goes under 只影響顯示, after 可能影響敵人位置", () => {
    expect(dataGapTooltip(unclearCrate())!.groups).toEqual([
      { title: "可能影響敵人位置", items: ["是否擋路未確認:障礙物(當作不擋路)"] },
      { title: "只影響顯示", items: ["作用範圍不明:障礙物"] },
    ]);
  });

  it("作用範圍不明 alone: only 只影響顯示", () => {
    const level = unclearCrate();
    level.dataGaps = level.dataGaps.filter((g) => g.kind === "unclearEffect");
    expect(dataGapTooltip(level)!.groups).toEqual([
      { title: "只影響顯示", items: ["作用範圍不明:障礙物"] },
    ]);
  });

  it("a selected device a 作用範圍不明 lists gets its line; one of the same key it does not list gets none", () => {
    const level = unclearCrate();
    level.dataGaps = level.dataGaps.filter((g) => g.kind === "unclearEffect");
    expect(deviceDataGapLines(level, 1 as DeviceIndex)).toEqual(["作用範圍不明"]);
    expect(deviceDataGapLines(level, 2 as DeviceIndex)).toEqual([]);
  });

  it("a selected device both list gets both lines", () => {
    expect(deviceDataGapLines(unclearCrate(), 1 as DeviceIndex)).toEqual([
      "是否擋路未確認(當作不擋路)",
      "作用範圍不明",
    ]);
  });

  it("不認得的難度修正: under 可能影響敵人位置 by its raw key, after 擋路未確認; no device line", () => {
    const level = unknownCrates();
    level.dataGaps = [{ kind: "unknownModifier", key: "made_up_buff" }, ...level.dataGaps];
    expect(dataGapTooltip(level)?.groups).toEqual([
      {
        title: "可能影響敵人位置",
        items: ["是否擋路未確認:障礙物(當作不擋路)", "不認得的難度修正:made_up_buff"],
      },
    ]);
    expect(deviceDataGapLines(level, 0 as DeviceIndex)).toEqual(["是否擋路未確認(當作不擋路)"]);
  });
});
