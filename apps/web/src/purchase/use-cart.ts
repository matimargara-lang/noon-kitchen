import { useSyncExternalStore } from "react";
import { withQuantity, type CartItem } from "./cart.js";
import { getCart, saveCart, subscribeToCart } from "./cart-store.js";

/** Lo que se va eligiendo antes de comprar. Se comparte en toda la web y queda en el navegador. */
export function useCart(): {
  items: CartItem[];
  setQuantity: (item: CartItem) => void;
  remove: (removed: CartItem[]) => void;
} {
  const items = useSyncExternalStore(subscribeToCart, getCart);
  return {
    items,
    setQuantity: (item) => saveCart(withQuantity(getCart(), item)),
    remove: (removed) => {
      const ids = new Set(removed.map((item) => item.dailyDishId));
      saveCart(getCart().filter((item) => !ids.has(item.dailyDishId)));
    },
  };
}
