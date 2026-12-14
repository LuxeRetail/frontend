import { useEffect, useRef, useState } from "react";
import { demo, money } from "./shop";
import { Badge } from "./ui";
import { DataTable, Facts } from "./table";
import {
  allPages,
  categoriesPath,
  categoryLabel,
  categoryPath,
  newSku,
  productPath,
  productsPath,
  publishCategory,
  publishProduct,
  slugify,
  useCreator,
  variantPath,
} from "./catalog-data";
import { available, loadStock, stockPath } from "./stock-data";

const enc = encodeURIComponent;
const statuses = ["ALL", "ACTIVE", "DRAFT", "INACTIVE", "ARCHIVED"];
const images = "image/jpeg,image/png,image/gif,image/webp";
const date = (v) => (v ? new Date(v).toLocaleDateString("en-GB") : "—");
const minor = (rupees) => Math.round(Number(rupees) * 100);
const lowest = (p) => {
  const prices = (p.variants || []).map((v) => v.unitPriceMinor);
  return prices.length ? Math.min(...prices) : null;
};

/** Products and categories, reloaded together after every change. */
function useCatalog({ call, run, catalog, N }) {
  const [data, setData] = useState(null),
    who = useCreator(call);
  const fetchAll = async () => {
    const [products, categories, held] = await Promise.all([
      allPages(call, productsPath),
      allPages(call, categoriesPath),
      // The catalog stays usable if inventory is unreachable.
      loadStock(call).catch(() => ({ locations: [], stock: [] })),
    ]);
    setData({ products, categories, ...held });
  };
  const load = () =>
    run(async () => {
      await who.find();
      await fetchAll();
    });
  // Always reload, even after a failure, so the table shows what was really saved.
  const change = (work) =>
    run(async () => {
      let message;
      try {
        message = await work();
      } finally {
        await Promise.all([fetchAll(), catalog()]);
      }
      N(message);
    });
  useEffect(() => {
    if (!demo) load();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const remove = (label, path) => {
    if (confirm("Delete " + label + " permanently? This cannot be undone."))
      change(async () => {
        await call(path, "DELETE");
        return label + " deleted.";
      });
  };
  return { data, who, load, change, remove };
}

function Creator({ who }) {
  if (!who.people.length) return null;
  return (
    <label>
      Created by
      <select
        required
        value={who.creator}
        onChange={(e) => who.choose(e.target.value)}
      >
        <option value="">Choose your name</option>
        {who.people.map((e) => (
          <option key={e.employeeId} value={e.employeeId}>
            {[e.firstName, e.lastName].join(" ")}
          </option>
        ))}
      </select>
    </label>
  );
}

function needCreator(who) {
  if (!who.creator)
    throw Error(
      "Your account has no active employee record. Add one on the Employees page.",
    );
  return who.creator;
}

function StatusTabs({ rows, filter, set }) {
  return (
    <div className="options">
      {statuses.map((s) => (
        <button
          type="button"
          key={s}
          className={filter === s ? "selected" : ""}
          onClick={() => set(s)}
        >
          {s === "ALL"
            ? "All " + rows.length
            : s + " " + rows.filter((r) => r.status === s).length}
        </button>
      ))}
    </div>
  );
}

/** Publishes or unpublishes several rows, then reports the ones that would not. */
async function each(rows, work, done) {
  const failed = [];
  for (const row of rows)
    try {
      await work(row);
    } catch (e) {
      failed.push(row.name + " (" + e.message + ")");
    }
  const count = rows.length - failed.length;
  if (failed.length)
    throw Error(
      count + " " + done + ". Not changed: " + failed.join("; "),
    );
  return count + " " + done + ".";
}

function CategorySelect({ categories, ...rest }) {
  return (
    <select {...rest}>
      {categories
        .filter((c) => c.status !== "ARCHIVED")
        .map((c) => (
          <option key={c.categoryId} value={c.categoryId}>
            {categoryLabel(categories, c.categoryId)}
          </option>
        ))}
    </select>
  );
}

export function Categories({ call, run, busy, N, catalog, showProducts }) {
  const { data, who, load, change, remove } = useCatalog({
    call,
    run,
    catalog,
    N,
  });
  const [filter, setFilter] = useState("ALL"),
    [editing, setEditing] = useState("");
  if (demo) return <p>Categories need a connected gateway.</p>;
  if (!data) return null;
  const { categories, products } = data;
  const shown = categories
    .filter((c) => filter === "ALL" || c.status === filter)
    .sort((a, b) =>
      categoryLabel(categories, a.categoryId).localeCompare(
        categoryLabel(categories, b.categoryId),
      ),
    );
  const inside = (c) => products.filter((p) => p.categoryId === c.categoryId);
  const taken = (name, except) =>
    categories.some(
      (c) => c.categoryId !== except && slugify(c.name) === slugify(name),
    );

  function create(e) {
    e.preventDefault();
    const form = e.currentTarget,
      publish = e.nativeEvent.submitter?.value === "publish",
      name = form.elements.name.value.trim(),
      parentCategoryId = form.elements.parent.value || undefined;
    change(async () => {
      if (taken(name)) throw Error("A category called " + name + " exists.");
      const { categoryId } = await call("/api/products/categories", "POST", {
        name,
        slug: slugify(name),
        parentCategoryId,
        employeeId: needCreator(who),
      });
      form.reset();
      if (!publish) return name + " saved as a draft.";
      await publishCategory(
        call,
        [...categories, { categoryId, parentCategoryId, name, status: "DRAFT" }],
        categoryId,
      );
      return name + " published.";
    });
  }
  const setStatus = (c, status, message) =>
    change(async () => {
      await call(categoryPath(c) + "/status", "PUT", { status });
      return message;
    });

  return (
    <>
      <h3>Add category</h3>
      <form className="entry-form" onSubmit={create}>
        <label>
          Name
          <input name="name" required maxLength="80" pattern=".*\S.*" />
        </label>
        <label>
          Inside
          <select name="parent" defaultValue="">
            <option value="">Top level</option>
            {categories
              .filter((c) => c.status !== "ARCHIVED")
              .map((c) => (
                <option key={c.categoryId} value={c.categoryId}>
                  {categoryLabel(categories, c.categoryId)}
                </option>
              ))}
          </select>
        </label>
        <Creator who={who} />
        <div className="acts">
          <button disabled={busy} value="publish">
            Save and publish
          </button>
          <button disabled={busy} value="draft">
            Save draft
          </button>
        </div>
      </form>
      <StatusTabs rows={categories} filter={filter} set={setFilter} />
      <DataTable
        name="categories"
        rows={shown}
        rowKey={(c) => c.categoryId}
        busy={busy}
        empty="No categories yet. Add one above."
        bulk={[
          {
            label: "Publish",
            run: (rows) =>
              change(() =>
                each(
                  rows,
                  (c) => publishCategory(call, categories, c.categoryId),
                  "published",
                ),
              ),
          },
          {
            label: "Unpublish",
            run: (rows) => {
              const live = rows.filter((c) => c.status === "ACTIVE");
              if (
                live.length &&
                confirm(
                  "Unpublish " +
                    live.length +
                    " categories? Their products will be hidden from the shop.",
                )
              )
                change(() =>
                  each(
                    live,
                    (c) =>
                      call(categoryPath(c) + "/status", "PUT", {
                        status: "INACTIVE",
                      }),
                    "unpublished",
                  ),
                );
            },
          },
        ]}
        columns={[
          {
            title: "Category",
            value: (c) => categoryLabel(categories, c.categoryId),
            cell: (c) =>
              editing === c.categoryId ? (
                <form
                  className="rename"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const name = e.currentTarget.elements.name.value.trim();
                    change(async () => {
                      if (taken(name, c.categoryId))
                        throw Error("A category called " + name + " exists.");
                      await call(categoryPath(c), "PUT", {
                        name,
                        slug: slugify(name),
                      });
                      setEditing("");
                      return "Category renamed.";
                    });
                  }}
                >
                  <input
                    name="name"
                    aria-label="New name"
                    required
                    pattern=".*\S.*"
                    defaultValue={c.name}
                  />
                  <button disabled={busy}>Save</button>
                </form>
              ) : (
                <b>{categoryLabel(categories, c.categoryId)}</b>
              ),
          },
          {
            title: "Status",
            value: (c) => c.status,
            cell: (c) => <Badge s={c.status} />,
          },
          { title: "Products", num: true, value: (c) => inside(c).length },
          {
            title: "Updated",
            value: (c) => c.updatedAt,
            cell: (c) => date(c.updatedAt),
          },
        ]}
        view={(c) => (
          <>
            <Facts
              items={[
                ["Path", categoryLabel(categories, c.categoryId)],
                ["Web name", c.slug],
                ["Created", date(c.createdAt)],
                [
                  "Published products",
                  inside(c).filter((p) => p.status === "ACTIVE").length,
                ],
              ]}
            />
            <p>
              {inside(c)
                .map((p) => p.name)
                .join(", ") || "No products in this category."}
            </p>
            <div className="data-actions">
              <button type="button" onClick={() => showProducts(c.categoryId)}>
                Open in Catalog
              </button>
            </div>
          </>
        )}
        actions={(c) => (
          <>
          {c.status !== "ARCHIVED" && (
            <>
              {c.status === "ACTIVE" ? (
                <button
                  disabled={busy}
                  onClick={() => {
                    const live = inside(c).filter(
                      (p) => p.status === "ACTIVE",
                    ).length;
                    if (
                      !live ||
                      confirm(
                        "Unpublish " +
                          c.name +
                          "? Its " +
                          live +
                          " published product(s) will be hidden from the shop.",
                      )
                    )
                      setStatus(c, "INACTIVE", "Category unpublished.");
                  }}
                >
                  Unpublish
                </button>
              ) : (
                <button
                  disabled={busy}
                  onClick={() =>
                    change(async () => {
                      await publishCategory(call, categories, c.categoryId);
                      return c.name + " published.";
                    })
                  }
                >
                  Publish
                </button>
              )}
              <button
                onClick={() =>
                  setEditing(editing === c.categoryId ? "" : c.categoryId)
                }
              >
                Rename
              </button>
              <button
                disabled={busy}
                onClick={() => {
                  if (confirm("Archive " + c.name + "? This cannot be undone."))
                    setStatus(c, "ARCHIVED", "Category archived.");
                }}
              >
                Archive
              </button>
            </>
          )}
            <button disabled={busy} onClick={() => remove(c.name, categoryPath(c))}>
              Delete
            </button>
          </>
        )}
      />
      <button className="secondary" disabled={busy} onClick={load}>
        Refresh
      </button>
    </>
  );
}

