// Formas de la cuarta y la quinta bandeja: pastas con aletas, ramilletes, langostinos, empanadas y frutas.
import { BufferAttribute, BufferGeometry, Euler, PlaneGeometry, Quaternion, Vector3 } from "three";
import {
  clamp,
  cube,
  curvature,
  each,
  fbm,
  flat,
  half,
  lazy,
  leaf,
  merge,
  mix,
  reseed,
  rnd,
  rough,
  smooth,
  solid,
  tagged,
} from "./geometry.js";

const TURN = Math.PI * 2;

/** Da vuelta los triángulos si la superficie cerrada quedó del revés. */
function outward(g) {
  const p = g.attributes.position,
    x = g.index.array,
    [a, b, c] = [new Vector3(), new Vector3(), new Vector3()];
  let volume = 0;
  for (let i = 0; i < x.length; i += 3) {
    a.fromBufferAttribute(p, x[i]);
    b.fromBufferAttribute(p, x[i + 1]);
    c.fromBufferAttribute(p, x[i + 2]);
    volume += a.dot(b.cross(c));
  }
  if (volume < 0) for (let i = 0; i < x.length; i += 3) [x[i], x[i + 1]] = [x[i + 1], x[i]];
  g.computeVertexNormals();
  return g;
}
/** Une cortes sucesivos (cada uno, una vuelta de puntos) y tapa las puntas. v va de una punta a la otra. */
function sweep(rings) {
  const n = rings[0].length,
    pos = [],
    uv = [],
    index = [];
  rings.forEach((ring, i) => {
    for (const [j, p] of ring.entries()) {
      pos.push(...p);
      uv.push(j / n, i / (rings.length - 1));
    }
  });
  for (let i = 0; i < rings.length - 1; i++)
    for (let j = 0; j < n; j++) {
      const a = i * n + j,
        b = i * n + ((j + 1) % n);
      index.push(a, b, a + n, b, b + n, a + n);
    }
  for (const [i, side] of [
    [0, 1],
    [rings.length - 1, -1],
  ]) {
    // Las tapas tienen sus propios puntos: si los compartieran, el borde del corte se vería redondo.
    const start = pos.length / 3,
      middle = [0, 1, 2].map((k) => rings[i].reduce((s, p) => s + p[k], 0) / n);
    for (const p of [...rings[i], middle]) {
      pos.push(...p);
      uv.push(0, i ? 1 : 0);
    }
    for (let j = 0; j < n; j++) {
      const a = start + j,
        b = start + ((j + 1) % n);
      index.push(...(side > 0 ? [start + n, b, a] : [start + n, a, b]));
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
  g.setIndex(index);
  return outward(g);
}
/** Puntos repartidos parejo sobre una esfera, como las semillas de un girasol. */
const spots = (n) =>
  Array.from({ length: n }, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / n,
      r = Math.sqrt(1 - y * y),
      a = i * 2.39996;
    return new Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
  });
const turned = (g, x, y, z) => g.applyQuaternion(new Quaternion().setFromEuler(new Euler(x, y, z)));

/** Tres aletas finas que giran alrededor de un eje. */
function fusilli(v) {
  const fin = [
      [0.15, -0.13],
      [0.3, -0.095],
      [0.47, -0.085],
      [0.58, -0.07],
      [0.625, 0],
      [0.58, 0.07],
      [0.47, 0.085],
      [0.3, 0.095],
      [0.15, 0.13],
    ],
    steps = 92,
    rings = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps,
      twist = t * (2.15 + v * 0.25) * Math.PI + v,
      ring = [];
    for (let k = 0; k < 3; k++)
      for (const [r, side] of fin) {
        const a = twist + (k * TURN) / 3,
          reach =
            r *
            (1 + (fbm(t * 9 + k * 4, v * 3, r) - 0.5) * 0.24 * smooth(0.2, 0.6, r)) *
            (1 - 0.12 * Math.abs(2 * t - 1) ** 6);
        ring.push([
          (t - 0.5) * 2.5,
          Math.cos(a) * reach - Math.sin(a) * side + 0.16 * (v - 0.8) * (2 * t - 1) ** 2,
          Math.sin(a) * reach + Math.cos(a) * side + 0.05 * Math.sin(t * 5 + v),
        ]);
      }
    rings.push(ring);
  }
  return flat(curvature(sweep(rings)));
}
/** Ramillete: un tallo que se abre y varias copas cubiertas de pimpollos. */
function broccoli(v) {
  reseed(210 + v);
  const buds = spots(110),
    parts = [],
    heads = spots(17).filter((p) => p.y > -0.12);
  for (const [i, at] of heads.entries()) {
    const size = rnd(0.31, 0.4),
      reach = rnd(0.5, 0.62),
      g = solid({ R: 1, detail: 13, salt: i + v * 9 }),
      dir = new Vector3();
    each(g, (p) => {
      dir.copy(p).normalize();
      let near = -1;
      for (const b of buds) near = Math.max(near, dir.dot(b));
      const bud = Math.exp(-(((1 - near) / 0.0085) ** 2)) * 0.12;
      p.copy(dir).multiplyScalar(
        0.94 + bud + (fbm(dir.x * 2 + i, dir.y * 2, dir.z * 2) - 0.5) * 0.3,
      );
    });
    curvature(g);
    g.scale(size, size * 0.92, size).translate(
      at.x * reach,
      at.y * reach * 0.8 + 0.18,
      at.z * reach,
    );
    parts.push(tagged(g, 0));
    // La rama que sostiene esa copa.
    const rings = Array.from({ length: 9 }, (_, k) => {
      const t = k / 8,
        r = mix(0.12, 0.16, t);
      return Array.from({ length: 12 }, (_, j) => {
        const a = (j / 12) * TURN;
        return [
          at.x * reach * 0.85 * t ** 1.3 + Math.cos(a) * r,
          mix(-0.5, at.y * reach * 0.8 + 0.1, t),
          at.z * reach * 0.85 * t ** 1.3 + Math.sin(a) * r,
        ];
      });
    });
    parts.push(tagged(curvature(sweep(rings)), 1));
  }
  const trunk = Array.from({ length: 16 }, (_, k) => {
    const t = k / 15;
    return Array.from({ length: 26 }, (_, j) => {
      const a = (j / 26) * TURN,
        r =
          mix(0.23, 0.3, t ** 2) *
          (1 + (fbm(Math.cos(a) * 1.6 + v * 3, t * 1.4, Math.sin(a) * 1.6) - 0.5) * 0.5);
      return [
        Math.cos(a) * r,
        mix(-1.02, -0.3, t) + (k === 0 ? Math.cos(a) * 0.05 : 0),
        Math.sin(a) * r,
      ];
    });
  });
  parts.push(tagged(curvature(sweep(trunk)), 1));
  return merge(parts);
}
/** Rodaja: dos caras y el borde. En las caras, u da la vuelta y v va del centro a la cáscara. */
function disc(h, salt, { oval = 1, arc = TURN, dish = 0 } = {}) {
  const reach = (a) => 1 + (fbm(Math.cos(a) * 1.2 + salt, Math.sin(a) * 1.2, salt) - 0.5) * 0.1,
    parts = [];
  for (const side of [1, -1]) {
    const g = new PlaneGeometry(1, 1, 84, 20),
      uv = g.attributes.uv;
    each(g, (p, i) => {
      const u = p.x + 0.5,
        k = p.y + 0.5,
        a = u * arc,
        r = k * reach(a) * 0.985;
      uv.setXY(i, u, k);
      p.set(
        Math.cos(a) * r,
        side * (h - dish * (1 - k * k) - 0.012 * smooth(0.93, 1, k)) + warp(a, k, salt),
        Math.sin(a) * r * oval,
      );
    });
    parts.push([g, 0]);
  }
  const rim = new PlaneGeometry(1, 1, 84, 8);
  each(rim, (p) => {
    const a = (p.x + 0.5) * arc,
      b = p.y * 2,
      r = reach(a) * (0.985 + 0.03 * Math.sqrt(1 - b * b * 0.98));
    p.set(Math.cos(a) * r, b * (h - 0.012) + warp(a, 1, salt), Math.sin(a) * r * oval);
  });
  parts.push([rim, 1]);
  if (arc < TURN) {
    // El corte recto de media rodaja.
    const cut = new PlaneGeometry(1, 1, 40, 6);
    each(cut, (p) => {
      const x = p.x * 1.97,
        a = x < 0 ? Math.PI : 0;
      p.set(x * reach(a), p.y * 2 * h + warp(a, Math.abs(x), salt), -0.004);
    });
    parts.push([cut, 2]);
  }
  for (const [g] of parts) {
    // Cada cara mira hacia afuera del centro de la rodaja.
    const p = g.attributes.position,
      n = g.attributes.normal;
    let facing = 0;
    for (let i = 0; i < p.count; i++)
      facing +=
        p.getX(i) * n.getX(i) +
        p.getY(i) * n.getY(i) * 20 +
        (p.getZ(i) - (arc < TURN ? 0.4 : 0)) * n.getZ(i);
    if (facing < 0) {
      const x = g.index.array;
      for (let i = 0; i < x.length; i += 3) [x[i], x[i + 1]] = [x[i + 1], x[i]];
      g.computeVertexNormals();
    }
  }
  return merge(parts.map(([g, t]) => tagged(g, t)));
}
/** Una rodaja nunca es del todo plana. */
const warp = (a, k, salt) => 0.035 * k * k * Math.sin(a * 2 + salt * 1.7);

