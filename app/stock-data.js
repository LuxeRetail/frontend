// Stock rules shared by the inventory, warehouse, product and dashboard screens.
import { list } from "./shop";

const enc = encodeURIComponent;

/** Available units at or below this count as low. */
export const LOW_STOCK = 5;
/** The inventory service fills online orders from this warehouse. */
export const ORDER_WAREHOUSE = "CMB-01";

export const stockPath = (sku, locationId) =>
  "/api/inventory/stock/" + enc(sku) + "/" + enc(locationId);

export async function loadStock(call) {
  const [locations, stock] = await Promise.all([
    call("/api/inventory/locations").then(list),
    call("/api/inventory/stock").then(list),
  ]);
  return { locations, stock };
}

/** The demo store keeps one warehouse's stock in the browser. */
export const demoStock = (stock) => ({
  locations: [
    {
      locationId: ORDER_WAREHOUSE,
      name: "Colombo",
      countryCode: "LK",
      timezone: "Asia/Colombo",
      status: "ACTIVE",
    },
  ],
  stock: Object.entries(stock).map(([sku, s]) => ({
    ...s,
    sku,
    locationId: ORDER_WAREHOUSE,
  })),
});

export const available = (record) =>
  record.availableQty ?? record.onHandQty - record.reservedQty;

export const totals = (records) =>
  records.reduce(
    (sum, r) => ({
      onHand: sum.onHand + r.onHandQty,
      reserved: sum.reserved + r.reservedQty,
      available: sum.available + available(r),
    }),
    { onHand: 0, reserved: 0, available: 0 },
  );

export function level(records) {
  if (!records.length) return "Not stocked";
  const free = totals(records).available;
  if (free <= 0) return "Out of stock";
  return free <= LOW_STOCK ? "Low stock" : "In stock";
}

/**
 * One row per item (variant), with its stock record in each warehouse. Archived
 * items appear only while they still hold units, so those can be removed.
 */
export function stockRows(products, stock) {
  return products
    .flatMap((p) =>
      (p.variants || []).map((v) => {
        const archived = p.status === "ARCHIVED" || v.status === "ARCHIVED";
        return {
          sku: v.sku,
          product: archived ? p.name + " (Archived)" : p.name,
          option: [v.variantName, v.optionValues?.color]
            .filter(Boolean)
            .join(" · "),
          categoryId: p.categoryId,
          archived,
          records: stock.filter((s) => s.sku === v.sku),
        };
      }),
    )
    .filter(
      (row) =>
        !row.archived ||
        row.records.some((s) => s.onHandQty > 0 || s.reservedQty > 0),
    );
}

/** The next free code for a warehouse, such as KAN-01, so none is overwritten. */
export function warehouseCode(name, locations) {
  const prefix = (
    name
      .normalize("NFKD")
      .replace(/[^A-Za-z]/g, "")
      .toUpperCase() + "WHS"
  ).slice(0, 3);
  const taken = new Set(locations.map((l) => l.locationId.toUpperCase()));
  let n = 1;
  while (taken.has(prefix + "-" + String(n).padStart(2, "0"))) n += 1;
  return prefix + "-" + String(n).padStart(2, "0");
}
