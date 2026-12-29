// Formas de los ingredientes. Solo geometría: también la usa la simulación, que corre en Node.
import {
  BufferAttribute,
  BufferGeometry,
  CapsuleGeometry,
  CatmullRomCurve3,
  Euler,
  ExtrudeGeometry,
  LatheGeometry,
  PlaneGeometry,
  Quaternion,
  Shape,
  TubeGeometry,
  Vector2,
  Vector3,
} from "three";
import { mergeGeometries, mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {
  reseed,
  rnd,
  mix,
  smooth,
  fbm,
  each,
  rough,
  curvature,
  flat,
  solid,
  cube,
  leaf,
  tube,
  taper,
  pool,
  merge,
  tagged,
  half,
  lazy,
} from "./geometry.js";
import { MORE_SHAPES } from "./more-shapes.js";

export const FLOOR = 0.16,
  RIM = 0.98;
export const WELLS = [
  [-2.74, -1.74, 0.2, 1.74],
  [0.42, -1.74, 2.74, -0.1],
  [0.42, 0.12, 2.74, 1.74],
];

function slice(salt) {
  // Tajada de pechuga: el contorno es la pechuga vista de costado; z es el grosor del corte.
  const g = solid({
    R: 1,
    hard: 9,
    detail: 20,
    planes: [
      [0, 0, 1, 0.3, 1],
      [0, 0, -1, 0.3, 1],
      [0.04, -1, 0, 0.52],
    ],
    scale: [1.18, 0.62, 0.62],
    bump: 0.035,
    freq: 2.6,
    salt,
  });
  each(g, (v) => {
    v.y *= 1 - 0.3 * smooth(-0.1, 1.25, v.x);
    v.y += 0.1 * Math.cos(v.x * 1.4 + salt);
    v.z += 0.09 * Math.sin(v.x * 1.7 + salt);
  });
  return flat(curvature(g));
}
function drumstick() {
  const prof = [
    [0, -1.02],
    [0.2, -1],
    [0.42, -0.88],
    [0.57, -0.66],
    [0.635, -0.38],
    [0.62, -0.08],
    [0.52, 0.2],
    [0.38, 0.46],
    [0.27, 0.68],
    [0.215, 0.86],
    [0.225, 0.97],
    [0.17, 1.03],
    [0.1, 1.02],
  ];
  const g0 = new LatheGeometry(
    new CatmullRomCurve3(prof.map(([x, y]) => new Vector3(x, y, 0)))
      .getPoints(90)
      .map((v) => new Vector2(Math.max(0.0001, v.x), v.y)),
    84,
  );
  g0.deleteAttribute("uv");
  g0.deleteAttribute("normal");
  const g = mergeVertices(g0, 1e-3);
  g.computeVertexNormals();
  each(g, (v) => {
    const a = Math.atan2(v.z, v.x),
      fold = smooth(0.35, 0.8, v.y) * (1 - smooth(0.9, 1.05, v.y));
    const k =
      1 +
      0.1 * Math.cos(a - 0.6) * smooth(-1, 0, -v.y) +
      fold * 0.045 * Math.sin(v.y * 27 + Math.sin(a * 2 + 1) * 3.2) * (0.6 + 0.4 * Math.sin(a + 2));
    v.x *= k;
    v.z *= k * 0.9;
    v.x += 0.12 * (v.y + 0.2) ** 2;
  });
  rough(g, 0.055, 2.3, 3);
  rough(g, 0.012, 9, 8);
  return flat(curvature(g));
}
const bone = () => {
  // Hueso con la punta apenas partida en dos, no un hueso de dibujo.
  const g = solid({
    R: 1,
    hard: 6,
    detail: 16,
    planes: [[0, 1, 0, 0.92]],
    scale: [0.115, 0.34, 0.1],
  });
  each(g, (v) => {
    const top = smooth(0.1, 0.27, v.y);
    v.x *= 1 + top * 0.55;
    v.z *= 1 + top * 0.25;
    v.y -= top * 0.05 * Math.exp(-((v.x / 0.045) ** 2));
  });
  rough(g, 0.008, 9, 1);
  return flat(curvature(g));
};
function quiche() {
  const R = 2.05,
    A = 0.37,
    list = [],
    H = 0.6;
  const wedge = (r, inset) => {
    const s = new Shape(),
      c = Math.cos(A) * r,
      d = Math.sin(A) * r;
    s.moveTo(inset, 0);
    for (let j = 1; j <= 44; j++) s.lineTo(mix(inset, c, j / 44), (d * j) / 44);
    s.absarc(0, 0, r, A, -A, true);
    for (let j = 43; j > 0; j--) s.lineTo(mix(inset, c, j / 44), (-d * j) / 44);
    s.closePath();
    return s;
  };
  const ext = (r, i, h, steps) => {
    const g = new ExtrudeGeometry(wedge(r, i), {
      depth: h,
      steps,
      curveSegments: 40,
      bevelEnabled: true,
      bevelSize: 0.018,
      bevelThickness: 0.018,
      bevelSegments: 2,
    }).rotateX(-Math.PI / 2);
    g.deleteAttribute("uv");
    g.deleteAttribute("normal");
    const m = mergeVertices(g, 1e-3);
    m.computeVertexNormals();
    return m;
  };
  const tag = (g, t) => {
    g.setAttribute(
      "aTag",
      new BufferAttribute(new Float32Array(g.attributes.position.count).fill(t), 1),
    );
    g.deleteAttribute("uv");
    return flat(g);
  };
  list.push(tag(rough(ext(R, 0, 0.07, 3), 0.014, 5), 0)); // masa de abajo
  list.push(tag(rough(ext(R - 0.07, 0.05, H - 0.16, 16), 0.02, 6).translate(0, 0.1, 0), 1)); // relleno
  const top = new PlaneGeometry(1, 1, 90, 60); // superficie gratinada
  each(top, (p) => {
    const k = p.x + 0.5,
      r = 0.05 + Math.pow(k, 0.8) * (R - 0.1),
      t = p.y * 2 * A,
      e = smooth(0.44, 0.5, Math.abs(p.y));
    p.set(
      Math.cos(t) * r,
      H + fbm(r * 5, t * 9, 2) * 0.13 - 0.035 - e * 0.05 + smooth(R - 0.4, R - 0.1, r) * 0.03,
      -Math.sin(t) * r,
    );
  });
  list.push(tag(top, 2));
  const prof = [
      [-0.1, 0],
      [0.02, 0],
      [0.09, 0.2],
      [0.13, 0.45],
      [0.15, 0.66],
      [0.1, 0.76],
      [0.02, 0.77],
      [-0.05, 0.7],
      [-0.09, 0.55],
      [-0.1, 0.3],
    ],
    np = prof.length,
    nt = 110,
    pos = [],
    idx = [];
  for (let i = 0; i <= nt; i++) {
    const t = mix(-A, A, i / nt),
      f = Math.sin(t * 58),
      up = 0.022 * Math.sin(t * 58 + 0.5);
    for (let j = 0; j < np; j++) {
      const [x, y] = prof[j],
        hi = smooth(0.1, 0.6, y),
        r = R + x + hi * 0.032 * f + (fbm(t * 14, y * 6, x * 5) - 0.5) * 0.05;
      pos.push(Math.cos(t) * r, y + hi * up + (fbm(t * 9, 3, y * 4) - 0.5) * 0.05, Math.sin(t) * r);
    }
  }
  for (let i = 0; i < nt; i++)
    for (let j = 0; j < np; j++) {
      const a = i * np + j,
        b = i * np + ((j + 1) % np),
        c = a + np,
        d = b + np;
      idx.push(a, b, c, b, d, c);
    }
  for (const [o, s] of [
    [0, 1],
    [nt * np, -1],
  ])
    for (let j = 1; j < np - 1; j++)
      idx.push(...(s > 0 ? [o, o + j + 1, o + j] : [o, o + j, o + j + 1]));
  const crust = new BufferGeometry();
  crust.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  crust.setIndex(idx);
  crust.computeVertexNormals();
  list.push(tag(curvature(crust), 0));
  return mergeGeometries(
    list.map((g) => {
      const k = new BufferGeometry();
      for (const n of ["position", "normal", "uv", "aCurve", "aTag"])
        k.setAttribute(n, g.attributes[n]);
      k.setIndex(g.index);
      return k;
    }),
  ).translate(-1.14, -0.36, 0);
}
/** Fideos que llenan el pozo: cada uno serpentea, choca con la pared y dobla. */
function noodles([x0, z0, x1, z1], layer) {
  reseed(700 + layer * 31);
  const W = (x1 - x0) / 2 - 0.1,
    D = (z1 - z0) / 2 - 0.1,
    list = [],
    fold = (v, m) => m * Math.sin((v / m) * 0.85) * 1.08;
  for (let i = 0; i < 44; i++) {
    const a = rnd(0, 6.3),
      cx = rnd(-0.55, 0.55) * W,
      cz = rnd(-0.5, 0.5) * D,
      r = rnd(0.22, 0.72),
      arc = rnd(3, 8.5),
      ph = rnd(0, 9),
      n = 18,
      base = layer * 0.13 + (i / 44) * 0.16,
      dx = rnd(-0.7, 0.7),
      dz = rnd(-0.4, 0.4),
      pts = [];
    for (let k = 0; k <= n; k++) {
      const s = k / n,
        t = a + s * arc,
        q = r * (1 + 0.22 * Math.sin(t * 1.7 + ph)),
        x = fold(cx + Math.cos(t) * q * 1.35 + dx * (s - 0.5), W),
        z = fold(cz + Math.sin(t) * q + dz * (s - 0.5), D),
        e = Math.max(Math.abs(x) / W, Math.abs(z) / D);
      pts.push(
        new Vector3(
          x,
          base +
            0.3 * (1 - e * e) * (0.5 + layer * 0.35) +
            0.07 * Math.sin(t * 2.6 + ph) +
            0.04 * Math.sin(t * 5 + ph * 2),
          z,
        ),
      );
    }
    const g = tube(pts, 66, 0.04 * rnd(0.9, 1.1), 6);
    const c = g.attributes.position.count,
      tag = new Float32Array(c).fill(rnd());
    g.setAttribute("aTag", new BufferAttribute(tag, 1));
    list.push(flat(g));
  }
  return mergeGeometries(list);
}
/** Gajo de limón cortado de punta a punta. En el corte, u va a lo largo y v del centro a la cáscara. */
function wedge() {
  const L = 0.66,
    R = 0.5,
    W = 0.62,
    up = 0.16,
    rim = (t) => Math.sin(t) ** 0.85 * R,
    long = (t) => -Math.cos(t) * L * (1 + 0.1 * Math.abs(Math.cos(t)) ** 9),
    list = [];
  const skin = new PlaneGeometry(1, 1, 44, 18);
  each(skin, (p) => {
    const t = (p.x + 0.5) * Math.PI,
      f = p.y * 2 * W,
      r = rim(t);
    p.set(long(t), up - Math.cos(f) * r, Math.sin(f) * r);
  });
  list.push([skin, 1, 0]);
  for (const s of [-1, 1]) {
    const g = new PlaneGeometry(1, 1, 44, 12),
      uv = g.attributes.uv;
    each(g, (p, i) => {
      const t = (p.x + 0.5) * Math.PI,
        k = p.y + 0.5,
        r = rim(t) * k;
      uv.setXY(i, p.x + 0.5, k);
      p.set(
        long(t),
        up - Math.cos(W) * r - 0.012 * Math.sin(k * Math.PI) * Math.sin(t),
        s * (Math.sin(W) * r - 0.01 * Math.sin(k * Math.PI)),
      );
    });
    list.push([g, 0, s]);
  }
  for (const [g, , s] of list) {
    const n = g.attributes.normal;
    let d = 0;
    for (let i = 0; i < n.count; i++) d += s ? n.getZ(i) * s + n.getY(i) : -n.getY(i);
    if (d < 0) {
      const x = g.index.array;
      for (let i = 0; i < x.length; i += 3) [x[i], x[i + 1]] = [x[i + 1], x[i]];
      g.computeVertexNormals();
    }
  }
  return merge(list.map(([g, t]) => tagged(g, t)));
}
/** Colchón de arroz: granos de verdad apoyados sobre una loma, más un fondo oscuro para que no se vea la bandeja. */
function ricebed(well, N, radius = 0.02, long = 0.1, caps = 3, sides = 7) {
  reseed(333);
  const [x0, z0, x1, z1] = well,
    w = (x1 - x0) / 2,
    d = (z1 - z0) / 2,
    hill = (x, z) => {
      const e = Math.max(Math.abs(x) / w, Math.abs(z) / d);
      return 0.58 + 0.03 * (1 - e * e) + (fbm(x * 3, 2, z * 3) - 0.5) * 0.16;
    };
  const base = pool(well, 14, (x, z) => hill(x, z) - 0.045),
    seedling = new CapsuleGeometry(radius, long, caps, sides).rotateZ(Math.PI / 2),
    sp = seedling.attributes.position,
    sn = seedling.attributes.normal,
    n = sp.count,
    pos = new Float32Array(N * n * 3),
    nor = new Float32Array(N * n * 3),
    tag = new Float32Array(N * n),
    at = [],
    idx = [],
    q = new Quaternion(),
    e = new Euler(),
    v = new Vector3();
  base.attributes.aTag.array.fill(-1);
  for (let i = 0; i < N; i++) {
    const x = rnd(-w + 0.03, w - 0.03),
      z = rnd(-d + 0.03, d - 0.03),
      y = hill(x, z) + rnd(-0.03, 0.03),
      s = rnd(0.88, 1.14),
      t = rnd();
    q.setFromEuler(e.set(0, rnd(0, 6.3), rnd(-0.45, 0.45), "YXZ"));
    for (let k = 0; k < n; k++) {
      const f = 1 - 0.4 * (sp.getX(k) / (radius + long / 2)) ** 2,
        o = (i * n + k) * 3;
      v.set(sp.getX(k), sp.getY(k) * f, sp.getZ(k) * f)
        .multiplyScalar(s)
        .applyQuaternion(q);
      pos.set([v.x + x, v.y + y, v.z + z], o);
      v.fromBufferAttribute(sn, k).applyQuaternion(q);
      nor.set([v.x, v.y, v.z], o);
      tag[i * n + k] = t;
      at.push(x, z);
    }
    for (const k of seedling.index.array) idx.push(k + i * n);
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(pos, 3));
  g.setAttribute("normal", new BufferAttribute(nor, 3));
  g.setAttribute("aTag", new BufferAttribute(tag, 1));
  g.setAttribute("uv", new BufferAttribute(new Float32Array(at), 2));
  g.setIndex(idx);
  flat(g);
  return merge([base, g]);
}
const breaded = (salt, planes, scale) => {
  const g = solid({ R: 1.2, hard: 11, detail: 26, planes, scale, bump: 0.05, freq: 1.9, salt });
  rough(g, 0.03, 11, salt);
  rough(g, 0.018, 24, salt);
  return flat(curvature(g));
};

export const SHAPES = {
  ...MORE_SHAPES,
  romaine: lazy((v) =>
    leaf(
      [
        { w: 0.62, l: 1.3, ruffle: 0.15, waves: 15, curl: 0.5, cup: 0.34, torn: 0.5, salt: 1 },
        { w: 0.5, l: 1.45, ruffle: 0.16, waves: 18, curl: 0.7, cup: 0.5, torn: 0.6, salt: 4 },
        { w: 0.68, l: 1.0, ruffle: 0.18, waves: 12, curl: 0.35, cup: 0.25, torn: 0.8, salt: 8 },
      ][v],
    ),
  ),
  lettuce: (v) => SHAPES.romaine(v),
  basil: lazy((v) =>
    leaf({
      w: 0.42,
      l: 1.1,
      ruffle: 0.02,
      waves: 6,
      curl: 0.55,
      cup: v ? 0.5 : 0.25,
      round: 0.8,
      nu: 16,
      nv: 24,
      salt: v * 3,
    }),
  ),
  spinach: lazy((v) =>
    leaf({
      w: 0.42,
      l: 1.2,
      ruffle: 0.09,
      waves: 11,
      curl: 0.8,
      cup: 0.7 + v * 0.3,
      torn: 0.3,
      nu: 18,
      nv: 28,
      salt: 5 + v * 4,
    }),
  ),
  crouton: lazy((v) => {
    reseed(11 + v);
    return solid({
      R: 0.78,
      hard: 13,
      detail: 12,
      planes: cube(0.13),
      bump: 0.055,
      freq: 3.4,
      salt: v * 5,
    });
  }),
  chicken: lazy((v) => slice(v * 4 + 1)),
  parmesan: lazy((v) => {
    const g = new PlaneGeometry(1.5, 0.8, 26, 14).rotateX(-Math.PI / 2);
    each(g, (p) => {
      const e = (fbm(p.x * 3 + v * 7, 1, p.z * 3) - 0.5) * 0.3;
      p.x *= 1 + e;
      p.z *= 1 + e + 0.3 * Math.sin(p.x * 2 + v);
      p.y = 0.3 * p.x * p.x * (0.5 + v * 0.45) + 0.2 * p.z * p.z + 0.05 * Math.sin(p.x * 7 + v);
    });
    return flat(g);
  }),
  quiche: lazy(quiche),
  noodles: lazy((l) => noodles(WELLS[2], l)),
  carrot: lazy((v) => {
    reseed(40 + v);
    return solid({
      R: 1.6,
      hard: 16,
      detail: 9,
      planes: cube(0.05),
      scale: [2.9, 0.42, 0.42],
      bump: 0.02,
      freq: 3,
      salt: v,
    });
  }),
  pepper: lazy((v) =>
    taper(
      flat(
        tube(
          [
            [-1.2, 0, 0.3],
            [-0.5, 0.05, -0.1],
            [0.4, v * 0.16, -0.14],
            [1.25, 0, 0.32],
          ].map((a) => new Vector3(...a)),
          40,
          0.17,
          12,
        ),
      ),
      (p) => {
        p.y *= 0.62;
        p.z += 0.1 * Math.sin(p.x * 2 + v);
        p.y += 0.06 * Math.sin(p.x * 2.6 + v * 2);
      },
    ),
  ),
  scallion: lazy(() => {
    const g = new LatheGeometry(
      [
        [0.72, -0.34],
        [1, -0.36],
        [1.02, 0],
        [1, 0.36],
        [0.72, 0.34],
        [0.7, 0],
        [0.72, -0.34],
      ].map((a) => new Vector2(...a)),
      26,
    );
    return flat(
      each(g, (p) => {
        p.x *= 1.08;
        p.y += 0.06 * Math.sin(Math.atan2(p.z, p.x) * 2);
      }),
    );
  }),
  peanut: lazy((v) => {
    const g = solid({
      R: 1,
      hard: 12,
      detail: 10,
      planes: v ? [[0, -1, 0, 0.06, 1]] : [],
      scale: [1.4, 0.82, 0.78],
      bump: 0.05,
      freq: 2,
      salt: v,
    });
    return flat(
      curvature(
        each(g, (p) => {
          if (!v) p.multiplyScalar(1 - 0.09 * Math.exp(-((p.z / 0.12) ** 2)));
        }),
      ),
    );
  }),
  drumstick: lazy(drumstick),
  bone: lazy(bone),
  potato: lazy((v) =>
    solid({
      R: 1,
      hard: 13,
      detail: 16,
      tagSphere: 1,
      planes: [
        [
          [0.15, -0.2, 1, 0.16],
          [0.1, 1, -0.25, 0.2],
        ],
        [
          [0, 0.3, 1, 0.2],
          [0.9, -0.7, 0, 0.5],
        ],
        [
          [-0.8, 0.2, 0.4, 0.3],
          [0.2, 0.9, -0.5, 0.24],
          [1, 0, 0, 0.72],
        ],
      ][v],
      scale: [1.05, 0.72, 0.72],
      bump: 0.05,
      freq: 2.2,
      salt: v * 6,
    }),
  ),
  rosemary: lazy((v) => {
    reseed(5 + v);
    const pts = Array.from(
        { length: 6 },
        (_, i) =>
          new Vector3(0.12 * Math.sin(i * 0.9 + v * 2), 0.05 * Math.sin(i), -0.8 + i * 0.32),
      ),
      c = new CatmullRomCurve3(pts),
      list = [flat(new TubeGeometry(c, 24, 0.028, 6))];
    for (let i = 0; i < 46; i++) {
      const l = rnd(0.24, 0.4) * (1 - 0.45 * (i / 46)),
        n = new CapsuleGeometry(0.026, l, 3, 6).translate(0, l / 2, 0);
      each(n, (p) => {
        const k = 1 - smooth(l * 0.5, l + 0.03, p.y) * 0.75;
        p.x *= k * 1.35;
        p.z *= k * 0.6;
        p.z += p.y * p.y * 0.35;
      });
      list.push(
        flat(
          n
            .rotateX(rnd(0.55, 0.95))
            .rotateZ(i * 2.4 + rnd(-0.3, 0.3))
            .translate(...c.getPoint(i / 46).toArray()),
        ),
      );
    }
    return mergeGeometries(
      list.map((g) => {
        g.setIndex(g.index);
        return g;
      }),
    );
  }),
  rice: lazy((v) => {
    const g = new CapsuleGeometry(0.2, 0.95, 5, 10).rotateZ(Math.PI / 2);
    return flat(
      each(g, (p) => {
        const t = p.x / 0.68;
        p.y *= 1 - 0.45 * t * t;
        p.z *= 0.85 * (1 - 0.45 * t * t);
        p.y += (v ? 0.09 : 0.03) * p.x * p.x;
      }),
    );
  }),
  squash: lazy((v) => {
    reseed(61 + v);
    return solid({
      R: 0.76,
      hard: 14,
      detail: 12,
      planes: cube(0.14),
      bump: 0.03,
      freq: 2.6,
      salt: v * 3,
    });
  }),
  chickpea: lazy((v) => {
    const g = solid({ R: 1, detail: 11, bump: 0.05, freq: 1.8, salt: v * 4 });
    return flat(
      curvature(
        each(g, (p) => {
          const b = Math.exp(-((p.y / 0.4) ** 2 + (p.z / 0.32) ** 2)) * smooth(0.4, 1, p.x);
          p.x += b * 0.26;
          p.multiplyScalar(1 - 0.07 * Math.exp(-((p.z / 0.1) ** 2)) * smooth(-0.6, 0.6, p.x));
        }),
      ),
    );
  }),
  fish: lazy(() => {
    const g = solid({
      R: 1,
      hard: 7,
      detail: 40,
      planes: [
        [0, -1, 0, 0.62],
        [0, 1, 0, 0.72],
        [-1, 0, 0.12, 0.9],
      ],
      scale: [1.16, 0.19, 0.5],
      bump: 0.045,
      freq: 2.2,
    });
    each(g, (p) => {
      p.z *= 1 - 0.5 * smooth(-0.2, 1.15, p.x);
      p.z *= 1 + 0.12 * Math.sin(p.x * 5 + 1);
      p.y *= 1 - 0.35 * smooth(0.1, 1, p.x);
      p.z += 0.07 * Math.sin(p.x * 2);
      if (p.y > 0) {
        p.y -= 0.035 * Math.exp(-(((p.z - 0.04) / 0.035) ** 2)) * smooth(1, 0.3, p.x);
        const f = Math.abs(
          Math.sin((p.x * 1.1 + Math.abs(p.z) * 0.75 + 0.03 * Math.sin(p.z * 9)) * 10),
        );
        p.y -= (1 - smooth(0, 0.35, f)) * 0.014 * smooth(-0.95, -0.4, p.x);
      }
      p.y += 0.04 * Math.cos(p.x * 2);
    });
    return flat(curvature(g));
  }),
  lemon: lazy((v) =>
    v
      ? wedge()
      : solid({
          R: 1,
          hard: 26,
          detail: 22,
          tagSphere: 1,
          planes: [
            [0, 1, 0, 0.13],
            [0, -1, 0, 0.13],
          ],
          scale: [0.44, 0.42, 0.44],
        }),
  ),
  gnocchi: lazy((v) => {
    const g = solid({
      R: 1,
      hard: 7,
      detail: 24,
      planes: [
        [0, -1, 0, 0.7],
        [1, 0, 0, 0.94],
        [-1, 0, 0, 0.94],
      ],
      scale: [0.72, 0.44, 0.46],
      bump: 0.03,
      freq: 1.8,
      salt: v * 5,
    });
    each(g, (p) => {
      const up = smooth(-0.25, 0.1, p.y);
      p.multiplyScalar(1 + 0.045 * up * Math.sin(p.x * 29 + v));
      p.y -= (1 - up) * -0.14 * Math.exp(-((p.x / 0.3) ** 2 + (p.z / 0.24) ** 2));
    });
    return flat(curvature(g));
  }),
  tomato: lazy((v) =>
    v === 2
      ? solid({
          R: 1,
          detail: 18,
          tagSphere: 1,
          scale: [0.98, 0.94, 1.1],
          bump: 0.03,
          freq: 1.2,
          salt: 2,
        })
      : half([1, 0.96, 1.08], 1, 0, v),
  ),
  mozzarella: lazy((v) =>
    v
      ? half([1, 0.9, 0.96], 0, 1, v * 4)
      : solid({ R: 1, detail: 18, scale: [1, 0.86, 0.95], bump: 0.07, freq: 1.3, salt: 3 }),
  ),
  olive: lazy(() => {
    const pr = Array.from({ length: 25 }, (_, i) => {
      const t = mix(0.12, 0.88, i / 24) * Math.PI;
      return new Vector2(Math.sin(t) * 0.8 + (i === 0 || i === 24 ? -0.04 : 0), -Math.cos(t));
    });
    const hole = [new Vector2(0.26, 0.72), new Vector2(0.23, 0), new Vector2(0.26, -0.72), pr[0]];
    const g0 = new LatheGeometry([...pr, ...hole], 40);
    g0.deleteAttribute("uv");
    g0.deleteAttribute("normal");
    const g = mergeVertices(g0, 1e-3);
    g.computeVertexNormals();
    return flat(curvature(rough(g, 0.02, 2)));
  }),
  milanesa: lazy((v) =>
    breaded(
      v * 7 + 2,
      [
        [0, 1, 0, 0.17],
        [0, -1, 0, 0.17],
        ...(v < 2 ? [[0.1, 0, 1, v ? 0.3 : 0.12, 1]] : []),
        ...(v ? [[-0.1, 0, -1, v === 1 ? 0.3 : 0.12, 1]] : []),
      ],
      [0.92, 0.72, v === 1 ? 0.86 : 0.5],
    ),
  ),
  fry: lazy((v) => {
    reseed(90 + v);
    const g = solid({
      R: 1.9,
      hard: 15,
      detail: 13,
      planes: cube(0.03),
      scale: [
        [4.4, 0.62, 0.62],
        [3.4, 0.58, 0.66],
        [5, 0.6, 0.56],
      ][v],
      bump: 0.02,
      freq: 3,
      salt: v,
    });
    return flat(
      curvature(
        each(g, (p) => {
          p.y += 0.035 * p.x * p.x * (v - 0.6);
          p.z += 0.05 * Math.sin(p.x * 1.2 + v);
        }),
      ),
    );
  }),
  fleck: lazy((v) =>
    solid({
      R: 1,
      detail: 2,
      scale: v ? [1, 0.25, 0.6] : [1, 0.8, 0.9],
      bump: 0.2,
      freq: 2,
      salt: v,
    }),
  ),
  mash: lazy(() =>
    pool(WELLS[2], 44, (x, z, e) => {
      const r = Math.hypot(x * 0.85, z * 1.1),
        a = Math.atan2(z, x);
      return (
        0.6 +
        0.12 * (1 - e * e) +
        0.12 * Math.abs(Math.sin(r * 7.5 - a * 0.5)) * (1 - 0.6 * smooth(0.7, 1, e)) +
        (fbm(x * 3, 1, z * 3) - 0.5) * 0.14 +
        (fbm(x * 11, 4, z * 11) - 0.5) * 0.03
      );
    }),
  ),
  ricebed: lazy(() => ricebed(WELLS[1], 1500)),
  paella: lazy(() => ricebed(WELLS[0], 2900, 0.032, 0.1, 2, 6)),
  sauce: lazy(() =>
    pool(WELLS[0], 30, (x, z, e) => 0.36 + 0.05 * e + (fbm(x * 2.2, 5, z * 2.2) - 0.5) * 0.12),
  ),
  stream: lazy(() => {
    const g = new LatheGeometry(
      Array.from(
        { length: 40 },
        (_, i) => new Vector2(0.1 + 0.018 * Math.sin(i * 0.9) + 0.012 * Math.sin(i * 2.3), i / 39),
      ),
      18,
    );
    return flat(
      each(g, (p) => {
        p.x += 0.03 * Math.sin(p.y * 11);
        p.z += 0.03 * Math.cos(p.y * 9);
      }),
    );
  }),
  juices: lazy(() =>
    pool(WELLS[0], 16, (x, z, e) => 0.05 + 0.02 * e + (fbm(x * 2, 5, z * 2) - 0.5) * 0.03),
  ),
};
