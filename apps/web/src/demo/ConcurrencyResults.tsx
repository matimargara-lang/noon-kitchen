import type { ConcurrencyAttempt, ConcurrencyResult } from "@noon-kitchen/contracts";
import { Panel } from "../ui/Panel.js";
import { SectionTitle } from "../ui/SectionTitle.js";
import { describeResult } from "./describe-result.js";

/** Cómo le fue a cada persona, en el orden en que tuvo respuesta. */
export function ConcurrencyResults({ result }: { result: ConcurrencyResult }) {
  const { title, detail } = describeResult(result);

  return (
    <div className="mt-8">
      <Panel>
        <SectionTitle>{title}</SectionTitle>
        <p className="mt-2 max-w-prose">{detail}</p>
        <p className="mt-6 text-sm">Cuánto tardó en saberlo cada una, en milisegundos:</p>
        <ol className="mt-3 grid grid-cols-2 gap-2 @md:grid-cols-3 @xl:grid-cols-4">
          {result.attempts.map((attempt) => (
            <AttemptItem key={attempt.buyer} attempt={attempt} />
          ))}
        </ol>
      </Panel>
    </div>
  );
}

function AttemptItem({ attempt }: { attempt: ConcurrencyAttempt }) {
  const { buyer, isConfirmed, milliseconds } = attempt;
  const colorStyle = isConfirmed ? "bg-ink text-page" : "bg-page";

  return (
    <li className={`rounded-xl px-3 py-2 ${colorStyle}`}>
      <span className="flex justify-between gap-2 font-bold">
        Persona {buyer}
        <span className="font-medium tabular-nums">{milliseconds}</span>
      </span>
      <span className="text-sm">{isConfirmed ? "La consiguió" : "Se agotó"}</span>
    </li>
  );
}
