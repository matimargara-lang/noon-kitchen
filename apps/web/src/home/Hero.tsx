import { useSectionLink } from "../layout/use-section-link.js";
import { describeHours } from "../pickup/describe-hours.js";
import { useShopHours } from "../pickup/shop-hours-context.js";
import { ButtonLink } from "../ui/ButtonLink.js";
import { Sunrise } from "./Sunrise.js";
import { TrayStage } from "./TrayStage.js";

/** Portada: qué es Noon Kitchen y cómo empezar. */
export function Hero({ trayMenu }: { trayMenu: number }) {
  const getLinkProps = useSectionLink();
  const { hours } = useShopHours();

  return (
    <section className="relative isolate">
      <Sunrise />
      <div className="relative mx-auto w-[min(72.5rem,91%)] pt-6 pb-20 min-[50rem]:flex min-[50rem]:min-h-140 min-[50rem]:items-center min-[50rem]:pt-5 min-[50rem]:pb-22">
        <div className="pointer-events-none relative z-10 text-center min-[50rem]:text-left">
          <h1 className="font-title text-[clamp(2.6rem,6.15vw,5.1rem)] leading-[1.04] font-extrabold tracking-[-0.045em]">
            Tu almuerzo,
            <br />
            sin la fila.
          </h1>
          <p className="mx-auto mt-5 mb-6 max-w-[22rem] text-[1.06rem] leading-relaxed min-[50rem]:mx-0">
            Elegí tu vianda, pagá online y retirala en el local{hours && ` ${describeHours(hours)}`}
            .
          </p>
          <div className="pointer-events-auto inline-block">
            <ButtonLink {...getLinkProps("menu")}>Elegir mi vianda</ButtonLink>
          </div>
        </div>
        <TrayStage menu={trayMenu} />
      </div>
    </section>
  );
}
