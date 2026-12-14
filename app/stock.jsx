import { useEffect, useState } from "react";
import { demo } from "./shop";
import { Badge } from "./ui";
import { DataTable } from "./table";
import {
  allPages,
  categoriesPath,
  categoryLabel,
  productsPath,
} from "./catalog-data";
import {
  available,
  demoStock,
  level,
  loadStock,
  ORDER_WAREHOUSE,
  stockPath,
  stockRows,
  totals,
  warehouseCode,
} from "./stock-data";

const enc = encodeURIComponent;
const levels = ["In stock", "Low stock", "Out of stock", "Not stocked"];

/** Catalog items, warehouses and stock, reloaded together after a change. */
function useStock({ call, run, data, patch, products, N }) {
  const [loaded, setLoaded] = useState(null);
  const fetchAll = async () => {
    const [items, categories, held] = await Promise.all([
      allPages(call, productsPath),
      allPages(call, categoriesPath),
      loadStock(call),
    ]);
    setLoaded({ products: items, categories, ...held });
  };
  const load = () => run(fetchAll);
  useEffect(() => {
    if (!demo) load();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const setOnHand = (sku, locationId, record, onHandQty) =>
    run(async () => {
      if (demo)
        patch({
          stock: {
            ...data.stock,
            [sku]: {
              reservedQty: 0,
              ...data.stock[sku],
              onHandQty,
              version: (record?.version || 0) + 1,
            },
          },
        });
      else
        try {
          await call(stockPath(sku, locationId), "PUT", {
            onHandQty,
            expectedVersion: record?.version || 0,
          });
        } finally {
          await fetchAll();
        }
      N("Stock saved.");
    });

  const view = demo
    ? { products, categories: [], ...demoStock(data.stock) }
    : loaded;
  return { view, load, fetchAll, setOnHand };
}

function OnHand({ record, sku, locationId, setOnHand, busy, lowerOnly }) {
  return (
    <form
      className="rename"
      onSubmit={(e) => {
        e.preventDefault();
        setOnHand(
          sku,
          locationId,
          record,
          Number(e.currentTarget.elements.qty.value),
        );
      }}
    >
      <input
        name="qty"
        type="number"
        step="1"
        required
        min={record?.reservedQty || 0}
        max={lowerOnly ? record?.onHandQty : undefined}
        aria-label={"On hand for " + sku + " in " + locationId}
        placeholder="0"
        key={record?.version || 0}
        defaultValue={record?.onHandQty}
      />
      <button disabled={busy}>{record ? "Save" : "Add"}</button>
    </form>
  );
}

function Tiles({ items }) {
  return (
    <div className="kpis">
      {items.map(([label, value, onClick, active]) => (
        <button
          type="button"
          key={label}
          className={"kpi" + (active ? " selected" : "")}
          onClick={onClick}
          disabled={!onClick}
        >
          <small>{label}</small>
          <b>{value}</b>
        </button>
      ))}
    </div>
  );
}

export function Inventory(props) {
  const { busy } = props;
  const { view, load, setOnHand } = useStock(props);
  const [warehouse, setWarehouse] = useState(""),
    [category, setCategory] = useState(""),
    [status, setStatus] = useState("");
  if (!view) return null;
  const { products, categories, locations, stock } = view;
  const all = stockRows(products, stock).map((row) => {
    const here = warehouse
      ? row.records.filter((r) => r.locationId === warehouse)
      : row.records;
    return { ...row, here, level: level(here), sum: totals(here) };
  });
  const inCategory = all.filter((r) => !category || r.categoryId === category);
  const rows = inCategory.filter((r) => !status || r.level === status);
  const count = (name) => inCategory.filter((r) => r.level === name).length;

  return (
    <>
      <Tiles
        items={[
          [
            "Units available",
            inCategory.reduce((n, r) => n + r.sum.available, 0),
            () => setStatus(""),
            !status,
          ],
          ...levels.map((name) => [
            name,
            count(name),
            () => setStatus(status === name ? "" : name),
            status === name,
          ]),
        ]}
      />
      <DataTable
        name="items by product or SKU"
        rows={rows}
        rowKey={(r) => r.sku}
        busy={busy}
        empty="No items yet. Add a product first."
        filters={
          <>
            <select
              aria-label="Warehouse"
              value={warehouse}
              onChange={(e) => setWarehouse(e.target.value)}
            >
              <option value="">All warehouses</option>
              {locations.map((l) => (
                <option key={l.locationId} value={l.locationId}>
                  {l.name} ({l.locationId})
                </option>
              ))}
            </select>
            {categories.length > 0 && (
              <select
                aria-label="Category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option value="">All categories</option>
                {categories.map((c) => (
                  <option key={c.categoryId} value={c.categoryId}>
                    {categoryLabel(categories, c.categoryId)}
                  </option>
                ))}
              </select>
            )}
          </>
        }
        columns={[
          { title: "Product", value: (r) => r.product },
          { title: "Option", value: (r) => r.option },
          { title: "SKU", value: (r) => r.sku },
          { title: "On hand", num: true, value: (r) => r.sum.onHand },
          { title: "Reserved", num: true, value: (r) => r.sum.reserved },
          { title: "Available", num: true, value: (r) => r.sum.available },
          {
            title: "Status",
            value: (r) => r.level,
            cell: (r) => <Badge s={r.level} />,
          },
        ]}
        view={(r) => (
          <table className="mini">
            <thead>
              <tr>
                <th>Warehouse</th>
                <th className="num">Reserved</th>
                <th className="num">Available</th>
                <th>On hand</th>
              </tr>
            </thead>
            <tbody>
              {locations.map((l) => {
                const record = r.records.find(
                  (s) => s.locationId === l.locationId,
                );
                return (
                  <tr key={l.locationId}>
                    <td>
                      {l.name} <small>{l.locationId}</small>
                    </td>
                    <td className="num">{record?.reservedQty ?? "—"}</td>
                    <td className="num">
                      {record ? available(record) : "Not stocked"}
                    </td>
                    <td>
                      {(record || !r.archived) && (
                        <OnHand
                          {...{ record, setOnHand, busy }}
                          sku={r.sku}
                          locationId={l.locationId}
                          lowerOnly={r.archived}
                        />
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      />
      {!demo && (
        <button className="secondary" disabled={busy} onClick={load}>
          Refresh
        </button>
      )}
    </>
  );
}

function WarehouseFields({ value = {} }) {
  return (
    <>
      <label>
        Name
        <input
          name="name"
          required
          maxLength="120"
          pattern=".*\S.*"
          defaultValue={value.name}
        />
      </label>
      <label>
        Country code
        <input
          name="country"
          required
          pattern="[A-Z]{2}"
          maxLength="2"
          defaultValue={value.countryCode || "LK"}
        />
      </label>
      <label>
        Time zone
        <input
          name="timezone"
          required
          defaultValue={value.timezone || "Asia/Colombo"}
        />
      </label>
    </>
  );
}

export function Warehouses(props) {
  const { call, run, busy, N } = props;
  const { view, load, fetchAll, setOnHand } = useStock(props);
  if (!view) return null;
  const { products, locations, stock } = view;
  const items = stockRows(products, stock);
  const inside = (l) => stock.filter((s) => s.locationId === l.locationId);

  const remove = (l) => {
    if (confirm("Delete " + l.name + " permanently? This cannot be undone."))
      run(async () => {
        try {
          await call("/api/inventory/locations/" + enc(l.locationId), "DELETE");
        } finally {
          await fetchAll();
        }
        N(l.name + " deleted.");
      });
  };

  const save = (e, locationId) => {
    e.preventDefault();
    const form = e.currentTarget,
      f = form.elements,
      name = f.name.value.trim();
    run(async () => {
      // Re-read first, so a new code can never replace someone else's warehouse.
      const code =
        locationId ||
        warehouseCode(name, (await loadStock(call)).locations);
      await call("/api/inventory/locations/" + enc(code), "PUT", {
        name,
        countryCode: f.country.value,
        timezone: f.timezone.value.trim(),
      });
      if (!locationId) form.reset();
      await fetchAll();
      N(name + " saved as " + code + ".");
    });
  };

  return (
    <>
      {!demo && (
        <>
          <h3>Add warehouse</h3>
          <form className="entry-form" onSubmit={(e) => save(e)}>
            <WarehouseFields />
            <div className="acts">
              <button disabled={busy}>Save warehouse</button>
            </div>
          </form>
        </>
      )}
      <DataTable
        name="warehouses"
        rows={locations}
        rowKey={(l) => l.locationId}
        busy={busy}
        empty="No warehouses yet. Add one above."
        actions={
          demo
            ? undefined
            : (l) =>
                l.locationId !== ORDER_WAREHOUSE && (
                  <button disabled={busy} onClick={() => remove(l)}>
                    Delete
                  </button>
                )
        }
        columns={[
          {
            title: "Warehouse",
            value: (l) => l.name,
            cell: (l) => (
              <>
                <b>{l.name}</b>
                {l.locationId === ORDER_WAREHOUSE && (
                  <small className="tag">fills online orders</small>
                )}
              </>
            ),
          },
          { title: "Code", value: (l) => l.locationId },
          { title: "Country", value: (l) => l.countryCode },
          {
            title: "Items",
            num: true,
            value: (l) =>
              items.filter((i) =>
                i.records.some((r) => r.locationId === l.locationId),
              ).length,
          },
          {
            title: "On hand",
            num: true,
            value: (l) => totals(inside(l)).onHand,
          },
          {
            title: "Available",
            num: true,
            value: (l) => totals(inside(l)).available,
          },
        ]}
        view={(l) => {
          const held = items.filter((i) =>
            i.records.some((r) => r.locationId === l.locationId),
          );
          const missing = items.filter(
            (i) => !i.archived && !held.includes(i),
          );
          return (
            <>
              <h4>Stock in {l.name}</h4>
              {held.length ? (
                <table className="mini">
                  <thead>
                    <tr>
                      <th>Item</th>
                      <th className="num">Reserved</th>
                      <th className="num">Available</th>
                      <th>On hand</th>
                    </tr>
                  </thead>
                  <tbody>
                    {held.map((i) => {
                      const record = i.records.find(
                        (r) => r.locationId === l.locationId,
                      );
                      return (
                        <tr key={i.sku}>
                          <td>
                            {i.product} · {i.option} <small>{i.sku}</small>
                          </td>
                          <td className="num">{record.reservedQty}</td>
                          <td className="num">{available(record)}</td>
                          <td>
                            <OnHand
                              {...{ record, setOnHand, busy }}
                              sku={i.sku}
                              locationId={l.locationId}
                              lowerOnly={i.archived}
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              ) : (
                <p>Nothing is stocked here yet.</p>
              )}
              {missing.length > 0 && (
                <form
                  className="entry-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const f = e.currentTarget.elements;
                    setOnHand(
                      f.sku.value,
                      l.locationId,
                      undefined,
                      Number(f.qty.value),
                    );
                  }}
                >
                  <label>
                    Add an item to this warehouse
                    <select name="sku" required>
                      {missing.map((i) => (
                        <option key={i.sku} value={i.sku}>
                          {i.product} · {i.option}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Quantity
                    <input name="qty" type="number" min="0" step="1" required />
                  </label>
                  <button disabled={busy}>Add stock</button>
                </form>
              )}
              {!demo && (
                <>
                  <h4>Warehouse details</h4>
                  <form
                    className="entry-form"
                    onSubmit={(e) => save(e, l.locationId)}
                  >
                    <WarehouseFields value={l} />
                    <div className="acts">
                      <button disabled={busy}>Save details</button>
                    </div>
                  </form>
                </>
              )}
            </>
          );
        }}
      />
      {!demo && (
        <button className="secondary" disabled={busy} onClick={load}>
          Refresh
        </button>
      )}
    </>
  );
}

/** Dashboard section: how much is on the shelves, where, and what is running out. */
export function StockSummary({ products, locations, stock, go }) {
  const rows = stockRows(products, stock);
  const onSale = rows.filter((r) => !r.archived);
  const short = onSale.filter((r) => level(r.records) !== "In stock");
  const perWarehouse = locations.map((l) => ({
    ...l,
    units: totals(stock.filter((s) => s.locationId === l.locationId)).available,
  }));
  const most = Math.max(1, ...perWarehouse.map((l) => l.units));
  const count = (name) =>
    onSale.filter((r) => level(r.records) === name).length;
  return (
    <>
      <h3>Stock</h3>
      <Tiles
        items={[
          [
            "Units available",
            totals(stock).available,
            () => go("inventory"),
          ],
          ["Low stock", count("Low stock"), () => go("inventory")],
          [
            "Out or not stocked",
            count("Out of stock") + count("Not stocked"),
            () => go("inventory"),
          ],
          ["Warehouses", locations.length, () => go("warehouses")],
        ]}
      />
      <div className="bars">
        {perWarehouse.map((l) => (
          <div key={l.locationId} className="bar-row">
            <span>
              {l.name} <small>{l.locationId}</small>
            </span>
            <span className="bar">
              <i style={{ width: (100 * l.units) / most + "%" }} />
            </span>
            <b>{l.units}</b>
          </div>
        ))}
      </div>
      {short.length > 0 && (
        <>
          <h4>Needs attention</h4>
          <table className="mini">
            <tbody>
              {short.slice(0, 8).map((r) => (
                <tr key={r.sku}>
                  <td>
                    {r.product} · {r.option}
                  </td>
                  <td className="num">{totals(r.records).available}</td>
                  <td>
                    <Badge s={level(r.records)} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </>
  );
}
