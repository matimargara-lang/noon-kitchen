/* global process, Buffer, console, URL */
// Cocina las animaciones: simula la caída de cada ingrediente con un motor de física y guarda el recorrido en tracks.js.
// Se corre solo al cambiar una receta: `node bake.mjs 9,10` rehace esos platos y deja los demás como están.
// La web nunca carga el motor, y por eso tampoco es una dependencia: hay que bajar @dimforge/rapier3d-compat
// en otra carpeta e indicar su rapier.mjs en la variable RAPIER.
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { Euler, Quaternion } from "three";
import { reseed, rnd } from "./src/geometry.js";
import { FLOOR, RIM, SHAPES, WELLS } from "./src/shapes.js";
import { DISHES as BAKED } from "./src/tracks.js";
const { default: R } = await import(pathToFileURL(process.env.RAPIER));
await R.init();

export const G = 30;
const FPS = 60,
  SUB = 3,
  [M, U, D] = WELLS,
  Q = (x, y, z) => new Quaternion().setFromEuler(new Euler(x, y, z, "YXZ"));
/* Receta: soft = lo que se vierte o se derrama; items = piezas sueltas.
   at: lugares elegidos [x, z, giro, inclinación x, inclinación z]; n: al azar, repartidas. t: cuándo se sueltan; over: durante cuánto. */
