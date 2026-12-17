!(function (root, factory) {
  if (typeof exports === "object" && typeof module !== "undefined") {
    module.exports = factory();
  } else if (typeof define === "function" && define.amd) {
    define(factory);
  } else {
    (root =
      typeof globalThis !== "undefined"
        ? globalThis
        : root || self).RevealLaserpointer = factory();
  }
})(this, function () {
  "use strict";

  return function () {
    let cleanup = null;

    return {
      id: "laserpointer",

      init(reveal) {
        if (cleanup) return;

        const config = (reveal?.getConfig?.() || {}).laserpointer || {};

        const toggleKey = String(config.key ?? "q").toLowerCase();
        reveal.registerKeyboardShortcut?.(toggleKey, "Toggle laserpointer");
        const size = Number.isFinite(config.size) ? config.size : 14;
        const color =
          typeof config.color === "string" ? config.color : "#d7193c";
        const opacity = Number.isFinite(config.opacity) ? config.opacity : 0.95;
        const zIndex = Number.isFinite(config.zIndex)
          ? config.zIndex
          : 2147483647;
        const autoHideMs = Number.isFinite(config.autoHideMs)
          ? config.autoHideMs
          : 2000;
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
        style.dataset.revealPlugin = "laserpointer";
        style.textContent = `
body.laserpointer-active,
body.laserpointer-active * { cursor: none !important; }
#reveal-laserpointer-dot {
  position: fixed;
  left: 0;
  top: 0;
  width: ${size}px;
  height: ${size}px;
  margin-left: ${-size / 2}px;
  margin-top: ${-size / 2}px;
  border-radius: 50%;
  background: ${color};
  opacity: ${opacity};
  transform: translate(-9999px, -9999px);
  pointer-events: none;
  z-index: ${zIndex};
  box-shadow: 0 0 ${Math.max(10, Math.round(size * 1.2))}px ${color};
}
        `.trim();
        document.head.appendChild(style);

        const dot = document.createElement("div");
        dot.id = "reveal-laserpointer-dot";
        dot.hidden = true;
        dot.setAttribute("aria-hidden", "true");
        document.body.appendChild(dot);

        let active = false;
        let visible = false;
        let lastX = NaN;
        let lastY = NaN;
        let pointIndices = null;
        let remotePoint = null;
        let projectionRaf = null;
        let raf = null;
        let hideTimer = null;
        const instanceId = Math.random().toString(16).slice(2);
        let broadcastRaf = null;

        const isTrustedOrigin = (event) => {
          if (!event) return false;
          if (window.location.protocol === "file:") return true;
          if (event.origin === "null") return true;
          return event.origin === window.location.origin;
        };

        const postTo = (target, message) => {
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

        const getSlideRect = () => {
          for (const getElement of [
            () => reveal.getCurrentSlide?.(),
            () => reveal.getSlidesElement?.(),
          ]) {
            try {
              const rect = getElement()?.getBoundingClientRect?.();
              if (
                rect &&
                [rect.left, rect.top, rect.width, rect.height].every(Number.isFinite) &&
                rect.width > 0 && rect.height > 0
              ) return rect;
            } catch {
              // A slide may be unavailable while Reveal is initializing.
            }
          }
          return null;
        };

        const getSlideIndices = () => {
          const indices = reveal.getIndices?.();
          return indices && Number.isFinite(indices.h) && Number.isFinite(indices.v)
            ? { h: indices.h, v: indices.v }
            : null;
        };

        const sameSlide = (indices) => {
          const current = getSlideIndices();
          return !indices || !current ||
            (indices.h === current.h && indices.v === current.v);
        };

        const scheduleBroadcast = () => {
          if (!sync) return;
          if (broadcastRaf) return;
          broadcastRaf = requestAnimationFrame(() => {
            broadcastRaf = null;
            const w = window.innerWidth || 1;
            const h = window.innerHeight || 1;
            const rect = getSlideRect();
            const px = Number.isFinite(lastX) ? lastX : w / 2;
            const py = Number.isFinite(lastY) ? lastY : h / 2;
            const xNorm = rect ? (px - rect.left) / rect.width
              : Math.min(1, Math.max(0, px / w));
            const yNorm = rect ? (py - rect.top) / rect.height
              : Math.min(1, Math.max(0, py / h));
            broadcast({
              namespace: "hs-laserpointer",
              type: "pos",
              sourceId: instanceId,
              coordinateSpace: rect ? "slide" : "viewport",
              slideIndices: pointIndices || getSlideIndices(),
              active,
              visible,
              x: xNorm,
              y: yNorm,
              ts: Date.now(),
            });
          });
        };

        const clearHideTimer = () => {
          if (!hideTimer) return;
          window.clearTimeout(hideTimer);
          hideTimer = null;
        };

        const armHideTimer = (shouldBroadcast = true) => {
          clearHideTimer();
          if (!active) return;
          if (!Number.isFinite(autoHideMs) || autoHideMs <= 0) return;
          hideTimer = window.setTimeout(() => {
            hideTimer = null;
            setVisible(false, shouldBroadcast);
          }, autoHideMs);
        };

        const setVisible = (on, shouldBroadcast = true) => {
          visible = Boolean(on);
          dot.hidden = !visible;
          if (!visible) dot.style.transform = "translate(-9999px, -9999px)";
          if (shouldBroadcast) scheduleBroadcast();
        };

        const positionDot = (x, y) => {
          const px =
            Number.isFinite(x) ? x : Math.round(window.innerWidth / 2);
          const py =
            Number.isFinite(y) ? y : Math.round(window.innerHeight / 2);
          dot.style.transform = `translate(${px}px, ${py}px)`;
        };

        const setActive = (on, shouldBroadcast = true) => {
          active = Boolean(on);
          document.body.classList.toggle("laserpointer-active", active);
          if (!active) {
            setVisible(false, shouldBroadcast);
            clearHideTimer();
          } else {
            setVisible(sameSlide(pointIndices), shouldBroadcast);
            positionDot(lastX, lastY);
            armHideTimer(shouldBroadcast);
          }
          if (shouldBroadcast) scheduleBroadcast();
        };

        const toggle = () => setActive(!active);

        const onKeyDown = (event) => {
          if (event.defaultPrevented || event.repeat) return;
          if (event.ctrlKey || event.metaKey || event.altKey) return;

          const key = event.key?.toLowerCase();
          const isToggleKey =
            key === toggleKey ||
            event.keyCode === toggleKey.toUpperCase().charCodeAt(0);
          if (!isToggleKey) return;
          if (hasTextFocus()) return;

          // Reveal uses "p" for pause by default; we intentionally override it here.
          event.preventDefault();
          event.stopPropagation();
          toggle();
        };

        const onMouseMove = (event) => {
          lastX = event.clientX;
          lastY = event.clientY;
          pointIndices = getSlideIndices();
          remotePoint = null;
          if (!active) return;
          if (!visible) setVisible(true);
          armHideTimer();
          if (raf) return;
          raf = requestAnimationFrame(() => {
            raf = null;
            dot.style.transform = `translate(${lastX}px, ${lastY}px)`;
            scheduleBroadcast();
          });
        };

        const mouseMoveOptions = { passive: true };
        document.addEventListener("mousemove", onMouseMove, mouseMoveOptions);
        document.addEventListener("keydown", onKeyDown, true);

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

          if (!data || data.namespace !== "hs-laserpointer" || data.type !== "pos") {
            return;
          }
          if (data.sourceId === instanceId) return;

          const x = Number(data.x);
          const y = Number(data.y);
          if (!Number.isFinite(x) || !Number.isFinite(y)) return;

          // Cancel queued local updates before adopting remote state. Remote
          // setters and their auto-hide timer must never echo the message.
          if (broadcastRaf) cancelAnimationFrame(broadcastRaf);
          if (raf) cancelAnimationFrame(raf);
          broadcastRaf = raf = null;
          clearHideTimer();
          pointIndices = data.slideIndices &&
            Number.isFinite(data.slideIndices.h) && Number.isFinite(data.slideIndices.v)
            ? { h: data.slideIndices.h, v: data.slideIndices.v } : null;
          remotePoint = { x, y, coordinateSpace: data.coordinateSpace };
          const rect = data.coordinateSpace === "slide" ? getSlideRect() : null;
          const canPosition = data.coordinateSpace !== "slide" || Boolean(rect);
          if (rect) {
            lastX = rect.left + x * rect.width;
            lastY = rect.top + y * rect.height;
          } else if (canPosition) {
            // Messages without coordinateSpace use the original viewport protocol.
            lastX = Math.round(Math.min(1, Math.max(0, x)) * (window.innerWidth || 1));
            lastY = Math.round(Math.min(1, Math.max(0, y)) * (window.innerHeight || 1));
          }

          if (typeof data.active === "boolean") setActive(data.active, false);
          setVisible(active && canPosition && sameSlide(pointIndices) &&
            (typeof data.visible === "boolean" ? data.visible : visible), false);
          if (visible) {
            positionDot(lastX, lastY);
            armHideTimer(false);
          } else {
            clearHideTimer();
          }
        };

        window.addEventListener("message", onMessage);

        const onSlideChanged = () => {
          if (sameSlide(pointIndices)) return;
          if (raf) cancelAnimationFrame(raf);
          raf = null;
          setVisible(false, false);
          clearHideTimer();
        };
        reveal.on?.("slidechanged", onSlideChanged);

        const reprojectRemotePoint = () => {
          if (!remotePoint || !active || !visible) return;
          if (!sameSlide(pointIndices)) {
            setVisible(false, false);
            clearHideTimer();
            return;
          }
          const { x, y, coordinateSpace } = remotePoint;
          if (coordinateSpace === "slide") {
            const rect = getSlideRect();
            if (!rect) {
              setVisible(false, false);
              clearHideTimer();
              return;
            }
            lastX = rect.left + x * rect.width;
            lastY = rect.top + y * rect.height;
          } else {
            lastX = Math.round(Math.min(1, Math.max(0, x)) * (window.innerWidth || 1));
            lastY = Math.round(Math.min(1, Math.max(0, y)) * (window.innerHeight || 1));
          }
          positionDot(lastX, lastY);
        };
        const onResize = () => {
          reprojectRemotePoint();
          if (projectionRaf) return;
          // Also run after Reveal has finished responding to a window resize.
          projectionRaf = requestAnimationFrame(() => {
            projectionRaf = null;
            reprojectRemotePoint();
          });
        };
        reveal.on?.("resize", onResize);
        window.addEventListener("resize", onResize);

        cleanup = () => {
          setActive(false);
          clearHideTimer();
          window.removeEventListener("message", onMessage);
          reveal.off?.("slidechanged", onSlideChanged);
          reveal.off?.("resize", onResize);
          window.removeEventListener("resize", onResize);
          document.removeEventListener(
            "mousemove",
            onMouseMove,
            mouseMoveOptions,
          );
          document.removeEventListener("keydown", onKeyDown, true);
          if (broadcastRaf) cancelAnimationFrame(broadcastRaf);
          if (raf) cancelAnimationFrame(raf);
          if (projectionRaf) cancelAnimationFrame(projectionRaf);
          dot.remove();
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
