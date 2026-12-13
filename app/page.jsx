"use client";
import { useState, useEffect, useEffectEvent, useRef } from "react";
import {
  api,
  demo,
  seed,
  stockSeed,
  reserve,
  event,
  adjust,
  list,
  money,
  addressBody,
  upload,
} from "./shop";
import { login, callback, logout, staff } from "./auth";
import { Icon, Photo, Clock, Drawer, Qty, Address } from "./ui";
import Admin from "./admin";
const initial = {
  bag: [],
  saved: [],
  orders: [],
  events: [],
  stock: stockSeed,
  products: seed,
};
const key = demo ? "lr-demo-3" : "lr-live-3";
const guest = {
  firstName: "Amaya",
  lastName: "Perera",
  contactEmail: "amaya@example.com",
  customerId: "DEMO",
};
const sample = {
  addressId: "demo-address",
  recipientName: "Amaya Perera",
  line1: "12 Flower Road",
  city: "Colombo",
  postalCode: "00700",
  countryCode: "LK",
};
const blank = { countryCode: "LK" };
const price = (p) => p.variants?.[0]?.unitPriceMinor;
const format = (p) =>
  price(p) != null ? money(price(p), p.variants[0].currency) : "View details";
function LookSpot({ index, item, onSelect }) {
  if (!item) return null;
  return (
    <button
      className={"spot spot-" + index}
      aria-label={"Explore " + item.name}
      onClick={() => onSelect(item)}
    >
      <span className="spotDot">+</span>
      <span className="peek">
        {item.name}
        <b>{format(item)}</b>
      </span>
    </button>
  );
}
// Hash routes keep the static export working on refresh and Back.
const goTo = (hash) => {
  location.hash = hash;
};
export default function Store() {
  const [data, set] = useState(initial),
    [ready, readySet] = useState(false),
    [live, setLive] = useState([]),
    [gatewayError, setGatewayError] = useState(""),
    [token, T] = useState(""),
    [user, U] = useState(demo ? guest : null),
    [address, A] = useState(demo ? sample : blank),
    [addresses, AS] = useState(demo ? [sample] : []);
  const [panel, P] = useState(""),
    [error, E] = useState(""),
    [notice, N] = useState(""),
    [busy, B] = useState(false),
    [filter, F] = useState("All"),
    [sort, S] = useState("Featured"),
    [query, Q] = useState(""),
    [product, D] = useState(null),
    [variant, V] = useState(null),
    [qty, Y] = useState(1),
    [order, O] = useState(null),
    [end, H] = useState(0),
    [expired, X] = useState(false),
    [page, G] = useState(1);
  const [route, setRoute] = useState("");
  useEffect(() => {
    const read = () => setRoute(location.hash);
    read();
    addEventListener("hashchange", read);
    return () => removeEventListener("hashchange", read);
  }, []);
  const boot = useRef(false),
    lock = useRef(false),
    shopRef = useRef(null);
  const { bag, saved, orders } = data;
  const products = demo ? data.products : live;
  const patch = (values) => set((d) => ({ ...d, ...values }));
  const count = bag.reduce((a, b) => a + b.quantity, 0),
    total = bag.reduce((a, b) => a + b.unitPriceMinor * b.quantity, 0),
    currency = bag[0]?.currency;
  const admin = demo || staff(token);
  const call = (path, ...args) => api(path, token, ...args);
  const up = (path, file) => upload(path, token, file);
  const inAdmin = route === "#/admin" || route.startsWith("#/admin/");
  function openAdmin(page = "") {
    open();
    goTo("#/admin" + page);
  }
  function signOut() {
    T("");
    U(null);
    logout();
  }
  // Cognito returns to "/", so remember the admin page to come back to.
  function signIn() {
    if (inAdmin) sessionStorage.setItem("lr-return", route);
    run(login);
  }
  function open(name = "") {
    E("");
    N("");
    P(name);
  }
  async function run(fn) {
    if (lock.current) return;
    lock.current = true;
    B(true);
    E("");
    N("");
    try {
      await fn();
    } catch (e) {
      E(e.message);
    } finally {
      lock.current = false;
      B(false);
    }
  }
  async function catalog() {
    setGatewayError("");
    try {
      const [result, cats] = await Promise.all([
        api("/api/products?limit=100"),
        api("/api/products/categories?limit=100"),
      ]);
      const names = Object.fromEntries(
        list(cats).map((c) => [c.categoryId, c.name]),
      );
      setLive(
        list(result).map((p) => ({
          ...p,
          category: names[p.categoryId] || "Collection",
          variants: p.variants?.filter(
            (v) => !v.status || v.status === "ACTIVE",
          ),
        })),
      );
    } catch (e) {
      setGatewayError("Catalog unavailable · " + e.message);
    }
  }
  async function loadProfile(t) {
    const me = await api("/api/users/me", t);
    const customer = me.customerProfile;
    U(customer || {});
    if (customer?.customerId) {
      const saved = list(
        await api(
          "/api/users/customers/" +
            encodeURIComponent(customer.customerId) +
            "/addresses",
          t,
        ),
      );
      AS(saved);
      A(
        saved.find((a) => a.addressId === customer.defaultShippingAddressId) ||
          saved[0] ||
          blank,
      );
    }
  }
  const restoreSession = useEffectEvent(() => {
    const current = JSON.parse(localStorage.getItem(key) || "{}");
    set({ ...initial, ...current });
    if (demo) {
      const until =
        current.end || Date.now() + 8 * 3600000 + 37 * 60000 + 29000;
      H(until);
      patch({ end: until });
      X(until <= Date.now());
    } else {
      catalog();
      run(async () => {
        const t = await callback();
        if (t) {
          T(t);
          const back = sessionStorage.getItem("lr-return");
          sessionStorage.removeItem("lr-return");
          if (back) goTo(back);
          else P("Account");
          await loadProfile(t);
        }
      });
    }
    readySet(true);
  });
  useEffect(() => {
    if (boot.current) return;
    boot.current = true;
    queueMicrotask(() => restoreSession());
  }, []);
  useEffect(() => {
    if (ready)
      localStorage.setItem(key, JSON.stringify(demo ? data : { bag, saved }));
  }, [data, ready, bag, saved]);
  useEffect(() => {
    if (end && !expired) {
      const t = setTimeout(() => X(true), Math.max(0, end - Date.now()));
      return () => clearTimeout(t);
    }
  }, [end, expired]);
  useEffect(() => {
    if (demo || panel !== "Order details" || order?.status !== "PENDING")
      return;
    let active = true,
      tries = 0;
    const timer = setInterval(async () => {
      if (++tries >= 8) clearInterval(timer);
      try {
        const next = await api("/api/orders/" + order.orderId, token);
        if (active) {
          O(next);
          set((current) => ({
            ...current,
            orders: current.orders.map((o) => (o.orderId === next.orderId ? next : o)),
          }));
        }
      } catch {
        clearInterval(timer);
      }
    }, 4000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [panel, order?.orderId, order?.status, token]);
  function browse(category = "All", search = "") {
    open();
    F(category);
    G(1);
    Q(search);
    shopRef.current.scrollIntoView({ behavior: "auto" });
  }
  function home() {
    open();
    F("All");
    G(1);
    Q("");
    S("Featured");
    window.scrollTo({ top: 0, behavior: "auto" });
  }
  function save(p) {
    patch({
      saved: saved.includes(p.productId)
        ? saved.filter((x) => x !== p.productId)
        : [...saved, p.productId],
    });
  }
  function detail(p) {
    run(async () => {
      if (!demo) {
        const full = await call(
          "/api/products/" + encodeURIComponent(p.productId),
        );
        p = {
          ...p,
          ...full,
          variants: (full.variants || p.variants || []).filter(
            (v) => !v.status || v.status === "ACTIVE",
          ),
        };
      }
      D(p);
      Y(1);
      V(p.variants.length === 1 ? p.variants[0] : null);
      open("Product details");
    });
  }
  function add() {
    if (!variant) return E("Please select an option.");
    if (currency && variant.currency !== currency)
      return E("Please check out your current currency first.");
    const existing = bag.find((x) => x.sku === variant.sku);
    if ((existing?.quantity || 0) + qty > 99)
      return E("Maximum quantity is 99.");
    patch({
      bag: existing
        ? bag.map((i) =>
            i === existing ? { ...i, quantity: i.quantity + qty } : i,
          )
        : [
            ...bag,
            {
              ...variant,
              name: product.name,
              photo: product.photo,
              imageUrl: product.imageUrl,
              productId: product.productId,
              quantity: qty,
            },
          ],
    });
    open("Shopping bag");
  }
  function checkout() {
    if (!user?.customerId || (!demo && admin)) {
      open("Account");
      E("Please use an active customer profile for checkout.");
      return;
    }
    open("Checkout");
  }
  async function place() {
    if (!bag.length) return;
    const items = bag.map(({ sku, quantity }) => ({ sku, quantity }));
    const body = { items, currency, shippingAddress: addressBody(address) };
    let next;
    if (demo) {
      if (expired) throw Error("This demo sale has ended.");
      const refreshed = bag.map((item) => {
        const current = products
          .find((p) => p.productId === item.productId)
          ?.variants.find((v) => v.sku === item.sku);
        if (!current) throw Error("This style is no longer available.");
        return { ...item, unitPriceMinor: current.unitPriceMinor };
      });
      if (
        refreshed.some(
          (item, index) => item.unitPriceMinor !== bag[index].unitPriceMinor,
        )
      ) {
        patch({ bag: refreshed });
        throw Error(
          "Prices have changed. Check the updated total before placing your order.",
        );
      }
      const result = reserve(bag, data.stock, total, currency);
      next = result.order;
      patch({
        stock: result.stock,
        events: [...result.events, ...data.events],
      });
    } else {
      const signature = Array.from(
        new Uint8Array(
          await crypto.subtle.digest(
            "SHA-256",
            new TextEncoder().encode(JSON.stringify([user.customerId, body])),
          ),
        ),
      ).join("-");
      const id = sessionStorage.getItem(signature) || crypto.randomUUID();
      sessionStorage.setItem(signature, id);
      next = await call("/api/orders", "POST", body, id);
      sessionStorage.removeItem(signature);
    }
    patch({
      orders: [next, ...orders.filter((o) => o.orderId !== next.orderId)],
      bag: next.status === "FAILED" ? bag : [],
    });
    O(next);
    open("Order details");
  }
  async function updateOrder(action) {
    let next;
    if (demo) {
      next = { ...order, status: "CANCELLED" };
      patch({
        stock: adjust(data.stock, order.items, -1),
        events: [event(next, "ORDER_CANCELLED"), ...data.events],
      });
    } else
      next = await call(
        "/api/orders/" + order.orderId + (action ? "/" + action : ""),
        action ? "POST" : "GET",
      );
    O(next);
    patch({
      orders: orders.map((o) => (o.orderId === next.orderId ? next : o)),
    });
    open("Order details");
  }
  function myOrders() {
    run(async () => {
      if (!demo) patch({ orders: list(await call("/api/orders")) });
      open("My orders");
    });
  }
  const categories = [...new Set(products.map((p) => p.category))];
  const options = ["All", ...categories];
  const matches = products.filter(
    (p) =>
      (filter === "All" ||
        (filter === "Flash Sale" && p.off) ||
        filter === p.category) &&
      [p.name, p.category, p.color, p.description]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase().trim()),
  );
  if (sort !== "Featured")
    matches.sort(
      (a, b) =>
        (price(a) - price(b)) * (sort === "Price: low to high" ? 1 : -1),
    );
  const nav = (
    <>
      {[
        "Home",
        ...(demo
          ? ["Women", "Men", "Accessories", "Footwear"]
          : categories.slice(0, 4)),
        ...(demo && !expired ? ["Flash Sale"] : []),
      ].map((x) => (
        <button
          key={x}
          className={
            (x === "Flash Sale" ? "sale " : "") +
            ((filter === x || (x === "Home" && filter === "All")) && !query
              ? "active"
              : "")
          }
          onClick={() => (x === "Home" ? home() : browse(x))}
        >
          {x === "Flash Sale" && <Icon name="Sale" fill size={15} />}
          {x}
        </button>
      ))}
    </>
  );
  function cards(rows) {
    return (
      <div className="grid">
        {rows.map((p) => (
          <article key={p.productId}>
            {/* eslint-disable-next-line react-hooks/refs -- detail() runs on click, not during render */}
            <button className="tile" onClick={() => detail(p)}>
              <Photo product={p} />
              {!!p.off && !expired && <small>−{p.off}%</small>}
              <span className="quick">
                <Icon name="Bag" size={16} />
                <span>Quick view</span>
              </span>
            </button>
            <button
              className={"heart " + (saved.includes(p.productId) ? "red" : "")}
              aria-label={"Save " + p.name}
              aria-pressed={saved.includes(p.productId)}
              onClick={() => save(p)}
            >
              <Icon
                name="Wishlist"
                size={18}
                fill={saved.includes(p.productId)}
              />
            </button>
            <button className="description" onClick={() => detail(p)}>
              <span>{p.name}</span>
              {p.color && <span className="colour">{p.color}</span>}
              <strong>{format(p)}</strong>
              {!!p.off && !expired && (
                <del>
                  {money(
                    Math.round((price(p) * 100) / (100 - p.off)),
                    p.variants[0].currency,
                  )}
                </del>
              )}
            </button>
          </article>
        ))}
      </div>
    );
  }
  const actions = ["Search", "Account", "Wishlist", "Bag"];
  if (inAdmin && ready) {
    if (admin)
      return (
        <Admin
          {...{ route, data, patch, call, up, products, catalog }}
          signOut={demo ? undefined : signOut}
        />
      );
    return (
      <div className="gate">
        <h2>Staff sign-in</h2>
        <p>
          {busy
            ? "Checking your sign-in…"
            : token
              ? "This account does not have staff access."
              : "Sign in with a staff account to open the admin pages."}
        </p>
        {error && (
          <div className="error" role="alert">
            {error}
          </div>
        )}
        {!busy && !token && (
          <button className="primary" onClick={signIn}>
            Continue with Cognito
          </button>
        )}
        {!busy && token && (
          <button className="secondary" onClick={signOut}>
            Sign out
          </button>
        )}
        <a href="#/">← Back to shop</a>
      </div>
    );
  }
  return (
    <>
      <div className="strip">
        <span>
          <Icon name="Truck" size={16} />
          {demo
            ? "Complimentary islandwide delivery"
            : "LuxeRetail · Online store"}
        </span>
        <button onClick={() => open("Account")}>
          {demo ? "Demo store" : "My account"}
        </button>
      </div>
      <header>
        <button
          className="mobile"
          aria-label="Menu"
          onClick={() => open("Menu")}
        >
          <Icon name="Menu" />
        </button>
        <button className="brand" onClick={home}>
          Luxe<span>Retail</span>
        </button>
        <nav>{nav}</nav>
        <div className="actions">
          {actions.map((x) => (
            <button
              key={x}
              aria-label={x}
              onClick={() => open(x === "Bag" ? "Shopping bag" : x)}
            >
              <Icon name={x} />
              {x === "Bag" && count > 0 && <i key={count}>{count}</i>}
              {x === "Wishlist" && saved.length > 0 && <em />}
            </button>
          ))}
        </div>
      </header>
      <main>
        <section className="hero">
          <div>
            <div className="overline">
              <span />
              {demo && !expired
                ? "Limited time only"
                : "The signature collection"}
            </div>
            <h1>
              {demo && !expired ? "Flash " : "The "}
              <i>{demo && !expired ? "Sale" : "Edit"}</i>
            </h1>
            <p>
              {demo && !expired ? (
                <>
                  Up to <b>50% off</b> selected styles.
                </>
              ) : (
                "Discover the latest collection."
              )}
            </p>
            {demo && !expired && <Clock end={end} />}
            <button
              className="primary"
              onClick={() => browse(demo && !expired ? "Flash Sale" : "All")}
            >
              {demo && !expired ? "Shop the sale" : "Shop collection"}{" "}
              <Icon name="Next" size={19} />
            </button>
          </div>
          {demo &&
            [4, 5].map((index) => {
              const item = products.find(
                (p) => p.productId === seed[index].productId,
              );
              return <LookSpot key={index} index={index} item={item} onSelect={detail} />;
            })}
          {demo && (
            <button className="look" onClick={() => open("Shop the look")}>
              <Icon name="Bag" size={16} />
              Shop the look
            </button>
          )}
        </section>
        <section className="collection" ref={shopRef}>
          <div className="between toolbar">
            <h2>
              {query
                ? "Search results"
                : filter === "All"
                  ? "Trending Now"
                  : filter}
            </h2>
            <div className="filters">
              {options.map((c) => (
                <button
                  key={c}
                  className={filter === c ? "selected" : ""}
                  aria-pressed={filter === c}
                  onClick={() => browse(c)}
                >
                  {c}
                </button>
              ))}
            </div>
            <button className="sort" onClick={() => open("Filter & sort")}>
              <Icon name="Filter" size={17} />
              Filter & sort
            </button>
          </div>
          {query && (
            <button className="sort" onClick={() => browse()}>
              “{query}” <Icon name="Close" size={14} />
            </button>
          )}
          {gatewayError ? (
            <p>
              {gatewayError}{" "}
              <button className="link" onClick={catalog}>
                Retry
              </button>
            </p>
          ) : matches.length ? (
            cards(matches.slice(0, page * 8))
          ) : (
            <p>
              No matching styles.{" "}
              <button className="link" onClick={() => browse()}>
                Clear filters
              </button>
            </p>
          )}
          {matches.length > page * 8 && (
            <button className="secondary" onClick={() => G(page + 1)}>
              Load more
            </button>
          )}
        </section>
      </main>
      <footer>
        <button className="brand" onClick={home}>
          Luxe<span>Retail</span>
        </button>
        <button onClick={() => open("Account")}>My account</button>
        <button
          onClick={() => (user?.customerId ? myOrders() : open("Account"))}
        >
          Orders
        </button>
        {admin && (
          <button onClick={() => openAdmin()}>
            Admin dashboard
          </button>
        )}
        <small>© 2026 LuxeRetail {demo && "· Demo only"}</small>
      </footer>
      {!panel && error && (
        <button role="alert" className="toast" onClick={() => E("")}>
          {error} ×
        </button>
      )}
      {panel && (
        <Drawer
          key={panel}
          title={panel}
          close={() => open()}
          wide={["Wishlist", "Shop the look"].includes(
            panel,
          )}
        >
          {panel === "Menu" && (
            <div className="stack">
              {nav}
              <button onClick={() => open("Account")}>My account</button>
              <button onClick={() => open("Wishlist")}>Wishlist</button>
            </div>
          )}
          {panel === "Filter & sort" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                S(e.target.sorting.value);
                browse(e.target.group.value, query);
              }}
            >
              <label>
                Category
                <select name="group" defaultValue={filter}>
                  {[...options, ...(demo ? ["Flash Sale"] : [])].map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
              <label>
                Sort by
                <select name="sorting" defaultValue={sort}>
                  {["Featured", "Price: low to high", "Price: high to low"].map(
                    (x) => (
                      <option key={x}>{x}</option>
                    ),
                  )}
                </select>
              </label>
              <button className="primary">Apply filters</button>
            </form>
          )}
          {panel === "Search" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                browse("All", e.target.term.value.trim());
              }}
            >
              <input
                autoFocus
                name="term"
                type="search"
                defaultValue={query}
                placeholder="Search styles, colours and categories"
                aria-label="Search products"
              />
              <button className="primary">Search</button>
              <h3>Explore</h3>
              {categories.map((c) => (
                <button
                  type="button"
                  className="row"
                  key={c}
                  onClick={() => browse(c)}
                >
                  {c}
                  <Icon name="Next" />
                </button>
              ))}
            </form>
          )}
          {panel === "Shop the look" &&
            cards(
              [5, 4, 7]
                .map((i) =>
                  products.find((p) => p.productId === seed[i].productId),
                )
                .filter(Boolean),
            )}
          {panel === "Wishlist" &&
            (saved.length ? (
              cards(products.filter((p) => saved.includes(p.productId)))
            ) : (
              <>
                <p>Save your favourite styles with the heart icon.</p>
                <button className="primary" onClick={() => browse()}>
                  Explore styles
                </button>
              </>
            ))}
          {panel === "Product details" && (
            <>
              <Photo product={product} />
              <h2>{product.name}</h2>
              <strong>
                {variant
                  ? money(variant.unitPriceMinor, variant.currency)
                  : format(product)}
              </strong>
              <p>{product.description}</p>
              <h4>
                {product.color || product.category} ·{" "}
                {variant?.variantName || "Select an option"}
              </h4>
              <div className="options">
                {product.variants.map((v) => (
                  <button
                    className={variant === v ? "selected" : ""}
                    key={v.sku}
                    onClick={() => {
                      V(v);
                      E("");
                    }}
                  >
                    {v.variantName || v.sku}
                  </button>
                ))}
              </div>
              <div className="between">
                <Qty value={qty} set={Y} />
                <button className="link" onClick={() => save(product)}>
                  {saved.includes(product.productId)
                    ? "Remove from wishlist"
                    : "Save to wishlist"}
                </button>
              </div>
              <button
                className="primary"
                disabled={!product.variants.length || expired}
                onClick={add}
              >
                {!product.variants.length
                  ? "No active variants"
                  : expired
                    ? "Sale ended"
                    : "Add to bag"}
              </button>
            </>
          )}

          {["Shopping bag", "Checkout"].includes(panel) && (
            <>
              {!bag.length ? (
                <p>Your bag is empty.</p>
              ) : (
                bag.map((i) => (
                  <div className="line" key={i.sku}>
                    <Photo product={i} />
                    <div>
                      <b>{i.name}</b>
                      <p>
                        {i.variantName} ·{" "}
                        {money(i.unitPriceMinor * i.quantity, i.currency)}
                      </p>
                      {panel === "Shopping bag" ? (
                        <div className="between">
                          <Qty
                            value={i.quantity}
                            set={(quantity) =>
                              patch({
                                bag: bag.map((j) =>
                                  j === i ? { ...j, quantity } : j,
                                ),
                              })
                            }
                          />
                          <button
                            className="link"
                            onClick={() =>
                              patch({ bag: bag.filter((j) => j !== i) })
                            }
                          >
                            Remove
                          </button>
                        </div>
                      ) : (
                        "Qty " + i.quantity
                      )}
                    </div>
                  </div>
                ))
              )}
              {!!bag.length && (
                <div className="between">
                  <b>Estimated total</b>
                  <b>{money(total, currency)}</b>
                </div>
              )}
              {panel === "Shopping bag" ? (
                <>
                  {!!bag.length && (
                    <button className="primary" onClick={checkout}>
                      Checkout <Icon name="Next" />
                    </button>
                  )}
                  <button className="secondary" onClick={() => open()}>
                    Continue shopping
                  </button>
                </>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    run(place);
                  }}
                >
                  <h3>Shipping address</h3>
                  {addresses.length > 0 && (
                    <select
                      aria-label="Saved addresses"
                      value={addresses.indexOf(address)}
                      onChange={(e) => A(addresses[e.target.value] || blank)}
                    >
                      <option value="-1">Custom address</option>
                      {addresses.map((a, i) => (
                        <option key={i} value={i}>
                          {a.line1}, {a.city}
                        </option>
                      ))}
                    </select>
                  )}
                  <Address value={address} set={A} />
                  <p>
                    {demo
                      ? "Demo checkout · Use fictional details. No payment or email will be sent."
                      : "Stock and final prices are confirmed by the order service."}
                  </p>
                  <button className="primary" disabled={busy}>
                    {busy ? "Processing…" : "Place order"}
                  </button>
                </form>
              )}
            </>
          )}
          {panel === "Account" && (
            <>
              {demo && <small>Demo session · Sample data only</small>}
              {demo && expired && (
                <button
                  className="primary"
                  onClick={() => {
                    const until = Date.now() + 31049000;
                    patch({ end: until });
                    H(until);
                    X(false);
                    home();
                  }}
                >
                  Start another demo sale
                </button>
              )}
              {user?.customerId && (
                <>
                  <h2>Hello, {user.firstName}</h2>
                  <p>{user.contactEmail}</p>
                  <button className="row" onClick={myOrders}>
                    My orders <Icon name="Next" />
                  </button>
                  <button className="row" onClick={() => open("My profile")}>
                    My profile <Icon name="Next" />
                  </button>
                  <button className="row" onClick={() => open("Addresses")}>
                    Shipping addresses <Icon name="Next" />
                  </button>
                </>
              )}
              {!demo && !token && (
                <>
                  <p>
                    Sign in, register or recover your password with Cognito.
                  </p>
                  <button className="primary" onClick={() => run(login)}>
                    Continue with Cognito
                  </button>
                </>
              )}
              {!demo && token && !user?.customerId && !admin && (
                <button className="primary" onClick={() => open("My profile")}>
                  Complete profile
                </button>
              )}
              {admin && (
                <button className="row" onClick={() => openAdmin()}>
                  Admin dashboard <Icon name="Next" />
                </button>
              )}
              {!demo && token && (
                <button className="secondary" onClick={signOut}>
                  Sign out
                </button>
              )}
            </>
          )}
          {panel === "My profile" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const fields = Object.fromEntries(
                  new FormData(e.currentTarget),
                );
                run(async () => {
                  if (demo) U({ ...user, ...fields });
                  else {
                    await call(
                      user?.customerId
                        ? "/api/users/customers/" +
                            encodeURIComponent(user.customerId)
                        : "/api/users/me/customer",
                      user?.customerId ? "PATCH" : "POST",
                      { ...fields, locale: "en-US" },
                    );
                    await loadProfile(token);
                  }
                  open("Account");
                  N("Profile saved.");
                });
              }}
            >
              {["firstName", "lastName", "contactEmail"].map((k, i) => (
                <label key={k}>
                  {["First name", "Last name", "Email"][i]}
                  <input
                    name={k}
                    required
                    type={i === 2 ? "email" : "text"}
                    defaultValue={user?.[k]}
                  />
                </label>
              ))}
              <button className="primary" disabled={busy}>
                Save profile
              </button>
            </form>
          )}
          {panel === "Addresses" && (
            <>
              {addresses.map((a, i) => (
                <button className="row" key={i} onClick={() => A(a)}>
                  {a.line1}, {a.city}
                  {address === a && <Icon name="Check" />}
                </button>
              ))}
              <button className="secondary" onClick={() => A(blank)}>
                New address
              </button>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  run(async () => {
                    const body = addressBody(address),
                      id = address.addressId;
                    if (demo) {
                      const a = {
                        ...body,
                        addressId: id || crypto.randomUUID(),
                      };
                      AS(
                        id
                          ? addresses.map((x) => (x.addressId === id ? a : x))
                          : [...addresses, a],
                      );
                      A(a);
                    } else {
                      await call(
                        "/api/users/customers/" +
                          encodeURIComponent(user.customerId) +
                          "/addresses" +
                          (id ? "/" + encodeURIComponent(id) : ""),
                        id ? "PUT" : "POST",
                        { ...body, setAsDefaultShipping: true },
                      );
                      await loadProfile(token);
                    }
                    N("Shipping address saved.");
                  });
                }}
              >
                <Address value={address} set={A} />
                <button className="primary" disabled={busy}>
                  Save shipping address
                </button>
              </form>
            </>
          )}
          {panel === "My orders" && (
            <>
              {orders.length === 0 && <p>No orders yet.</p>}
              {orders.map((o) => (
                <button
                  className="row"
                  key={o.orderId}
                  onClick={() =>
                    run(async () => {
                      O(demo ? o : await call("/api/orders/" + o.orderId));
                      open("Order details");
                    })
                  }
                >
                  {o.orderNumber}
                  <small>{o.status}</small>
                  <Icon name="Next" />
                </button>
              ))}
            </>
          )}
          {panel === "Order details" && order && (
            <>
              <small>{order.orderNumber}</small>
              <h2>
                {{
                  RESERVED: "Reservation successful",
                  FAILED: "Reservation failed",
                  PENDING: "Processing order",
                  CANCELLED: "Order cancelled",
                }[order.status] || order.status}
              </h2>
              <p>{new Date(order.createdAt).toLocaleString()}</p>
              {order.items?.map((i) => (
                <div className="row" key={i.sku}>
                  {i.name || i.productName || i.sku}
                  <b>× {i.quantity}</b>
                </div>
              ))}
              <div className="between">
                Order total <b>{money(order.totalMinor, order.currency)}</b>
              </div>
              <p>
                {order.status === "FAILED"
                  ? "Check stock and try a smaller quantity."
                  : demo
                    ? "Demo only · Email events are simulated."
                    : "Check your email for order updates."}
              </p>
              {demo &&
                data.events
                  .filter((e) => e.orderId === order.orderId)
                  .map((e) => (
                    <button
                      key={e.eventId}
                      className="row"
                      onClick={() => {
                        patch({ focus: e.eventId });
                        openAdmin("/notifications");
                      }}
                    >
                      {e.templateCode}
                      <span>View event →</span>
                    </button>
                  ))}
              {order.status === "PENDING" && (
                <>
                  <button
                    className="secondary"
                    onClick={() => run(() => updateOrder(""))}
                  >
                    Refresh
                  </button>
                  <button
                    className="secondary"
                    onClick={() => run(() => updateOrder("reserve"))}
                  >
                    Retry reservation
                  </button>
                </>
              )}
              {["PENDING", "RESERVED"].includes(order.status) && (
                <button
                  className="secondary"
                  onClick={() => open("Cancel order")}
                >
                  Cancel order
                </button>
              )}
              <button className="primary" onClick={myOrders}>
                My orders
              </button>
            </>
          )}
          {panel === "Cancel order" && (
            <>
              <p>Cancel {order.orderNumber} and release the reserved stock?</p>
              <button
                className="primary"
                disabled={busy}
                onClick={() => run(() => updateOrder("cancel"))}
              >
                Confirm cancellation
              </button>
              <button
                className="secondary"
                onClick={() => open("Order details")}
              >
                Keep order
              </button>
            </>
          )}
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
        </Drawer>
      )}
    </>
  );
}