function VariantFields({ locations }) {
  return (
    <>
      <label>
        Price (LKR)
        <input name="price" type="number" min="1" step="0.01" required />
      </label>
      <label>
        Size or option
        <input name="option" required pattern=".*\S.*" defaultValue="Standard" />
      </label>
      <label>
        Colour (optional)
        <input name="colour" />
      </label>
      <label>
        Warehouse
        <select name="warehouse" disabled={!locations.length}>
          {locations.map((l) => (
            <option key={l.locationId} value={l.locationId}>
              {l.name} ({l.locationId})
            </option>
          ))}
        </select>
      </label>
      <label>
        Opening stock (optional)
        <input
          name="stock"
          type="number"
          min="0"
          step="1"
          disabled={!locations.length}
          placeholder={locations.length ? "" : "Add a warehouse first"}
        />
      </label>
    </>
  );
}

/** Saves a variant with a generated SKU, then its opening stock if one was given. */
async function addVariant(call, productId, productName, f) {
  const option = f.option.value.trim(),
    colour = f.colour.value.trim(),
    sku = newSku(productName, option, colour);
  await call("/api/products/" + enc(productId) + "/variants", "POST", {
    sku,
    variantName: option,
    optionValues: colour ? { color: colour } : {},
    unitPriceMinor: minor(f.price.value),
    currency: "LKR",
  });
  if (f.stock.value !== "")
    try {
      await call(stockPath(sku, f.warehouse.value), "PUT", {
        expectedVersion: 0,
        onHandQty: Number(f.stock.value),
      });
    } catch (e) {
      throw Error(
        "Variant " +
          sku +
          " saved, but its stock was not. Set it on the Inventory page. " +
          e.message,
      );
    }
  return sku;
}

