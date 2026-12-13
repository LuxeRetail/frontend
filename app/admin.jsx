import { useEffect, useRef, useState } from "react";
import Setup from "./setup";
import { Catalog, Categories } from "./catalog";
import {
  Customers,
  Employees,
  Notifications,
  Orders,
  Overview,
} from "./crm";
import { Badge } from "./ui";
import { demo, money } from "./shop";

const enc = encodeURIComponent;
const services = ["user", "product", "inventory", "order", "notification"];
const menu = [
  ["", "Dashboard"],
  ["categories", "Categories"],
  ["products", "Products"],
  ["orders", "Orders"],
  ["users", "Users"],
  ["employees", "Employees"],
  ["notifications", "Notifications"],
  ["inventory", "Inventory"],
  ...(demo ? [["pricing", "Demo pricing"]] : []),
  ["setup", "Setup"],
  ["health", "Health"],
];

/** Runs page actions one after another, so a new page's load is never dropped. */
function useActions() {
  const [busy, setBusy] = useState(false),
    [error, E] = useState(""),
    [notice, N] = useState(""),
    queue = useRef(Promise.resolve()),
    waiting = useRef(0);
  const run = (work) => {
    waiting.current += 1;
    setBusy(true);
    E("");
    N("");
    queue.current = queue.current
      .then(work)
      .catch((e) => E(e.message))
      .finally(() => {
        waiting.current -= 1;
        if (!waiting.current) setBusy(false);
      });
    return queue.current;
  };
  const clear = () => {
    E("");
    N("");
  };
  return { run, busy, error, notice, N, clear };
}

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
function Lookup({ call, run, busy }) {
  const [id, setId] = useState(""),
    [rows, setRows] = useState([]);
  return (
    <>
      <form
        className="inline"
        onSubmit={(e) => {
          e.preventDefault();
          setRows([]);
          run(async () => {
            const found = await call(
              "/api/notifications/events/" + enc(id.trim()),
            );
            if (!found?.length) throw Error("No delivery record found.");
            setRows(found);
          });
        }}
      >
        <input
          required
          aria-label="Event ID"
          placeholder="Find by event ID"
          value={id}
          onChange={(e) => setId(e.target.value)}
        />
        <button className="secondary" disabled={busy}>
          Search
        </button>
      </form>
      {rows.map((r, i) => (
        <Delivery key={i} row={r} />
      ))}
    </>
  );
}

function Inventory({ call, run, busy, N, data, patch, products }) {
  const variants = products.flatMap((p) =>
    (p.variants || []).map((v) => ({ ...v, name: p.name })),
  );
  const [stock, W] = useState(null),
    [sku, K] = useState(variants[0]?.sku || ""),
    [location, L] = useState("CMB-01"),
    [onHand, Z] = useState(0);
  const path = "/api/inventory/stock/" + enc(sku) + "/" + enc(location);
  return (
    <>
      <form
        className="entry-form"
        onSubmit={(e) => {
          e.preventDefault();
          run(async () => {
            const s = demo ? data.stock[sku] : await call(path);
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
          className="entry-form"
          onSubmit={(e) => {
            e.preventDefault();
            run(async () => {
              const next = {
                ...stock,
                onHandQty: Number(onHand),
                version: stock.version + 1,
              };
              if (demo) patch({ stock: { ...data.stock, [sku]: next } });
              else
                await call(path, "PUT", {
                  onHandQty: Number(onHand),
                  expectedVersion: stock.version,
                });
              W(demo ? next : await call(path));
              N("Stock updated.");
            });
          }}
        >
          <p>
            Reserved {stock.reservedQty} · Available{" "}
            {stock.availableQty ?? stock.onHandQty - stock.reservedQty} · Version{" "}
            {stock.version}
          </p>
          <label>
            On hand
            <input
              type="number"
              required
              min={stock.reservedQty || 0}
              value={onHand}
              onChange={(e) => Z(e.target.value)}
            />
          </label>
          <button className="primary" disabled={busy}>
            Update stock
          </button>
        </form>
      )}
    </>
  );
}

function DemoPricing({ run, busy, N, patch, products }) {
  return products.map((p) => (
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
              N("Price updated.");
            });
          }}
        >
          <label>
            {v.sku} · {money(v.unitPriceMinor, v.currency)} · minor units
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
    </details>
  ));
}

