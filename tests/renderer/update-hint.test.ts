// 第 18 轮 18-release-v050 B-5：「已是最新」要分清版本相同、本机更新、GitHub 上还没有正式版（contracts.ts 的 remoteVersion 约定）。
import { describe, expect, it, vi } from 'vitest';
import type { UpdateState } from '../../src/shared/contracts';

vi.stubGlobal('window', { tokendock: new Proxy({}, { get: () => () => () => undefined }) });
const { hintOf } = await import('../../src/renderer/src/UpdateRow');

const upToDate = (remoteVersion: string | null) =>
  ({ phase: 'up-to-date', currentVersion: '0.5.0', remoteVersion, targetVersion: null }) as unknown as UpdateState;

describe('检查更新：已是最新的三种说法', () => {
  it('GitHub 上还没有正式版', () => {
    expect(hintOf(upToDate(null))).toBe('已是最新版本（GitHub 上还没有正式版）。');
  });
  it('版本相同（带不带 v 都算）', () => {
    expect(hintOf(upToDate('v0.5.0'))).toBe('已是最新版本。');
  });
  it('本机比 GitHub 新', () => {
    expect(hintOf(upToDate('0.4.3'))).toBe('已是最新版本（当前版本高于 GitHub 最新版 0.4.3）。');
  });
});
