// Bespoke UI web components: <bui-tabs>, <bui-sparkline>, <bui-chart> and <bui-table>, plus a theme toggle helper.
import { sparklinePath, linePoints, niceTicks, barGeometry, compact, detectType, nextDirection, sortOrder } from "./lib.js";

export * from "./lib.js";

/**
 * <bui-tabs>
 *   <button slot="tab">One</button> <section slot="panel">...</section>
 * Children with data-tab / data-panel pair up in order. Arrow keys move between tabs.
 */
export class BuiTabs extends HTMLElement {
  connectedCallback() {
    const tabs = [...this.querySelectorAll(":scope > [data-tab]")];
    const panels = [...this.querySelectorAll(":scope > [data-panel]")];
    const list = document.createElement("div");
    list.setAttribute("role", "tablist");
    this.prepend(list);
    tabs.forEach((tab, i) => {
      const id = `${this.id || "bui-tabs"}-${i}`;
      tab.setAttribute("role", "tab");
      tab.id = `${id}-tab`;
      tab.setAttribute("aria-controls", `${id}-panel`);
      list.append(tab);
      const panel = panels[i];
      if (panel) {
        panel.setAttribute("role", "tabpanel");
        panel.id = `${id}-panel`;
        panel.setAttribute("aria-labelledby", tab.id);
      }
      tab.addEventListener("click", () => this.select(i));
      tab.addEventListener("keydown", (e) => {
        const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
        if (!d) return;
        const next = (i + d + tabs.length) % tabs.length;
        this.select(next);
        tabs[next].focus();
      });
    });
    this._tabs = tabs;
    this._panels = panels;
    this.select(Number(this.getAttribute("selected") || 0));
  }

  select(index) {
    this._tabs.forEach((t, i) => {
      const on = i === index;
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
      if (this._panels[i]) this._panels[i].hidden = !on;
    });
    this.dispatchEvent(new CustomEvent("bui-change", { detail: { index } }));
  }
}

/** <bui-sparkline values="3,5,4,8" width="120" height="32" label="Spend, last 7 days"> */
export class BuiSparkline extends HTMLElement {
  static get observedAttributes() {
    return ["values", "width", "height"];
  }

  connectedCallback() {
    this.render();
  }

  attributeChangedCallback() {
    if (this.isConnected) this.render();
  }

  render() {
    const w = Number(this.getAttribute("width") || 120);
    const h = Number(this.getAttribute("height") || 32);
    const values = (this.getAttribute("values") || "").split(",");
    const label = this.getAttribute("label") || "Trend";
    this.innerHTML = `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img"><title></title><path d="${sparklinePath(values, w, h)}"/></svg>`;
    this.querySelector("title").textContent = label;
  }
}

const SVG_NS = "http://www.w3.org/2000/svg";

function svgEl(name, attrs = {}) {
  const el = document.createElementNS(SVG_NS, name);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  return el;
}

/**
 * <bui-chart type="bar|line" values="12,18,9" labels="Mon,Tue,Wed" label="Spend per day" height="180">
 * Small bar or line chart with a value axis, category labels and a tooltip on hover
 * or keyboard focus (arrow keys, Home, End). Fills the width of its container.
 */
export class BuiChart extends HTMLElement {
  static get observedAttributes() {
    return ["type", "values", "labels", "label", "height"];
  }

  connectedCallback() {
    if (!this._bound) {
      this._bound = true;
      this.addEventListener("pointermove", (e) => this._pointer(e));
      this.addEventListener("pointerleave", () => {
        if (!this.contains(document.activeElement)) this.show(-1);
      });
      this.addEventListener("focusin", () => this.show(this._active >= 0 ? this._active : this._data.length - 1));
      this.addEventListener("focusout", () => this.show(-1));
      this.addEventListener("keydown", (e) => this._key(e));
    }
    if (typeof ResizeObserver === "function") {
      this._ro = new ResizeObserver(() => {
        if (this.clientWidth && this.clientWidth !== this._width) this.render();
      });
      this._ro.observe(this);
    }
    this.render();
  }

  disconnectedCallback() {
    this._ro?.disconnect();
  }

  attributeChangedCallback() {
    if (this.isConnected) this.render();
  }

