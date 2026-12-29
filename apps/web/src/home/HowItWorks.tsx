import type { ReactNode } from "react";
import { SectionTitle } from "../ui/SectionTitle.js";

interface Step {
  title: string;
  text: string;
  icon: ReactNode;
}

const STEPS: Step[] = [
  {
    title: "Elegí",
    text: "Buscá el día que te conviene y armá tu pedido antes de las 11.",
    icon: <path d="M3 16a9 9 0 0 1 18 0M2 16h20M4 20h16M12 7V4m-2 0h4" />,
  },
  {
    title: "Pagá",
    text: "Elegí un horario de retiro para cada día y pagá online.",
    icon: (
      <>
        <rect x="2" y="5" width="20" height="14" rx="3" />
        <path d="M2 10h20M6 15h3" />
      </>
    ),
  },
  {
    title: "Retirá",
    text: "Vení al local en tu turno y mostrá el código de tu pedido.",
    icon: <path d="M4 7h16l1 14H3L4 7ZM8 10V6a4 4 0 0 1 8 0v4" />,
  },
];

export function HowItWorks() {
  return (
    <section
      id="como-funciona"
      className="mt-16 rounded-t-[50%_2.75rem] bg-band pt-20 pb-16 text-center min-[50rem]:mt-24 min-[50rem]:rounded-t-[50%_5.25rem] min-[50rem]:pt-26 min-[50rem]:pb-24"
    >
      <div className="mx-auto w-[min(72.5rem,91%)]">
        <SectionTitle size="large">¿Cómo funciona?</SectionTitle>
        <ol className="mt-12 grid gap-10 min-[50rem]:grid-cols-3 min-[50rem]:gap-0 min-[50rem]:divide-x min-[50rem]:divide-rule">
          {STEPS.map(({ title, text, icon }) => (
            <li key={title} className="px-4">
              <div className="mx-auto grid size-15 place-items-center rounded-full bg-gold">
                <svg
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  className="size-7 fill-none stroke-current stroke-[1.8]"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  {icon}
                </svg>
              </div>
              <h3 className="mt-4 font-title text-[1.75rem] font-extrabold tracking-tight">
                {title}
              </h3>
              <p className="mx-auto mt-2 max-w-68 text-muted">{text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