const DISHES = [
  {
    well: M,
    items: [
      { k: "romaine", n: 62, s: 0.78, t: 0, over: 0.6, tilt: 0.45 },
      {
        k: "chicken",
        s: 0.56,
        t: 0.72,
        over: 0.3,
        at: [
          [-2.0, -0.75, 0.5, 1.2, 0],
          [-1.45, -0.35, 0.62, 1.25, 0],
          [-0.85, -0.02, 0.5, 1.2, 0],
          [-1.75, 0.62, 0.7, 1.25, 0],
          [-1.1, 0.95, 0.55, 1.2, 0],
        ],
      },
      { k: "crouton", n: 13, s: 0.23, t: 0.85, over: 0.4, tilt: 3 },
      { k: "parmesan", n: 20, s: 0.19, t: 1.1, over: 0.4, tilt: 0.5 },
    ],
  },
  {
    well: U,
    items: [
      { k: "lettuce", n: 9, s: 0.42, v: [2, 0], thick: 0.8, t: 0, over: 0.15, tilt: 0.15 },
      {
        k: "lettuce",
        n: 7,
        s: 0.52,
        t: 0.12,
        over: 0.15,
        tilt: 0.4,
        box: [0.42, -1.74, 1.3, -0.1],
      },
      { k: "quiche", s: 0.94, t: 0.35, over: 0, h: 5.5, at: [[1.68, -0.9, 0.14, 0, 0]] },
    ],
  },
  {
    well: D,
    soft: [
      { k: "noodles", v: 0, y: FLOOR + 0.02, t: 0 },
      { k: "noodles", v: 1, y: FLOOR + 0.02, t: 0.04 },
      { k: "noodles", v: 2, y: FLOOR + 0.02, t: 0.08 },
    ],
    items: [
      { k: "pepper", n: 9, s: 0.25, t: 0.42, over: 0.35, tilt: 0.6 },
      { k: "carrot", n: 13, s: 0.2, t: 0.45, over: 0.4, tilt: 0.5 },
      { k: "scallion", n: 15, s: 0.062, t: 0.8, over: 0.35, tilt: 1 },
      { k: "peanut", n: 17, s: 0.07, t: 0.85, over: 0.4, tilt: 3 },
    ],
  },
  {
    well: M,
    soft: [{ k: "juices", v: 0, y: FLOOR, t: 0 }],
    items: [
      { k: "potato", n: 34, s: 0.4, t: 0.05, over: 0.5, tilt: 3 },
      {
        k: "drumstick",
        s: 0.93,
        t: 0.72,
        over: 0.16,
        h: 6,
        at: [
          [-1.62, -0.72, 1.15, 1.5708, 0],
          [-1.42, 0.68, 1.75, 1.5708, 0],
        ],
      },
      {
        k: "rosemary",
        s: 0.52,
        t: 1.15,
        over: 0.3,
        at: [
          [-0.35, -0.9, 0.5, 0, 0],
          [-1.5, 0.1, 1.3, 0, 0],
          [-0.3, 0.7, 2.6, 0, 0],
          [-0.6, 0.0, 2.2, 0, 0],
        ],
      },
    ],
  },
  {
    well: U,
    soft: [{ k: "ricebed", v: 0, y: 0, t: 0 }],
    items: [
      { k: "rice", n: 90, s: 0.104, t: 0.15, over: 0.5, tilt: 3, loose: 1 },
      { k: "spinach", n: 12, s: 0.42, t: 0.6, over: 0.25, tilt: 0.4, calm: 1 },
      { k: "squash", n: 14, s: 0.24, t: 0.75, over: 0.3, tilt: 1, calm: 1 },
      { k: "chickpea", n: 24, s: 0.085, t: 0.95, over: 0.35, tilt: 3 },
    ],
  },
  {
    well: D,
    soft: [{ k: "mash", v: 0, y: 0, t: 0 }],
    items: [
      { k: "fish", s: 0.96, t: 0.5, over: 0, h: 5.5, at: [[1.48, 0.86, 0.16, 0.04, 0]] },
      { k: "lemon", s: 0.72, v: [1], t: 0.8, over: 0.1, h: 6, at: [[2.32, 1.36, 0.5, 0.2, 0]] },
      { k: "scallion", n: 10, s: 0.045, t: 0.95, over: 0.3, tilt: 1, box: [0.75, 0.5, 2.2, 1.25] },
    ],
  },
  {
    well: M,
    soft: [{ k: "sauce", v: 0, y: 0, t: 0 }],
    items: [
      { k: "gnocchi", n: 68, s: 0.37, t: 0.5, over: 0.65, tilt: 0.5, calm: 1 },
      { k: "fleck", n: 60, s: 0.03, t: 1.4, over: 0.4, tilt: 3, loose: 1 },
      {
        k: "basil",
        s: 0.62,
        t: 1.5,
        over: 0.2,
        at: [
          [-1.35, -0.12, 0.4, 0, 0],
          [-1.1, 0.12, 2.6, 0.1, 0],
          [-1.5, 0.2, 4.6, 0.1, 0],
        ],
      },
    ],
  },
  {
    well: U,
    items: [
      { k: "spinach", n: 26, s: 0.52, t: 0, over: 0.25, tilt: 0.5 },
      { k: "tomato", n: 12, s: 0.24, t: 0.28, over: 0.35, tilt: 0.35, v: [0, 1, 0, 2], calm: 1 },
      { k: "mozzarella", n: 8, s: 0.225, t: 0.4, over: 0.35, tilt: 0.4, v: [1, 0, 1], calm: 1 },
      { k: "olive", n: 9, s: 0.115, t: 0.75, over: 0.3, tilt: 3 },
      { k: "basil", n: 6, s: 0.4, t: 0.95, over: 0.3, tilt: 0.4 },
    ],
  },
  {
    well: D,
    items: [
      { k: "fry", n: 44, s: 0.2, t: 0, over: 0.45, tilt: 0.7 },
      {
        k: "milanesa",
        s: 0.8,
        t: 0.6,
        over: 0.22,
        h: 6,
        v: [0, 1, 2],
        at: [
          [1.32, 0.72, 0.14, 0.1, 0],
          [1.34, 1.02, 0.1, 0.12, 0],
          [1.38, 1.36, 0.05, 0.12, 0],
        ],
      },
      { k: "lemon", s: 0.7, v: [1], t: 0.95, over: 0, h: 6, at: [[2.4, 0.5, 1.2, 0.2, 0]] },
    ],
  },
  {
    well: M,
    items: [
      { k: "fusilli", n: 52, s: 0.31, t: 0, over: 0.65, tilt: 0.6 },
      { k: "tomato", n: 9, s: 0.2, t: 0.85, over: 0.35, tilt: 0.35, v: [0, 1, 0, 2], calm: 1 },
      { k: "parmesan", n: 16, s: 0.17, t: 1.15, over: 0.35, tilt: 0.5 },
      { k: "basil", n: 6, s: 0.42, t: 1.3, over: 0.3, tilt: 0.3, v: [0, 1, 2], calm: 1 },
    ],
  },
  {
    well: U,
    items: [
      { k: "broccoli", n: 12, s: 0.37, t: 0, over: 0.45, tilt: 0.3, calm: 1 },
      { k: "almond", n: 34, s: 0.115, t: 0.85, over: 0.4, tilt: 1.5 },
    ],
  },
  {
    well: D,
    items: [
      { k: "arugula", n: 38, s: 0.5, thick: 0.75, t: 0, over: 0.3, tilt: 0.4 },
      { k: "beet", n: 15, s: 0.25, t: 0.3, over: 0.35, tilt: 1, calm: 1 },
      {
        k: "orange",
        s: 0.4,
        v: [0, 1, 0, 1],
        t: 0.7,
        over: 0.25,
        at: [
          [0.95, 0.75, 0.5, 0.5, 0],
          [1.6, 1.15, 2.4, 0.45, 0],
          [2.25, 0.6, 1.1, 0.4, 0],
          [2.2, 1.35, 3.6, 0.4, 0],
        ],
      },
      { k: "feta", n: 11, s: 0.18, t: 0.95, over: 0.3, tilt: 2, calm: 1 },
    ],
  },
  {
    well: M,
    soft: [{ k: "paella", v: 0, y: 0, t: 0 }],
    items: [
      { k: "pea", n: 60, s: 0.075, t: 0.55, over: 0.5, tilt: 3 },
      { k: "pepper", n: 11, s: 0.27, t: 0.6, over: 0.35, tilt: 0.4 },
      {
        k: "shrimp",
        s: 0.5,
        t: 0.95,
        over: 0.45,
        at: [
          [-2.15, -1.1, 0.4, 0.15, 0],
          [-1.2, -1.15, 2.3, 0.1, 0],
          [-0.35, -0.95, 4.2, 0.15, 0],
          [-1.7, -0.25, 5.4, 0.1, 0],
          [-0.75, -0.1, 1.2, 0.15, 0],
          [-2.15, 0.65, 3.1, 0.1, 0],
          [-1.25, 0.75, 0.2, 0.15, 0],
          [-0.35, 0.75, 5.1, 0.1, 0],
        ],
      },
      {
        k: "lemon",
        s: 0.72,
        v: [1],
        t: 1.5,
        over: 0.1,
        h: 6,
        at: [
          [-1.8, 1.4, 0.12, -0.3, 0],
          [-0.5, 1.38, -0.2, -0.3, 0],
        ],
      },
    ],
  },
  {
    well: U,
    items: [
      { k: "lettuce", n: 20, s: 0.46, v: [2, 0], thick: 1.1, t: 0, over: 0.2, tilt: 0.2 },
      {
        k: "empanada",
        s: 0.72,
        t: 0.45,
        over: 0.45,
        h: 5.5,
        at: [
          [1.25, -1.2, 3.3, -0.55, 0],
          [2.0, -0.85, 2.7, -0.15, 0],
          [1.3, -0.5, 3.25, -0.65, 0],
        ],
      },
    ],
  },
  {
    well: D,
    items: [
      { k: "strawberry", n: 17, s: 0.26, t: 0, over: 0.4, tilt: 0.5, v: [0, 1, 2], calm: 1 },
      { k: "kiwi", n: 10, s: 0.31, t: 0.3, over: 0.4, tilt: 0.4, calm: 1 },
      { k: "blueberry", n: 26, s: 0.105, t: 0.65, over: 0.45, tilt: 3 },
      { k: "basil", n: 3, s: 0.32, t: 1.2, over: 0.15, tilt: 0.2, calm: 1 },
    ],
  },
];
const THIN = { parmesan: [3, 1], rosemary: [1, 4] },
  LEAF = { romaine: 0.22, lettuce: 0.22, basil: 0.5, spinach: 0.3, arugula: 0.3 };