  render() {
    const type = this.getAttribute("type") === "line" ? "line" : "bar";
    const raw = (this.getAttribute("values") || "").split(",");
    const names = (this.getAttribute("labels") || "").split(",").map((t) => t.trim());
    const data = raw
      .map((v, i) => ({ value: v.trim() === "" ? NaN : Number(v), name: names[i] || String(i + 1) }))
      .filter((d) => Number.isFinite(d.value));
    const label = this.getAttribute("label") || "Chart";
    const width = (this._width = this.clientWidth || Number(this.getAttribute("width")) || 320);
    const height = Number(this.getAttribute("height") || 180);
    this._data = data;
    this._active = -1;

    const values = data.map((d) => d.value);
    const lo = values.length ? Math.min(...values) : 0;
    const hi = values.length ? Math.max(...values) : 1;
    const ticks = type === "bar" ? niceTicks(Math.min(0, lo), Math.max(0, hi)) : niceTicks(lo, hi);
    const domain = { min: ticks[0], max: ticks[ticks.length - 1] };
    const tickText = ticks.map((t) => compact(t));
    const m = { top: 8, right: 8, bottom: 24, left: 12 + Math.max(...tickText.map((t) => t.length)) * 7 };
    const pw = Math.max(1, width - m.left - m.right);
    const ph = Math.max(1, height - m.top - m.bottom);
    const yOf = (v) => m.top + ph - ((v - domain.min) / (domain.max - domain.min || 1)) * ph;

    const svg = svgEl("svg", { width, height, viewBox: `0 0 ${width} ${height}`, role: "img", tabindex: "0" });
    svg.setAttribute("aria-label", `${label}. ${data.map((d) => `${d.name} ${this._format(d.value)}`).join(", ")}`);
    const grid = svgEl("g", { class: "bui-chart__grid" });
    const axis = svgEl("g", { class: "bui-chart__axis" });
    ticks.forEach((t, i) => {
      const y = yOf(t).toFixed(1);
      grid.append(svgEl("line", { x1: m.left, x2: width - m.right, y1: y, y2: y }));
      const txt = svgEl("text", { x: m.left - 6, y, "text-anchor": "end", "dominant-baseline": "middle" });
      txt.textContent = tickText[i];
      axis.append(txt);
    });
    svg.append(grid, axis);

    const plot = svgEl("g", { transform: `translate(${m.left},${m.top})` });
    if (type === "bar") {
      this._points = barGeometry(values, pw, ph, { domain }).map((b) => {
        plot.append(svgEl("rect", { class: "bui-chart__bar", x: b.x.toFixed(1), y: b.y.toFixed(1), width: b.width.toFixed(1), height: b.height.toFixed(1), rx: Math.min(4, b.width / 4).toFixed(1) }));
        return { x: b.x + b.width / 2, y: b.value >= 0 ? b.y : b.y + b.height, slot: pw / values.length };
      });
    } else {
      plot.append(svgEl("path", { class: "bui-chart__line", d: sparklinePath(values, pw, ph, 0, domain) }));
      this._points = linePoints(values, pw, ph, 0, domain).map((p) => ({ ...p, slot: values.length > 1 ? pw / (values.length - 1) : pw }));
      this._dot = svgEl("circle", { class: "bui-chart__dot", r: 4, cx: 0, cy: 0, visibility: "hidden" });
      plot.append(this._dot);
    }
    svg.append(plot);

    // Category labels, thinned so they do not overlap
    const longest = Math.max(1, ...data.map((d) => d.name.length));
    const every = Math.max(1, Math.ceil((longest * 7 + 8) / (pw / Math.max(1, data.length))));
    data.forEach((d, i) => {
      if (i % every) return;
      const x = m.left + this._points[i].x;
      const anchor = type === "line" && i === 0 ? "start" : type === "line" && i === data.length - 1 ? "end" : "middle";
      const txt = svgEl("text", { x: x.toFixed(1), y: height - 6, "text-anchor": anchor });
      txt.textContent = d.name;
      axis.append(txt);
    });

    const tip = document.createElement("div");
    tip.className = "bui-chart__tip";
    tip.setAttribute("role", "status");
    tip.hidden = true;
    this._margin = m;
    this._tip = tip;
    this.replaceChildren(svg, tip);
  }

  /** Highlight point `index` and show its tooltip; -1 hides it. */
  show(index) {
    if (!this._data || !this._tip) return;
    const i = index >= 0 && this._data.length ? Math.min(index, this._data.length - 1) : -1;
    this._active = i;
    this.querySelectorAll(".bui-chart__bar").forEach((b, j) => b.classList.toggle("is-active", j === i));
    if (i < 0) {
      this._tip.hidden = true;
      this._dot?.setAttribute("visibility", "hidden");
      return;
    }
    const p = this._points[i];
    const d = this._data[i];
    if (this._dot) {
      this._dot.setAttribute("cx", p.x.toFixed(1));
      this._dot.setAttribute("cy", p.y.toFixed(1));
      this._dot.setAttribute("visibility", "visible");
    }
    this._tip.textContent = `${d.name}: ${this._format(d.value)}`;
    this._tip.hidden = false;
    const half = this._tip.offsetWidth / 2;
    const x = Math.min(Math.max(this._margin.left + p.x, half), this._width - half);
    this._tip.style.left = `${x}px`;
    this._tip.style.top = `${this._margin.top + p.y}px`;
    this.dispatchEvent(new CustomEvent("bui-point", { detail: { index: i, label: d.name, value: d.value } }));
  }

