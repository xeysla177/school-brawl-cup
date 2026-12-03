document.addEventListener("DOMContentLoaded", () => {
  const tabs = [...document.querySelectorAll("[data-admin-tab]")];
  if (!tabs.length) return;

  const panels = new Map(tabs.map(tab => [tab.dataset.adminTab, document.getElementById(tab.getAttribute("aria-controls"))]));

  function activate(name, focus = false) {
    if (!panels.has(name)) return;
    for (const tab of tabs) {
      const selected = tab.dataset.adminTab === name;
      tab.classList.toggle("active", selected);
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? 0 : -1;
    }
    for (const [key, panel] of panels) {
      panel?.classList.toggle("hidden", key !== name);
    }
    if (focus) tabs.find(tab => tab.dataset.adminTab === name)?.focus();
    window.dispatchEvent(new CustomEvent("sbc:admin-tab", { detail: { tab: name } }));
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => activate(tab.dataset.adminTab));
    tab.addEventListener("keydown", event => {
      const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
      if (!step) return;
      event.preventDefault();
      const next = tabs[(index + step + tabs.length) % tabs.length];
      activate(next.dataset.adminTab, true);
    });
  });

  document.querySelectorAll("[data-goto]").forEach(button => {
    button.addEventListener("click", () => activate(button.dataset.goto));
  });

  activate("overview");
});