/** Langostino pelado: el cuerpo se afina en anillos y termina en abanico. */
function shrimp(v) {
  const RINGS = 6,
    steps = 104,
    bend = 4.35 + v * 0.25,
    spine = (t) => {
      const a = 0.5 - t * bend,
        r = mix(0.6, 0.5, t);
      return [Math.cos(a) * r, 0.08 * Math.sin(t * 3 + v), Math.sin(a) * r, a];
    },
    rings = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps,
      [x, y, z, a] = spine(t),
      step = (t * RINGS + 0.25) % 1,
      plate = t < 0.93 ? 0.05 * smooth(0, 0.16, step) * (1 - 0.75 * step) : 0,
      r = (mix(0.31, 0.115, t ** 1.25) + plate) * smooth(-0.05, 0.05, t),
      ring = [];
    for (let j = 0; j < 30; j++) {
      const b = (j / 30) * TURN,
        out = Math.cos(b),
        groove =
          0.045 * Math.exp(-(((b > Math.PI ? b - TURN : b) / 0.16) ** 2)) * smooth(0.85, 0.6, t),
        k = r * (1 + (fbm(out + t * 7, Math.sin(b), v) - 0.5) * 0.1) - groove,
        side = out < 0 ? 0.84 : 1.08; // La panza es más chata que el lomo.
      ring.push([
        x + Math.cos(a) * out * k * side,
        y + Math.sin(b) * k * 0.86,
        z + Math.sin(a) * out * k * side,
      ]);
    }
    rings.push(ring);
  }
  const parts = [tagged(curvature(sweep(rings)), 0)],
    [x, y, z, a] = spine(1);
  for (const [spread, lift, long] of [
    [-0.62, 0.03, 0.3],
    [-0.22, -0.02, 0.35],
    [0.22, 0.02, 0.35],
    [0.62, -0.03, 0.3],
  ]) {
    const g = solid({ R: 1, detail: 9, scale: [long, 0.028, 0.115] });
    each(g, (p) => {
      p.x += long * 0.8;
      p.z *= 0.45 + 0.75 * smooth(0, long * 1.5, p.x);
      p.y += 0.02 * Math.sin(p.z * 40) + 0.12 * p.x * p.x;
    });
    curvature(g);
    turned(g, spread * 0.5, -(a - Math.PI / 2) + spread, 0).translate(x, y + lift, z);
    parts.push(tagged(g, 1));
  }
  return merge(parts);
}
/** Empanada al horno: el relleno la infla del lado del doblez y el repulgue cierra el borde curvo. */
function empanada(v) {
  const steps = 96,
    around = 44,
    rings = [];
  for (let i = 0; i <= steps; i++) {
    const u = -Math.cos((i / steps) * Math.PI) * 0.985,
      c = Math.sqrt(1 - u * u),
      ring = [];
    for (let j = 0; j < around; j++) {
      const b = (j / around) * TURN,
        k = (1 - Math.cos(b)) / 2,
        belly = Math.sin(b) * (1 - k) ** 0.42 * 1.35,
        z = mix(-0.3 * c ** 0.55, 0.66 * c, k),
        y = belly * 0.4 * c ** 0.62;
      ring.push([u, Math.max(-0.1, y < 0 ? y * 0.5 : y), z]);
    }
    rings.push(ring);
  }
  const body = sweep(rings);
  rough(body, 0.035, 2.6, 5 + v * 7);
  rough(body, 0.01, 9, v);
  const parts = [tagged(curvature(body), 0)],
    FOLDS = 19;
  reseed(400 + v);
  for (let i = 0; i < FOLDS; i++) {
    // Cada pliegue pisa al anterior, en diagonal.
    const a = mix(-0.06, Math.PI + 0.06, i / (FOLDS - 1)),
      g = solid({
        R: 1,
        hard: 5,
        detail: 10,
        scale: [0.135, 0.066, 0.088],
        bump: 0.012,
        freq: 6,
        salt: i + v,
      }),
      x = Math.cos(a) * 1.0,
      z = Math.sin(a) * 0.68;
    each(g, (p) => {
      p.y += 0.035 * smooth(-0.1, 0.13, p.x);
    });
    curvature(g);
    turned(g, 0, -Math.atan2(0.68 * Math.cos(a), -Math.sin(a)) + 0.62, 0).translate(
      x + rnd(-0.008, 0.008),
      0.015 + rnd(-0.008, 0.008),
      z,
    );
    parts.push(tagged(g, 1));
  }
  return merge(parts);
}
/** Perfil de una frutilla: punta angosta y hombros anchos. El eje va de punta a cabo, sobre z. */
const strawberryForm = (p) => {
  const w = mix(0.5, 1.12, smooth(-1.15, 0.45, p.z));
  p.x *= w;
  p.y *= w;
  p.z -= 0.12 * Math.exp(-((Math.hypot(p.x, p.y) / 0.32) ** 2)) * smooth(0, 0.8, p.z);
};

