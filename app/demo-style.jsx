const photos = [
  "Bag",
  "Knit",
  "Sneakers",
  "Blazer",
  "Sunglasses",
  "Trench",
  "Overshirt",
  "Earrings",
];
const fields = [
  ["name", "Name"],
  ["category", "Category"],
  ["sku", "SKU"],
  ["color", "Color"],
  ["variantName", "Variant name"],
  ["unitPriceMinor", "Price in minor units (129900 = LKR 1,299)", "number"],
  ["onHandQty", "Opening stock", "number"],
];

/** Demo store only: adds a sample style kept in this browser. */
export default function DemoStyle({ run, busy, data, patch, N }) {
  return (
    <form
      className="entry-form"
      onSubmit={(e) => {
        e.preventDefault();
        const input = Object.fromEntries(new FormData(e.currentTarget));
        run(async () => {
          if (data.stock[input.sku]) throw Error("SKU is already in use.");
          patch({
            products: [
              {
                name: input.name,
                productId: crypto.randomUUID(),
                category: input.category,
                color: input.color,
                photo: Number(input.photo),
                variants: [
                  {
                    sku: input.sku,
                    variantName: input.variantName,
                    unitPriceMinor: Number(input.unitPriceMinor),
                    currency: "LKR",
                  },
                ],
              },
              ...data.products,
            ],
            stock: {
              ...data.stock,
              [input.sku]: {
                onHandQty: Number(input.onHandQty),
                reservedQty: 0,
                version: 1,
              },
            },
          });
          N("Published " + input.name + " in " + input.category + ".");
        });
      }}
    >
      {fields.map(([name, label, type = "text"]) => (
        <label key={name}>
          {label}
          <input
            name={name}
            type={type}
            required
            min={name === "unitPriceMinor" ? 1 : 0}
          />
        </label>
      ))}
      <label>
        Sample photograph
        <select name="photo">
          {photos.map((photo, i) => (
            <option key={photo} value={i}>
              {photo}
            </option>
          ))}
        </select>
      </label>
      <div className="acts">
        <button disabled={busy}>Publish demo style</button>
      </div>
    </form>
  );
}
