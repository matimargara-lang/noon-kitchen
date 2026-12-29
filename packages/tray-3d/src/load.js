/* global Worker, URL, setTimeout, clearTimeout */
// Pide las formas al hilo aparte. Si el navegador no lo permite, las calcula acá, de a una y con pausas.
import { BufferAttribute, BufferGeometry } from "three";
import { noiseData } from "./noise.js";
import { SHAPES } from "./shapes.js";
const got = {},
  wait = {};
let worker;
const settle = (key, value) => {
  wait[key]?.(value);
  delete wait[key];
};
function start() {
  worker ??= new Promise((ok) => {
    try {
      const w = new Worker(new URL("./worker.js", import.meta.url), { type: "module" }),
        late = setTimeout(() => ok(null), 4000);
      w.onmessage = ({ data: [key, attrs, index] }) => {
        if (key === "ready") {
          clearTimeout(late);
          return ok(w);
        }
        if (key === "noise") return settle(key, attrs);
        const g = new BufferGeometry();
        for (const [name, [array, size]] of Object.entries(attrs))
          g.setAttribute(name, new BufferAttribute(array, size));
        g.setIndex(new BufferAttribute(index, 1));
        settle(key, g);
      };
      w.onerror = () => {
        clearTimeout(late);
        ok(null);
      };
    } catch {
      ok(null);
    }
  });
  return worker;
}
export function shape(kind, v = 0) {
  const key = kind + v;
  return (got[key] ??= start().then(
    (w) =>
      new Promise((ok) => {
        if (w) {
          wait[kind === "noise" ? kind : key] = ok;
          w.postMessage([kind, v]);
        } else setTimeout(() => ok(kind === "noise" ? noiseData() : SHAPES[kind](v)));
      }),
  ));
}
