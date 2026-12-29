import { createInterface } from "node:readline";
import { Writable } from "node:stream";

/** Hace cada pregunta en la terminal y devuelve las respuestas, sin mostrar lo que se escribe. */
export async function readHiddenLines(questions: string[]): Promise<string[]> {
  const silentOutput = new Writable({ write: (_chunk, _encoding, done) => done() });
  const terminal = createInterface({
    input: process.stdin,
    output: silentOutput,
    terminal: process.stdin.isTTY,
  });
  terminal.on("SIGINT", () => process.exit(130));

  const lines = terminal[Symbol.asyncIterator]();
  const answers: string[] = [];
  for (const question of questions) {
    process.stdout.write(question);
    const line = await lines.next();
    process.stdout.write("\n");
    answers.push(line.done ? "" : line.value);
  }
  terminal.close();
  return answers;
}