const points = (g, s) => Float32Array.from(g.attributes.position.array, (v) => v * s);
function colliders(kind, g, s, thick) {
  const p = points(g, s),
    out = [];
  if (THIN[kind]) {
    // Piezas curvas: varios casos convexos, para que las hojas encajen y no floten.
    const [nx, nz] = THIN[kind];
    g.computeBoundingBox();
    const b = g.boundingBox,
      cells = {};
    for (let i = 0; i < p.length; i += 3) {
      const cx = Math.min(nx - 1, Math.floor(((p[i] / s - b.min.x) / (b.max.x - b.min.x)) * nx)),
        cz = Math.min(nz - 1, Math.floor(((p[i + 2] / s - b.min.z) / (b.max.z - b.min.z)) * nz));
      (cells[cx + nx * cz] ??= []).push(p[i], p[i + 1], p[i + 2], p[i], p[i + 1] + 0.012, p[i + 2]);
    }
    for (const c of Object.values(cells)) out.push(R.ColliderDesc.convexHull(new Float32Array(c)));
  } else if (LEAF[kind]) {
    // Una hoja cede al apilarse: choca como una lámina más chica y chata que lo que se ve.
    out.push(
      R.ColliderDesc.convexHull(p.map((v, i) => v * (i % 3 === 1 ? (thick ?? LEAF[kind]) : 0.72))),
    );
    return out.map((c) => c.setFriction(0.35).setRestitution(0).setDensity(0.4));
  } else if (kind === "drumstick") {
    for (const [lo, hi] of [
      [-2, 0.3],
      [0, 0.9],
    ]) {
      const c = [];
      for (let i = 0; i < p.length; i += 3)
        if (p[i + 1] > lo * s && p[i + 1] < hi * s) c.push(p[i], p[i + 1], p[i + 2]);
      out.push(R.ColliderDesc.convexHull(new Float32Array(c)));
    }
    out.push(R.ColliderDesc.capsule(0.25 * s, 0.13 * s).setTranslation(0.17 * s, 1.2 * s, 0));
  } else out.push(R.ColliderDesc.convexHull(p));
  // El tallo pesa más que la copa: así los ramilletes quedan parados.
  if (kind === "broccoli")
    return [...out, R.ColliderDesc.ball(0.22 * s).setTranslation(0, -0.8 * s, 0)].map((c, i) =>
      c
        .setFriction(0.75)
        .setRestitution(0.05)
        .setDensity(i ? 60 : 1),
    );
  return out.filter(Boolean).map((c) => c.setFriction(0.75).setRestitution(0.12).setDensity(1));
}
function container(world, [x0, z0, x1, z1]) {
  const box = (x, y, z, a, b, c, ry = 0) =>
    world.createCollider(
      R.ColliderDesc.cuboid(a, b, c)
        .setTranslation(x, y, z)
        .setRotation(Q(0, ry, 0))
        .setFriction(0.5),
    );
  const cx = (x0 + x1) / 2,
    cz = (z0 + z1) / 2,
    w = (x1 - x0) / 2,
    d = (z1 - z0) / 2,
    T = 0.5;
  box(cx, FLOOR - T, cz, w + 1, T, d + 1);
  for (const [lo, hi, o, r] of [
    [0, RIM, 0.015, 0.34],
    [RIM, 12, 0.05, 0.36],
  ]) {
    const y = (lo + hi) / 2,
      h = (hi - lo) / 2;
    for (const s of [-1, 1]) {
      box(cx + s * (w - o + T), y, cz, T, h, d + 1);
      box(cx, y, cz + s * (d - o + T), w + 1, h, T);
      for (const q of [-1, 1]) {
        const k = r * 0.29;
        box(
          cx + s * (w - o - k + T * 0.707),
          y,
          cz + q * (d - o - k + T * 0.707),
          T,
          h,
          T * 1.6,
          s * q > 0 ? -Math.PI / 4 : Math.PI / 4,
        );
      }
    }
  }
}
/** Relieve de lo que se vierte, visto desde arriba: sobre eso caen las piezas. */
function heights(world, soft, [x0, z0, x1, z1]) {
  const nx = 34,
    nz = 26,
    h = new Float32Array(nx * nz).fill(FLOOR);
  for (const { k, v, y } of soft) {
    const p = SHAPES[k](v).attributes.position;
    for (let i = 0; i < p.count; i++) {
      const a = Math.round(((p.getX(i) + (x1 - x0) / 2) / (x1 - x0)) * (nx - 1)),
        b = Math.round(((p.getZ(i) + (z1 - z0) / 2) / (z1 - z0)) * (nz - 1));
      if (a >= 0 && b >= 0 && a < nx && b < nz)
        h[a + b * nx] = Math.max(h[a + b * nx], p.getY(i) + y);
    }
  }
  const v = [],
    ix = [];
  for (let b = 0; b < nz; b++)
    for (let a = 0; a < nx; a++)
      v.push(
        x0 + ((x1 - x0) * a) / (nx - 1),
        h[a + b * nx] - (soft[0].k === "noodles" ? 0.035 : 0.012),
        z0 + ((z1 - z0) * b) / (nz - 1),
      );
  for (let b = 0; b < nz - 1; b++)
    for (let a = 0; a < nx - 1; a++) {
      const o = a + b * nx;
      ix.push(o, o + nx, o + 1, o + 1, o + nx, o + nx + 1);
    }
  world.createCollider(
    R.ColliderDesc.trimesh(new Float32Array(v), new Uint32Array(ix)).setFriction(0.9),
  );
}
function simulate(dish, index) {
  reseed(9001 + index * 131);
  const world = new R.World({ x: 0, y: -G, z: 0 });
  world.timestep = 1 / (FPS * SUB);
  world.integrationParameters.lengthUnit = 0.2;
  world.integrationParameters.numSolverIterations = 8;
  container(world, dish.well);
  if (dish.soft) heights(world, dish.soft, dish.well);
  const queue = [],
    [x0, z0, x1, z1] = dish.well;
  for (const it of dish.items) {
    const n = it.n ?? it.at.length,
      vs =
        it.v ??
        (["quiche", "drumstick", "fish", "scallion", "olive"].includes(it.k)
          ? [0]
          : ["rice", "peanut"].includes(it.k)
            ? [0, 1]
            : [0, 1, 2]),
      mine = [],
      b = it.box ?? dish.well;
    for (let i = 0; i < n; i++) {
      const v = vs[i % vs.length],
        s = it.s * (it.at ? 1 : rnd(0.86, 1.14)),
        g = SHAPES[it.k](v);
      let x, z, q;
      if (it.at) {
        const a = it.at[i];
        [x, z] = a;
        q = Q(a[3], a[2], a[4]);
      } else {
        g.computeBoundingSphere();
        const pad = Math.min(0.62, g.boundingSphere.radius * s * 0.8) + 0.04;
        let far = -1;
        for (let k = 0; k < 14; k++) {
          const px = rnd(b[0] + pad, b[2] - pad),
            pz = rnd(b[1] + pad, b[3] - pad),
            e = Math.min(
              9,
              ...mine.slice(-Math.min(n, 30)).map((m) => Math.hypot(m[0] - px, m[1] - pz)),
            );
          if (e > far) {
            far = e;
            x = px;
            z = pz;
          }
        }
        q = Q(rnd(-it.tilt, it.tilt), rnd(0, 6.3), rnd(-it.tilt, it.tilt));
      }
      mine.push([x, z]);
      const hero = Boolean(it.at);
      queue.push({
        it,
        v,
        s,
        seed: rnd(),
        g,
        x,
        z,
        q,
        t: it.t + it.over * (n > 1 ? i / (n - 1) : 0) + (hero ? 0 : rnd(0, 0.05)),
        y: (it.h ?? 6.8) + rnd(0, hero ? 0 : 0.8),
        spin: hero || it.calm ? [0, rnd(-1, 1), 0] : [rnd(-3, 3), rnd(-2, 2), rnd(-3, 3)],
      });
    }
  }
  queue.sort((a, b) => a.t - b.t);
  const live = [],
    end = Math.round(4.2 * FPS);
  let calm = 0,
    f = 0;
  for (; f < end; f++) {
    while (queue.length && queue[0].t * FPS <= f) {
      const p = queue.shift(),
        leafy = p.it.k in THIN || p.it.k in LEAF;
      const body = world.createRigidBody(
        R.RigidBodyDesc.dynamic()
          .setTranslation(p.x, p.y, p.z)
          .setRotation(p.q)
          .setLinvel(0, -4.5, 0)
          .setAngvel({ x: p.spin[0], y: p.spin[1], z: p.spin[2] })
          .setAngularDamping(leafy ? 2.5 : 1.2)
          .setLinearDamping(0)
          .setCcdEnabled(true),
      );
      for (const c of colliders(p.it.k, p.g, p.s, p.it.thick)) {
        try {
          world.createCollider(c, body);
        } catch {
          bad[p.it.k] = (bad[p.it.k] ?? 0) + 1;
        }
      }
      if (!body.numColliders()) throw new Error("sin cuerpo: " + p.it.k);
      live.push(Object.assign(p, { body, f0: f, frames: [] }));
    }
    for (const p of live) {
      const a = p.body.translation(),
        r = p.body.rotation();
      p.frames.push([a.x, a.y, a.z, r.x, r.y, r.z, r.w]);
    }
    for (let k = 0; k < SUB; k++) world.step();
    if (f > 1.5 * FPS)
      for (const p of live) {
        p.body.setAngularDamping(6);
        p.body.setLinearDamping(3);
      }
    const v = Math.max(
      0,
      ...live.map((p) => {
        const l = p.body.linvel(),
          a = p.body.angvel();
        return Math.hypot(l.x, l.y, l.z) + 0.2 * Math.hypot(a.x, a.y, a.z);
      }),
    );
    calm = !queue.length && v < 0.08 ? calm + 1 : 0;
    if (calm > 6) break;
  }
  const lost = live.filter((p) => {
    const [x, y, z] = p.frames.at(-1);
    return y < 0 || x < x0 - 0.2 || x > x1 + 0.2 || z < z0 - 0.2 || z > z1 + 0.2;
  }).length;
  const top = Math.max(...live.map((p) => p.frames.at(-1)[1]));
  return { live, lost, frames: f, top };
}
const angle = (a, b) =>
  2 * Math.acos(Math.min(1, Math.abs(a[3] * b[3] + a[4] * b[4] + a[5] * b[5] + a[6] * b[6])));
