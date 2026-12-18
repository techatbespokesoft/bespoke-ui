// Bespoke UI web components: <bui-tabs> and <bui-sparkline>, plus a theme toggle helper.
import { sparklinePath } from "./lib.js";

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
}
