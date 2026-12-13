import { useEffect, useState, useRef } from "react";
import { addressFields } from "./shop";
const paths = {
  Search: "M17 17l5 5M19 11a8 8 0 1 1-16 0 8 8 0 1 1 16 0",
  Wishlist: "M12 21 3.4 12C-2 5 6 0 12 6 18 0 26 5 20.6 12Z",
  Account: "M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0",
  Bag: "M4 7h16l1 15H3ZM8 9V6a4 4 0 1 1 8 0v3",
  Next: "M3 12h18m-7-7 7 7-7 7",
  Close: "M5 5l14 14M19 5 5 19",
  Sale: "M14 1 3 14h8l-1 9 11-14h-8Z",
  Menu: "M2 6h20M2 12h20M2 18h20",
  Filter:
    "M2 7h6m4 0h10M2 17h11m4 0h5M12 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M17 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
  Check: "M4 12l5 5L20 6",
  Back: "M21 12H3m7-7-7 7 7 7",
  Truck:
    "M1 5h13v12H7m-4 0H1V5m13 4h5l4 5v3h-2m-4 0h-3M7 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0M21 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
};
export function Icon({ name, size = 21, fill = false }) {
  return (
    <svg
      width={size}
      height={size}
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill={fill ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}
export function Photo({ product: p }) {
  return (
    <span
      role="img"
      aria-label={p.name}
      className="photo"
      style={
        p.photo != null
          ? {
              backgroundImage:
                "url(/" + (1 + Math.floor(p.photo / 4)) + ".png)",
              backgroundPosition:
                (p.photo % 2 ? "100%" : "0%") +
                " " +
                (p.photo % 4 >= 2 ? "100%" : "0%"),
            }
          : p.imageUrl?.startsWith("https://")
            ? {
                backgroundImage: "url(" + JSON.stringify(p.imageUrl) + ")",
                backgroundSize: "cover",
              }
            : {}
      }
    >
      {p.photo == null && !p.imageUrl && "LR"}
    </span>
  );
}
export function Clock({ end }) {
  const [left, set] = useState(0);
  useEffect(() => {
    const tick = () => set(Math.max(0, Math.floor((end - Date.now()) / 1000)));
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [end]);
  return (
    <div className="clock">
      {["Hrs", "Min", "Sec"].map((x, i) => (
        <span key={x}>
          <b>
            {String(
              [Math.floor(left / 3600), Math.floor(left / 60) % 60, left % 60][
                i
              ],
            ).padStart(2, "0")}
          </b>
          {x}
        </span>
      ))}
    </div>
  );
}
export function Drawer({ title, close, children, wide }) {
  const ref = useRef(null);
  useEffect(() => {
    const d = ref.current;
    d.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      d.close();
      document.body.style.overflow = "";
    };
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
      aria-label={title}
      className={wide ? "wide" : ""}
    >
      <section>
        <div className="between heading">
          <h2>{title}</h2>
          <button aria-label="Close" onClick={close}>
            <Icon name="Close" />
          </button>
        </div>
        {children}
      </section>
    </dialog>
  );
}
export function Address({ value, set }) {
  return addressFields.map((k, i) => (
    <label key={k}>
      {
        [
          "Recipient name",
          "Street address",
          "City",
          "Postal code",
          "Country code",
        ][i]
      }
      <input
        required
        pattern={i === 4 ? "[A-Z]{2}" : ".*\\S.*"}
        value={value[k] || ""}
        onChange={(e) =>
          set({
            ...value,
            [k]: i === 4 ? e.target.value.toUpperCase() : e.target.value,
          })
        }
      />
    </label>
  ));
}
export function Qty({ value, set }) {
  return (
    <span className="qty">
      <button
        aria-label="Decrease"
        disabled={value <= 1}
        onClick={() => set(value - 1)}
      >
        −
      </button>
      {value}
      <button
        aria-label="Increase"
        disabled={value >= 99}
        onClick={() => set(value + 1)}
      >
        +
      </button>
    </span>
  );
}
export function Badge({ s }) {
  return (
    <span className={"badge " + String(s || "").toLowerCase()}>{s || "—"}</span>
  );
}
