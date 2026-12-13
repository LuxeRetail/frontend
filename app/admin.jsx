import { useEffect, useRef, useState } from "react";
import DemoStyle from "./demo-style";
import { Inventory, Warehouses } from "./stock";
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
  ["inventory", "Inventory"],
  ["warehouses", "Warehouses"],
  ["orders", "Orders"],
  ["users", "Users"],
  ["employees", "Employees"],
  ["notifications", "Notifications"],
  ...(demo
    ? [
        ["pricing", "Demo pricing"],
        ["style", "Demo new style"],
      ]
    : []),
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
        {page === "users" && <Customers {...shared} N={N} />}
        {page === "employees" && <Employees {...shared} N={N} />}
        {page === "notifications" && (
          <>
            <Notifications {...shared} data={data} />
            {!demo && <Lookup {...shared} />}
          </>
        )}
        {page === "inventory" && (
          <Inventory {...shared} {...{ N, data, patch, products }} />
        )}
        {page === "warehouses" && (
          <Warehouses {...shared} {...{ N, data, patch, products }} />
        )}
        {page === "pricing" && (
          <DemoPricing {...shared} {...{ N, patch, products }} />
        )}
        {page === "style" && <DemoStyle {...shared} {...{ data, patch, N }} />}
        {page === "health" && <Health {...shared} />}
      </div>
    </div>
  );
}