export function Catalog({ call, up, run, busy, N, catalog, category, setCategory }) {
  const { data, who, load, change, remove } = useCatalog({
    call,
    run,
    catalog,
    N,
  });
  const [filter, setFilter] = useState("ALL"),
    [adding, setAdding] = useState(false),
    pick = useRef(null),
    target = useRef("");
  if (demo) return <p>Catalog needs a connected gateway.</p>;
  if (!data) return null;
  const { products: rows, categories, locations, stock } = data;
  const usable = categories.filter((c) => c.status !== "ARCHIVED");
  const inCategory = rows.filter((p) => !category || p.categoryId === category);
  const shown = inCategory.filter(
    (p) => filter === "ALL" || p.status === filter,
  );
  const publishOne = (p) => publishProduct(call, categories, p.productId);

  function create(e) {
    e.preventDefault();
    const form = e.currentTarget,
      f = form.elements,
      publish = e.nativeEvent.submitter?.value === "publish",
      name = f.name.value.trim(),
      file = f.image.files[0];
    change(async () => {
      const { productId } = await call("/api/products", "POST", {
        categoryId: f.category.value,
        name,
        slug: slugify(name),
        description: f.description.value.trim() || undefined,
        employeeId: needCreator(who),
      });
      // The product now exists, so close the form to avoid creating it twice.
      setAdding(false);
      try {
        await addVariant(call, productId, name, f);
        if (file) await up("/api/products/" + enc(productId) + "/image", file);
        if (!publish) return name + " saved as a draft.";
        const also = await publishProduct(call, categories, productId);
        return (
          name +
          " published." +
          (also.length ? " Also published category " + also.join(", ") + "." : "")
        );
      } catch (error) {
        throw Error(
          name + " was saved as a draft but is not finished: " + error.message,
        );
      }
    });
  }
  const setStatus = (path, status, message) =>
    change(async () => {
      await call(path + "/status", "PUT", { status });
      return message;
    });

  return (
    <>
      <div className="acts">
        <button onClick={() => setAdding(!adding)}>
          {adding ? "Cancel new product" : "+ New product"}
        </button>
      </div>
      {adding &&
        (usable.length ? (
          <form className="entry-form" onSubmit={create}>
            <label>
              Product name
              <input name="name" required maxLength="120" pattern=".*\S.*" />
            </label>
            <label>
              Category
              <CategorySelect
                categories={categories}
                name="category"
                required
                defaultValue={category || usable[0].categoryId}
              />
            </label>
            <VariantFields locations={locations} />
            <label>
              Image (optional)
              <input name="image" type="file" accept={images} />
            </label>
            <label>
              Description (optional)
              <input name="description" />
            </label>
            <Creator who={who} />
            <div className="acts">
              <button disabled={busy} value="publish">
                Save and publish
              </button>
              <button disabled={busy} value="draft">
                Save draft
              </button>
            </div>
          </form>
        ) : (
          <p>Add a category first, under the Categories tab.</p>
        ))}
      <StatusTabs rows={inCategory} filter={filter} set={setFilter} />
      <input
        ref={pick}
        type="file"
        hidden
        accept={images}
        onChange={(e) => {
          const file = e.target.files[0];
          e.target.value = "";
          if (file)
            change(async () => {
              await up("/api/products/" + enc(target.current) + "/image", file);
              return "Image uploaded.";
            });
        }}
      />
      <DataTable
        name="products"
        rows={shown}
        rowKey={(p) => p.productId}
        busy={busy}
        empty="No products yet. Use + New product."
        filters={
          <select
            aria-label="Filter by category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c.categoryId} value={c.categoryId}>
                {categoryLabel(categories, c.categoryId)}
              </option>
            ))}
          </select>
        }
        bulk={[
          {
            label: "Publish",
            run: (chosen) =>
              change(() =>
                each(
                  chosen.filter((p) => p.status !== "ARCHIVED"),
                  publishOne,
                  "published",
                ),
              ),
          },
          {
            label: "Unpublish",
            run: (chosen) =>
              change(() =>
                each(
                  chosen.filter((p) => p.status === "ACTIVE"),
                  (p) =>
                    call(productPath(p) + "/status", "PUT", {
                      status: "INACTIVE",
                    }),
                  "unpublished",
                ),
              ),
          },
        ]}
        columns={[
          {
            title: "Product",
            value: (p) => p.name,
            cell: (p) => (
              <span className="product-cell">
                <span
                  className="thumb"
                  style={
                    p.imageUrl?.startsWith("https://")
                      ? { backgroundImage: "url(" + p.imageUrl + ")" }
                      : undefined
                  }
                />
                <b>{p.name}</b>
              </span>
            ),
          },
          {
            title: "Category",
            value: (p) => categoryLabel(categories, p.categoryId),
          },
          {
            title: "Status",
            value: (p) => p.status,
            cell: (p) => <Badge s={p.status} />,
          },
          {
            title: "Variants",
            value: (p) =>
              (p.variants || []).filter((v) => v.status === "ACTIVE").length,
            cell: (p) =>
              (p.variants || []).filter((v) => v.status === "ACTIVE").length +
              "/" +
              (p.variants || []).length +
              " live",
          },
          {
            title: "From",
            num: true,
            value: (p) => lowest(p) ?? 0,
            cell: (p) =>
              lowest(p) == null
                ? "—"
                : money(lowest(p), p.variants[0]?.currency),
          },
        ]}
        view={(p) => {
          const vs = p.variants || [],
            archived = p.status === "ARCHIVED";
          return (
            <>
              <div className="preview">
                {p.imageUrl?.startsWith("https://") && (
                  <span
                    className="preview-image"
                    role="img"
                    aria-label={p.name}
                    style={{ backgroundImage: "url(" + p.imageUrl + ")" }}
                  />
                )}
                <Facts
                  items={[
                    ["Category", categoryLabel(categories, p.categoryId)],
                    ["Description", p.description],
                    ["Web name", p.slug],
                    ["Created", date(p.createdAt)],
                    ["Updated", date(p.updatedAt)],
                    ["SKU codes", vs.map((v) => v.sku).join(", ")],
                  ]}
                />
              </div>
              {vs.map((v) => (
                <div className="row sub" key={v.sku}>
                  <span>
                    {v.variantName}
                    {v.optionValues?.color ? " · " + v.optionValues.color : ""}
                  </span>
                  {archived || v.status === "ARCHIVED" ? (
                    <span>{money(v.unitPriceMinor, v.currency)}</span>
                  ) : (
                    <form
                      className="rename"
                      onSubmit={(e) => {
                        e.preventDefault();
                        const price = e.currentTarget.elements.price.value;
                        change(async () => {
                          await call(variantPath(p, v) + "/price", "PUT", {
                            unitPriceMinor: minor(price),
                            currency: v.currency,
                          });
                          return "Price updated.";
                        });
                      }}
                    >
                      <input
                        name="price"
                        type="number"
                        min="1"
                        step="0.01"
                        required
                        aria-label={"Price in " + v.currency}
                        key={v.unitPriceMinor}
                        defaultValue={v.unitPriceMinor / 100}
                      />
                      <button disabled={busy}>Save price</button>
                    </form>
                  )}
                  <span>
                    {locations
                      .map((l) => {
                        const record = stock.find(
                          (s) =>
                            s.sku === v.sku && s.locationId === l.locationId,
                        );
                        return record && l.name + " " + available(record);
                      })
                      .filter(Boolean)
                      .join(" · ") || "Not stocked"}
                  </span>
                  <Badge s={v.status} />
                  {!archived && v.status !== "ARCHIVED" && (
                    <button
                      disabled={busy}
                      onClick={() =>
                        setStatus(
                          variantPath(p, v),
                          v.status === "ACTIVE" ? "INACTIVE" : "ACTIVE",
                          v.status === "ACTIVE"
                            ? "Variant unpublished."
                            : "Variant published.",
                        )
                      }
                    >
                      {v.status === "ACTIVE" ? "Unpublish" : "Publish"}
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      remove(p.name + " " + v.variantName, variantPath(p, v))
                    }
                  >
                    Delete
                  </button>
                </div>
              ))}
              {!archived && (
                <form
                  className="entry-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const form = e.currentTarget;
                    change(async () => {
                      await addVariant(
                        call,
                        p.productId,
                        p.name,
                        form.elements,
                      );
                      form.reset();
                      return "Variant saved as a draft. Publish it when ready.";
                    });
                  }}
                >
                  <VariantFields locations={locations} />
                  <div className="acts">
                    <button disabled={busy}>Add variant</button>
                  </div>
                </form>
              )}
            </>
          );
        }}
        actions={(p) => (
          <>
          {p.status !== "ARCHIVED" && (
            <>
              {p.status === "ACTIVE" ? (
                <button
                  disabled={busy}
                  onClick={() =>
                    setStatus(
                      productPath(p),
                      "INACTIVE",
                      p.name + " unpublished.",
                    )
                  }
                >
                  Unpublish
                </button>
              ) : (
                <button
                  disabled={busy}
                  onClick={() =>
                    change(async () => {
                      const also = await publishOne(p);
                      return (
                        p.name +
                        " published." +
                        (also.length
                          ? " Also published category " + also.join(", ") + "."
                          : "")
                      );
                    })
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
                disabled={busy}
                onClick={() => {
                  if (confirm("Archive " + p.name + "? This cannot be undone."))
                    setStatus(
                      productPath(p),
                      "ARCHIVED",
                      p.name + " archived.",
                    );
                }}
              >
                Archive
              </button>
            </>
          )}
            <button disabled={busy} onClick={() => remove(p.name, productPath(p))}>
              Delete
            </button>
          </>
        )}
      />
      <button className="secondary" disabled={busy} onClick={load}>
        Refresh
      </button>
    </>
  );
}