function Health({ call, run, busy }) {
  const [rows, setRows] = useState([]);
  const load = () =>
    run(async () =>
      setRows(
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
      ),
    );
  useEffect(() => {
    load();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      {rows.map((r) => (
        <div key={r.name} className="row">
          <span>{r.name}-service</span>
          <Badge s={r.status} />
        </div>
      ))}
      <button className="secondary" disabled={busy} onClick={load}>
        Refresh
      </button>
    </>
  );
}

/** The back office: a sidebar and one page per section, addressed by #/admin/... */
export default function Admin({
  route,
  data,
  patch,
  call,
  up,
  products,
  catalog,
  signOut,
}) {
  const { run, busy, error, notice, N, clear } = useActions(),
    [category, setCategory] = useState("");
  const asked = route.split("/")[2] || (demo ? "notifications" : "");
  const [page, title] = menu.find(([slug]) => slug === asked) || menu[0];
  const go = (slug) => {
    location.hash = "#/admin" + (slug ? "/" + slug : "");
  };
  const showProducts = (categoryId) => {
    setCategory(categoryId);
    go("products");
  };
  useEffect(() => {
    clear();
    window.scrollTo(0, 0);
    document.title = title + " · LuxeRetail admin";
    return () => {
      document.title = "LuxeRetail — The Flash Sale";
    };
  }, [page]); // eslint-disable-line react-hooks/exhaustive-deps
  const shared = { call, run, busy };
  return (
    <div className="admin">
      <aside className="side">
        <b className="side-brand">LuxeRetail</b>
        <small>{demo ? "Demo admin" : "Staff admin"}</small>
        <div className="side-menu">
          {menu.map(([slug, label]) => (
            <a
              key={slug}
              href={"#/admin" + (slug ? "/" + slug : "")}
              aria-current={slug === page ? "page" : undefined}
            >
              {label}
            </a>
          ))}
        </div>
        <div className="side-end">
          <a href="#/">← Back to shop</a>
          {signOut && (
            <button type="button" onClick={signOut}>
              Sign out
            </button>
          )}
        </div>
      </aside>
      <div className="page">
        <div className="page-head">
          <h2>{title}</h2>
          {busy && <span role="status">Working…</span>}
        </div>
        {error && (
          <div className="error" role="alert">
            {error}
          </div>
        )}
        {notice && (
          <div role="status" className="notice">
            {notice}
          </div>
        )}
        {page === "" && (
          <Overview {...shared} go={go} showProducts={showProducts} />
        )}
        {page === "categories" && (
          <Categories
            {...shared}
            N={N}
            catalog={catalog}
            showProducts={showProducts}
          />
        )}
        {page === "products" && (
          <Catalog
            {...shared}
            {...{ up, N, catalog, category, setCategory }}
          />
        )}
        {page === "orders" && <Orders {...shared} data={data} />}
        {page === "users" && <Customers {...shared} />}
        {page === "employees" && <Employees {...shared} />}
        {page === "notifications" && (
          <>
            <Notifications {...shared} data={data} />
            {!demo && <Lookup {...shared} />}
          </>
        )}
        {page === "inventory" && (
          <Inventory {...shared} {...{ N, data, patch, products }} />
        )}
        {page === "pricing" && (
          <DemoPricing {...shared} {...{ N, patch, products }} />
        )}
        {page === "setup" && (
          <Setup {...shared} {...{ catalog, data, patch, products, N }} />
        )}
        {page === "health" && <Health {...shared} />}
      </div>
    </div>
  );
}
