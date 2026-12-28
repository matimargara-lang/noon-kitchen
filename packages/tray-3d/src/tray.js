/* global devicePixelRatio, document, setTimeout, requestAnimationFrame, performance, ResizeObserver, IntersectionObserver, cancelAnimationFrame, AbortController */
import {
  AddEquation,
  BackSide,
  CanvasTexture,
  Color,
  CustomBlending,
  DirectionalLight,
  ExtrudeGeometry,
  Group,
  HalfFloatType,
  Mesh,
  MeshBasicMaterial,
  NeutralToneMapping,
  NoBlending,
  OneFactor,
  OrthographicCamera,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  RedFormat,
  Scene,
  ShaderMaterial,
  ShadowMaterial,
  Shape,
  SphereGeometry,
  Vector3,
  WebGLRenderer,
  WebGLRenderTarget,
} from "three";
import { attr, COUNT, FLOOR, loadDish, poseDish, RIM, WELLS } from "./food.js";
import { shape } from "./load.js";
import { HEIGHT, material, setNoise, uniforms } from "./materials.js";

function rounded([x0, z0, x1, z1], r) {
  const s = new Shape(),
    a = -z1,
    b = -z0;
  s.moveTo(x0 + r, a);
  s.lineTo(x1 - r, a);
  s.absarc(x1 - r, a + r, r, -Math.PI / 2, 0);
  s.lineTo(x1, b - r);
  s.absarc(x1 - r, b - r, r, 0, Math.PI / 2);
  s.lineTo(x0 + r, b);
  s.absarc(x0 + r, b - r, r, Math.PI / 2, Math.PI);
  s.lineTo(x0, a + r);
  s.absarc(x0 + r, a + r, r, Math.PI, 1.5 * Math.PI);
  return s;
}
const grow = ([a, b, c, d], n) => [a - n, b - n, c + n, d + n];
function slab(shape, y, h, material, bevel = 0) {
  const g = new ExtrudeGeometry(shape, {
    depth: h,
    curveSegments: 20,
    bevelEnabled: bevel > 0,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 5,
  });
  g.rotateX(-Math.PI / 2);
  g.translate(0, y, 0);
  const m = new Mesh(g, material);
  m.castShadow = m.receiveShadow = true;
  return m;
}
function makeTray() {
  const tray = new Group(),
    outer = [-3.02, -2.02, 3.02, 2.02],
    enamel = material("enamel"),
    add = (m) => {
      attr(m.geometry);
      tray.add(m);
    };
  const rim = rounded(outer, 0.56);
  WELLS.forEach((w) => rim.holes.push(rounded(w, 0.34)));
  add(slab(rim, RIM - 0.06, 0.03, enamel, 0.04));
  const wall = rounded(grow(outer, -0.02), 0.54);
  WELLS.forEach((w) => wall.holes.push(rounded(grow(w, 0.02), 0.34)));
  add(slab(wall, 0.1, RIM - 0.18, enamel, 0.03));
  add(slab(rounded(grow(outer, -0.14), 0.46), 0.03, 0.08, enamel, 0.03));
  WELLS.forEach((w) => add(slab(rounded(grow(w, 0.01), 0.34), FLOOR - 0.06, 0.04, enamel)));
  return tray;
}
/** Estudio de fotos: una ventana grande atrás, un rebote cálido al costado y el amarillo del panel alrededor. */
function studio(renderer) {
  const room = new Scene(),
    light = (color, power, w, h, x, y, z) => {
      const m = new Mesh(
        new PlaneGeometry(w, h),
        new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power) }),
      );
      m.position.set(x, y, z);
      m.lookAt(0, 0, 0);
      room.add(m);
    };
  room.add(
    new Mesh(
      new SphereGeometry(20, 24, 16),
      new MeshBasicMaterial({ color: new Color("#ffe3a0").multiplyScalar(0.62), side: BackSide }),
    ),
  );
  for (const x of [-7.4, -2.6]) for (const y of [8.6, 12]) light("#fffaf2", 12, 4.2, 3, x, y, -7); // ventana con parteluz: da brillos con forma
  light("#ffedd0", 4, 5, 8, 12, 5, 1);
  light("#fff6e6", 3.4, 14, 5, 0, 3, 13);
  const pm = new PMREMGenerator(renderer),
    env = pm.fromScene(room, 0.015).texture;
  pm.dispose();
  return env;
}
const SUN = new Vector3(-5.6, 10.5, -5.2),
  STILL = 40;