export const MORE_SHAPES = {
  fusilli: lazy(fusilli),
  broccoli: lazy(broccoli),
  almond: lazy((v) => {
    const g = solid({
      R: 1,
      hard: 22,
      detail: 13,
      tagSphere: 1,
      planes: [
        [0, 1, 0, 0.1],
        [0, -1, 0, 0.1],
      ],
      scale: [1.25, 0.75, 0.74],
      bump: 0.02,
      freq: 2.4,
      salt: v * 3,
    });
    each(g, (p) => {
      p.z *= 1 - 0.5 * smooth(0, 1.25, p.x);
      p.y += (0.05 + v * 0.05) * p.x * p.x;
    });
    return flat(curvature(g));
  }),
  beet: lazy((v) => {
    reseed(130 + v);
    return solid({
      R: 0.82,
      hard: 26,
      detail: 13,
      planes: cube(0.12),
      bump: 0.012,
      freq: 2,
      salt: v * 4,
    });
  }),
  orange: lazy((v) => disc(0.13, v + 1, v === 2 ? {} : { arc: Math.PI })),
  feta: lazy((v) => {
    reseed(170 + v);
    const g = solid({
      R: 0.74,
      hard: 15,
      detail: 15,
      planes: cube(0.17),
      bump: 0.045,
      freq: 2.8,
      salt: v * 5,
    });
    rough(g, 0.016, 11, v);
    return flat(curvature(g));
  }),
  arugula: lazy((v) =>
    leaf({
      w: 0.36 + v * 0.03,
      l: 1.65,
      ruffle: 0.06,
      waves: 13,
      curl: 0.45 + v * 0.2,
      cup: 0.4,
      torn: 0.25,
      lobes: 0.72,
      round: 1.5,
      nu: 22,
      nv: 96,
      salt: 3 + v * 5,
    }),
  ),
  shrimp: lazy(shrimp),
  pea: lazy((v) => {
    const g = solid({ R: 1, detail: 10, bump: 0.06, freq: 1.6, salt: v * 5 + 1 });
    each(g, (p) => {
      p.multiplyScalar(1 - 0.12 * Math.exp(-((p.x ** 2 + p.z ** 2) / 0.07)) * clamp(p.y));
    });
    return flat(curvature(g));
  }),
  empanada: lazy(empanada),
  strawberry: lazy((v) => {
    if (v < 2) return half([0.84, 0.78, 1], 1, 0, v + 5, strawberryForm);
    const g = solid({
      R: 1,
      detail: 22,
      tagSphere: 1,
      scale: [0.84, 0.8, 1],
      bump: 0.03,
      freq: 1.4,
    });
    return flat(curvature(each(g, strawberryForm)));
  }),
  kiwi: lazy((v) => disc(0.12, v + 4, { oval: 0.88 })),
  blueberry: lazy((v) => {
    const g = solid({ R: 1, detail: 18, scale: [1, 0.86, 1], bump: 0.05, freq: 1.3, salt: v * 3 });
    each(g, (p) => {
      if (p.y < 0.3) return;
      // La coronita: cinco puntas alrededor de un hueco.
      const r = Math.hypot(p.x, p.z),
        point = 0.5 + 0.5 * Math.cos(Math.atan2(p.z, p.x) * 5);
      p.y += (0.1 + 0.13 * point) * Math.exp(-(((r - 0.36) / 0.075) ** 2));
      p.y -= 0.3 * smooth(0.36, 0.2, r);
    });
    return flat(curvature(g));
  }),
};
