!function (root, factory) {
  if (typeof exports === "object" && typeof module !== "undefined") {
    module.exports = factory();
  } else if (typeof define === "function" && define.amd) {
    define(factory);
  } else {
    (root = typeof globalThis !== "undefined" ? globalThis : root || self)
      .RevealRectdraw = factory();
  }
}(this, function () {
  "use strict";

  return function () {
    let cleanup = null;

    return {
      id: "rectdraw",

      init(reveal) {
        if (cleanup) return;

        const config = (reveal?.getConfig?.() || {}).rectdraw || {};
        const toggleKey = String(config.key ?? "r").toLowerCase();
        reveal.registerKeyboardShortcut?.(toggleKey, "Toggle rectangle drawing");
        reveal.registerKeyboardShortcut?.("c", "Clear drawn rectangles");
        const borderWidth = Number.isFinite(config.borderWidth)
          ? config.borderWidth
          : 6;
        const color = typeof config.color === "string" ? config.color : "#d7193c";
        const zIndex = Number.isFinite(config.zIndex)
          ? config.zIndex
          : 2147483646;
        const sync = config.sync !== false;

        const hasTextFocus = () => {
          const el = document.activeElement;
          if (!el) return false;
          const tag = el.tagName?.toLowerCase();
          return (
            tag === "input" ||
            tag === "textarea" ||
            tag === "select" ||
            tag === "button" ||
            el.isContentEditable === true
          );
        };

        const style = document.createElement("style");
        style.dataset.revealPlugin = "rectdraw";
        style.textContent = `
body.rectdraw-armed,
body.rectdraw-armed * { cursor: crosshair !important; }
.reveal .slides section .reveal-rectdraw-rect,
[data-rectdraw-surface] .reveal-rectdraw-rect {
  position: absolute;
  box-sizing: border-box;
  border: ${borderWidth}px solid ${color};
  background: transparent;
  pointer-events: none;
  z-index: ${zIndex};
}
        `.trim();
        document.head.appendChild(style);

        let armed = false;
        let drawing = false;
        let startX = 0;
        let startY = 0;
        let currentRectEl = null;
        let currentRectId = null;
        const instanceId = Math.random().toString(16).slice(2);
        let broadcastRaf = null;
        let pendingBroadcast = null;
        let suppressBroadcast = false;

        const setArmed = (on) => {
          armed = Boolean(on);
          if (!armed) {
            drawing = false;
            currentRectEl = null;
            currentRectId = null;
          }
          document.body.classList.toggle("rectdraw-armed", armed);
        };

        const getSlide = () => reveal.getCurrentSlide?.() || null;

        // A modal has its own coordinates and lifetime, independent of slide sync.
        const modalSurface = () => document.querySelector?.("dialog[open][data-rectdraw-surface]");
        const drawingSurface = () => modalSurface() || getSlide();
        let drawingClick = false;
        const onClick = (event) => {
          if (drawingClick && event.detail) event.preventDefault();
          drawingClick = false;
        };
        const onClose = (event) => {
          if (event.target.matches?.("dialog[data-rectdraw-surface]")) {
            drawingClick = false;
            setArmed(false);
          }
        };

        const ensureRelativePositioning = (slide) => {
          if (!slide) return;
          const position = window.getComputedStyle(slide).position;
          if (position === "static") slide.style.position = "relative";
        };

        const isTrustedOrigin = (event) => {
          if (!event) return false;
          if (window.location.protocol === "file:") return true;
          if (event.origin === "null") return true;
          return event.origin === window.location.origin;
        };

        const postTo = (target, message) => {
          if (!sync) return;
          if (!target || target === window) return;
          try {
            if (target.closed) return;
          } catch {
            // Some browsing contexts may throw on .closed
          }
          try {
            target.postMessage(message, "*");
          } catch {
            // Ignore
          }
        };

        const broadcast = (payload) => {
          if (!sync) return;
          const message = JSON.stringify(payload);
          postTo(window.parent !== window ? window.parent : null, message);
          postTo(window.opener, message);
          try {
            postTo(window.top?.opener, message);
          } catch {
            // Cross-origin access to top/opener
          }
        };

        const scheduleBroadcast = (payload) => {
          if (!sync || suppressBroadcast) return;
          pendingBroadcast = payload;
          if (broadcastRaf) return;
          broadcastRaf = requestAnimationFrame(() => {
            broadcastRaf = null;
            if (!pendingBroadcast) return;
            broadcast(pendingBroadcast);
            pendingBroadcast = null;
          });
        };

        const toSlideCoords = (event, slide) => {
          const rect = slide.getBoundingClientRect();
          if (!rect ||
              ![rect.left, rect.top, rect.width, rect.height].every(Number.isFinite) ||
              rect.width <= 0 || rect.height <= 0) return null;
          return {
            x: (event.clientX - rect.left) / rect.width,
            y: (event.clientY - rect.top) / rect.height,
          };
        };

        const updateRect = (event) => {
          if (!drawing || !currentRectEl) return;
          const slide = drawingSurface();
          if (!slide) return;

          const point = toSlideCoords(event, slide);
          if (!point) return;
          const { x, y } = point;
          const left = Math.min(startX, x);
          const top = Math.min(startY, y);
          const width = Math.abs(x - startX);
          const height = Math.abs(y - startY);

          currentRectEl.style.left = `${left * 100}%`;
          currentRectEl.style.top = `${top * 100}%`;
          currentRectEl.style.width = `${width * 100}%`;
          currentRectEl.style.height = `${height * 100}%`;

          if (slide === modalSurface()) return;
          const indices = reveal.getIndices?.() || {};
          if (
            Number.isFinite(indices.h) &&
            Number.isFinite(indices.v) &&
            typeof currentRectId === "string" &&
            currentRectId.length > 0
          ) {
            scheduleBroadcast({
              namespace: "hs-rectdraw",
              type: "upsert",
              sourceId: instanceId,
              coordinateSpace: "slide",
              slide: { h: indices.h, v: indices.v },
              rectId: currentRectId,
              rect: { left, top, width, height },
              ts: Date.now(),
            });
          }
        };

        const onKeyDown = (event) => {
          if (event.defaultPrevented || event.repeat) return;
          if (event.ctrlKey || event.metaKey || event.altKey) return;

          const key = event.key?.toLowerCase();
          const isToggleKey =
            key === toggleKey ||
            event.keyCode === toggleKey.toUpperCase().charCodeAt(0);

          if (key === "c" || event.keyCode === 67) {
            if (hasTextFocus()) return;
            const slide = drawingSurface();
            slide?.querySelectorAll?.(".reveal-rectdraw-rect").forEach((el) =>
              el.remove(),
            );
            setArmed(false);
            if (slide === modalSurface()) return;

            const indices = reveal.getIndices?.() || {};
            if (Number.isFinite(indices.h) && Number.isFinite(indices.v)) {
              scheduleBroadcast({
                namespace: "hs-rectdraw",
                type: "clear",
                sourceId: instanceId,
                slide: { h: indices.h, v: indices.v },
                ts: Date.now(),
              });
            }
            return;
          }

          if (!isToggleKey) return;
          if (hasTextFocus()) return;

          event.preventDefault();
          event.stopPropagation();
          setArmed(!armed);
        };

        const onMouseDown = (event) => {
          drawingClick = false;
          if (!armed) return;
          if (hasTextFocus()) return;
          if (event.button !== 0) return;

          const slide = drawingSurface();
          if (!slide) return;

          ensureRelativePositioning(slide);
          const point = toSlideCoords(event, slide);
          if (!point) return;
          const { x, y } = point;
          startX = x;
          startY = y;

          drawingClick = slide === modalSurface();
          drawing = true;
          currentRectEl = document.createElement("div");
          currentRectEl.className = "reveal-rectdraw-rect";
          currentRectId = Math.random().toString(16).slice(2);
          currentRectEl.dataset.rectdrawId = currentRectId;
          currentRectEl.style.left = `${startX * 100}%`;
          currentRectEl.style.top = `${startY * 100}%`;
          currentRectEl.style.width = "0px";
          currentRectEl.style.height = "0px";
          slide.appendChild(currentRectEl);

          event.preventDefault();
          event.stopPropagation();
        };

        const onMouseMove = (event) => {
          if (!armed) return;
          if (!drawing) return;
          updateRect(event);
        };

        const onMouseUp = (event) => {
          if (!armed) return;
          if (!drawing) return;
          if (event.button !== 0) return;

          updateRect(event);
          drawing = false;
          currentRectEl = null;
          currentRectId = null;
          setArmed(false);
        };

        const getSlideForIndices = (indices) => {
          if (!indices) return getSlide();
          const h = Number(indices.h);
          const v = Number(indices.v);
          if (!Number.isFinite(h) || !Number.isFinite(v)) return getSlide();
          // Never draw an annotation for an unavailable slide on the current one.
          const slide = reveal.getSlide?.(h, v);
          if (slide) return slide;
          const current = reveal.getIndices?.();
          return current?.h === h && current?.v === v ? getSlide() : null;
        };

        const upsertRemoteRect = (payload) => {
          const slide = getSlideForIndices(payload.slide);
          if (!slide) return;
          ensureRelativePositioning(slide);

          const rectId = String(payload.rectId || "");
          if (!rectId) return;

          const rect = payload.rect || {};
          const left = Number(rect.left);
          const top = Number(rect.top);
          const width = Number(rect.width);
          const height = Number(rect.height);
          if (
            !Number.isFinite(left) ||
            !Number.isFinite(top) ||
            !Number.isFinite(width) ||
            !Number.isFinite(height) || width < 0 || height < 0
          ) {
            return;
          }

          let el = Array.from(slide.querySelectorAll?.(".reveal-rectdraw-rect") || [])
            .find((candidate) => candidate.dataset.rectdrawId === rectId);
          if (!el) {
            el = document.createElement("div");
            el.className = "reveal-rectdraw-rect";
            el.dataset.rectdrawId = rectId;
            slide.appendChild(el);
          }

          // Legacy messages contain logical slide pixels. New messages use
          // fractions of the slide, independent of speaker/audience geometry.
          const relative = payload.coordinateSpace === "slide";
          const unit = relative ? "%" : "px";
          const factor = relative ? 100 : 1;
          el.style.left = `${left * factor}${unit}`;
          el.style.top = `${top * factor}${unit}`;
          el.style.width = `${width * factor}${unit}`;
          el.style.height = `${height * factor}${unit}`;
        };

        const clearRemoteRects = (payload) => {
          const slide = getSlideForIndices(payload.slide);
          if (!slide) return;
          slide
            ?.querySelectorAll?.(".reveal-rectdraw-rect")
            .forEach((el) => el.remove());
        };

        const onMessage = (event) => {
          if (!sync) return;
          if (!isTrustedOrigin(event)) return;
          if (typeof event.data !== "string") return;

          let data;
          try {
            data = JSON.parse(event.data);
          } catch {
            return;
          }

          if (!data || data.namespace !== "hs-rectdraw") return;
          if (data.sourceId === instanceId) return;

          suppressBroadcast = true;
          try {
            if (data.type === "upsert") upsertRemoteRect(data);
            if (data.type === "clear") clearRemoteRects(data);
          } finally {
            suppressBroadcast = false;
          }
        };

        const onSlideChanged = () => setArmed(false);
        reveal.on?.("slidechanged", onSlideChanged);

        document.addEventListener("keydown", onKeyDown, true);
        document.addEventListener("mousedown", onMouseDown, true);
        document.addEventListener("click", onClick, true);
        document.addEventListener("close", onClose, true);
        const mouseMoveOptions = { passive: true };
        document.addEventListener("mousemove", onMouseMove, mouseMoveOptions);
        document.addEventListener("mouseup", onMouseUp, true);
        window.addEventListener("message", onMessage);

        cleanup = () => {
          setArmed(false);
          document.removeEventListener("keydown", onKeyDown, true);
          document.removeEventListener("mousedown", onMouseDown, true);
          document.removeEventListener("click", onClick, true);
          document.removeEventListener("close", onClose, true);
          document.removeEventListener("mousemove", onMouseMove, mouseMoveOptions);
          document.removeEventListener("mouseup", onMouseUp, true);
          window.removeEventListener("message", onMessage);
          reveal.off?.("slidechanged", onSlideChanged);
          if (broadcastRaf) cancelAnimationFrame(broadcastRaf);
          style.remove();
          cleanup = null;
        };
      },

      destroy() {
        cleanup?.();
      },
    };
  };
});
