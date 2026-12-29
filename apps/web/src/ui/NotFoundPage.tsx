import { MessagePage } from "./MessagePage.js";
import { TextLink } from "./TextLink.js";

export function NotFoundPage() {
  return (
    <MessagePage title="No encontramos esa página">
      <TextLink to="/">Volver al inicio</TextLink>
    </MessagePage>
  );
}
