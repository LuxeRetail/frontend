import { Fragment, useEffect, useRef, useState } from "react";
import { demo, list, money } from "./shop";
const enc = encodeURIComponent;
const date = (v) => (v ? new Date(v).toLocaleDateString("en-GB") : "—");
const name = (c) =>
  [c.firstName, c.lastName].filter(Boolean).join(" ") || c.email || c.customerId;
const Badge = ({ s }) => (
  <span className={"badge " + String(s || "").toLowerCase()}>{s || "—"}</span>
);
async function allPages(call, path) {
  let rows = [],
    cursor = "";
  for (let i = 0; i < 10; i++) {
    const page = await call(path + (cursor ? "&cursor=" + enc(cursor) : ""));
    rows = rows.concat(list(page));
    cursor = page?.nextCursor;
    if (!cursor) break;
  }
  return rows;
}
const productsPath = "/api/products?storefront=false&limit=100";
const lowest = (p) => {
  const prices = (p.variants || []).map((v) => v.unitPriceMinor);
  return prices.length ? Math.min(...prices) : null;
};

export function Overview({ call, run, busy, go }) {
  const [d, setD] = useState(null);
  const load = () =>
    run(async () => {
      const [products, orders, customers, employees] = await Promise.all([
        allPages(call, productsPath),
        call("/api/orders").then(list),
        call("/api/users/customers").then(list),
        call("/api/users/employees").then(list),
      ]);
      setD({ products, orders, customers, employees });
    });
  useEffect(() => {
    if (!demo) load();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (demo) return <p>Overview needs a connected gateway.</p>;
  if (!d) return busy ? <p>Loading…</p> : null;
  const by = (rows, key) =>
    rows.reduce((m, r) => ({ ...m, [r[key]]: (m[r[key]] || 0) + 1 }), {});
  const ps = by(d.products, "status"),
    os = by(d.orders, "status");
  const revenue = d.orders
    .filter((o) => !/CANCEL/i.test(o.status))
    .reduce((s, o) => s + (o.totalMinor || 0), 0);
  const cur = d.orders[0]?.currency;
  const kpis = [
    ["Published products", ps.ACTIVE || 0, "Catalog"],
    ["Not published", d.products.length - (ps.ACTIVE || 0), "Catalog"],
    ["Orders", d.orders.length, "Orders"],
    ["Revenue", money(revenue, cur), "Orders"],
    ["Customers", d.customers.length, "Customers"],
    ["Employees", d.employees.length, "Employees"],
  ];
  return (
    <>
      <div className="kpis">
        {kpis.map(([label, value, tab]) => (
          <button key={label} className="kpi" onClick={() => go(tab)}>
            <small>{label}</small>
            <b>{value}</b>
          </button>
        ))}
      </div>
      <h3>Orders by status</h3>
      <div className="chips">
        {Object.entries(os).map(([k, v]) => (
          <span key={k}>
            <Badge s={k} /> {v}
          </span>
        ))}
        {!d.orders.length && <p>No orders yet.</p>}
      </div>
      <h3>Recent orders</h3>
      <table className="grid">
        <thead>
          <tr>
            <th>Order</th>
            <th>Placed</th>
            <th>Status</th>
            <th className="num">Total</th>
          </tr>
        </thead>
        <tbody>
          {d.orders.slice(0, 8).map((o) => (
            <tr key={o.orderId}>
              <td>{o.orderNumber || o.orderId.slice(0, 8)}</td>
              <td>{date(o.createdAt)}</td>
              <td>
                <Badge s={o.status} />
              </td>
              <td className="num">{money(o.totalMinor, o.currency)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <button className="secondary" disabled={busy} onClick={load}>
        Refresh
      </button>
    </>
  );
}

export function Catalog({ call, up, run, busy, N, catalog }) {
  const [rows, setRows] = useState(null),
    [cats, setCats] = useState({}),
    [filter, setFilter] = useState("ALL"),
    [q, setQ] = useState(""),
    [open, setOpen] = useState(""),
    pick = useRef(null),
    target = useRef("");
  const load = () =>
    run(async () => {
      const [products, categories] = await Promise.all([
        allPages(call, productsPath),
        call("/api/products/categories?limit=100").then(list),
      ]);
      setCats(Object.fromEntries(categories.map((c) => [c.categoryId, c.name])));
      setRows(products);
    });
  useEffect(() => {
    if (!demo) load();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (demo) return <p>Catalog needs a connected gateway.</p>;
  if (!rows) return busy ? <p>Loading…</p> : null;
  const setStatus = (path, status, label) =>
    run(async () => {
      await call(path + "/status", "PUT", { status });
      await Promise.all([load(), catalog()]);
      N(label);
    });
  const shown = rows.filter(
    (p) =>
      (filter === "ALL" || p.status === filter) &&
      (p.name + " " + p.slug + " " + (p.variants || []).map((v) => v.sku))
        .toLowerCase()
        .includes(q.toLowerCase()),
  );
  const count = (s) => rows.filter((p) => p.status === s).length;
  return (
    <>
      <div className="options">
        {["ALL", "ACTIVE", "DRAFT", "INACTIVE", "ARCHIVED"].map((s) => (
          <button
            key={s}
            className={filter === s ? "selected" : ""}
            onClick={() => setFilter(s)}
          >
            {s === "ALL" ? "All " + rows.length : s + " " + count(s)}
          </button>
        ))}
      </div>
      <input
        className="search"
        placeholder="Search name, slug or SKU"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      <input
        ref={pick}
        type="file"
        hidden
        accept="image/jpeg,image/png,image/gif,image/webp"
        onChange={(e) => {
          const file = e.target.files[0];
          e.target.value = "";
          if (file)
            run(async () => {
              await up("/api/products/" + enc(target.current) + "/image", file);
              await Promise.all([load(), catalog()]);
              N("Image uploaded.");
            });
        }}
      />
      <div className="scroll">
        <table className="grid">
          <thead>
            <tr>
              <th>Image</th>
              <th>Product</th>
              <th>Category</th>
              <th>Status</th>
              <th>Variants</th>
              <th className="num">From</th>
              <th>Updated</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((p) => {
              const path = "/api/products/" + enc(p.productId),
                vs = p.variants || [],
                live = vs.filter((v) => v.status === "ACTIVE").length;
              return (
                <Fragment key={p.productId}>
                  <tr>
                    <td>
                      <span
                        className="thumb"
                        style={
                          p.imageUrl?.startsWith("https://")
                            ? { backgroundImage: "url(" + p.imageUrl + ")" }
                            : undefined
                        }
                      />
                    </td>
                    <td>
                      <b>{p.name}</b>
                      <br />
                      <small>{p.slug}</small>
                    </td>
                    <td>{cats[p.categoryId] || "—"}</td>
                    <td>
                      <Badge s={p.status} />
                    </td>
                    <td>
                      {live}/{vs.length} live
                    </td>
                    <td className="num">
                      {lowest(p) == null
                        ? "—"
                        : money(lowest(p), vs[0]?.currency)}
                    </td>
                    <td>{date(p.updatedAt)}</td>
                    <td className="acts">
                      {p.status === "ACTIVE" ? (
                        <button
                          disabled={busy}
                          onClick={() =>
                            setStatus(path, "INACTIVE", "Unpublished.")
                          }
                        >
                          Unpublish
                        </button>
                      ) : (
                        <button
                          disabled={busy}
                          onClick={() =>
                            setStatus(path, "ACTIVE", "Published.")
                          }
                        >
                          Publish
                        </button>
                      )}
                      <button
                        disabled={busy}
                        onClick={() => {
                          target.current = p.productId;
                          pick.current.click();
                        }}
                      >
                        {p.imageUrl ? "Change image" : "Add image"}
                      </button>
                      <button
                        onClick={() =>
                          setOpen(open === p.productId ? "" : p.productId)
                        }
                      >
                        Variants
                      </button>
                    </td>
                  </tr>
                  {open === p.productId && (
                    <tr>
                      <td colSpan="8">
                        {vs.map((v) => (
                          <div className="row sub" key={v.sku}>
                            <span>
                              {v.sku} · {v.variantName}
                            </span>
                            <span>{money(v.unitPriceMinor, v.currency)}</span>
                            <Badge s={v.status} />
                            <button
                              disabled={busy}
                              onClick={() =>
                                setStatus(
                                  path + "/variants/" + enc(v.sku),
                                  v.status === "ACTIVE" ? "INACTIVE" : "ACTIVE",
                                  v.status === "ACTIVE"
                                    ? "Variant unpublished."
                                    : "Variant published.",
                                )
                              }
                            >
                              {v.status === "ACTIVE" ? "Unpublish" : "Publish"}
                            </button>
                          </div>
                        ))}
                        {!vs.length && <p>No variants yet. Add one in Setup.</p>}
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
      {!shown.length && <p>No products match.</p>}
      <button className="secondary" disabled={busy} onClick={load}>
        Refresh
      </button>
    </>
  );
}

export function Customers({ call, run, busy }) {
  const [rows, setRows] = useState(null),
    [orders, setOrders] = useState([]),
    [sel, setSel] = useState(null),
    [addr, setAddr] = useState([]),
    [q, setQ] = useState("");
  const load = () =>
    run(async () => {
      const [c, o] = await Promise.all([
        allPages(call, "/api/users/customers?limit=100"),
        call("/api/orders").then(list),
      ]);
      setRows(c);
      setOrders(o);
    });
  useEffect(() => {
    if (!demo) load();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (demo) return <p>Customers need a connected gateway.</p>;
  if (!rows) return busy ? <p>Loading…</p> : null;
  const mine = (c) => orders.filter((o) => o.customerId === c.customerId);
  const spend = (c) =>
    mine(c)
      .filter((o) => !/CANCEL/i.test(o.status))
      .reduce((s, o) => s + (o.totalMinor || 0), 0);
  const shown = rows.filter((c) =>
    (name(c) + " " + (c.email || "")).toLowerCase().includes(q.toLowerCase()),
  );
  function pick(c) {
    setSel(c);
    setAddr([]);
    run(async () =>
      setAddr(
        list(await call("/api/users/customers/" + enc(c.customerId) + "/addresses")),
      ),
    );
  }
  return (
    <>
      <input
        className="search"
        placeholder="Search customers"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      <div className="scroll">
        <table className="grid">
          <thead>
            <tr>
              <th>Customer</th>
              <th>Email</th>
              <th>Status</th>
              <th className="num">Orders</th>
              <th className="num">Spend</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((c) => (
              <tr
                key={c.customerId}
                className={sel?.customerId === c.customerId ? "on" : "click"}
                onClick={() => pick(c)}
              >
                <td>{name(c)}</td>
                <td>{c.email || "—"}</td>
                <td>
                  <Badge s={c.status} />
                </td>
                <td className="num">{mine(c).length}</td>
                <td className="num">
                  {money(spend(c), mine(c)[0]?.currency)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!shown.length && <p>No customers yet.</p>}
      {sel && (
        <section className="record">
          <small>Customer profile</small>
          <h3>{name(sel)}</h3>
          {Object.entries(sel)
            .filter(([, v]) => v != null && typeof v !== "object")
            .map(([k, v]) => (
              <div className="row" key={k}>
                <b>{k}</b>
                <span>{String(v)}</span>
              </div>
            ))}
          <h3>Addresses</h3>
          {addr.map((a, i) => (
            <p key={i}>
              {[a.line1, a.line2, a.city, a.postalCode, a.countryCode]
                .filter(Boolean)
                .join(", ")}
            </p>
          ))}
          {!addr.length && <p>No saved addresses.</p>}
          <h3>Orders</h3>
          {mine(sel).map((o) => (
            <div className="row" key={o.orderId}>
              <span>
                {o.orderNumber || o.orderId.slice(0, 8)} · {date(o.createdAt)}
              </span>
              <Badge s={o.status} />
              <span>{money(o.totalMinor, o.currency)}</span>
            </div>
          ))}
          {!mine(sel).length && <p>No orders yet.</p>}
        </section>
      )}
      <button className="secondary" disabled={busy} onClick={load}>
        Refresh
      </button>
    </>
  );
}
