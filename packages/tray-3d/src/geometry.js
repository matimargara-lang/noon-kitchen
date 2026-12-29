// Herramientas para modelar comida: ruido, sólidos cortados a cuchillo, hojas, frutos partidos y superficies.
import {
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  IcosahedronGeometry,
  PlaneGeometry,
  TubeGeometry,
  Vector3,
} from "three";
import { mergeGeometries, mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";

let seed = 1;
export const reseed = (n) => {
  seed = n;
};
export const rnd = (a = 0, b = 1) => {
  seed = (seed * 16807) % 2147483647;
  return a + ((seed - 1) / 2147483646) * (b - a);
};
export const mix = (a, b, t) => a + (b - a) * t;
export const clamp = (v) => Math.min(1, Math.max(0, v));
export const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const hash = (x, y, z) => {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return s - Math.floor(s);
};
export function noise(x, y, z) {
  const X = Math.floor(x),
    Y = Math.floor(y),
    Z = Math.floor(z),
    f = (v) => v * v * (3 - 2 * v),
    u = f(x - X),
    v = f(y - Y),
    w = f(z - Z);
  const l = (a, b, c) => hash(X + a, Y + b, Z + c);
  return mix(
    mix(mix(l(0, 0, 0), l(1, 0, 0), u), mix(l(0, 1, 0), l(1, 1, 0), u), v),
    mix(mix(l(0, 0, 1), l(1, 0, 1), u), mix(l(0, 1, 1), l(1, 1, 1), u), v),
    w,
  );
}
export const fbm = (x, y, z) =>
  noise(x, y, z) * 0.55 +
  noise(x * 2.1 + 5, y * 2.1, z * 2.1) * 0.29 +
  noise(x * 4.3, y * 4.3 + 7, z * 4.3) * 0.16;

export function each(g, fn) {
  const p = g.attributes.position,
    v = new Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    fn(v, i);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}
/** Empuja cada punto hacia afuera o adentro con ruido. */
export function rough(g, amount, scale, salt = 0) {
  const n = g.attributes.normal,
    w = new Vector3();
  return each(g, (v, i) => {
    w.fromBufferAttribute(n, i);
    v.addScaledVector(
      w,
      (fbm(v.x * scale + salt, v.y * scale + 4, v.z * scale + 2) - 0.5) * 2 * amount,
    );
  });
}
/** Marca aristas (+) y hendiduras (−): ahí se dora o se oscurece la comida. */
export function curvature(g) {
  const p = g.attributes.position,
    n = g.attributes.normal,
    ix = g.index.array,
    N = p.count,
    sum = new Float32Array(N * 3),
    cnt = new Float32Array(N),
    len = new Float32Array(N);
  const link = (a, b) => {
    const dx = p.getX(b) - p.getX(a),
      dy = p.getY(b) - p.getY(a),
      dz = p.getZ(b) - p.getZ(a);
    sum[a * 3] += dx;
    sum[a * 3 + 1] += dy;
    sum[a * 3 + 2] += dz;
    cnt[a]++;
    len[a] += Math.hypot(dx, dy, dz);
  };
  for (let i = 0; i < ix.length; i += 3)
    for (const [a, b] of [
      [0, 1],
      [1, 2],
      [2, 0],
    ]) {
      link(ix[i + a], ix[i + b]);
      link(ix[i + b], ix[i + a]);
    }
  let c = new Float32Array(N);
  for (let i = 0; i < N; i++)
    c[i] =
      -(sum[i * 3] * n.getX(i) + sum[i * 3 + 1] * n.getY(i) + sum[i * 3 + 2] * n.getZ(i)) /
      Math.max(1e-6, len[i]);
  for (let k = 0; k < 3; k++) {
    const s = new Float32Array(N),
      q = new Float32Array(N);
    for (let i = 0; i < ix.length; i += 3)
      for (const [a, b] of [
        [0, 1],
        [1, 2],
        [2, 0],
      ]) {
        const u = ix[i + a],
          v = ix[i + b];
        s[u] += c[v];
        s[v] += c[u];
        q[u]++;
        q[v]++;
      }
    c = c.map((v, i) => (v + s[i] / Math.max(1, q[i])) / 2);
  }
  const top = [...c].map(Math.abs).sort((a, b) => a - b)[Math.floor(N * 0.94)] || 1;
  g.setAttribute(
    "aCurve",
    new BufferAttribute(
      c.map((v) => Math.max(-1, Math.min(1.3, v / top))),
      1,
    ),
  );
  return g;
}
export const flat = (g) => {
  const n = g.attributes.position.count;
  if (!g.attributes.aCurve) g.setAttribute("aCurve", new BufferAttribute(new Float32Array(n), 1));
  if (!g.attributes.aTag) g.setAttribute("aTag", new BufferAttribute(new Float32Array(n), 1));
  if (!g.attributes.uv) g.setAttribute("uv", new BufferAttribute(new Float32Array(n * 2), 2));
  return g;
};
const spheres = {};
const sphere = (d) =>
  (spheres[d] ??= (() => {
    const g = new IcosahedronGeometry(1, d);
    g.deleteAttribute("uv");
    g.deleteAttribute("normal");
    return mergeVertices(g, 1e-4);
  })()).clone();

/**
 * Sólido cortado a cuchillo: planos [nx, ny, nz, distancia, marca] sobre una esfera de radio R.
 * `hard` regula cuán filosas quedan las aristas; `marca` distingue una cara (cáscara, corte).
 */
export function solid({
  planes = [],
  R = 1,
  hard = 16,
  detail = 12,
  scale = [1, 1, 1],
  bump = 0,
  freq = 2,
  salt = 0,
  tagSphere = 0,
}) {
  const g = sphere(detail),
    tag = new Float32Array(g.attributes.position.count),
    cut = planes.map(([x, y, z, d, t = 0]) => {
      const l = Math.hypot(x, y, z);
      return [x / l, y / l, z / l, d, t];
    });
  each(g, (v, i) => {
    let s = R ** -hard,
      t = s * tagSphere;
    for (const [x, y, z, d, k] of cut) {
      const w = Math.max(0, (x * v.x + y * v.y + z * v.z) / d) ** hard;
      s += w;
      t += w * k;
    }
    tag[i] = t / s;
    v.multiplyScalar(s ** (-1 / hard));
    v.set(v.x * scale[0], v.y * scale[1], v.z * scale[2]);
  });
  g.setAttribute("aTag", new BufferAttribute(tag, 1));
  if (bump) rough(g, bump, freq, salt);
  return flat(curvature(g));
}
export const cube = (j) =>
  [
    [1, 0, 0],
    [-1, 0, 0],
    [0, 1, 0],
    [0, -1, 0],
    [0, 0, 1],
    [0, 0, -1],
  ].map(([x, y, z]) => [x + rnd(-j, j), y + rnd(-j, j), z + rnd(-j, j), rnd(0.46, 0.54)]);

/** Hoja: u cruza el ancho y v va del tallo a la punta. */
export function leaf({
  w,
  l,
  ruffle,
  waves,
  curl,
  cup,
  torn = 0,
  lobes = 0,
  round = 0.75,
  nu = 26,
  nv = 60,
  salt = 0,
}) {
  const g = new PlaneGeometry(2, 1, nu, nv),
    uv = g.attributes.uv;
  each(g, (p, i) => {
    const u = p.x,
      v = p.y + 0.5,
      a = Math.abs(u),
      side = u < 0 ? 0 : 9;
    uv.setXY(i, u, v);
    const jag = torn * 0.05,
      outline =
        Math.pow(Math.sin(Math.PI * Math.pow(mix(0.03, 0.985, v), round)), 0.6) *
        w *
        (1 + (fbm(v * 5 + salt, side, 1) - 0.5) * torn) *
        (1 - lobes * (1 - smooth(0.62, 0.74, v)) * (0.5 + 0.5 * Math.cos(v * 36 + side * 0.09)));
    const fr = Math.sin(v * waves + side + salt + Math.sin(v * waves * 0.37) * 1.7),
      fr2 = Math.sin(v * waves * 2.3 + salt * 3 + side);
    const edge = a * a * a,
      x = u * outline * (1 - jag * edge * (0.5 + 0.5 * fr2));
    p.set(
      x + 0.05 * Math.sin(v * 4 + salt),
      a * a * outline * cup +
        edge * ruffle * (fr + 0.3 * fr2) +
        (fbm(u * 3 + salt, v * 5, 2) - 0.5) * 0.16 * Math.min(1, a * 3) -
        (v - 0.45) ** 2 * curl +
        0.03 * Math.sin(v * 9 + salt),
      (v - 0.5) * l,
    );
  });
  return flat(g);
}
export const tube = (pts, n, r, k = 7, closed = false) =>
  new TubeGeometry(new CatmullRomCurve3(pts, closed), n, r, k, closed);
export const taper = (g, f) => each(g, f);

/** Superficie que llena un pozo: puré, salsa o base de arroz. */
export function pool([x0, z0, x1, z1], n, height) {
  const w = x1 - x0 + 0.03,
    d = z1 - z0 + 0.03,
    g = new PlaneGeometry(w, d, Math.round(n * w), Math.round(n * d)).rotateX(-Math.PI / 2);
  each(g, (v) => {
    v.y = height(v.x, v.z, Math.max(Math.abs(v.x) / w, Math.abs(v.z) / d) * 2);
  });
  g.attributes.uv.array.set(
    Array.from({ length: g.attributes.position.count }, (_, i) => [
      g.attributes.position.getX(i),
      g.attributes.position.getZ(i),
    ]).flat(),
  ); // uv = lugar en el pozo, para poder desparramarlo
  return flat(curvature(g));
}
export const merge = (list) =>
  mergeGeometries(
    list.map((a) => {
      const k = new BufferGeometry();
      for (const m of ["position", "normal", "uv", "aCurve", "aTag"])
        k.setAttribute(m, a.attributes[m]);
      k.setIndex([...a.index.array]);
      return k;
    }),
  );
export const tagged = (g, t) => {
  g.setAttribute(
    "aTag",
    new BufferAttribute(new Float32Array(g.attributes.position.count).fill(t), 1),
  );
  return flat(g);
};
/** Mitad de un fruto redondo: cáscara y corte son caras separadas, así el filo queda limpio. */
export function half([rx, ry, rz], dome, cut, salt, form = () => {}) {
  const wob = (a) => 1 + (fbm(Math.cos(a) + salt, Math.sin(a), 3) - 0.5) * 0.08,
    A = new PlaneGeometry(1, 1, 48, 20),
    B = new PlaneGeometry(1, 1, 48, 14);
  each(A, (p) => {
    const a = (p.x + 0.5) * Math.PI * 2,
      t = (p.y + 0.5) * (Math.PI / 2 + 0.06),
      r = Math.sin(t) * wob(a);
    p.set(Math.cos(a) * r * rx, -Math.cos(t) * ry * 0.98, Math.sin(a) * r * rz);
    form(p);
  });
  each(B, (p) => {
    const a = (p.x + 0.5) * Math.PI * 2,
      k = 0.5 - p.y,
      r = k * Math.sin(Math.PI / 2 + 0.06) * wob(a);
    p.set(
      Math.cos(a) * r * rx,
      0.058 * ry + 0.012 * (1 - k ** 6) + (fbm(p.x * 9, k * 4, salt) - 0.5) * 0.02 * (1 - k ** 4),
      Math.sin(a) * r * rz,
    );
    form(p);
  });
  for (const g of [A, B]) {
    g.computeBoundingBox();
    const n = g.attributes.normal;
    let s = 0;
    for (let i = 0; i < n.count; i++) s += n.getY(i);
    if ((g === A) === s > 0) {
      const x = g.index.array;
      for (let i = 0; i < x.length; i += 3) [x[i], x[i + 1]] = [x[i + 1], x[i]];
      g.computeVertexNormals();
    }
    for (let j = 0; j <= (g === A ? 20 : 14); j++) {
      const u = j * 49,
        w = u + 48,
        nx = n.getX(u) + n.getX(w),
        ny = n.getY(u) + n.getY(w),
        nz = n.getZ(u) + n.getZ(w),
        l = Math.hypot(nx, ny, nz) || 1;
      n.setXYZ(u, nx / l, ny / l, nz / l);
      n.setXYZ(w, nx / l, ny / l, nz / l);
    }
  }
  return merge([tagged(A, dome), tagged(B, cut)]);
}
export const lazy = (f) => {
  const c = {};
  return (v = 0) => (c[v] ??= f(v));
};
