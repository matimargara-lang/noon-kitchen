const RAY_COUNT = 32;
const RAY_ANGLES = Array.from({ length: RAY_COUNT }, (_, index) => (index * 360) / RAY_COUNT);

/** Fondo de la portada: el sol del logo, en grande, sobre un horizonte. */
export function Sunrise() {
  return (
    <div
      aria-hidden="true"
      className="absolute inset-x-0 -top-40 bottom-0 -z-10 overflow-hidden rounded-b-[50%_2.75rem] bg-gold min-[50rem]:rounded-b-[50%_5.25rem]"
    >
      <svg
        viewBox="-520 -520 1040 1040"
        strokeLinecap="round"
        className="absolute -bottom-6 left-1/2 w-[min(118vw,37.5rem)] -translate-x-1/2 fill-sun stroke-sun stroke-[13] min-[50rem]:top-[calc(50%+2.5rem)] min-[50rem]:bottom-auto min-[50rem]:left-[calc(50%+min(36.25rem,45.5vw)*0.44)] min-[50rem]:w-[min(56.25rem,63vw)] min-[50rem]:-translate-y-1/2"
      >
        <circle r="424" stroke="none" />
        {RAY_ANGLES.map((angle, index) => (
          <path
            key={angle}
            d={index % 2 === 0 ? "M0-462V-512" : "M0-452V-488"}
            transform={`rotate(${angle})`}
            // En el celular, los rayos de arriba pasarían por detrás del título.
            className={angle < 78 || angle > 282 ? "max-[50rem]:hidden" : undefined}
          />
        ))}
      </svg>
    </div>
  );
}
