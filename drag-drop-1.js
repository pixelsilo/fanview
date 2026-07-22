(() => {
  const ITEM_SELECTOR = ".media-item";

  // Source inside each media-item (your real markup)
  const SRC_THUMB_SELECTOR = '.media-item_thumbnail, [media-thumbnail="true"]';
  const SRC_TEXT_SELECTOR  = '.meida-name, [media-text="true"]';

  // Edit targets (single instances)
  const EDIT_THUMB_SELECTOR = '[media-thumbnail="edit"]';
  const EDIT_TEXT_SELECTOR  = '[media-text="edit"]'; // optional (only updates if it exists)

  // If you don't have a hover class, set this to ""
  const HOVER_CLASS = ""; // e.g. "is-hover"

  // Stop native HTML5 drag in these cards
  document.addEventListener("dragstart", (e) => {
    if (e.target.closest?.(ITEM_SELECTOR)) e.preventDefault();
  }, true);

  // --- Demo drag (ghost) ---
  let ghost = null;
  let original = null;
  let pointerId = null;
  let offsetX = 0, offsetY = 0;
  let raf = 0, x = 0, y = 0;

  function clearSelection() {
    const sel = window.getSelection?.();
    if (sel && sel.removeAllRanges) sel.removeAllRanges();
  }

  function positionGhost() {
    if (!ghost) return;
    ghost.style.left = (x - offsetX) + "px";
    ghost.style.top  = (y - offsetY) + "px";
    raf = 0;
  }

  function updateEditTargetsFromItem(item) {
    const srcThumb = item.querySelector(SRC_THUMB_SELECTOR);
    const srcText  = item.querySelector(SRC_TEXT_SELECTOR);

    const editThumb = document.querySelector(EDIT_THUMB_SELECTOR);
    const editText  = document.querySelector(EDIT_TEXT_SELECTOR);

    if (!editThumb) return; // nothing to update

    // --- Update thumbnail ---
    if (srcThumb && srcThumb.tagName === "IMG") {
      const src = srcThumb.getAttribute("src");
      const srcset = srcThumb.getAttribute("srcset");
      const sizes = srcThumb.getAttribute("sizes");
      const alt = srcThumb.getAttribute("alt") || "";

      if (editThumb.tagName === "IMG") {
        if (src) editThumb.setAttribute("src", src);
        if (srcset) editThumb.setAttribute("srcset", srcset); else editThumb.removeAttribute("srcset");
        if (sizes) editThumb.setAttribute("sizes", sizes); else editThumb.removeAttribute("sizes");
        editThumb.setAttribute("alt", alt);
      } else {
        // edit target isn't an <img> (div etc)
        if (src) editThumb.style.backgroundImage = `url("${src}")`;
      }
    }

    // --- Update text (optional) ---
    if (editText && srcText) {
      editText.textContent = (srcText.textContent || "").trim();
    }
  }

  // Basic styles for ghost (done in JS so you don’t need extra CSS if you don’t want)
  function styleGhost(g, rect) {
    g.style.position = "fixed";
    g.style.zIndex = "999999";
    g.style.pointerEvents = "none";
    g.style.opacity = "0.8";
    g.style.width = rect.width + "px";
    g.style.height = rect.height + "px";
    g.style.willChange = "left, top";
  }

  document.addEventListener("pointerdown", (e) => {
    const item = e.target.closest?.(ITEM_SELECTOR);
    if (!item) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;

    e.preventDefault();
    e.stopPropagation();
    clearSelection();

    original = item;
    pointerId = e.pointerId;

    if (HOVER_CLASS) original.classList.add(HOVER_CLASS);

    const rect = original.getBoundingClientRect();
    offsetX = e.clientX - rect.left;
    offsetY = e.clientY - rect.top;

    ghost = original.cloneNode(true);
    styleGhost(ghost, rect);
    document.body.appendChild(ghost);

    x = e.clientX; y = e.clientY;
    positionGhost();

    try { original.setPointerCapture(pointerId); } catch (_) {}
  }, { passive: false, capture: true });

  document.addEventListener("pointermove", (e) => {
    if (!ghost || e.pointerId !== pointerId) return;
    e.preventDefault();
    clearSelection();

    x = e.clientX; y = e.clientY;
    if (!raf) raf = requestAnimationFrame(positionGhost);
  }, { passive: false, capture: true });

  function endDrag(e) {
    if (!ghost || e.pointerId !== pointerId) return;

    if (raf) cancelAnimationFrame(raf);
    raf = 0;

    // ✅ Update edit thumbnail/text based on the item you dragged
    if (original) updateEditTargetsFromItem(original);

    // Remove only the ghost; list stays unchanged
    ghost.remove();
    ghost = null;

    if (original && HOVER_CLASS) original.classList.remove(HOVER_CLASS);

    original = null;
    pointerId = null;
  }

  document.addEventListener("pointerup", endDrag, { passive: true });
  document.addEventListener("pointercancel", endDrag, { passive: true });
})();