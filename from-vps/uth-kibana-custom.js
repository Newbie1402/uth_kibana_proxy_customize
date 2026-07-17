(function () {
  if (window.__uthKibanaCustomLoaded) return;
  window.__uthKibanaCustomLoaded = true;

  function ensureStylesheet() {
    if (document.querySelector('link[href^="/__uth-kibana-custom.css"]')) return;
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "/__uth-kibana-custom.css?v=20260530";
    document.head.appendChild(link);
  }

  const MIN_LEN = 60;
  const CELL_SELECTOR = [
    ".euiDataGridRowCell",
    ".euiDataGridRowCell__content",
    ".euiDataGridCellContent",
    ".dscTable__cell",
    ".dscTableCellContent",
    ".kbnDocTableCell__dataField",
    ".kbnDocTable__cell",
    ".kbnDocTable td",
    ".euiTableRowCell",
    ".euiTableCellContent",
    "tbody td",
    "[data-gridcell-column-id]",
    "[data-test-subj^=dataGridRowCell]",
    "[data-test-subj*='docTableCell']",
    "[data-test-subj*='DocTableCell']",
    "[data-test-subj*='dscTableCell']",
    "[role=gridcell]"
  ].join(",");
  let activeCell = null;

  function pretty(text) {
    const raw = (text || "").trim();
    if (!raw) return raw;
    try {
      return JSON.stringify(JSON.parse(raw), null, 2);
    } catch (_) {
      return raw;
    }
  }

  function openModal(title, value) {
    const old = document.querySelector(".uth-modal-backdrop");
    if (old) old.remove();

    const backdrop = document.createElement("div");
    backdrop.className = "uth-modal-backdrop";

    const modal = document.createElement("div");
    modal.className = "uth-modal";

    const header = document.createElement("div");
    header.className = "uth-modal-header";

    const name = document.createElement("div");
    name.textContent = title || "Cell content";

    const actions = document.createElement("div");
    actions.className = "uth-modal-actions";

    const copy = document.createElement("button");
    copy.type = "button";
    copy.textContent = "Copy";

    const close = document.createElement("button");
    close.type = "button";
    close.textContent = "Close";

    const pre = document.createElement("pre");
    pre.textContent = pretty(value);

    copy.onclick = function () {
      if (navigator.clipboard) navigator.clipboard.writeText(pre.textContent);
    };
    close.onclick = function () {
      backdrop.remove();
    };
    backdrop.onclick = function (event) {
      if (event.target === backdrop) backdrop.remove();
    };
    document.addEventListener("keydown", function onKey(event) {
      if (event.key === "Escape") {
        backdrop.remove();
        document.removeEventListener("keydown", onKey);
      }
    });

    actions.append(copy, close);
    header.append(name, actions);
    modal.append(header, pre);
    backdrop.append(modal);
    document.body.append(backdrop);
  }

  function closePopover() {
    const old = document.querySelector(".uth-cell-popover");
    if (old) old.remove();
  }

  function openCellPopover(cell) {
    closePopover();

    const value = cellText(cell);
    const rect = cell.getBoundingClientRect();
    const popover = document.createElement("div");
    popover.className = "uth-cell-popover";

    const content = document.createElement("pre");
    content.className = "uth-cell-popover-content";
    content.textContent = pretty(value);

    const close = document.createElement("button");
    close.type = "button";
    close.className = "uth-cell-popover-close";
    close.textContent = "×";
    close.title = "Close";
    close.addEventListener("click", function (event) {
      event.preventDefault();
      event.stopPropagation();
      closePopover();
    });

    const actions = document.createElement("div");
    actions.className = "uth-cell-popover-actions";

    const filterFor = document.createElement("button");
    filterFor.type = "button";
    filterFor.innerHTML = "<span>＋</span> Filter for";
    filterFor.addEventListener("click", function (event) {
      event.preventDefault();
      event.stopPropagation();
      if (navigator.clipboard) navigator.clipboard.writeText(value);
    });

    const filterOut = document.createElement("button");
    filterOut.type = "button";
    filterOut.innerHTML = "<span>−</span> Filter out";
    filterOut.addEventListener("click", function (event) {
      event.preventDefault();
      event.stopPropagation();
      if (navigator.clipboard) navigator.clipboard.writeText(value);
    });

    actions.append(filterFor, filterOut);
    popover.append(content, close, actions);
    document.body.appendChild(popover);

    const width = Math.min(760, Math.max(420, window.innerWidth * 0.42));
    popover.style.width = width + "px";
    popover.style.left = Math.max(12, Math.min(window.innerWidth - width - 12, rect.left)) + "px";
    popover.style.top = Math.max(12, Math.min(window.innerHeight - 220, rect.bottom + 8)) + "px";
  }

  function cellText(cell) {
    return (cell.innerText || cell.textContent || "").replace(/\s+/g, " ").trim();
  }

  function cellTitle(cell) {
    const col = cell.getAttribute("data-gridcell-column-id")
      || cell.getAttribute("data-test-subj")
      || "Cell content";
    return col.replace(/^dataGridRowCell-/, "");
  }

  function enhanceCell(cell) {
    if (!cell || cell.dataset.uthEnhanced === "1") return;
    const text = cellText(cell);
    if (text.length < MIN_LEN && !/[{\[]/.test(text)) return;

    cell.dataset.uthEnhanced = "1";
    if (getComputedStyle(cell).position === "static") cell.style.position = "relative";

    const actions = document.createElement("div");
    actions.className = "uth-cell-actions";

    function makeAction(label, title, handler) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "uth-cell-action";
      btn.title = title;
      btn.textContent = label;
      btn.addEventListener("mousedown", function (event) {
        event.preventDefault();
        event.stopPropagation();
      });
      btn.addEventListener("click", handler);
      return btn;
    }

    actions.append(
      makeAction("+", "Filter for", function (event) {
        event.preventDefault();
        event.stopPropagation();
        activeCell = cell;
        openCellPopover(cell);
      }),
      makeAction("−", "Filter out", function (event) {
        event.preventDefault();
        event.stopPropagation();
        activeCell = cell;
        openCellPopover(cell);
      }),
      makeAction("↗", "Bung noi dung", function (event) {
        event.preventDefault();
        event.stopPropagation();
        activeCell = cell;
        openCellPopover(cell);
      })
    );

    cell.addEventListener("click", function (event) {
      if (event.target.closest(".uth-cell-actions")) return;
      if (event.metaKey || event.ctrlKey) return;
      event.preventDefault();
      event.stopPropagation();
      activeCell = cell;
      openCellPopover(cell);
    });

    cell.appendChild(actions);
  }

  function closestCell(target) {
    if (!target || !target.closest) return null;
    return target.closest(CELL_SELECTOR);
  }

  function selectedText() {
    const selection = window.getSelection && window.getSelection();
    return selection ? selection.toString().trim() : "";
  }

  function openActiveContent() {
    const selected = selectedText();
    if (selected) {
      openModal("Selected content", selected);
      return;
    }
    if (activeCell) {
      openModal(cellTitle(activeCell), cellText(activeCell));
      return;
    }
    openModal("No cell selected", "Hay re chuot vao mot o log dai hoac boi den noi dung can xem roi bam Expand.");
  }

  function enhanceAll() {
    document.querySelectorAll(CELL_SELECTOR).forEach(enhanceCell);
  }

  ensureStylesheet();
  enhanceAll();
  window.__uthEnhanceKibanaCells = enhanceAll;
  document.addEventListener("mouseover", function (event) {
    const cell = closestCell(event.target);
    if (cell) activeCell = cell;
  }, true);
  document.addEventListener("mousemove", function (event) {
    const cell = closestCell(event.target);
    if (cell) activeCell = cell;
  }, true);
  document.addEventListener("dblclick", function (event) {
    const cell = closestCell(event.target);
    if (!cell) return;
    activeCell = cell;
    openCellPopover(cell);
  }, true);
  document.addEventListener("click", function (event) {
    if (!event.target.closest(".uth-cell-popover") && !event.target.closest(".uth-cell-actions")) {
      closePopover();
    }
  }, true);
  document.addEventListener("scroll", closePopover, true);
  new MutationObserver(enhanceAll).observe(document.documentElement, {
    childList: true,
    subtree: true
  });
})();
