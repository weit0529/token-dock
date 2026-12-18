// 百分比页圆环的几何（R-041）：从 12 点顺时针；段间透底细缝；极小段有最小角度；1 项画整圈。

const TAU = Math.PI * 2;

export interface Arc { a0: number; a1: number }

/**
 * 每段的起止角（弧度，0 = 12 点，顺时针为正）。小于 minDeg 度的段抬到 minDeg，差额从其他段按比例让出。
 * 合计为 0 或没有项时返回空数组。
 */
export function donutAngles(values: readonly number[], minDeg = 2.5): Arc[] {
  const total = values.reduce((s, v) => s + Math.max(0, v), 0);
  if (!(total > 0)) return [];
  const min = (minDeg / 360) * TAU;
  let spans = values.map((v) => (Math.max(0, v) / total) * TAU);
  // 段太多时最小角度放不下，就不抬
  if (min * values.length < TAU) {
    const small = spans.map((s) => s < min);
    const need = spans.reduce((s, x, i) => s + (small[i] ? min - x : 0), 0);
    if (need > 0) {
      const bigSum = spans.reduce((s, x, i) => s + (small[i] ? 0 : x), 0);
      spans = spans.map((s, i) => (small[i] ? min : s - (need * s) / bigSum));
    }
  }
  let a = 0;
  return spans.map((s) => {
    const arc = { a0: a, a1: a + s };
    a += s;
    return arc;
  });
}

/** 段的中间角，以及圆心到这一段外边的点（提示条朝外放用）。 */
export function arcOutside(arc: Arc, cx: number, cy: number, radius: number): { x: number; y: number; dirX: 1 | -1; dirY: 1 | -1 } {
  const m = (arc.a0 + arc.a1) / 2;
  const sx = Math.sin(m), sy = -Math.cos(m);
  return { x: cx + radius * sx, y: cy + radius * sy, dirX: sx >= 0 ? 1 : -1, dirY: sy >= 0 ? 1 : -1 };
}

const f = (n: number) => n.toFixed(2);

/**
 * 一段环的路径。gap 是缝宽（像素），内外圈缝宽一样；single = 只有 1 项，画整圈、不留缝（用 evenodd 挖空）。
 */
export function arcPath(cx: number, cy: number, R: number, r: number, arc: Arc, gap: number, single = false): string {
  if (single) {
    return `M${f(cx)} ${f(cy - R)}A${R} ${R} 0 1 1 ${f(cx)} ${f(cy + R)}A${R} ${R} 0 1 1 ${f(cx)} ${f(cy - R)}Z`
      + `M${f(cx)} ${f(cy - r)}A${r} ${r} 0 1 0 ${f(cx)} ${f(cy + r)}A${r} ${r} 0 1 0 ${f(cx)} ${f(cy - r)}Z`;
  }
  const pt = (rad: number, ang: number) => [cx + rad * Math.sin(ang), cy - rad * Math.cos(ang)] as const;
  const po = gap / 2 / R, pi = gap / 2 / r;
  const o0 = arc.a0 + po, o1 = Math.max(o0, arc.a1 - po);
  const i0 = arc.a0 + pi, i1 = Math.max(i0, arc.a1 - pi);
  const [x1, y1] = pt(R, o0), [x2, y2] = pt(R, o1), [x3, y3] = pt(r, i1), [x4, y4] = pt(r, i0);
  const lo = o1 - o0 > Math.PI ? 1 : 0, li = i1 - i0 > Math.PI ? 1 : 0;
  return `M${f(x1)} ${f(y1)}A${R} ${R} 0 ${lo} 1 ${f(x2)} ${f(y2)}L${f(x3)} ${f(y3)}A${r} ${r} 0 ${li} 0 ${f(x4)} ${f(y4)}Z`;
}

/** 占比的写法：大于 0 但不到 0.05% 写「<0.1%」，其余保留一位小数。 */
export function pctText(p: number): string {
  if (!Number.isFinite(p)) return '—';
  return p > 0 && p < 0.05 ? '<0.1%' : `${p.toFixed(1)}%`;
}
