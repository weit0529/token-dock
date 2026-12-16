// 第 17 轮 17-fix-codex-pro：渲染真实的小条和悬停卡，守住 B-1 至 B-3 的可见结果（审查第 1 轮第 3 条）。
// 用 Plus（两个窗口都有）作对照。组件导入时会读 window.tokendock，这里放一个什么都不做的假的。
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { ProviderState } from '../../src/core/providers/quota-service';
import { buildSnapshot } from '../../src/main/core-host/snapshot';
import { DEFAULT_SETTINGS } from '../../src/shared/contracts';

vi.stubGlobal('window', { tokendock: new Proxy({}, { get: () => () => () => undefined }) });
const { Dock } = await import('../../src/renderer/src/Dock');
const { Card } = await import('../../src/renderer/src/Card');

const now = Date.now();
const H = 3600_000;
const ok = { ok: true } as const;

function snapshot(codex: 'prolite' | 'plus') {
  const reading = codex === 'prolite'
    ? { provider: 'codex' as const, plan: 'Pro Lite', seenAt: now - 60_000, fiveHour: null, week: { usedPercent: 14, resetsAt: now + 50 * H } }
    : { provider: 'codex' as const, plan: 'Plus', seenAt: now - 60_000, fiveHour: { usedPercent: 73, resetsAt: now + 2 * H }, week: { usedPercent: 14, resetsAt: now + 50 * H } };
  const states: ProviderState[] = [{ provider: 'codex', reading, status: ok, lastAttemptAt: now }];
  const settings = { order: DEFAULT_SETTINGS.order, shown: { claude: false, codex: true, gemini: false, deepseek: false } };
  return buildSnapshot({
    now, settings, states, metrics: null, backfillPercent: null,
    resets: { codex: { provider: 'codex', count: 1, expiresAt: [now + 24 * H], seenAt: now } },
  });
}

function dockButton(kind: 'prolite' | 'plus'): string {
  const html = renderToStaticMarkup(createElement(Dock, { snapshot: snapshot(kind), settings: DEFAULT_SETTINGS, hoverId: null }));
  const start = html.indexOf('data-p="codex"');
  expect(start).toBeGreaterThan(-1);
  return html.slice(start, html.indexOf('</button>', start));
}

function hoverCard(kind: 'prolite' | 'plus'): string {
  return renderToStaticMarkup(createElement(Card, { snapshot: snapshot(kind), settings: DEFAULT_SETTINGS, hover: { id: 'codex', pinned: false } }));
}

const circles = (html: string) => html.match(/<circle /g)?.length ?? 0;

describe('小条：Codex 没有 5 小时限制', () => {
  it('Pro Lite 只画外圈（轨道 + 弧各一个圆），下面只写周额度', () => {
    const html = dockButton('prolite');
    expect(circles(html)).toBe(2);
    expect(html).toContain('86%');
    expect(html).not.toContain('class="sep"');
  });

  it('Plus 对照：两圈（4 个圆），写「27%/86%」', () => {
    const html = dockButton('plus');
    expect(circles(html)).toBe(4);
    expect(html).toMatch(/27%.*class="sep".*86%/);
  });
});

describe('悬停卡：Codex 没有 5 小时限制', () => {
  it('Pro Lite 没有 5 小时那块，周标题写「一周」，有灰字说明，重置卡只说一周', () => {
    const html = hoverCard('prolite');
    expect(html).toContain('Pro Lite');
    expect(html).not.toContain('5 小时（内圈）');
    expect(html).toContain('>一周</span>');
    expect(html).toContain('<div class="note">这个套餐没有 5 小时限制</div>');
    expect(html).toContain('用一张可以把一周的额度重置');
  });

  it('Plus 对照：两块都在、标题带内外圈、没有灰字说明', () => {
    const html = hoverCard('plus');
    expect(html).toContain('5 小时（内圈）');
    expect(html).toContain('一周（外圈）');
    expect(html).not.toContain('这个套餐没有 5 小时限制');
    expect(html).toContain('用一张可以把 5 小时和一周的额度都重置');
  });
});
