import { useState } from "react";
import Setup from "./setup";
import { Catalog, Customers, Overview } from "./crm";
import { demo, list, money } from "./shop";
const services = ["user", "product", "inventory", "order", "notification"];
const tabs = [
  "Overview",
  "Catalog",
  "Orders",
  "Customers",
  "Inventory",
  "Notifications",
  "Products",
  "Employees",
  "Health",
  "Setup",
];
const enc = encodeURIComponent;
function Delivery({ row: r }) {
  const mock = r.providerMessageId?.startsWith("HOSTED-MOCK-");
  const unknown = r.lastErrorCode === "DELIVERY_OUTCOME_UNKNOWN";
  return (
    <section className="record">
      <small>{mock ? "Simulated email" : r.channel}</small>
      <h3>
        {unknown
          ? "Manual review required"
          : r.status === "SENT" && !mock
            ? "Accepted by provider"
            : r.status}
      </h3>
      {Object.entries({
        Event: r.eventId,
        Order: r.orderId,
        Template: r.templateCode,
        Attempts: r.attemptCount,
        Provider: r.providerMessageId,
        Error: r.lastErrorCode,
        "Next attempt": r.nextAttemptAt,
        Sent: r.sentAt,
      })
        .filter(([, v]) => v != null)
        .map(([k, v]) => (
          <div className="row" key={k}>
            <b>{k}</b>
            <span>{String(v)}</span>
          </div>
        ))}
    </section>
  );
}
export default function Admin({
  data,
  patch,
  call,
  up,
  products,
  run,
  busy,
  catalog,
  N,
  E,
}) {
  const [tab, set] = useState(demo ? "Notifications" : "Overview"),
    [id, I] = useState(data.focus || ""),
    [rows, R] = useState(data.events.filter((x) => x.eventId === id)),
    [stock, W] = useState(null),
    [sku, K] = useState(products[0]?.variants?.[0]?.sku || ""),
    [location, L] = useState("CMB-01"),
    [version, Z] = useState(0);
  const stockPath = "/api/inventory/stock/" + enc(sku) + "/" + enc(location);
  function select(t) {
    set(t);
    R([]);
    E("");
    N("");
    W(null);
    run(async () => {
      if (t === "Health")
        R(
          await Promise.all(
            services.map(async (name) => {
              try {
                return {
                  name,
                  status: demo
                    ? "Simulated"
                    : (await call("/health/" + name + "-service")).status,
                };
              } catch {
                return { name, status: "Unavailable" };
              }
            }),
          ),
        );
      if (["Employees", "Orders"].includes(t))
        R(
          demo
            ? t === "Orders"
              ? data.orders
              : t === "Customers"
                ? [{ name: "Amaya Perera", status: "DEMO" }]
                : [{ name: "Store manager", status: "DEMO" }]
            : list(
                await call(
                  t === "Orders"
                    ? "/api/orders"
                    : "/api/users/" + t.toLowerCase(),
                ),
              ),
        );
    });
  }
  function lookup(value) {
    I(value);
    R([]);
    run(async () => {
      const deliveries = demo
        ? data.events.filter((e) => e.eventId === value)
        : list(await call("/api/notifications/events/" + enc(value)));
      if (!deliveries.length) throw Error("No delivery record found.");
      R(deliveries);
    });
  }
  const variants = products.flatMap((p) =>
    (p.variants || []).map((v) => ({
      ...v,
      productId: p.productId,
      name: p.name,
    })),
  );
  return (
    <>
      <div className="options">
        {tabs.map((x) => (
          <button
            key={x}
            disabled={busy}
            className={tab === x ? "selected" : ""}
            onClick={() => select(x)}
          >
            {x}
          </button>
        ))}
      </div>
      <small>
        {demo ? "Demo data · No AWS requests" : "Gateway · Staff access"}
      </small>
      {tab === "Overview" ? (
        <Overview {...{ call, run, busy }} go={select} />
      ) : tab === "Catalog" ? (
        <Catalog {...{ call, up, run, busy, N, catalog }} />
      ) : tab === "Customers" ? (
        <Customers {...{ call, run, busy }} />
      ) : tab === "Setup" ? (
        <Setup {...{ call, run, busy, catalog, data, patch, N }} />
      ) : tab === "Notifications" ? (
        <>
          <h3>Delivery lookup</h3>
          <form
            className="inline"
            onSubmit={(e) => {
              e.preventDefault();
              lookup(id.trim());
            }}
          >
            <input
              required
              aria-label="Event ID"
              placeholder="Enter event ID"
              value={id}
              onChange={(e) => {
                I(e.target.value);
                R([]);
              }}
            />
            <button className="primary" disabled={busy}>
              Search
            </button>
          </form>
          {rows.map((r, i) => (
            <Delivery key={i} row={r} />
          ))}
          {demo && (
            <>
              <h3>Recent demo events</h3>
              {!data.events.length && (
                <p>Place a demo order to generate delivery records.</p>
              )}
              {data.events.map((e) => (
                <button
                  className="row"
                  key={e.eventId}
                  onClick={() => lookup(e.eventId)}
                >
                  {e.templateCode}
                  <span>{e.eventId.slice(0, 8)} →</span>
                </button>
              ))}
            </>
          )}
        </>
      ) : tab === "Inventory" ? (
        <>
          <h3>Warehouse stock</h3>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              run(async () => {
                const s = demo ? data.stock[sku] : await call(stockPath);
                if (!s) throw Error("Unknown SKU");
                W(s);
                Z(s.onHandQty);
              });
            }}
          >
            <label>
              SKU
              <input
                required
                list="items"
                value={sku}
                onChange={(e) => {
                  K(e.target.value);
                  W(null);
                }}
              />
            </label>
            <datalist id="items">
              {variants.map((v) => (
                <option key={v.sku} value={v.sku}>
                  {v.name} · {v.variantName}
                </option>
              ))}
            </datalist>
            <label>
              Location
              <input
                required
                readOnly={demo}
                value={location}
                onChange={(e) => {
                  L(e.target.value);
                  W(null);
                }}
              />
            </label>
            <button className="secondary" disabled={busy}>
              Check stock
            </button>
          </form>
          {stock && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                run(async () => {
                  const next = {
                    ...stock,
                    onHandQty: Number(version),
                    version: stock.version + 1,
                  };
                  if (demo) patch({ stock: { ...data.stock, [sku]: next } });
                  else
                    await call(stockPath, "PUT", {
                      onHandQty: Number(version),
                      expectedVersion: stock.version,
                    });
                  W(demo ? next : await call(stockPath));
                  N("Stock updated.");
                });
              }}
            >
              <div className="row">
                Reserved {stock.reservedQty} · Available{" "}
                {stock.availableQty ?? stock.onHandQty - stock.reservedQty} ·
                Version {stock.version}
              </div>
              <label>
                On hand
                <input
                  type="number"
                  required
                  min={stock.reservedQty || 0}
                  value={version}
                  onChange={(e) => Z(e.target.value)}
                />
              </label>
              <button className="primary" disabled={busy}>
                Update stock
              </button>
            </form>
          )}
          {demo &&
            variants.map((v) => (
              <button
                key={v.sku}
                className="row"
                onClick={() => {
                  K(v.sku);
                  W(data.stock[v.sku]);
                  Z(data.stock[v.sku].onHandQty);
                }}
              >
                {v.name} · {v.variantName}
                <span>{v.sku}</span>
              </button>
            ))}
        </>
      ) : tab === "Products" ? (
        <>
          <h3>Variant pricing</h3>
          {products.map((p) => (
            <details key={p.productId}>
              <summary>{p.name}</summary>
              {(p.variants || []).map((v) => (
                <form
                  className="inline"
                  key={v.sku}
                  onSubmit={(e) => {
                    e.preventDefault();
                    const unitPriceMinor = Number(e.target.amount.value);
                    run(async () => {
                      if (demo)
                        patch({
                          products: products.map((x) =>
                            x === p
                              ? {
                                  ...p,
                                  variants: p.variants.map((y) =>
                                    y === v ? { ...v, unitPriceMinor } : y,
                                  ),
                                }
                              : x,
                          ),
                        });
                      else {
                        await call(
                          "/api/products/" +
                            enc(p.productId) +
                            "/variants/" +
                            enc(v.sku) +
                            "/price",
                          "PUT",
                          { unitPriceMinor, currency: v.currency },
                        );
                        await catalog();
                      }
                      N("Price updated.");
                    });
                  }}
                >
                  <label>
                    {v.sku} · {money(v.unitPriceMinor, v.currency)} · minor
                    units
                    <input
                      name="amount"
                      required
                      type="number"
                      min="1"
                      defaultValue={v.unitPriceMinor}
                    />
                  </label>
                  <button disabled={busy} className="secondary">
                    Save price
                  </button>
                </form>
              ))}
              {!p.variants?.length && <p>No variants in catalog response.</p>}
            </details>
          ))}
        </>
      ) : (
        <>
          <h3>{tab}</h3>
          {!rows.length && !busy && <p>No records found.</p>}
          {rows.map((r, i) => (
            <div key={i} className="row">
              <span>
                {r.name || r.orderNumber || [r.firstName, r.lastName].join(" ")}
              </span>
              <b>{r.status || r.employmentStatus}</b>
              {r.totalMinor != null && money(r.totalMinor, r.currency)}
            </div>
          ))}
          <button
            className="secondary"
            disabled={busy}
            onClick={() => select(tab)}
          >
            Refresh
          </button>
        </>
      )}
      {busy && <p>Loading…</p>}
    </>
  );
}
