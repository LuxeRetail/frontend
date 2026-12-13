import { useState } from "react";
import { demo } from "./shop";
const fields = {
  Category: ["name", "slug", "employeeId"],
  Product: ["categoryId", "name", "slug", "employeeId"],
  Variant: [
    "productId",
    "sku",
    "variantName",
    "color",
    "unitPriceMinor",
    "currency",
  ],
  "Publish category": ["categoryId", "status"],
  "Publish product": ["productId", "status"],
  "Publish variant": ["productId", "sku", "status"],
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
export default function Setup({ call, run, busy, catalog, data, patch, N }) {
  const [type, T] = useState(demo ? "New style" : "Category");
  const [result, R] = useState("");
  async function send(input) {
    let {
      name,
      category,
      sku,
      productId,
      categoryId,
      color,
      unitPriceMinor,
      currency,
      variantName,
      locationId,
      status,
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
    const product = "/api/products/" + enc(productId);
    let response;
    switch (type) {
      case "Category":
        response = await call("/api/products/categories", "POST", input);
        break;
      case "Product":
        response = await call("/api/products", "POST", input);
        break;
      case "Variant":
        response = await call(product + "/variants", "POST", {
          sku,
          variantName,
          optionValues: { color },
          unitPriceMinor: Number(unitPriceMinor),
          currency,
        });
        break;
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
      case "Employee":
        response = await call("/api/users/employees", "POST", input);
        break;
      default: {
        const target =
          type === "Publish category"
            ? "/api/products/categories/" + enc(categoryId)
            : type === "Publish variant"
              ? product + "/variants/" + enc(sku)
              : product;
        response = await call(target + "/status", "PUT", { status });
      }
    }
    R(
      "Saved · " +
        (response?.employeeId ||
          response?.productId ||
          response?.categoryId ||
          sku ||
          name ||
          status),
    );
    await catalog();
  }
  return (
    <>
      <h3>{demo ? "Add a demo style" : "Catalog & operations"}</h3>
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
            {k === "status" ? (
              <select name={k}>
                <option>ACTIVE</option>
                <option>INACTIVE</option>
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
