import type { Tag } from "@noon-kitchen/contracts";
import { ChoiceField } from "../ui/ChoiceField.js";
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
      <legend className="font-semibold">Mostrar solo platos</legend>
      <div className="flex flex-wrap gap-x-6">
        {tags.map((tag) => (
          <ChoiceField
            key={tag.id}
            type="checkbox"
            checked={selectedIds.has(tag.id)}
            onChange={() => toggle(tag.id)}
          >
            {getFilterLabel(tag)}
          </ChoiceField>
        ))}
      </div>
    </fieldset>
  );
}