  _format(v) {
    return new Intl.NumberFormat("en", { maximumFractionDigits: 2 }).format(v);
  }

  _pointer(e) {
    if (!this._points?.length) return;
    const x = e.clientX - this.getBoundingClientRect().left - this._margin.left;
    const type = this.getAttribute("type") === "line" ? "line" : "bar";
    const slot = this._points[0].slot;
    const raw = type === "bar" ? Math.floor(x / slot) : Math.round(x / slot);
    this.show(Math.min(this._points.length - 1, Math.max(0, raw)));
  }

  _key(e) {
    const n = this._data?.length || 0;
    if (!n) return;
    const cur = this._active < 0 ? 0 : this._active;
    const next = { ArrowRight: cur + 1, ArrowLeft: cur - 1, Home: 0, End: n - 1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    this.show(Math.min(n - 1, Math.max(0, next)));
  }
}

const cellValue = (cell) => (cell ? (cell.dataset.sortValue ?? cell.textContent) : "");

/**
 * <bui-table locale="en"><table class="bui-table">...</table></bui-table>
 * Enhances a native table: header cells become sort buttons with aria-sort. Without
 * JavaScript it stays a plain table. Per column, `data-type="number|date|text"` on the
 * th overrides detection and `data-sortable="false"` opts out; per cell,
 * `data-sort-value` overrides the text. A th with aria-sort="ascending|descending"
 * in the markup is applied on load. Each sort fires `bui-sort`.
 */
export class BuiTable extends HTMLElement {
  connectedCallback() {
    const table = this.querySelector("table");
    if (!table || this._table === table) return;
    this._table = table;
    const row = table.tHead?.rows[table.tHead.rows.length - 1];
    if (!row) return;
    this._headers = [...row.cells];
    let initial = null;
    this._headers.forEach((th, index) => {
      if (th.dataset.sortable === "false") return;
      const type = th.dataset.type || detectType(this._values(index), this.locale);
      th.dataset.type = type;
      // Right-align columns that read as numbers, not ones sorted by hidden numeric values
      const cells = [...table.tBodies].flatMap((body) => [...body.rows].map((r) => r.cells[index]));
      if (type === "number" && detectType(cells.map((c) => c?.textContent ?? ""), this.locale) === "number") {
        th.classList.add("num");
        for (const c of cells) c?.classList.add("num");
      }
      if (type === "date") for (const c of cells) c?.classList.add("date");
      const preset = th.getAttribute("aria-sort");
      if (preset === "ascending" || preset === "descending") initial = { index, direction: preset };
      th.setAttribute("aria-sort", "none");
      const button = document.createElement("button");
      button.type = "button";
      button.className = "bui-table__sort";
      button.append(...th.childNodes);
      const dir = document.createElement("span");
      dir.className = "bui-table__dir";
      dir.setAttribute("aria-hidden", "true");
      button.append(dir);
      button.addEventListener("click", () => this.sort(index));
      th.append(button);
    });
    if (initial) this.sort(initial.index, initial.direction, false);
  }

  get locale() {
    return this.getAttribute("locale") || this.dataset.locale || this.closest("[lang]")?.lang || "en";
  }

  _values(index) {
    return [...this._table.tBodies].flatMap((body) => [...body.rows].map((r) => cellValue(r.cells[index])));
  }

  /** Sort by column `index`. Without a direction the column toggles, starting ascending. */
  sort(index, direction, notify = true) {
    const th = this._headers?.[index];
    if (!th || th.dataset.sortable === "false") return;
    const dir = direction || nextDirection(th.getAttribute("aria-sort"));
    const type = th.dataset.type || "text";
    const locale = this.locale;
    for (const body of this._table.tBodies) {
      const rows = [...body.rows];
      const values = rows.map((r) => cellValue(r.cells[index]));
      body.append(...sortOrder(values, { type, direction: dir, locale }).map((i) => rows[i]));
    }
    this._headers.forEach((h) => {
      if (h.dataset.sortable !== "false") h.setAttribute("aria-sort", h === th ? dir : "none");
    });
    if (notify) {
      const label = th.textContent.trim();
      this.dispatchEvent(new CustomEvent("bui-sort", { detail: { index, label, direction: dir, type } }));
    }
  }
}

/** Toggle light/dark on a root element and remember the choice. */
export function toggleTheme(root = document.documentElement, storage = window.localStorage) {
  const next = root.dataset.theme === "dark" ? "light" : "dark";
  root.dataset.theme = next;
  storage.setItem("bui-theme", next);
  return next;
}

export function define() {
  if (!customElements.get("bui-tabs")) customElements.define("bui-tabs", BuiTabs);
  if (!customElements.get("bui-sparkline")) customElements.define("bui-sparkline", BuiSparkline);
  if (!customElements.get("bui-chart")) customElements.define("bui-chart", BuiChart);
  if (!customElements.get("bui-table")) customElements.define("bui-table", BuiTable);
}
