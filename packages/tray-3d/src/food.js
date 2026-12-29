/* global atob */
// Arma los platos y los mueve siguiendo el recorrido que calculó la simulación (bake.mjs).
import {
  BufferAttribute,
  BufferGeometry,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  Quaternion,
  Vector3,
} from "three";
import { material } from "./materials.js";
import { shape } from "./load.js";
import { clamp } from "./geometry.js";
import { FLOOR, WELLS } from "./shapes.js";
import { DISHES } from "./tracks.js";

export { FLOOR, RIM, WELLS } from "./shapes.js";
const SHAPE = {},
  name = (kind) => (kind === "lettuce" ? "romaine" : kind);
export const COUNT = DISHES.length;
const G = 30,
  FPS = 60,
  KEY = 7;

function mesh(kind, v, n) {
  const src = SHAPE[name(kind) + v],
    g = new BufferGeometry(); // Copia liviana: cada plato tiene sus propios datos por pieza.
  for (const key of ["position", "normal", "uv", "aCurve", "aTag"])
    g.setAttribute(key, src.attributes[key]);
  g.setIndex(src.index);
  g.setAttribute("aPiece", new InstancedBufferAttribute(new Float32Array(n * 2), 2));
  const m = new InstancedMesh(g, material(kind), n);
  m.castShadow = m.receiveShadow = true;
  m.frustumCulled = false;
  return m;
}
/** El hueso viaja con la pata: misma pieza, otra forma. */
function bone(g) {
  const b = g.clone().rotateZ(-0.3).translate(0.2, 1.2, 0);
  b.setAttribute("aPiece", g.attributes.aPiece);
  return b;
}

export async function loadDish(id) {
  const { soft, sets } = DISHES[id],
    need = [...soft, ...sets].map(([k, v]) => [name(k), v]);
  if (sets.some(([k]) => k === "drumstick")) need.push(["bone", 0]);
  if (soft.some(([k]) => k === "sauce")) need.push(["stream", 0]);
  await Promise.all(
    need.map(async ([k, v]) => {
      SHAPE[k + v] = await shape(k, v);
    }),
  );
  return buildDish(id);
}
function buildDish(id) {
  const { well, soft, sets, data, length } = DISHES[id],
    raw = Uint8Array.from(atob(data), (c) => c.charCodeAt(0)),
    a = new Int16Array(raw.buffer),
    group = new Group(),
    parts = [];
  const [x0, z0, x1, z1] = WELLS[well],
    center = new Vector3((x0 + x1) / 2, 0, (z0 + z1) / 2),
    w = (x1 - x0) / 2,
    d = (z1 - z0) / 2,
    softs = soft.map(([kind, v, y, t]) => {
      const m = mesh(kind, v, 1),
        g = m.geometry,
        base = g.attributes.position.array;
      m.geometry.attributes.aPiece.setXY(0, 0.5, 1);
      group.add(m);
      if (kind === "juices") m.castShadow = false;
      g.setAttribute("position", new BufferAttribute(base.slice(), 3));
      if (!GRAINS.has(kind) && kind !== "noodles")
        g.setAttribute("normal", new BufferAttribute(g.attributes.normal.array.slice(), 3));
      const jet = kind === "sauce" ? mesh("stream", 0, 1) : null;
      if (jet) {
        jet.geometry.attributes.aPiece.setXY(0, 0.5, 1);
        group.add(jet);
      }
      return {
        m,
        jet,
        base,
        place: kind === "noodles" ? null : g.attributes.uv.array,
        normal: SHAPE[name(kind) + v].attributes.normal.array,
        kind,
        y,
        t,
        w,
        d,
        e: 1,
      };
    });
  let o = 0;
  for (const [kind, v, n] of sets) {
    const m = mesh(kind, v, n),
      all = [m];
    if (kind === "drumstick") {
      const b = mesh("bone", 0, n);
      b.geometry = bone(b.geometry);
      all.push(b);
    }
    group.add(...all);
    for (let i = 0; i < n; i++) {
      const s = a[o++] / 10000,
        sd = a[o++] / 32767,
        k = a[o++];
      for (const x of all) x.geometry.attributes.aPiece.setXY(i, sd, s);
      parts.push({ all, i, s, sd, k, o });
      o += k * KEY;
    }
  }
  return { group, parts, softs, center, data: a, length, falls: length };
}