function between(a, b, k, T, air) {
  const s = a[3] * b[3] + a[4] * b[4] + a[5] * b[5] + a[6] * b[6] < 0 ? -1 : 1,
    o = a.map((v, i) => v + ((i > 2 ? s : 1) * b[i] - v) * k),
    l = Math.hypot(o[3], o[4], o[5], o[6]);
  for (let i = 3; i < 7; i++) o[i] /= l;
  if (air) o[1] += 0.5 * G * k * (1 - k) * T * T;
  return o;
}
/** Guarda solo los momentos necesarios: en el aire alcanza con la parábola. */
function reduce(frames, dp, da) {
  const keys = [[0, 0]],
    n = frames.length;
  let i = 0;
  while (i < n - 1) {
    let best = i + 1,
      air = 0;
    for (const mode of [1, 0]) {
      let j = i + 1,
        fail = 0;
      for (let e = i + 2; e < n && fail < 4; e++) {
        const T = (e - i) / FPS;
        let ok = true;
        for (let m = i + 1; m < e && ok; m++) {
          const o = between(frames[i], frames[e], (m - i) / (e - i), T, mode),
            r = frames[m];
          ok = Math.hypot(o[0] - r[0], o[1] - r[1], o[2] - r[2]) < dp && angle(o, r) < da;
        }
        if (ok) {
          j = e;
          fail = 0;
        } else fail++;
      }
      if (j > best) {
        best = j;
        air = mode;
      }
    }
    keys.push([best, air]);
    i = best;
  }
  return keys;
}
const bad = {},
  clamp16 = (v) => Math.max(-32767, Math.min(32767, Math.round(v)));
