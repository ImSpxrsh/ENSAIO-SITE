const VIEWS = ["home", "evidence", "review", "team", "participate"];
const EVIDENCE_HASH = /^(evidence|example-|tab-|ct-|ecg-|xray-|retina-)/;

const menu = document.querySelector(".nav-toggle");
const navigation = document.querySelector("#site-nav");
const compactLayout = window.matchMedia("(max-width: 760px)");
const main = document.querySelector("main");
const dialog = document.querySelector("#worksheet");
const views = [...main.querySelectorAll("[data-view]")];
const viewLinks = [...navigation.querySelectorAll("a")];
const homeTitle = document.title;

function hasModifier(event) {
  return event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
}

function resolveView(hash) {
  const id = hash.slice(1);
  if (!id || id === "home") {
    return { view: "home", target: document.getElementById("home") };
  }
  if (EVIDENCE_HASH.test(id)) {
    const target = document.getElementById(id);
    return { view: "evidence", target: target ?? document.getElementById("evidence") };
  }
  const target = document.getElementById(id);
  const view = target?.closest("main [data-view]")?.dataset.view;
  if (VIEWS.includes(view)) {
    return { view, target: view === "home" ? document.getElementById("home") : target };
  }
  return { view: "home", target: document.getElementById("home") };
}

function restartHeroMotion() {
  const hero = document.querySelector(".hero");
  if (!hero) {
    return;
  }
  hero.classList.remove("is-live");
  void hero.offsetWidth;
  hero.classList.add("is-live");
}

function updateView(moveFocus) {
  const { view, target } = resolveView(window.location.hash);
  const activeLink = viewLinks.find((link) => link.hash === "#" + view);
  document.documentElement.dataset.view = view;

  if (view !== "participate" && dialog?.open) {
    dialog.close();
  }
  if (compactLayout.matches && navigation && !navigation.hidden) {
    setMenu(false);
  }
  for (const section of views) {
    section.hidden = section.dataset.view !== view;
  }
  for (const link of viewLinks) {
    if (link === activeLink) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  }
  document.title = view === "home" ? homeTitle : (activeLink?.textContent.trim() ?? view) + " | ENSAIO";

  if (view === "home") {
    restartHeroMotion();
  }

  if (moveFocus) {
    const section = target?.closest("main [data-view]") ?? views.find((section) => !section.hidden);
    const focusTarget = target?.matches(".example") ? target : section?.querySelector("h1, h2");
    focusTarget?.focus({ preventScroll: true });
  }
  if (target && main.contains(target) && window.location.hash !== "#" + view) {
    target.scrollIntoView({ behavior: "instant" });
  } else {
    window.scrollTo({ top: 0, behavior: "instant" });
  }
}

function setMenu(open) {
  if (!navigation || !menu) {
    return;
  }
  navigation.hidden = !open;
  menu.setAttribute("aria-expanded", String(open));
}

function updateNavigation() {
  if (!menu || !navigation) {
    return;
  }
  if (compactLayout.matches && navigation.contains(document.activeElement)) {
    menu.hidden = false;
    menu.focus();
  }
  menu.hidden = !compactLayout.matches;
  setMenu(!compactLayout.matches);
}

menu?.addEventListener("click", () => setMenu(navigation.hidden));
navigation?.addEventListener("click", (event) => {
  const link = event.target.closest("a");
  if (!link || event.button !== 0 || hasModifier(event)) {
    return;
  }
  if (compactLayout.matches) {
    setMenu(false);
  }
});
document.addEventListener("click", (event) => {
  const link = event.target.closest('a[href^="#"]');
  if (!link || event.defaultPrevented || event.button !== 0 || hasModifier(event) || link.closest(".tab-list")) {
    return;
  }
  if (link.hash === window.location.hash) {
    event.preventDefault();
    updateView(true);
  }
});
document.querySelector(".site-header")?.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && compactLayout.matches && navigation && !navigation.hidden) {
    setMenu(false);
    menu.focus();
  }
});
compactLayout.addEventListener("change", updateNavigation);
updateNavigation();

const siteHeader = document.querySelector(".site-header");
function syncHeaderElevation() {
  siteHeader?.classList.toggle("is-scrolled", window.scrollY > 8);
}
window.addEventListener("scroll", syncHeaderElevation, { passive: true });
syncHeaderElevation();

document.querySelector(".skip-link")?.addEventListener("click", (event) => {
  event.preventDefault();
  main.focus();
  main.scrollIntoView({ behavior: "instant" });
});
document.querySelector(".back-to-top")?.addEventListener("click", (event) => {
  event.preventDefault();
  if (window.location.hash !== "#home") {
    window.location.hash = "home";
    return;
  }
  updateView(true);
});

const tabList = document.querySelector(".tab-list");
const tabs = tabList ? [...tabList.querySelectorAll("a")] : [];
const panels = tabs.map((tab) => document.querySelector(tab.hash)).filter(Boolean);

