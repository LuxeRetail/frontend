import { Fragment, useState } from "react";

const size = 10;

/**
 * Back-office table: search, sortable headings, paging, a View panel per row and,
 * when bulk actions are given, checkboxes.
 *
 * columns: { title, value(row) for sorting and search, cell(row)?, num? }
 */
export function DataTable({
  rows,
  columns,
  rowKey,
  name,
  view,
  actions,
  bulk,
  busy,
  filters,
  empty = "Nothing to show yet.",
}) {
  const [q, setQ] = useState(""),
    [sort, setSort] = useState(null),
    [page, setPage] = useState(0),
    [picked, setPicked] = useState(() => new Set()),
    [open, setOpen] = useState("");

  const found = rows.filter((row) =>
    columns
      .map((c) => c.value?.(row) ?? "")
      .join(" ")
      .toLowerCase()
      .includes(q.trim().toLowerCase()),
  );
  if (sort) {
    const read = columns[sort.column].value;
    found.sort((a, b) => {
      const x = read(a) ?? "",
        y = read(b) ?? "";
      return (
        sort.direction *
        (typeof x === "number" && typeof y === "number"
          ? x - y
          : String(x).localeCompare(String(y), undefined, { numeric: true }))
      );
    });
  }
  const pages = Math.max(1, Math.ceil(found.length / size)),
    current = Math.min(page, pages - 1),
    shown = found.slice(current * size, current * size + size);
  // Bulk actions only ever touch rows the current search and filters still show.
  const chosen = found.filter((row) => picked.has(rowKey(row)));
  const allShown = shown.length > 0 && shown.every((r) => picked.has(rowKey(r)));
  const tick = (keys, on) =>
    setPicked((before) => {
      const next = new Set(before);
      keys.forEach((k) => (on ? next.add(k) : next.delete(k)));
      return next;
    });
  const span = columns.length + (bulk ? 1 : 0) + (view || actions ? 1 : 0);

  return (
    <div className="data">
      <div className="data-tools">
        <input
          type="search"
          aria-label={"Search " + name}
          placeholder={"Search " + name}
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(0);
          }}
        />
        {filters}
        <span className="data-count">
          {found.length} of {rows.length}
        </span>
      </div>
      {bulk && chosen.length > 0 && (
        <div className="data-bulk" role="status">
          <b>{chosen.length} selected</b>
          {bulk.map((b) => (
            <button
              key={b.label}
              type="button"
              disabled={busy}
              onClick={() => {
                b.run(chosen);
                setPicked(new Set());
              }}
            >
              {b.label}
            </button>
          ))}
          <button type="button" onClick={() => setPicked(new Set())}>
            Clear
          </button>
        </div>
      )}
      <div className="data-scroll">
        <table>
          <thead>
            <tr>
              {bulk && (
                <th className="check">
                  <input
                    type="checkbox"
                    aria-label="Select all on this page"
                    checked={allShown}
                    onChange={(e) => tick(shown.map(rowKey), e.target.checked)}
                  />
                </th>
              )}
              {columns.map((c, i) => (
                <th
                  key={c.title}
                  className={c.num ? "num" : ""}
                  aria-sort={
                    sort?.column === i
                      ? sort.direction > 0
                        ? "ascending"
                        : "descending"
                      : undefined
                  }
                >
                  {c.value ? (
                    <button
                      type="button"
                      onClick={() =>
                        setSort({
                          column: i,
                          direction: sort?.column === i ? -sort.direction : 1,
                        })
                      }
                    >
                      {c.title}
                      <i>
                        {sort?.column === i
                          ? sort.direction > 0
                            ? "▲"
                            : "▼"
                          : "↕"}
                      </i>
                    </button>
                  ) : (
                    c.title
                  )}
                </th>
              ))}
              {(view || actions) && <th>Actions</th>}
            </tr>
          </thead>
          <tbody>
            {shown.map((row) => {
              const key = rowKey(row);
              return (
                <Fragment key={key}>
                  <tr className={picked.has(key) || open === key ? "on" : ""}>
                    {bulk && (
                      <td className="check">
                        <input
                          type="checkbox"
                          aria-label={"Select " + (columns[0].value?.(row) ?? "")}
                          checked={picked.has(key)}
                          onChange={(e) => tick([key], e.target.checked)}
                        />
                      </td>
                    )}
                    {columns.map((c) => (
                      <td key={c.title} className={c.num ? "num" : ""}>
                        {c.cell ? c.cell(row) : (c.value(row) ?? "—")}
                      </td>
                    ))}
                    {(view || actions) && (
                      <td>
                        <div className="data-actions">
                          {view && (
                            <button
                              type="button"
                              className="primary-action"
                              aria-expanded={open === key}
                              onClick={() => setOpen(open === key ? "" : key)}
                            >
                              {open === key ? "Close" : "View"}
                            </button>
                          )}
                          {actions?.(row)}
                        </div>
                      </td>
                    )}
                  </tr>
                  {view && open === key && (
                    <tr className="detail">
                      <td colSpan={span}>{view(row)}</td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
      {!found.length && (
        <p className="data-empty">{rows.length ? "No matches." : empty}</p>
      )}
      {pages > 1 && (
        <div className="data-pages">
          <button
            type="button"
            disabled={!current}
            onClick={() => setPage(current - 1)}
          >
            Previous
          </button>
          <span>
            Page {current + 1} of {pages}
          </span>
          <button
            type="button"
            disabled={current >= pages - 1}
            onClick={() => setPage(current + 1)}
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}

/** Label and value pairs inside a View panel. Empty values are left out. */
export function Facts({ items }) {
  return (
    <dl className="facts">
      {items
        .filter(([, v]) => v != null && v !== "")
        .map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
    </dl>
  );
}