const p0 = new Vector3(),
  p1 = new Vector3(),
  q0 = new Quaternion(),
  q1 = new Quaternion(),
  S = new Vector3(),
  M = new Matrix4();
const read = (a, o, p, q) => {
  p.set(a[o + 1] / 3500, a[o + 2] / 3500, a[o + 3] / 3500);
  const x = a[o + 4] / 32767,
    y = a[o + 5] / 32767,
    z = a[o + 6] / 32767;
  q.set(x, y, z, Math.sqrt(Math.max(0, 1 - x * x - y * y - z * z)));
};

/** Cómo ocupa su lugar lo que no es una pieza suelta: `e` va de porción redonda (0) a pozo lleno (1). */
const GRAINS = new Set(["ricebed", "paella"]);
const POUR = {
  noodles: { fall: 0.5, spread: 0.45, r: 0.72, h: 0.3 },
  mash: { fall: 0.5, spread: 0.5, r: 0.7, h: 0.58 },
  ricebed: { fall: 0.5, spread: 0.4, r: 0.66, h: 0.8 },
  paella: { fall: 0.5, spread: 0.6, r: 0.5, h: 0.85 },
  sauce: { fall: 0.5, spread: 0.75, r: 0.12, h: 0.1 },
  juices: { fall: 0.75, spread: 0.7, r: 0.1, h: 0.02 },
};
function spread(s, e) {
  if (e === s.e) return;
  s.e = e;
  const g = s.m.geometry,
    p = g.attributes.position,
    a = p.array,
    b = s.base,
    { r, h } = POUR[s.kind],
    strands = s.kind === "noodles",
    liquid = s.kind === "sauce" || s.kind === "juices",
    round = liquid || s.kind === "paella",
    low = strands ? 0 : FLOOR - s.y;
  if (e >= 1) {
    a.set(b);
    if (!strands && !GRAINS.has(s.kind)) {
      g.attributes.normal.array.set(s.normal);
      g.attributes.normal.needsUpdate = true;
    }
  } else {
    let px = NaN,
      pz = NaN,
      sx = 0,
      sz = 0,
      dome = 0,
      edge = 1;
    for (let i = 0, j = 0; i < a.length; i += 3, j += 2) {
      const x = b[i],
        y = b[i + 1],
        z = b[i + 2],
        cx = strands ? x : s.place[j],
        cz = strands ? z : s.place[j + 1];
      // Todos los puntos de un grano comparten centro: la cuenta cara se hace una vez por grano.
      if (cx !== px || cz !== pz) {
        px = cx;
        pz = cz;
        const k = Math.min(1, Math.max(Math.abs(cx) / s.w, Math.abs(cz) / s.d));
        dome = Math.sqrt(1 - k * k);
        if (round) {
          // Avanza en redondo y recién al final llena las esquinas.
          const nx = cx / s.w,
            nz = cz / s.d,
            m = e ** 6,
            g =
              ((k * Math.max(r, e) * (1 + 0.05 * Math.sin(Math.atan2(nz, nx) * 5) * (1 - e))) /
                (Math.hypot(nx, nz) || 1)) *
              (1 - m);
          sx = nx * s.w * g + cx * m - cx;
          sz = nz * s.d * g + cz * m - cz;
        } else {
          const wave = 1 + 0.07 * Math.sin(Math.atan2(cz, cx) * 5 + s.w) * k,
            q = (k * r * wave) / (Math.hypot(cx, cz) || 1);
          sx = (cx * q - cx) * (1 - e);
          sz = (cz * q - cz) * (1 - e);
        }
        if (s.kind === "paella") edge = 1 - 0.95 * k ** 3 * (1 - e ** 6);
        else if (!strands && !GRAINS.has(s.kind))
          edge = 1 - Math.max(0, (k - 0.8) / 0.2) ** 2 * (1 - e ** 6);
      }
      const heap = strands
        ? y * 1.6 + h * dome
        : GRAINS.has(s.kind)
          ? low + h * dome + (y - 0.6) * 0.8
          : low + h * dome * (1 + (y - 0.6) * 0.5);
      a[i] = x + sx;
      a[i + 2] = z + sz;
      a[i + 1] = heap + ((y - low) * edge + low - heap) * e;
    }
    if (!strands && !GRAINS.has(s.kind)) g.computeVertexNormals();
  }
  p.needsUpdate = true;
}
function pour(s, center, t, mode) {
  const { fall, spread: time } = POUR[s.kind],
    liquid = s.kind === "sauce" || s.kind === "juices",
    at = t - s.t * 0.7;
  let e = 1;
  p0.copy(center);
  p0.y = s.y;
  q0.identity();
  S.setScalar(1);
  if (mode === "in") {
    const k = clamp(at / fall),
      n = clamp((at - fall) / time),
      wob = liquid ? 0 : Math.exp(-n * 5) * Math.sin(n * 12) * 0.07;
    e = 1 - (1 - n) ** (liquid ? 2 : 3);
    S.y = 1 - wob;
    if (at < 0 || (liquid && n === 0)) S.setScalar(1e-5);
    if (!liquid) p0.y += 7.2 * (1 - k * k);
  }
  spread(s, e);
  s.m.setMatrixAt(0, M.compose(p0, q0, S));
  if (s.jet) {
    // El chorro: la punta cae, sigue un momento y se corta arriba.
    const drop = (u) => 7.6 * (1 - Math.max(0, u / fall) ** 2),
      head = Math.max(FLOOR + 0.02, drop(at)),
      tail = Math.min(7.6, drop(at - 0.42)),
      on = mode === "in" && at > 0 && tail > head + 0.02;
    p0.y = head;
    s.jet.setMatrixAt(0, M.compose(p0, q0, on ? S.set(1, tail - head, 1) : S.setScalar(1e-5)));
  }
}

