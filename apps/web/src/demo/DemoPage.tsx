import type { DemoRole } from "@noon-kitchen/contracts";
import { useState } from "react";
import { useNavigate } from "react-router";
import { UserError } from "../api/send-json.js";
import { useSession } from "../session/session-context.js";
import { useReturnPath } from "../session/use-return-path.js";
import { Button } from "../ui/Button.js";
import { PageTitle } from "../ui/PageTitle.js";
import { SectionTitle } from "../ui/SectionTitle.js";
import { TextLink } from "../ui/TextLink.js";
import { enterDemo } from "./demo-api.js";
import { getLandingPath } from "./landing-path.js";
import { PhotoCredits } from "./PhotoCredits.js";

interface RoleOption {
  role: DemoRole;
  title: string;
  text: string;
  action: string;
}

const OPTIONS: RoleOption[] = [
  {
    role: "customer",
    title: "Cliente",
    text: "Elegí platos y horario, pagá de mentira y recibí el código para retirar.",
    action: "Entrar como cliente",
  },
  {
    role: "kitchen",
    title: "Cocina",
    text: "Mirá cuánto hay que preparar de cada plato y marcá los pedidos que ya están listos.",
    action: "Entrar como cocina",
  },
  {
    role: "counter",
    title: "Mostrador",
    text: "Entregá un pedido con su código, que está en «Mis pedidos» y en la cocina, o vendé sin reserva.",
    action: "Entrar como mostrador",
  },
  {
    role: "admin",
    title: "Administrador",
    text: "Armá el menú de la semana, cerrá un día o marcá un plato que se terminó, y reintentá los reembolsos que fallaron.",
    action: "Entrar como administrador",
  },
];

/** Entrada a la demo: un botón por rol, sin registrarse (RF-80). */
export function DemoPage() {
  const { refresh } = useSession();
  const navigate = useNavigate();
  const returnTo = useReturnPath();
  const [enteringRole, setEnteringRole] = useState<DemoRole | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  async function handleEnter(role: DemoRole): Promise<void> {
    setProblem(null);
    setEnteringRole(role);
    try {
      await enterDemo(role);
      await refresh();
      await navigate(getLandingPath(role, returnTo), { viewTransition: true });
    } catch (error: unknown) {
      if (!(error instanceof UserError)) throw error;
      setProblem(error.message);
    } finally {
      setEnteringRole(null);
    }
  }

  return (
    <>
      <title>Probar la demo · Noon Kitchen</title>
      <PageTitle>Probá Noon Kitchen</PageTitle>
      <p className="mt-4 max-w-prose">
        El local es ficticio y no se cobra nada. Entrá sin registrarte y cambiá de rol cuando
        quieras, sin perder tus pedidos. Una vez por día, la demo vuelve a empezar y se borra lo que
        cargaste.
      </p>
      <p className="mt-3 max-w-prose">
        Para ver un pedido de punta a punta, seguí el orden: reservalo como cliente, preparalo en la
        cocina y entregalo en el mostrador.
      </p>
      <p className="mt-3 max-w-prose">
        También podés ver qué pasa cuando el local no cumple: con un pedido pagado, entrá como
        administrador y cerrá ese día o marcá su plato como no disponible. El aviso te llega a «Ver
        mis emails», arriba de todo: la demo no envía ninguno de verdad.
      </p>
      <p role="alert" className="mt-4 font-semibold text-danger empty:hidden">
        {problem}
      </p>
      <ul className="mt-8 divide-y divide-rule border-y border-rule">
        {OPTIONS.map(({ role, title, text, action }) => (
          <li
            key={role}
            className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4 py-7"
          >
            <div className="max-w-sm">
              <SectionTitle>{title}</SectionTitle>
              <p className="mt-1">{text}</p>
            </div>
            <Button disabled={enteringRole !== null} onClick={() => void handleEnter(role)}>
              {enteringRole === role ? "Entrando…" : action}
            </Button>
          </li>
        ))}
      </ul>
      <section className="mt-10 max-w-prose">
        <SectionTitle>¿Y si veinte quieren la última vianda?</SectionTitle>
        <p className="mt-1">Mirá qué pasa cuando 20 personas la compran en el mismo momento.</p>
        <TextLink to="/demo/concurrencia">Hacer la prueba</TextLink>
      </section>
      <PhotoCredits />
    </>
  );
}
