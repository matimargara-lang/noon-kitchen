import { createServer, type IncomingMessage } from "node:http";

export interface Answer {
  status: number;
  content: object;
}

/** Responde un pedido. Si falla, el servidor contesta un 400 con el motivo. */
export type AnswerRequest = (request: IncomingMessage, url: URL, body: unknown) => Answer;

export interface FakeServer {
  url: string;
  close: () => void;
}

/** Un servicio externo de mentira, en esta computadora. */
export async function startFakeServer(answer: AnswerRequest): Promise<FakeServer> {
  const server = createServer((request, response) => {
    void readJson(request).then((body) => {
      let result: Answer;
      try {
        result = answer(request, new URL(request.url ?? "/", "http://localhost"), body);
      } catch (error: unknown) {
        result = { status: 400, content: { name: "validation_error", message: String(error) } };
      }
      response.writeHead(result.status, { "content-type": "application/json" });
      response.end(JSON.stringify(result.content));
    });
  });
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const address = server.address();
  if (address === null || typeof address === "string") throw new Error("El servidor no abrió.");
  return { url: `http://localhost:${address.port}`, close: () => server.close() };
}

async function readJson(request: IncomingMessage): Promise<unknown> {
  const text = (await request.toArray()).join("");
  return text === "" ? undefined : JSON.parse(text);
}
