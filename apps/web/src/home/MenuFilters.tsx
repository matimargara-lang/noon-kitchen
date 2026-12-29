import type { Tag } from "@noon-kitchen/contracts";
import { useRef } from "react";
import { Button } from "../ui/Button.js";
import { getFilterLabel } from "./menu-filters.js";

interface MenuFiltersProps {
  tags: Tag[];
  selectedIds: ReadonlySet<string>;
  onChange: (selectedIds: ReadonlySet<string>) => void;
}

export function MenuFilters({ tags, selectedIds, onChange }: MenuFiltersProps) {
  const groupRef = useRef<HTMLFieldSetElement>(null);

  function toggle(id: string): void {
    const next = new Set(selectedIds);
    if (!next.delete(id)) next.add(id);
    onChange(next);
  }

  function clear(): void {
    onChange(new Set());
    // El botón desaparece: sin esto, quien usa el teclado volvería al principio de la página.
    groupRef.current?.focus();
  }

  return (
    <fieldset ref={groupRef} tabIndex={-1}>
      <legend className="mb-2 font-semibold">¿Qué necesitás?</legend>
      <div className="flex flex-wrap items-center gap-2">
        {tags.map((tag) => (
          <FilterChip
            key={tag.id}
            label={getFilterLabel(tag)}
            isSelected={selectedIds.has(tag.id)}
            onToggle={() => toggle(tag.id)}
          />
        ))}
        {selectedIds.size > 0 && (
          <Button variant="text" onClick={clear}>
            Quitar filtros
          </Button>
        )}
      </div>
    </fieldset>
  );
}

interface FilterChipProps {
  label: string;
  isSelected: boolean;
  onToggle: () => void;
}

/**
 * Por dentro es una casilla: funciona con teclado y un lector de pantalla dice si está marcada.
 * La tilde ocupa el margen, así marcar un filtro no corre de lugar a los demás.
 */
function FilterChip({ label, isSelected, onToggle }: FilterChipProps) {
  return (
    <label className="relative min-h-11 cursor-pointer content-center rounded-full border border-line px-5 font-semibold hover:bg-quiet has-checked:border-ink has-checked:bg-ink has-checked:text-page has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus">
      <input type="checkbox" checked={isSelected} onChange={onToggle} className="sr-only" />
      {isSelected && (
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
          className="absolute inset-y-0 left-1.5 my-auto size-3 fill-none stroke-gold stroke-[3.5]"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m5 13 4.5 4.5L19 7" />
        </svg>
      )}
      {label}
    </label>
  );
}