/** Ubica cada pieza en el segundo `t` de la caída (`in`) o ya servida (`rest`). No depende de los cuadros por segundo. */
export function poseDish(dish, t, mode) {
  const a = dish.data,
    f = mode === "in" ? t * FPS : 1e9;
  for (const part of dish.parts) {
    const { o, k, s } = part;
    let e = 0,
      size = s;
    while (e < k - 1 && a[o + (e + 1) * KEY] >> 1 <= f) e++;
    const A = o + e * KEY,
      fa = a[A] >> 1;
    read(a, A, p0, q0);
    if (f < fa)
      size = 0; // Todavía no la soltaron.
    else if (e < k - 1) {
      const B = A + KEY,
        fb = a[B] >> 1,
        T = (fb - fa) / FPS,
        u = (f - fa) / (fb - fa);
      read(a, B, p1, q1);
      p0.lerp(p1, u);
      q0.slerp(q1, u);
      if (a[B] & 1) p0.y += 0.5 * G * u * (1 - u) * T * T;
    }
    M.compose(p0, q0, S.setScalar(Math.max(1e-5, size)));
    for (const m of part.all) m.setMatrixAt(part.i, M);
  }
  for (const s of dish.softs) pour(s, dish.center, t, mode);
  for (const m of dish.group.children) m.instanceMatrix.needsUpdate = true;
}
export const attr = (g) => {
  const n = g.attributes.position.count;
  for (const k of ["aCurve", "aTag"])
    g.setAttribute(k, new BufferAttribute(new Float32Array(n), 1));
  g.setAttribute("aPiece", new BufferAttribute(new Float32Array(n * 2).fill(1), 2));
  return g;
};