const halton = (i, b) => {
  let f = 1,
    r = 0;
  while (i > 0) {
    f /= b;
    r += f * (i % b);
    i = Math.floor(i / b);
  }
  return r;
};

/** Bandeja 3D. `canvas` cubre la portada; `stage` marca dónde va la bandeja. Solo dibuja cuando algo se mueve. */
export function createTray(canvas, stage, { still = false } = {}) {
  const renderer = new WebGLRenderer({
    canvas,
    alpha: true,
    antialias: false,
    powerPreference: "high-performance",
  });
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 0.92;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.setClearColor(0, 0);
  const scene = new Scene(),
    camera = new PerspectiveCamera(20, 1, 1, 60);
  scene.environment = studio(renderer);
  scene.environmentIntensity = 0.85;
  const sun = new DirectionalLight("#fff1d8", 3.2);
  sun.position.copy(SUN);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 3;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.012;
  Object.assign(sun.shadow.camera, {
    left: -4.6,
    right: 4.6,
    top: 4.6,
    bottom: -4.6,
    near: 1,
    far: 26,
  });
  scene.add(sun, sun.target);
  const root = new Group(),
    tray = makeTray();
  root.add(tray);
  scene.add(root);
  const ground = new Mesh(
    new PlaneGeometry(40, 30).rotateX(-Math.PI / 2),
    new ShadowMaterial({ opacity: 0.2, color: "#4a2c00" }),
  );
  ground.receiveShadow = true;
  scene.add(ground);
  const blob = document.createElement("canvas");
  blob.width = blob.height = 128;
  {
    const x = blob.getContext("2d"),
      g = x.createRadialGradient(64, 64, 18, 64, 64, 64);
    g.addColorStop(0, "rgba(60,34,0,.6)");
    g.addColorStop(1, "rgba(60,34,0,0)");
    x.fillStyle = g;
    x.fillRect(0, 0, 128, 128);
  }
  const contact = new Mesh(
    new PlaneGeometry(8.4, 6).rotateX(-Math.PI / 2),
    new MeshBasicMaterial({ map: new CanvasTexture(blob), transparent: true, depthWrite: false }),
  );
  contact.position.y = 0.005;
  root.add(contact);

  // Mapa de alturas visto desde arriba: con él cada ingrediente sabe qué lo tapa.
  const above = new WebGLRenderTarget(512, 352, { type: HalfFloatType, format: RedFormat });
  uniforms.uHeight.value = above.texture;
  const eye = new OrthographicCamera(
    -HEIGHT.w / 2,
    HEIGHT.w / 2,
    HEIGHT.d / 2,
    -HEIGHT.d / 2,
    0.1,
    HEIGHT.top + 1,
  );
  eye.position.y = HEIGHT.top;
  eye.rotation.x = -Math.PI / 2;
  tray.add(eye);
  const heightMaterial = new ShaderMaterial({
    side: 2,
    vertexShader: `varying float h; void main(){ vec4 p=vec4(position,1.);\n#ifdef USE_INSTANCING\np=instanceMatrix*p;\n#endif\np=modelViewMatrix*p; h=${HEIGHT.top.toFixed(1)}+p.z; gl_Position=projectionMatrix*p; }`,
    fragmentShader: "varying float h; void main(){ gl_FragColor=vec4(h,0.,0.,1.); }",
  });
  // En movimiento se ve un cuadro; en reposo se promedian varios con la luz apenas corrida: sombras de ventana, no de foco.
  const shot = new WebGLRenderTarget(4, 4, { type: HalfFloatType, samples: 4 }),
    sum = new WebGLRenderTarget(4, 4, { type: HalfFloatType, depthBuffer: false });
  const flat = new OrthographicCamera(-1, 1, 1, -1, 0, 1),
    quad = new Mesh(new PlaneGeometry(2, 2)),
    full = new Scene().add(quad),
    vertexShader = "varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }";
  const addUp = new ShaderMaterial({
    uniforms: { t: { value: shot.texture } },
    vertexShader,
    fragmentShader:
      "varying vec2 v; uniform sampler2D t; void main(){ gl_FragColor=min(texture2D(t,v),vec4(24.)); }",
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    blending: CustomBlending,
    blendEquation: AddEquation,
    blendSrc: OneFactor,
    blendDst: OneFactor,
  });
  const develop = new ShaderMaterial({
    uniforms: { t: { value: sum.texture }, n: { value: 1 } },
    vertexShader,
    fragmentShader:
      "varying vec2 v; uniform sampler2D t; uniform float n; void main(){ vec4 c=texture2D(t,v)/n; gl_FragColor=vec4(c.rgb/max(c.a,1e-4),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\ngl_FragColor=vec4(gl_FragColor.rgb*c.a,c.a); }",
    depthTest: false,
    depthWrite: false,
    blending: NoBlending,
  });

  const dishes = [],
    REST = -0.39;
  const loading = [],
    dish = (i) => dishes[i];
  /** Prepara un plato sin trabar: formas en otro hilo y materiales compilados antes de mostrarlo. */
  const ensure = (i) =>
    (loading[i] ??= loadDish(i).then(async (d) => {
      if (disposed) return;
      d.group.visible = false;
      poseDish(d, 0, "rest");
      await compile(d.group, scene);
      if (disposed) return;
      tray.add(d.group);
      dishes[i] = d;
    }));
  const PER_MENU = 3,
    dishesOf = (menu) => {
      const first = (menu * PER_MENU) % COUNT;
      return new Set([first, first + 1, first + 2]);
    };
  const has = (ids) => [...ids].every((i) => dishes[i]);
  async function compile(what, target) {
    renderer.setRenderTarget(shot);
    const done = renderer.compileAsync(what, camera, target);
    renderer.setRenderTarget(null);
    await done;
  }
  let selected = new Set(),
    playing = [],
    stageT = 1,
    phase = "in",
    turn = 0,
    speed = 0,
    held = false,
    aimX = 0,
    aimY = 0,
    tiltX = 0,
    tiltY = 0,
    frame = 0,
    last = 0,
    visible = true,
    samples = 0,
    view0 = null;
  const IN = 0.95,
    OUT = 0.5,
    SERVE = 0.62;
  let ready = false,
    disposed = false;
  function play(i, wait) {
    const d = dish(i);
    playing = playing.filter((a) => a.i !== i);
    d.group.visible = true;
    playing.push({ i, t: -wait, end: d.length + 0.05 });
    poseDish(d, -wait, "in");
  }
  let away = 10.5;
  function place() {
    const k = stageT,
      ease = phase === "in" ? 1 - (1 - k) ** 3 : 1 - k ** 2.4,
      off = 1 - ease,
      settle = phase === "in" ? Math.sin(Math.min(1, k * 1.15) * Math.PI * 2.5) * (1 - k) ** 2 : 0;
    root.position.x = away * off;
    root.rotation.y = REST + (phase === "in" ? -0.55 : 0.35) * off + turn + tiltY;
    tray.rotation.set(tiltX, 0, 0.02 * settle);
    tray.position.y = 2 * Math.abs(tiltX) + 0.05 * Math.abs(settle);
  }
  function draw(accumulate = false) {
    if (!ready || disposed) return;
    if (!accumulate) samples = 0;
    place();
    const i = samples,
      jitter = accumulate && i > 0,
      r = jitter ? 0.95 * Math.sqrt(halton(i, 2)) : 0,
      a = halton(i, 3) * 6.2832;
    sun.position.set(
      SUN.x + r * Math.cos(a),
      SUN.y + r * 0.4 * Math.sin(a),
      SUN.z + r * Math.sin(a),
    );
    uniforms.uFrame.value = i;
    root.updateMatrixWorld(true);
    uniforms.uToTray.value.copy(tray.matrixWorld).invert();
    if (!jitter) {
      ground.visible = contact.visible = false;
      scene.overrideMaterial = heightMaterial;
      renderer.setRenderTarget(above);
      renderer.clear();
      renderer.render(scene, eye);
      scene.overrideMaterial = null;
      ground.visible = contact.visible = true;
    }
    if (view0) {
      const [w, h, x, y] = view0,
        dx = jitter ? halton(i, 5) - 0.5 : 0,
        dy = jitter ? halton(i, 7) - 0.5 : 0,
        p = renderer.getPixelRatio();
      camera.setViewOffset(w, h, x + dx / p, y + dy / p, w, h);
    }
    renderer.shadowMap.needsUpdate = true;
    renderer.setRenderTarget(shot);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.setRenderTarget(sum);
    renderer.autoClear = false;
    if (!i) renderer.clear();
    quad.material = addUp;
    renderer.render(full, flat);
    renderer.autoClear = true;
    samples++;
    develop.uniforms.n.value = samples;
    quad.material = develop;
    renderer.setRenderTarget(null);
    renderer.render(full, flat);
  }
  function serve(wait) {
    dishes.forEach((d) => d && (d.group.visible = false));
    playing = [];
    for (const i of selected) {
      if (still) {
        dish(i).group.visible = true;
        poseDish(dish(i), 0, "rest");
      } else play(i, wait + (i % 3) * 0.12);
    }
  }
  function step(dt) {
    if (stageT < 1) {
      stageT = Math.min(1, stageT + dt / (phase === "in" ? IN : OUT));
    }
    if (stageT === 1 && phase === "out") {
      if (!has(selected)) return Promise.all([...selected].map(ensure)).then(() => request());
      phase = "in";
      stageT = 0;
      turn = speed = 0;
      serve(SERVE);
    }
    playing = playing.filter((a) => {
      a.t += dt;
      poseDish(dishes[a.i], a.t, "in");
      if (a.t < a.end) return true;
      poseDish(dishes[a.i], 0, "rest");
      return false;
    });
    if (!held) {
      const decay = Math.exp(-4 * dt);
      turn += (speed * (1 - decay)) / 4;
      speed *= decay;
    }
    const follow = 1 - Math.exp(-7 * dt);
    tiltX += (aimX - tiltX) * follow;
    tiltY += (aimY - tiltY) * follow;
  }
  const busy = () =>
    stageT < 1 ||
    playing.length > 0 ||
    Math.abs(speed) > 0.01 ||
    Math.abs(aimX - tiltX) + Math.abs(aimY - tiltY) > 0.0015;
  let idle = false;
  function tick(now) {
    frame = 0;
    const dt = Math.max(0, Math.min(0.1, (now - last) / 1000));
    last = now;
    if (busy() || !idle) {
      step(dt);
      idle = !busy();
      draw();
    } else draw(true);
    if (busy() || samples < STILL) request(true);
  }
  function request(keep) {
    if (keep !== true) idle = false;
    if (visible && ready && !disposed && !frame) {
      frame = requestAnimationFrame(tick);
      if (performance.now() - last > 100) last = performance.now();
    }
  }

  function resize() {
    const c = canvas.getBoundingClientRect(),
      r = stage.getBoundingClientRect();
    if (!c.width || !r.width) return;
    renderer.setPixelRatio(
      Math.min(devicePixelRatio, 2.25, Math.max(1, Math.sqrt(1.8e6 / (c.width * c.height)))),
    ); // nítida en el celular, sin pasarse de píxeles
    renderer.setSize(c.width, c.height, false);
    shot.setSize(canvas.width, canvas.height);
    sum.setSize(canvas.width, canvas.height);
    const px = Math.min(r.width / 7.85, r.height / 5.75),
      far = 19;
    camera.aspect = c.width / c.height;
    camera.fov = (2 * Math.atan(c.height / px / 2 / far) * 180) / Math.PI;
    camera.position.set(0, 0.55 + far * Math.sin(0.93), far * Math.cos(0.93));
    camera.lookAt(0, 0.55, 0);
    away = (c.right - (r.left + r.width / 2)) / px + 5.4; // hasta quedar fuera de la pantalla
    view0 = [
      c.width,
      c.height,
      c.width / 2 - (r.left - c.left + r.width / 2),
      c.height / 2 - (r.top - c.top + r.height / 2),
    ];
    camera.setViewOffset(view0[0], view0[1], view0[2], view0[3], view0[0], view0[1]);
    idle = false;
    draw();
    request();
  }
  const watch = new ResizeObserver(resize);
  watch.observe(canvas);
  watch.observe(stage);

  const view = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) request();
  });
  view.observe(stage);
  const listening = new AbortController(),
    { signal } = listening;
  if (!still) {
    let x, at, pointer;
    stage.addEventListener(
      "pointerdown",
      (e) => {
        if (!e.isPrimary || e.button !== 0) return;
        pointer = e.pointerId;
        held = true;
        x = e.clientX;
        at = e.timeStamp;
        speed = aimX = aimY = 0;
        stage.setPointerCapture(pointer);
        request();
      },
      { signal },
    );
    stage.addEventListener(
      "pointermove",
      (e) => {
        if (!e.isPrimary) return;
        const rect = stage.getBoundingClientRect();
        if (held && pointer === e.pointerId) {
          const delta = ((e.clientX - x) * Math.PI * 1.6) / rect.width;
          const dt = Math.max(0.005, (e.timeStamp - at) / 1000);
          turn += delta;
          speed += (delta / dt - speed) * (1 - Math.exp(-dt * 22));
          x = e.clientX;
          at = e.timeStamp;
        } else if (!held && e.pointerType === "mouse") {
          aimX = ((e.clientY - rect.top) / rect.height - 0.5) * 0.14;
          aimY = ((e.clientX - rect.left) / rect.width - 0.5) * 0.38;
        }
        request();
      },
      { signal },
    );
    stage.addEventListener(
      "pointerleave",
      () => {
        aimX = aimY = 0;
        request();
      },
      { signal },
    );
    const release = (e) => {
      if (!held || e.pointerId !== pointer) return;
      held = false;
      speed =
        e.type === "pointerup"
          ? Math.max(-5, Math.min(5, speed)) * Math.exp(-(e.timeStamp - at) / 65)
          : 0;
      request();
    };
    for (const name of ["pointerup", "pointercancel", "lostpointercapture"])
      stage.addEventListener(name, release, { signal });
  }
  /** Hace entrar la bandeja desde el costado y sirve lo elegido. */
  function enter() {
    turn = speed = tiltX = tiltY = aimX = aimY = 0;
    phase = "in";
    stageT = still ? 1 : 0;
    serve(SERVE);
    idle = false;
    draw();
    request();
  }
  return {
    async open(menu) {
      selected = dishesOf(menu);
      resize();
      setNoise(await shape("noise"));
      if (disposed) return;
      await Promise.all([compile(scene), ...[...selected].map(ensure)]);
      if (disposed) return;
      // Mientras carga se puede elegir otro menú, incluso más de una vez.
      while (!has(selected)) {
        await Promise.all([...selected].map(ensure));
        if (disposed) return;
      }
      ready = true;
      resize();
      enter();
      canvas.dataset.ready = "";
      // Los otros menús se preparan después, de a un plato, cuando la bandeja ya está quieta.
      const rest = Array.from({ length: COUNT }, (_, i) => i).filter((i) => !dishes[i]);
      const next = () => {
        if (disposed || !rest.length) return;
        if (busy()) return setTimeout(next, 400);
        ensure(rest.shift()).then(() => setTimeout(next, 60));
      };
      setTimeout(next, still ? 200 : 3600);
    },
    change(menu) {
      selected = dishesOf(menu);
      if (!ready) return;
      if (still) {
        if (has(selected)) enter();
        else
          Promise.all([...selected].map(ensure)).then(() => {
            if (!disposed && has(selected)) enter();
          });
        return;
      }
      if (phase === "out" && stageT < 1) return;
      phase = "out";
      stageT = 0;
      request();
    },
    dispose() {
      listening.abort();
      disposed = true;
      cancelAnimationFrame(frame);
      watch.disconnect();
      view.disconnect();
      for (const t of [above, shot, sum]) t.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
