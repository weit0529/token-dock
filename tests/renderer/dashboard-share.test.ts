// 第 21 轮：按模型配色、按家成块、圆环几何（R-039、R-041、R-042）。
import { describe, expect, it } from 'vitest';
import { ladderColor, modelColor, itemColor, TOOL_COLORS } from '../../src/renderer/src/dashboard/palette';
import { groupByFamily, familyCost, topByTokens } from '../../src/renderer/src/dashboard/grouping';
import { donutAngles, arcPath, arcOutside, pctText } from '../../src/renderer/src/dashboard/donut';

const lightness = (c: string) => Number(/oklch\(([\d.]+)/.exec(c)![1]);
const chroma = (c: string) => Number(/oklch\([\d.]+ ([\d.]+)/.exec(c)![1]);

describe('按模型配色', () => {
  it('本家只有 1 个模型时用品牌色', () => {
    expect(ladderColor('claude', 0, 0)).toBe(TOOL_COLORS.claude);
  });

  it('级别越低（pos 越大）越浅，Fable > Opus > Sonnet > Haiku', () => {
    const ls = [0, 1 / 3, 2 / 3, 1].map((p) => lightness(ladderColor('claude', p, 3)));
    for (let i = 1; i < ls.length; i++) expect(ls[i]!).toBeGreaterThan(ls[i - 1]!);
    expect(ls[0]).toBeGreaterThanOrEqual(0.52);
    expect(ls[3]).toBeLessThanOrEqual(0.93);
  });

  it('没单价的同位置彩度更低（偏灰）', () => {
    expect(chroma(ladderColor('gemini', 1, 2, false))).toBeLessThan(chroma(ladderColor('gemini', 1, 2, true)));
  });

  it('同一个模型的颜色只看级别表，和传入顺序、时间范围无关', () => {
    const tiers = { a: { tool: 'codex' as const, pos: 0.5, steps: 2, priced: true } };
    expect(modelColor('a', 'codex', tiers)).toBe(modelColor('a', 'other', tiers));
  });

  it('不在级别表里的新模型用本家最浅那档；本家一个都没有用品牌色', () => {
    const tiers = { a: { tool: 'codex' as const, pos: 0, steps: 2, priced: true } };
    expect(modelColor('new', 'codex', tiers)).toBe(ladderColor('codex', 1, 2));
    expect(modelColor('new', 'deepseek', tiers)).toBe(TOOL_COLORS.deepseek);
  });

  it('按工具时用各家品牌色', () => {
    expect(itemColor({ id: 'gemini', tool: 'gemini' }, 'tool', {})).toBe(TOOL_COLORS.gemini);
  });
});

describe('按家成块', () => {
  const tiers = {
    'opus': { tool: 'claude' as const, rank: 1 },
    'fable': { tool: 'claude' as const, rank: 0 },
    'g-hi': { tool: 'codex' as const, rank: 0 },
    'g-lo': { tool: 'codex' as const, rank: 1 },
  };
  const items = [
    { id: 'g-lo', tool: 'codex' as const, tokens: 500 },
    { id: 'opus', tool: 'claude' as const, tokens: 300 },
    { id: 'g-hi', tool: 'codex' as const, tokens: 10 },
    { id: 'fable', tool: 'claude' as const, tokens: 100 },
  ];

  it('家按合计从多到少，家里按级别（不按用量）', () => {
    const groups = groupByFamily(items, 'model', tiers, (x) => x.tokens);
    expect(groups.map((g) => g.tool)).toEqual(['codex', 'claude']);
    expect(groups.flatMap((g) => g.items.map((x) => x.id))).toEqual(['g-hi', 'g-lo', 'fable', 'opus']);
  });

  it('换成费用口径时家的先后跟着变', () => {
    const cost: Record<string, number> = { 'g-lo': 1, 'opus': 50, 'g-hi': 2, 'fable': 60 };
    expect(groupByFamily(items, 'model', tiers, (x) => cost[x.id]!).map((g) => g.tool)).toEqual(['claude', 'codex']);
  });

  it('合计相同按 Claude、GPT、Gemini、DeepSeek、其他', () => {
    const same = [{ id: 'other', tool: 'other' as const, tokens: 5 }, { id: 'gemini', tool: 'gemini' as const, tokens: 5 }];
    expect(groupByFamily(same, 'tool', {}, (x) => x.tokens).map((g) => g.tool)).toEqual(['gemini', 'other']);
  });

  it('归家用级别表里的厂商，不在表里的排在本家最后', () => {
    const groups = groupByFamily([...items, { id: 'new', tool: 'claude' as const, tokens: 9999 }], 'model', tiers, (x) => x.tokens);
    const claude = groups.find((g) => g.tool === 'claude')!;
    expect(claude.items.map((x) => x.id)).toEqual(['fable', 'opus', 'new']);
  });

  it('一家的费用只加有单价的，全都没单价才是 null', () => {
    expect(familyCost([{ costUsd: 2 }, { costUsd: null }])).toBe(2);
    expect(familyCost([{ costUsd: null }])).toBeNull();
  });

  it('折线默认按用量取前 n 个', () => {
    expect([...topByTokens(items, 2)].sort()).toEqual(['g-lo', 'opus']);
  });
});

describe('圆环几何', () => {
  it('从 12 点顺时针、首尾相接、合计一整圈', () => {
    const arcs = donutAngles([3, 1]);
    expect(arcs[0]!.a0).toBe(0);
    expect(arcs[0]!.a1).toBeCloseTo(Math.PI * 1.5);
    expect(arcs[1]!.a1).toBeCloseTo(Math.PI * 2);
  });

  it('极小段抬到最小角度，从大段按比例让出', () => {
    const arcs = donutAngles([10000, 1], 2.5);
    expect(arcs[1]!.a1 - arcs[1]!.a0).toBeCloseTo((2.5 / 360) * Math.PI * 2);
    expect(arcs[1]!.a1).toBeCloseTo(Math.PI * 2);
  });

  it('没有用量时没有段', () => {
    expect(donutAngles([])).toEqual([]);
    expect(donutAngles([0, 0])).toEqual([]);
  });

  it('只有 1 项时画整圈（两段圆弧 + 挖空）', () => {
    const d = arcPath(136, 136, 128, 96, { a0: 0, a1: Math.PI * 2 }, 1.5, true);
    expect(d.match(/A/g)).toHaveLength(4);
  });

  it('提示条朝外：右上的段朝右上', () => {
    const o = arcOutside({ a0: 0, a1: Math.PI / 2 }, 100, 100, 50);
    expect([o.dirX, o.dirY]).toEqual([1, -1]);
  });

  it('不到 0.05% 写 <0.1%', () => {
    expect(pctText(0.01)).toBe('<0.1%');
    expect(pctText(0)).toBe('0.0%');
    expect(pctText(12.345)).toBe('12.3%');
  });
});