// Cada plato es independiente: se simulan a la vez, uno por proceso, y al final se juntan.
const dir = process.argv[4] ?? mkdtempSync(join(tmpdir(), "bandeja-")),
  only = process.argv[2]?.split(",").map(Number) ?? DISHES.map((_, i) => i);
if (process.argv[3] === "uno") {
  const i = only[0],
    dish = DISHES[i],
    t0 = Date.now(),
    { live, lost, frames, top } = simulate(dish, i),
    sets = new Map();
  let nk = 0;
  for (const p of live) {
    const id = p.it.k + "/" + p.v;
    if (!sets.has(id)) sets.set(id, []);
    sets.get(id).push(p);
  }
  const data = [],
    list = [];
  for (const [id, ps] of sets) {
    const [k, v] = id.split("/");
    list.push([k, Number(v), ps.length]);
    for (const p of ps) {
      const small = p.it.loose ? 5 : p.s < 0.15 ? 2 : 1,
        keys = reduce(p.frames, 0.014 * small, 0.05 * small);
      nk += keys.length;
      data.push(clamp16(p.s * 10000), clamp16(p.seed * 32767), keys.length);
      for (const [f, air] of keys) {
        const a = p.frames[f],
          s = a[6] < 0 ? -1 : 1;
        data.push(
          (p.f0 + f) * 2 + air,
          clamp16(a[0] * 3500),
          clamp16(a[1] * 3500),
          clamp16(a[2] * 3500),
          clamp16(a[3] * s * 32767),
          clamp16(a[4] * s * 32767),
          clamp16(a[5] * s * 32767),
        );
      }
    }
  }
  writeFileSync(
    join(dir, i + ".json"),
    JSON.stringify({
      well: WELLS.indexOf(dish.well),
      soft: (dish.soft ?? []).map((s) => [s.k, s.v, s.y, s.t]),
      sets: list,
      length: frames / FPS,
      data: Buffer.from(Int16Array.from(data).buffer).toString("base64"),
    }),
  );
  console.log(
    `plato ${i}: ${live.length} piezas, ${nk} claves, ${((data.length * 2) / 1024).toFixed(0)} KB, ${(frames / FPS).toFixed(2)} s, alto ${top.toFixed(2)}, afuera ${lost}, ${Date.now() - t0} ms`,
    Object.keys(bad).length ? bad : "",
  );
} else {
  await Promise.all(
    only.map(
      (i) =>
        new Promise((ok, no) =>
          spawn(process.execPath, [fileURLToPath(import.meta.url), String(i), "uno", dir], {
            stdio: "inherit",
          }).on("exit", (c) => (c ? no(new Error("falló el plato " + i)) : ok())),
        ),
    ),
  );
  const dishes = DISHES.map((_, i) =>
    only.includes(i) ? readFileSync(join(dir, i + ".json"), "utf8") : JSON.stringify(BAKED[i]),
  );
  rmSync(dir, { recursive: true });
  writeFileSync(
    new URL("src/tracks.js", import.meta.url),
    `// Recorrido de cada pieza, calculado una sola vez con un motor de física (Rapier). No editar a mano.\nexport const DISHES = [${dishes.join(",\n")}];\n`,
  );
}
