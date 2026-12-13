import { useState } from "react";
import { demo } from "./shop";
const fields = {
  Warehouse: ["locationId", "name", "countryCode", "timezone"],
  "Initial stock": ["sku", "locationId", "onHandQty"],
  Employee: ["employeeNumber", "firstName", "lastName", "workEmail"],
};
const defaults = {
  timezone: "Asia/Colombo",
  countryCode: "LK",
  currency: "LKR",
  locationId: "CMB-01",
};
const enc = encodeURIComponent;
export default function Setup({
  call,
  run,
  busy,
  catalog,
  data,
  patch,
  products,
  N,
}) {
  const [type, T] = useState(demo ? "New style" : "Warehouse");
  const [result, R] = useState("");
  async function send(input) {
    let {
      name,
      category,
      sku,
      color,
      unitPriceMinor,
      variantName,
      locationId,
    } = input;
    if (demo) {
      if (data.stock[sku]) throw Error("SKU is already in use.");
      const p = {
        name,
        productId: crypto.randomUUID(),
        category,
        color,
        photo: Number(input.photo),
        variants: [
          {
            sku,
            variantName,
            unitPriceMinor: Number(unitPriceMinor),
            currency: "LKR",
          },
        ],
      };
      patch({
        products: [p, ...data.products],
        stock: {
          ...data.stock,
          [sku]: {
            onHandQty: Number(input.onHandQty),
            reservedQty: 0,
            version: 1,
          },
        },
      });
      R("Published " + name + " in " + category + ".");
      return;
    }
    let response;
    switch (type) {
      case "Warehouse":
        response = await call(
          "/api/inventory/locations/" + enc(locationId),
          "PUT",
          { name, countryCode: input.countryCode, timezone: input.timezone },
        );
        break;
      case "Initial stock":
        response = await call(
          "/api/inventory/stock/" + enc(sku) + "/" + enc(locationId),
          "PUT",
          { expectedVersion: 0, onHandQty: Number(input.onHandQty) },
        );
        break;
      default:
        response = await call("/api/users/employees", "POST", input);
    }
    R(
      "Saved · " +
        (response?.employeeNumber || sku || name || locationId),
    );
    await catalog();
  }
  return (
    <>
      <h3>{demo ? "Add a demo style" : "Warehouses, stock and staff"}</h3>
      {!demo && (
        <p>Products and categories are added from their own tabs.</p>
      )}
      {demo ? (
        <p>
          The style will appear in the storefront with its own stock record at
          CMB-01.
        </p>
      ) : (
        <label>
          Action
          <select
            value={type}
            onChange={(e) => {
              T(e.target.value);
              R("");
              N("");
            }}
          >
            {Object.keys(fields).map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </label>
      )}
      <form
        key={type}
        onSubmit={(e) => {
          e.preventDefault();
          R("");
          const values = Object.fromEntries(new FormData(e.currentTarget));
          run(() => send(values));
        }}
      >
        {(demo
          ? [
              "name",
              "category",
              "sku",
              "color",
              "variantName",
              "unitPriceMinor",
              "onHandQty",
              "photo",
            ]
          : fields[type]
        ).map((k) => (
          <label key={k}>
            {{
              sku: "SKU",
              unitPriceMinor: "Price in minor units (129900 = LKR 1,299)",
              onHandQty: "Opening stock",
              photo: "Sample photograph",
            }[k] ||
              k
                .replace(/[A-Z]/g, (x) => " " + x.toLowerCase())
                .replace(/^./, (x) => x.toUpperCase())}
            {k === "sku" && !demo ? (
              <select name={k} required>
                {products.flatMap((p) =>
                  (p.variants || []).map((v) => (
                    <option key={v.sku} value={v.sku}>
                      {p.name} · {v.variantName}
                    </option>
                  )),
                )}
              </select>
            ) : k === "photo" ? (
              <select name={k}>
                {[
                  "Bag",
                  "Knit",
                  "Sneakers",
                  "Blazer",
                  "Sunglasses",
                  "Trench",
                  "Overshirt",
                  "Earrings",
                ].map((x, i) => (
                  <option key={x} value={i}>
                    {x}
                  </option>
                ))}
              </select>
            ) : (
              <input
                name={k}
                required
                type={
                  ["unitPriceMinor", "onHandQty"].includes(k)
                    ? "number"
                    : k === "workEmail"
                      ? "email"
                      : "text"
                }
                min={k === "unitPriceMinor" ? 1 : 0}
                defaultValue={defaults[k]}
                pattern={
                  k === "currency"
                    ? "[A-Z]{3}"
                    : k === "countryCode"
                      ? "[A-Z]{2}"
                      : ".*\\S.*"
                }
              />
            )}
          </label>
        ))}
        <button className="primary" disabled={busy}>
          {demo ? "Publish demo style" : "Save " + type.toLowerCase()}
        </button>
      </form>
      {result && (
        <div className="notice" role="status">
          {result}
        </div>
      )}
    </>
  );
}
