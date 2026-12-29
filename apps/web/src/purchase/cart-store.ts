import { cartSchema, type CartItem } from "./cart.js";

const STORAGE_KEY = "noon-kitchen.pedido";

const listeners = new Set<() => void>();
let cart = parseCart(readStorage());

/** Lo elegido. Devuelve la misma lista mientras no cambie, como pide `useSyncExternalStore`. */
export function getCart(): CartItem[] {
  return cart;
}

export function saveCart(items: CartItem[]): void {
  cart = items;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch (error: unknown) {
    // El navegador puede tenerlo bloqueado: el pedido sigue, pero se pierde al recargar.
    console.warn("No se pudo guardar el pedido en el navegador:", error);
  }
  notify();
}

/** Avisa cuando cambia lo elegido, también desde otra pestaña. */
export function subscribeToCart(listener: () => void): () => void {
  if (listeners.size === 0) window.addEventListener("storage", handleStorage);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("storage", handleStorage);
  };
}

function handleStorage(event: StorageEvent): void {
  // La clave es `null` cuando se borra todo lo guardado.
  if (event.key !== STORAGE_KEY && event.key !== null) return;
  cart = parseCart(event.newValue);
  notify();
}

function notify(): void {
  for (const listener of listeners) listener();
}

function readStorage(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    // Bloqueado por el navegador: se empieza con el pedido vacío.
    return null;
  }
}

/** Lo guardado se pudo editar a mano o ser de una versión anterior: si no sirve, se descarta. */
function parseCart(text: string | null): CartItem[] {
  if (text === null) return [];
  try {
    return cartSchema.parse(JSON.parse(text));
  } catch {
    return [];
  }
}
