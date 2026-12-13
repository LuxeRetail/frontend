import { useEffect, useState } from "react";
import { demo, list, money } from "./shop";
import { Badge } from "./ui";
import { DataTable, Facts } from "./table";
import {
  allPages,
  categoriesPath,
  categoryLabel,
  productsPath,
} from "./catalog-data";
const enc = encodeURIComponent;
const date = (v) => (v ? new Date(v).toLocaleDateString("en-GB") : "—");
const name = (c) =>
  [c.firstName, c.lastName].filter(Boolean).join(" ") || c.email || c.customerId;
export function Overview({ call, run, busy, go, showProducts }) {
  const [d, setD] = useState(null);
  const load = () =>
    run(async () => {
      const [products, categories, orders, customers, employees] =
        await Promise.all([
          allPages(call, productsPath),
          allPages(call, categoriesPath),
          call("/api/orders").then(list),
          call("/api/users/customers").then(list),
          // Only admins may list employees; the rest of the overview still loads.
          call("/api/users/employees")
            .then(list)
            .catch(() => null),
        ]);
      setD({ products, categories, orders, customers, employees });
    });
  useEffect(() => {
    if (!demo) load();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (demo) return <p>Overview needs a connected gateway.</p>;
  if (!d) return null;
  const by = (rows, key) =>
    rows.reduce((m, r) => ({ ...m, [r[key]]: (m[r[key]] || 0) + 1 }), {});
  const ps = by(d.products, "status"),
    os = by(d.orders, "status");
  const revenue = d.orders
    .filter((o) => !/CANCEL/i.test(o.status))
    .reduce((s, o) => s + (o.totalMinor || 0), 0);
  const cur = d.orders[0]?.currency;
  const kpis = [
    ["Published products", ps.ACTIVE || 0, "products"],
    ["Not published", d.products.length - (ps.ACTIVE || 0), "products"],
    ["Categories", d.categories.length, "categories"],
    ["Orders", d.orders.length, "orders"],
    ["Revenue", money(revenue, cur), "orders"],
    ["Customers", d.customers.length, "users"],
    ["Employees", d.employees?.length ?? "—", "employees"],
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
      <h3>Categories</h3>
      <div className="scroll">
        <table className="grid">
          <thead>
            <tr>
              <th>Category</th>
              <th>Status</th>
              <th className="num">Published</th>
              <th className="num">Products</th>
            </tr>
          </thead>
          <tbody>
            {d.categories.map((c) => {
              const mine = d.products.filter(
                (p) => p.categoryId === c.categoryId,
              );
              return (
                <tr
                  key={c.categoryId}
                  className="click"
                  onClick={() => showProducts(c.categoryId)}
                >
                  <td>
                    <button className="link">
                      {categoryLabel(d.categories, c.categoryId)}
                    </button>
                  </td>
                  <td>
                    <Badge s={c.status} />
                  </td>
                  <td className="num">
                    {mine.filter((p) => p.status === "ACTIVE").length}
                  </td>
                  <td className="num">{mine.length}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {!d.categories.length && (
        <button className="secondary" onClick={() => go("categories")}>
          Add your first category
        </button>
      )}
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

const orderNo = (o) => o.orderNumber || o.orderId.slice(0, 8);
const spent = (orders) =>
  orders
    .filter((o) => !/CANCEL/i.test(o.status))
    .reduce((s, o) => s + (o.totalMinor || 0), 0);

function Addresses({ call, customerId }) {
  const [rows, setRows] = useState(null);
  useEffect(() => {
    let active = true;
    call("/api/users/customers/" + enc(customerId) + "/addresses")
      .then(list)
      .catch(() => [])
      .then((found) => active && setRows(found));
    return () => {
      active = false;
    };
  }, [customerId]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!rows) return <p>Loading addresses…</p>;
  if (!rows.length) return <p>No saved addresses.</p>;
  return rows.map((a, i) => (
    <p key={i}>
      {[a.line1, a.line2, a.city, a.postalCode, a.countryCode]
        .filter(Boolean)
        .join(", ")}
    </p>
  ));
}

export function Customers({ call, run, busy }) {
  const [rows, setRows] = useState(null),
    [orders, setOrders] = useState([]);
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
  if (!rows) return null;
  const mine = (c) => orders.filter((o) => o.customerId === c.customerId);
  return (
    <>
      <DataTable
        name="customers"
        rows={rows}
        rowKey={(c) => c.customerId}
        empty="No customers yet."
        columns={[
          { title: "Customer", value: name },
          { title: "Email", value: (c) => c.email },
          {
            title: "Status",
            value: (c) => c.status,
            cell: (c) => <Badge s={c.status} />,
          },
          { title: "Orders", num: true, value: (c) => mine(c).length },
          {
            title: "Spend",
            num: true,
            value: (c) => spent(mine(c)),
            cell: (c) => money(spent(mine(c)), mine(c)[0]?.currency),
          },
        ]}
        view={(c) => (
          <>
            <Facts
              items={Object.entries(c).filter(
                ([, v]) => v != null && typeof v !== "object",
              )}
            />
            <h4>Addresses</h4>
            <Addresses call={call} customerId={c.customerId} />
            <h4>Orders</h4>
            {mine(c).map((o) => (
              <div className="row sub" key={o.orderId}>
                <span>
                  {orderNo(o)} · {date(o.createdAt)}
                </span>
                <Badge s={o.status} />
                <span>{money(o.totalMinor, o.currency)}</span>
              </div>
            ))}
            {!mine(c).length && <p>No orders yet.</p>}
          </>
        )}
      />
      <button className="secondary" disabled={busy} onClick={load}>
        Refresh
      </button>
    </>
  );
}

/** Rows for one page, loaded when it opens and again on Refresh. */
function useRows(run, fetch, sample) {
  const [rows, setRows] = useState(demo ? sample : null);
  const load = () => run(async () => setRows(await fetch()));
  useEffect(() => {
    if (!demo) load();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return [rows, load];
}

function Refresh({ load, busy }) {
  return demo ? null : (
    <button className="secondary" disabled={busy} onClick={load}>
      Refresh
    </button>
  );
}

export function Orders({ call, run, busy, data }) {
  const [rows, load] = useRows(
    run,
    async () => list(await call("/api/orders")),
    data.orders,
  );
  if (!rows) return null;
  return (
    <>
      <DataTable
        name="orders"
        rows={rows}
        rowKey={(o) => o.orderId || o.orderNumber}
        empty="No orders yet."
        columns={[
          { title: "Order", value: (o) => o.orderNumber || o.orderId },
          {
            title: "Placed",
            value: (o) => o.createdAt,
            cell: (o) => date(o.createdAt),
          },
          {
            title: "Status",
            value: (o) => o.status,
            cell: (o) => <Badge s={o.status} />,
          },
          {
            title: "Items",
            num: true,
            value: (o) => (o.items || []).reduce((n, i) => n + i.quantity, 0),
          },
          {
            title: "Total",
            num: true,
            value: (o) => o.totalMinor,
            cell: (o) => money(o.totalMinor, o.currency),
          },
        ]}
        view={(o) => (
          <>
            {(o.items || []).map((i, n) => (
              <div className="row sub" key={n}>
                <span>
                  {i.productName || i.name || i.sku} <small>{i.sku}</small>
                </span>
                <span>× {i.quantity}</span>
                <span>{money(i.unitPriceMinor, o.currency)}</span>
              </div>
            ))}
            <Facts
              items={[
                ["Order ID", o.orderId],
                ["Customer ID", o.customerId],
                ...(o.addresses || []).map((a) => [
                  a.addressType === "BILLING" ? "Billing" : "Ship to",
                  [
                    a.recipientName,
                    a.line1,
                    a.city,
                    a.postalCode,
                    a.countryCode,
                  ]
                    .filter(Boolean)
                    .join(", "),
                ]),
              ]}
            />
          </>
        )}
      />
      <Refresh load={load} busy={busy} />
    </>
  );
}

export function Employees({ call, run, busy }) {
  const [rows, load] = useRows(
    run,
    async () => list(await call("/api/users/employees")),
    [{ employeeId: "demo", firstName: "Store", lastName: "manager" }],
  );
  if (!rows) return null;
  return (
    <>
      <DataTable
        name="employees"
        rows={rows}
        rowKey={(e) => e.employeeId}
        empty="No employees yet. Add one under Setup."
        columns={[
          {
            title: "Name",
            value: (e) =>
              [e.firstName, e.lastName].filter(Boolean).join(" "),
          },
          { title: "Number", value: (e) => e.employeeNumber },
          { title: "Email", value: (e) => e.workEmail },
          {
            title: "Status",
            value: (e) => e.employmentStatus,
            cell: (e) => <Badge s={e.employmentStatus} />,
          },
        ]}
        view={(e) => (
          <Facts
            items={[
              ["Job title", e.jobTitle],
              ["Department", e.department],
              ["Location", e.homeLocationId],
              ["Hired", e.hiredAt && date(e.hiredAt)],
              ["Employee ID", e.employeeId],
            ]}
          />
        )}
      />
      <Refresh load={load} busy={busy} />
    </>
  );
}

const messages = {
  ORDER_CREATED: "Order received",
  ORDER_RESERVED: "Stock reserved",
  ORDER_FAILED: "Reservation failed",
  ORDER_CANCELLED: "Order cancelled",
};

export function Notifications({ call, run, busy, data }) {
  const [rows, load] = useRows(
    run,
    async () => list(await call("/api/notifications")),
    data.events,
  );
  if (!rows) return null;
  const message = (r) => messages[r.templateCode] || r.templateCode;
  return (
    <>
      <DataTable
        name="notifications"
        rows={rows}
        rowKey={(r) => r.eventId + (r.channelRecipientKey || "")}
        empty="No notifications yet. They appear after an order is placed."
        columns={[
          { title: "Message", value: message },
          {
            title: "Status",
            value: (r) => r.status,
            cell: (r) => <Badge s={r.status} />,
          },
          { title: "Channel", value: (r) => r.channel },
          { title: "Attempts", num: true, value: (r) => r.attemptCount },
          {
            title: "Sent",
            value: (r) => r.sentAt,
            cell: (r) =>
              r.sentAt ? new Date(r.sentAt).toLocaleString("en-GB") : "—",
          },
        ]}
        view={(r) => (
          <Facts
            items={[
              ["Order ID", r.orderId],
              ["Customer ID", r.customerId],
              ["Event ID", r.eventId],
              ["Provider reference", r.providerMessageId],
              ["Error", r.lastErrorCode],
              ["Next attempt", r.nextAttemptAt],
            ]}
          />
        )}
      />
      <Refresh load={load} busy={busy} />
    </>
  );
}
