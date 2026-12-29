/** Sol del mediodía y nombre del local. */
export function Logo() {
  return (
    <span
      translate="no"
      className="flex items-center gap-2.5 font-title text-[1.4rem] font-extrabold tracking-tighter whitespace-nowrap sm:text-[1.7rem]"
    >
      <svg
        viewBox="0 0 48 40"
        aria-hidden="true"
        className="h-8 w-9 fill-none stroke-current stroke-[2.5] sm:h-9 sm:w-11"
        strokeLinecap="round"
      >
        <path className="fill-gold" d="M10 28a14 14 0 0 1 28 0Z" />
        <path d="M3 28h42M9 34h30M24 3v5M7 11l4 4M41 11l-4 4M2 20l4 1M46 20l-4 1M15 5l2 4M33 5l-2 4" />
      </svg>
      Noon Kitchen
    </span>
  );
}
