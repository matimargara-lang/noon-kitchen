/** Ruido 3D que se repite sin costura: cada canal tiene un grano distinto. */
export const SIZE = 64;
export function noiseData() {
  const N = SIZE,
    data = new Uint8Array(N ** 3 * 4);
  let seed = 77;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  [6, 6, 12, 20].forEach((cells, ch) => {
    const grid = Float32Array.from({ length: cells ** 3 }, rand),
      st = Array.from({ length: N }, (_, i) => {
        const v = (i / N) * cells,
          f = Math.floor(v),
          t = v - f;
        return [f, (f + 1) % cells, t * t * (3 - 2 * t)];
      });
    let o = ch;
    for (let z = 0; z < N; z++) {
      const [z0, z1, w] = st[z];
      for (let y = 0; y < N; y++) {
        const [y0, y1, v] = st[y],
          a = (z0 * cells + y0) * cells,
          b = (z0 * cells + y1) * cells,
          c = (z1 * cells + y0) * cells,
          d = (z1 * cells + y1) * cells;
        for (let x = 0; x < N; x++, o += 4) {
          const [x0, x1, u] = st[x],
            l = (r) => grid[r + x0] + (grid[r + x1] - grid[r + x0]) * u,
            p = l(a),
            q = l(c);
          data[o] = 255 * (p + (l(b) - p) * v + (q + (l(d) - q) * v - p - (l(b) - p) * v) * w);
        }
      }
    }
  });
  return data;
}