function selectTab(index, focus) {
  tabs.forEach((tab, position) => {
    const selected = position === index;
    tab.setAttribute("aria-selected", String(selected));
    tab.tabIndex = selected ? 0 : -1;
    if (panels[position]) {
      panels[position].hidden = !selected;
    }
  });
  if (focus) {
    tabs[index].focus();
  }
}

function selectLinkedExample() {
  const target = document.getElementById(window.location.hash.slice(1));
  const index = target ? panels.findIndex((panel) => panel.contains(target)) : -1;
  if (index >= 0) {
    selectTab(index, false);
  } else if (tabs.length && !tabs.some((tab) => tab.getAttribute("aria-selected") === "true")) {
    selectTab(0, false);
  }
}

function activateExample(index) {
  selectTab(index, true);
  window.history.replaceState(window.history.state, "", tabs[index].hash);
}

if (tabList) {
  tabList.setAttribute("role", "tablist");
  tabs.forEach((tab, index) => {
    const panel = panels[index];
    if (!panel) {
      return;
    }
    tab.setAttribute("role", "tab");
    tab.setAttribute("aria-controls", panel.id);
    panel.setAttribute("role", "tabpanel");
    panel.setAttribute("aria-labelledby", tab.id);
    panel.tabIndex = 0;

    tab.addEventListener("click", (event) => {
      if (event.button !== 0 || hasModifier(event)) {
        return;
      }
      event.preventDefault();
      activateExample(index);
    });

    tab.addEventListener("keydown", (event) => {
      if (hasModifier(event)) {
        return;
      }
      const destinations = {
        ArrowLeft: (index + tabs.length - 1) % tabs.length,
        ArrowRight: (index + 1) % tabs.length,
        " ": index,
        Home: 0,
        End: tabs.length - 1,
      };
      const destination = destinations[event.key];
      if (typeof destination === "number") {
        event.preventDefault();
        activateExample(destination);
      }
    });
  });
}

selectLinkedExample();
updateView(false);
document.documentElement.classList.remove("view-pending");
window.addEventListener("hashchange", () => {
  selectLinkedExample();
  updateView(true);
});

const methodsRoot = document.querySelector("[data-accordion='exclusive']");
if (methodsRoot) {
  const items = [...methodsRoot.querySelectorAll("details")];
  for (const item of items) {
    item.querySelector("summary")?.addEventListener("click", (event) => {
      event.preventDefault();
      const willOpen = !item.open;
      for (const other of items) {
        other.open = other === item ? willOpen : false;
      }
    });
  }
}

const openWorksheet = document.querySelector("#open-worksheet");
const worksheetForm = document.querySelector("#worksheet-form");
const downloadStatus = document.querySelector("#download-status");

if (worksheetForm) {
  const requiredFields = worksheetForm.querySelectorAll("[required]");

  function showFieldError(field, message) {
    const error = document.getElementById("error-" + field.name);
    field.setAttribute("aria-invalid", String(Boolean(message)));
    if (error) {
      error.textContent = message;
      error.hidden = !message;
    }
  }

  worksheetForm.addEventListener("input", (event) => {
    if (event.target.required && event.target.value.trim()) {
      showFieldError(event.target, "");
    }
    if (downloadStatus) {
      downloadStatus.textContent = "";
    }
  });

  if (dialog && typeof dialog.showModal === "function" && openWorksheet) {
    openWorksheet.hidden = false;
    openWorksheet.addEventListener("click", () => {
      if (downloadStatus) {
        downloadStatus.textContent = "";
      }
      dialog.showModal();
    });
    dialog.querySelector(".close-dialog")?.addEventListener("click", () => dialog.close());
  }

  worksheetForm.addEventListener("submit", (event) => {
    event.preventDefault();
    let firstInvalid = null;
    for (const field of requiredFields) {
      const label = field.labels[0].firstChild.textContent.replace("(required)", "").trim();
      const missing = !field.value.trim();
      showFieldError(field, missing ? `Enter the ${label.toLowerCase()} before downloading your draft.` : "");
      firstInvalid ??= missing ? field : null;
    }
    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }

    const data = new FormData(worksheetForm);
    const headings = [
      ["title", "Working title"],
      ["test", "Existing test and original indication"],
      ["target", "Secondary question and reference standard"],
      ["validation", "Population, validation, and potential confounders"],
      ["followup", "Follow-up, false positives, and access to confirmation"],
    ];
    const content = ["# ENSAIO: Opportunistic AI in Medicine draft protocol"];
    for (const [name, label] of headings) {
      content.push(`## ${label}`, data.get(name).trim() || "_Not provided._");
    }
    const file = new Blob([content.join("\n\n") + "\n"], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(file);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "opportunistic-ai-draft-protocol.md";
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    if (downloadStatus) {
      downloadStatus.textContent = "";
      window.requestAnimationFrame(() => {
        downloadStatus.textContent = "Your draft is ready in your downloads.";
      });
    }
  });
}
