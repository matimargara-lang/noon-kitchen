import type { MouseEvent } from "react";

/** Cierra el menú (un popover) cuando se elige uno de sus enlaces. */
export function closeAfterNavigating(event: MouseEvent<HTMLElement>): void {
  if (event.target instanceof Element && event.target.closest("a")) {
    event.currentTarget.hidePopover();
  }
}
