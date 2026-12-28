import type { Tag } from "@noon-kitchen/contracts";

interface TagCheckboxesProps {
  name: string;
  tags: Tag[];
  selectedIds: ReadonlySet<string>;
}

export function TagCheckboxes({ name, tags, selectedIds }: TagCheckboxesProps) {
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] gap-x-4">
      {tags.map((tag) => (
        <label key={tag.id} className="flex min-h-11 items-center gap-3">
          <input
            type="checkbox"
            name={name}
            value={tag.id}
            defaultChecked={selectedIds.has(tag.id)}
            className="size-5 accent-brand"
          />
          {tag.name}
        </label>
      ))}
    </div>
  );
}
