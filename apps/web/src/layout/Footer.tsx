import { Logo } from "./Logo.js";

const TITLE_STYLE = "font-bold";
const TEXT_STYLE = "mt-1 text-page/80";

/** Pie con los datos del local. */
export function Footer() {
  return (
    <footer id="local" className="bg-ink text-page">
      <div className="mx-auto flex w-[min(72.5rem,91%)] flex-wrap items-start justify-between gap-x-12 gap-y-8 py-14">
        <Logo />
        <div>
          <h2 className={TITLE_STYLE}>El local</h2>
          <p className={TEXT_STYLE}>Córdoba, Argentina</p>
        </div>
        <div>
          <h2 className={TITLE_STYLE}>Retiros</h2>
          <p className={TEXT_STYLE}>Lunes a viernes, de 11:30 a 15</p>
        </div>
        <div>
          <h2 className={TITLE_STYLE}>Contacto</h2>
          <p className={TEXT_STYLE}>martin@noonkitchen.example</p>
        </div>
      </div>
    </footer>
  );
}
