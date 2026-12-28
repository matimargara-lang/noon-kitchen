import type { Tag } from "@noon-kitchen/contracts";
import { getFilterLabel } from "./menu-filters.js";

interface MenuFiltersProps {
  tags: Tag[];
  selectedIds: ReadonlySet<string>;
  onChange: (selectedIds: ReadonlySet<string>) => void;
}

export function MenuFilters({ tags, selectedIds, onChange }: MenuFiltersProps) {
  function toggle(id: string): void {
    const next = new Set(selectedIds);
    if (!next.delete(id)) next.add(id);
    onChange(next);
  }

  return (
    <fieldset className="mt-6">
      <legend className="font-medium">Mostrar solo platos</legend>
      <div className="flex flex-wrap gap-x-6">
        {tags.map((tag) => (
          <label key={tag.id} className="flex min-h-11 items-center gap-3">
            <input
              type="checkbox"
              checked={selectedIds.has(tag.id)}
              onChange={() => toggle(tag.id)}
              className="size-5 accent-brand"
            />
            {getFilterLabel(tag)}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
