import type { Tag } from "@noon-kitchen/contracts";
import { ChoiceField } from "../ui/ChoiceField.js";

interface TagCheckboxesProps {
  name: string;
  tags: Tag[];
  selectedIds: ReadonlySet<string>;
}

export function TagCheckboxes({ name, tags, selectedIds }: TagCheckboxesProps) {
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] gap-x-4">
      {tags.map((tag) => (
        <ChoiceField
          key={tag.id}
          type="checkbox"
          name={name}
          value={tag.id}
          defaultChecked={selectedIds.has(tag.id)}
        >
          {tag.name}
        </ChoiceField>
      ))}
    </div>
  );
}
