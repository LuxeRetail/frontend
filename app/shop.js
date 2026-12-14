export const demo = !process.env.NEXT_PUBLIC_GATEWAY_URL;
const base = process.env.NEXT_PUBLIC_GATEWAY_URL?.replace(/\/$/, "");
export async function api(path, token = "", method = "GET", body, key) {
  const r = await fetch(base + path, {
    method,
    cache: "no-store",
    signal: AbortSignal.timeout(12000),
    headers: {
      ...(token ? { Authorization: "Bearer " + token } : {}),
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(key ? { "Idempotency-Key": key } : {}),
    },
    body: JSON.stringify(body),
  });
  if (!r.ok) {
    // A refused delete explains what still uses the record.
    const reason =
      method === "DELETE" && r.status === 409
        ? await r
            .json()
            .then((b) => b.detail || b.message)
            .catch(() => null)
        : null;
    throw new Error(
      reason ||
      {
        401: "Sign in again to continue.",
        403: "This account does not have access.",
        404: "Record not found.",
        409: "Details changed or stock unavailable. Refresh and check again.",
        503: "Service unavailable. Try again shortly.",
      }[r.status] || "Request failed (" + r.status + "). Check your details.",
    );
  }
  const raw = await r.text();
  return raw ? JSON.parse(raw) : null;
}
export async function upload(path, token, file) {
  const form = new FormData();
  form.append("file", file);
  const r = await fetch(base + path, {
    method: "POST",
    headers: { Authorization: "Bearer " + token },
    body: form,
    signal: AbortSignal.timeout(30000),
  });
  if (!r.ok)
    throw new Error(
      {
        400: "Use a JPEG, PNG, GIF or WebP image up to 5 MB.",
        401: "Sign in again to continue.",
        403: "This account does not have access.",
        404: "Product not found.",
        413: "Image is too large.",
      }[r.status] || "Upload failed (" + r.status + ").",
    );
  return r.json();
}
export const money = (v, c = "LKR") =>
  new Intl.NumberFormat("en-LK", {
    style: "currency",
    currency: c,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(v / 100);
const series = [
  [
    "Sienna Shoulder Bag",
    "Accessories",
    12900,
    40,
    "Cognac",
    "A smooth curved silhouette with gold-tone hardware and a slim shoulder strap.",
  ],
  [
    "Alpine Half-Zip Knit",
    "Men",
    8400,
    30,
    "Ivory",
    "A ribbed knit with a high collar and relaxed fit.",
  ],
  [
    "Court Suede Sneakers",
    "Footwear",
    14400,
    20,
    "Sand",
    "Soft suede panels, smooth uppers and a low-profile gum sole.",
  ],
  [
    "The Tailored Blazer",
    "Women",
    17500,
    50,
    "Black",
    "A single-breasted blazer with a relaxed shoulder and crisp lapels.",
  ],
  [
    "Sol Oval Sunglasses",
    "Accessories",
    6500,
    50,
    "Tortoise",
    "Sculpted oval frames with warm tortoiseshell detailing.",
  ],
  [
    "Atelier Leather Trench",
    "Women",
    27900,
    40,
    "Chocolate",
    "A belted statement coat with an oversized collar and rich finish.",
  ],
  [
    "Wool Blend Overshirt",
    "Men",
    11400,
    25,
    "Charcoal",
    "A soft structured layer with a button front and patch pocket.",
  ],
  [
    "Molten Hoop Earrings",
    "Accessories",
    5400,
    40,
    "Gold",
    "Rounded sculptural hoops with a polished gold-tone finish.",
  ],
];
export const seed = series.map(
  ([name, category, price, off, color, description], i) => ({
    name,
    category,
    productId: "LR-10" + i,
    photo: i,
    off,
    color,
    description,
    variants: (category === "Footwear"
      ? ["38", "39", "40", "41", "42"]
      : category === "Accessories"
        ? ["One size"]
        : ["XS", "S", "M", "L", "XL"]
    ).map((variantName, j) => ({
      sku: "LR-10" + i + "-" + j,
      variantName,
      currency: "LKR",
      unitPriceMinor: price * 100,
    })),
  }),
);
export const stockSeed = Object.fromEntries(
  seed.flatMap((p, i) =>
    p.variants.map((v, j) => [
      v.sku,
      { onHandQty: 4 + i + j, reservedQty: 0, version: 1 },
    ]),
  ),
);
export function event(order, templateCode) {
  return {
    eventId: crypto.randomUUID(),
    orderId: order.orderId,
    templateCode,
    channel: "EMAIL",
    status: "SENT",
    attemptCount: 1,
    sentAt: new Date().toISOString(),
    providerMessageId: "HOSTED-MOCK-" + crypto.randomUUID().slice(0, 8),
  };
}
export function reserve(items, stock, totalMinor, currency) {
  const orderId = crypto.randomUUID();
  const ok = items.every(
    (i) =>
      stock[i.sku] &&
      stock[i.sku].onHandQty - stock[i.sku].reservedQty >= i.quantity,
  );
  const order = {
    orderId,
    orderNumber: "LR-" + orderId.slice(0, 7).toUpperCase(),
    createdAt: new Date().toISOString(),
    status: ok ? "RESERVED" : "FAILED",
    items,
    totalMinor,
    currency,
  };
  return {
    order,
    stock: ok ? adjust(stock, items, 1) : stock,
    events: [
      event(order, ok ? "ORDER_RESERVED" : "ORDER_FAILED"),
      event(order, "ORDER_CREATED"),
    ],
  };
}
export function adjust(stock, items, direction) {
  const next = { ...stock };
  for (const item of items) {
    const s = next[item.sku];
    next[item.sku] = {
      ...s,
      reservedQty: s.reservedQty + direction * item.quantity,
      version: s.version + 1,
    };
  }
  return next;
}
export function list(data) {
  return Array.isArray(data)
    ? data
    : (data?.items ??
        data?.products ??
        data?.content ??
        data?.categories ??
        []);
}
export const addressFields = [
  "recipientName",
  "line1",
  "city",
  "postalCode",
  "countryCode",
];
export function addressBody(address) {
  return Object.fromEntries(addressFields.map((k) => [k, address[k]?.trim()]));
}
