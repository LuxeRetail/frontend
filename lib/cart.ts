export type CartLine = {
  sku: string;
  productId: string;
  productName: string;
  variantLabel: string;
  unitPriceMinor: number;
  currency: string;
  quantity: number;
};

export type CartSnapshot = {
  lines: CartLine[];
  /** false during server rendering and hydration, true once localStorage is read. */
  ready: boolean;
};

export const CART_KEY = "luxeretail.cart.v1";
export const CART_EVENT = "luxeretail:cart";

const EMPTY: CartLine[] = [];
const SERVER_SNAPSHOT: CartSnapshot = { lines: EMPTY, ready: false };

let snapshot: CartSnapshot = SERVER_SNAPSHOT;

function parse(raw: string | null): CartLine[] {
  try {
    const parsed = raw ? (JSON.parse(raw) as CartLine[]) : [];
    return Array.isArray(parsed)
      ? parsed.filter(
          (line) =>
            typeof line?.sku === "string" &&
            typeof line.quantity === "number" &&
            Number.isFinite(line.unitPriceMinor),
        )
      : [];
  } catch {
    return EMPTY;
  }
}

function load(): CartSnapshot {
  return { lines: parse(window.localStorage.getItem(CART_KEY)), ready: true };
}

/** Cart lives in localStorage: it is per-browser and never trusted by servers. */
export function readCart(): CartLine[] {
  if (typeof window === "undefined") return EMPTY;
  return parse(window.localStorage.getItem(CART_KEY));
}

/** Stable snapshot for useSyncExternalStore; a new object only on real changes. */
export function getCartSnapshot(): CartSnapshot {
  if (!snapshot.ready && typeof window !== "undefined") {
    snapshot = load();
  }
  return snapshot;
}

export function getCartServerSnapshot(): CartSnapshot {
  return SERVER_SNAPSHOT;
}

export function subscribeCart(onChange: () => void): () => void {
  const update = () => {
    snapshot = load();
    onChange();
  };
  window.addEventListener(CART_EVENT, update);
  window.addEventListener("storage", update);
  return () => {
    window.removeEventListener(CART_EVENT, update);
    window.removeEventListener("storage", update);
  };
}

export function writeCart(lines: CartLine[]) {
  snapshot = { lines, ready: true };
  window.localStorage.setItem(CART_KEY, JSON.stringify(lines));
  window.dispatchEvent(new Event(CART_EVENT));
}

export function addToCart(line: CartLine) {
  const lines = readCart();
  const existing = lines.find((item) => item.sku === line.sku);
  if (existing) {
    existing.quantity = Math.min(99, existing.quantity + line.quantity);
  } else {
    lines.push({ ...line, quantity: Math.min(99, line.quantity) });
  }
  writeCart(lines);
}

export function removeFromCart(sku: string) {
  writeCart(readCart().filter((line) => line.sku !== sku));
}

export function setQuantity(sku: string, quantity: number) {
  if (quantity < 1) {
    removeFromCart(sku);
    return;
  }
  const lines = readCart();
  const line = lines.find((item) => item.sku === sku);
  if (line) {
    line.quantity = Math.min(99, quantity);
    writeCart(lines);
  }
}

export function clearCart() {
  writeCart([]);
}
