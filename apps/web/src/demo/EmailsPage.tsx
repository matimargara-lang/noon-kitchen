import { getShopDate, getShopTime, type DemoEmail } from "@noon-kitchen/contracts";
import { useLoaded } from "../api/use-loaded.js";
import { useReloadOnReturn } from "../api/use-reload-on-return.js";
import { useSession } from "../session/session-context.js";
import { Button } from "../ui/Button.js";
import { ButtonLink } from "../ui/ButtonLink.js";
import { formatLongDate } from "../ui/format-date.js";
import { LoadedContent } from "../ui/LoadedContent.js";
import { PageTitle } from "../ui/PageTitle.js";
import { fetchDemoEmails } from "./demo-api.js";
import { splitLinks } from "./split-links.js";

/** Bandeja con los emails que se habrían enviado (RF-83). */
export function EmailsPage() {
  const { session } = useSession();

  return (
    <>
      <title>Emails · Noon Kitchen</title>
      <PageTitle>Tus emails</PageTitle>
      <p className="mt-4 max-w-prose">
        La demo no envía emails de verdad: quedan acá los que te habrían llegado con cualquiera de
        los roles que probaste. Solo los ves vos.
      </p>
      <div className="mt-8">
        {/* La `key` vuelve a cargar todo si cambia la persona. */}
        {session.status === "signed-in" && <Inbox key={session.user.email} />}
        {session.status === "signed-out" && (
          <ButtonLink to="/demo">Elegir un rol para empezar</ButtonLink>
        )}
      </div>
    </>
  );
}

function Inbox() {
  const { loaded, reload } = useLoaded(fetchDemoEmails);
  useReloadOnReturn(reload);

  return (
    <>
      <LoadedContent
        loaded={loaded}
        loadingText="Cargando emails…"
        problemText="No pudimos traer tus emails."
        onRetry={reload}
      >
        {(emails) => (emails.length === 0 ? <EmptyInbox /> : <EmailList emails={emails} />)}
      </LoadedContent>
      {loaded.status === "ready" && (
        <div className="mt-4">
          <Button variant="text" onClick={() => void reload()}>
            Actualizar
          </Button>
        </div>
      )}
    </>
  );
}

function EmptyInbox() {
  return (
    <p className="max-w-prose">
      Todavía no te llegó ninguno. Vas a recibir uno, por ejemplo, si como administrador cerrás un
      día en el que tenías un pedido pagado como cliente.
    </p>
  );
}

function EmailList({ emails }: { emails: DemoEmail[] }) {
  return (
    <ul className="divide-y divide-rule border-y border-rule">
      {emails.map(({ id, subject, body, sentAt }, index) => (
        <li key={id}>
          <details open={index === 0}>
            <summary className="min-h-11 cursor-pointer py-4">
              <span className="font-bold break-words">{subject}</span>
              <span className="block text-sm text-muted">{formatMoment(new Date(sentAt))}</span>
            </summary>
            <p className="max-w-prose pb-6 break-words whitespace-pre-line">
              <EmailBody body={body} />
            </p>
          </details>
        </li>
      ))}
    </ul>
  );
}

function EmailBody({ body }: { body: string }) {
  return splitLinks(body).map(({ text, isLink }) =>
    isLink ? (
      <a key={text} href={text} className="font-bold underline underline-offset-4">
        {text}
      </a>
    ) : (
      text
    ),
  );
}

/** «lunes, 4 de enero, 11:00». */
function formatMoment(moment: Date): string {
  return `${formatLongDate(getShopDate(moment))}, ${getShopTime(moment)}`;
}
