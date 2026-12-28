/* global postMessage */
// Calcula las formas en un hilo aparte, para no trabar la página.
import { noiseData } from "./noise.js";
import { SHAPES } from "./shapes.js";

globalThis.onmessage = ({ data: [kind, v] }) => {
  if (kind === "noise") {
    const data = noiseData();
    postMessage(["noise", data], [data.buffer]);
    return;
  }
  const g = SHAPES[kind](v),
    out = {};
  for (const [name, a] of Object.entries(g.attributes)) out[name] = [a.array, a.itemSize];
  postMessage(
    [kind + v, out, g.index.array],
    [...new Set([...Object.values(out).map(([a]) => a.buffer), g.index.array.buffer])],
  );
};
postMessage(["ready"]);
