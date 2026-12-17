!(function (root, factory) {
  if (typeof exports === "object" && typeof module !== "undefined") {
    module.exports = factory();
  } else if (typeof define === "function" && define.amd) {
    define(factory);
  } else {
    (root = typeof globalThis !== "undefined" ? globalThis : root || self)
      .RevealScalemenu = factory();
  }
})(this, function () {
  "use strict";

  return function () {
    let cleanup = null;

    return {
      id: "scalemenu",

      init(reveal) {
        if (cleanup) return;

        const config = (reveal?.getConfig?.() || {}).scalemenu || {};

        const toggleKey = String(config.key ?? "^");
        const toggleCodes = Array.isArray(config.codes)
          ? config.codes.map(String)
          : toggleKey === "^"
            ? ["Backquote"]
            : [];
        const sync = config.sync !== false;
        const uiMode = String(config.ui ?? "auto").toLowerCase();
        const isReceiver =
          /\breceiver\b/i.test(window.location.search) ||
          /\breceiver\b/i.test(window.location.hash);
        const storageKey = String(config.storageKey ?? "reveal:scalemenu");
        const remember = config.remember !== false;
        const debug = config.debug === true;

        const minScale = Number.isFinite(config.minScale) ? config.minScale : 0.5;
        const maxScale = Number.isFinite(config.maxScale) ? config.maxScale : 2.0;
        const step = Number.isFinite(config.step) ? config.step : 0.05;

        const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
        const roundTo = (value, stepSize) =>
          Math.round(value / stepSize) * stepSize;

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

        const baseConfig = reveal?.getConfig?.() || {};
        const baseWidth = Number.isFinite(config.baseWidth)
          ? config.baseWidth
          : baseConfig.width;
        const baseHeight = Number.isFinite(config.baseHeight)
          ? config.baseHeight
          : baseConfig.height;

        if (!Number.isFinite(baseWidth) || !Number.isFinite(baseHeight)) {
          // Without numeric base dimensions, we can't safely tune width/height.
          return;
        }

        const instanceId = Math.random().toString(16).slice(2);
        let suppressBroadcast = false;
        let broadcastRaf = null;
        let pendingBroadcast = null;
        let receiverSeenAt = 0;
        let presenceInterval = null;

        const log = (...args) => {
          if (!debug) return;
          // eslint-disable-next-line no-console
          console.log("[scalemenu]", ...args);
        };

        const isUiEnabledNow = () => {
          if (uiMode === "all") return true;
          if (uiMode === "none") return false;
          if (uiMode === "speaker") return isReceiver;
          // auto: allow UI in normal mode, but prefer receiver when present
          if (isReceiver) return true;
          return Date.now() - receiverSeenAt > 1500;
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
          if (suppressBroadcast) return;
          const message = JSON.stringify(payload);
          postTo(window.parent !== window ? window.parent : null, message);
          postTo(window.opener, message);
          try {
            postTo(window.top?.opener, message);
          } catch {
            // Cross-origin access to top/opener
          }
        };

        const scheduleBroadcast = () => {
          if (!sync) return;
          if (!isUiEnabledNow()) return; // UI owner is the source of truth
          pendingBroadcast = {
            namespace: "hs-scalemenu",
            type: "scale",
            sourceId: instanceId,
            scaleX: state.scaleX,
            scaleY: state.scaleY,
            ts: Date.now(),
          };
          if (broadcastRaf) return;
          broadcastRaf = requestAnimationFrame(() => {
            broadcastRaf = null;
            if (!pendingBroadcast) return;
            broadcast(pendingBroadcast);
            pendingBroadcast = null;
          });
        };

        const readState = () => {
          if (!remember) return null;
          try {
            const raw = window.localStorage.getItem(storageKey);
            if (!raw) return null;
            return JSON.parse(raw);
          } catch {
            return null;
          }
        };

        const writeState = (state) => {
          if (!remember) return;
          try {
            window.localStorage.setItem(storageKey, JSON.stringify(state));
          } catch {
            // Ignore storage issues (private mode, quota, etc.)
          }
        };

        const state = {
          scaleX: 1,
          scaleY: 1,
        };

        const persisted = readState();
        if (persisted && typeof persisted === "object") {
          const sx = Number(persisted.scaleX);
          const sy = Number(persisted.scaleY);
          if (Number.isFinite(sx)) state.scaleX = clamp(sx, minScale, maxScale);
          if (Number.isFinite(sy)) state.scaleY = clamp(sy, minScale, maxScale);
        }

        const style = document.createElement("style");
        style.dataset.revealPlugin = "scalemenu";
        style.textContent = `
#reveal-scalemenu {
  position: fixed;
  left: 12px;
  bottom: 12px;
  z-index: 2147483647;
  font: 13px/1.25 system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif;
  color: #111;
}
#reveal-scalemenu[hidden] { display: none; }
#reveal-scalemenu .panel {
  width: 260px;
  padding: 10px 10px 8px;
  border-radius: 10px;
  border: 1px solid rgba(0,0,0,0.14);
  background: rgba(255,255,255,0.92);
  backdrop-filter: blur(6px);
  box-shadow: 0 10px 28px rgba(0,0,0,0.18);
}
#reveal-scalemenu .title {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin: 0 0 8px;
  gap: 10px;
}
#reveal-scalemenu .title strong { font-weight: 650; }
#reveal-scalemenu .hint {
  opacity: 0.7;
  font-size: 11px;
  white-space: nowrap;
}
#reveal-scalemenu .row {
  display: grid;
  grid-template-columns: 18px 1fr 54px;
  align-items: center;
  gap: 8px;
  margin: 6px 0;
}
#reveal-scalemenu label { font-weight: 600; opacity: 0.85; }
#reveal-scalemenu input[type="range"] { width: 100%; }
#reveal-scalemenu output {
  text-align: right;
  font-variant-numeric: tabular-nums;
  opacity: 0.9;
}
#reveal-scalemenu .buttons {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 8px;
  gap: 8px;
}
#reveal-scalemenu button {
  appearance: none;
  border: 1px solid rgba(0,0,0,0.18);
  background: rgba(255,255,255,0.9);
  border-radius: 8px;
  padding: 6px 10px;
  cursor: pointer;
  font: inherit;
}
#reveal-scalemenu button:hover { background: #fff; }
#reveal-scalemenu button:active { transform: translateY(1px); }
        `.trim();
        document.head.appendChild(style);

        const rootEl = document.createElement("div");
        rootEl.id = "reveal-scalemenu";
        rootEl.hidden = true;
        rootEl.setAttribute("aria-hidden", "true");
        rootEl.innerHTML = `
  <div class="panel" role="dialog" aria-label="Scale presentation">
    <div class="title">
      <strong>Scale</strong>
      <span class="hint">${toggleKey} toggles · Esc closes</span>
    </div>
    <div class="row">
      <label for="reveal-scalemenu-x">X</label>
      <input id="reveal-scalemenu-x" type="range" min="${minScale}" max="${maxScale}" step="${step}" />
      <output id="reveal-scalemenu-xv" for="reveal-scalemenu-x"></output>
    </div>
    <div class="row">
      <label for="reveal-scalemenu-y">Y</label>
      <input id="reveal-scalemenu-y" type="range" min="${minScale}" max="${maxScale}" step="${step}" />
      <output id="reveal-scalemenu-yv" for="reveal-scalemenu-y"></output>
    </div>
    <div class="buttons">
      <button type="button" data-action="reset">Reset</button>
      <button type="button" data-action="close">Close</button>
    </div>
  </div>
        `.trim();
        document.body.appendChild(rootEl);

        const xRange = rootEl.querySelector("#reveal-scalemenu-x");
        const yRange = rootEl.querySelector("#reveal-scalemenu-y");
        const xOut = rootEl.querySelector("#reveal-scalemenu-xv");
        const yOut = rootEl.querySelector("#reveal-scalemenu-yv");
        const closeBtn = rootEl.querySelector('button[data-action="close"]');
        const resetBtn = rootEl.querySelector('button[data-action="reset"]');

        const setUi = () => {
          xRange.value = String(state.scaleX);
          yRange.value = String(state.scaleY);
          xOut.textContent = `${Math.round(state.scaleX * 100)}%`;
          yOut.textContent = `${Math.round(state.scaleY * 100)}%`;
        };

        const apply = () => {
          const width = Math.round(baseWidth / state.scaleX);
          const height = Math.round(baseHeight / state.scaleY);
          const current = reveal?.getConfig?.() || {};
          if (current.width !== width || current.height !== height) {
            reveal.configure({ width, height });
          }
        };

        const setScale = (scaleX, scaleY) => {
          state.scaleX = clamp(roundTo(scaleX, step), minScale, maxScale);
          state.scaleY = clamp(roundTo(scaleY, step), minScale, maxScale);
          writeState({ scaleX: state.scaleX, scaleY: state.scaleY });
          if (isUiEnabledNow()) setUi();
          apply();
          scheduleBroadcast();
        };

        const setOpen = (open) => {
          const on = Boolean(open);
          rootEl.hidden = !on;
          rootEl.setAttribute("aria-hidden", on ? "false" : "true");
          if (on) xRange.focus();
        };

        const toggle = () => setOpen(rootEl.hidden);

        const onKeyDown = (event) => {
          if (event.defaultPrevented || event.repeat) return;
          if (event.ctrlKey || event.metaKey || event.altKey) return;
          if (hasTextFocus()) return;

          const isToggleKey =
            event.key === toggleKey ||
            (event.key === "Dead" &&
              toggleKey === "^" &&
              toggleCodes.includes(event.code));
          if (isToggleKey) {
            if (!isUiEnabledNow()) return;
            event.preventDefault();
            event.stopPropagation();
            toggle();
            return;
          }

          if (event.key === "Escape" && !rootEl.hidden) {
            event.preventDefault();
            event.stopPropagation();
            setOpen(false);
          }
        };

        const onRangeInput = () => {
          const sx = Number(xRange.value);
          const sy = Number(yRange.value);
          setScale(Number.isFinite(sx) ? sx : 1, Number.isFinite(sy) ? sy : 1);
        };

        const onClick = (event) => {
          const action = event?.target?.getAttribute?.("data-action");
          if (action === "close") setOpen(false);
          if (action === "reset") setScale(1, 1);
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

          if (!data || data.namespace !== "hs-scalemenu") return;
          if (data.sourceId === instanceId) return;

          if (data.type === "toggle") {
            if (!isUiEnabledNow()) return;
            toggle();
            return;
          }

          if (data.type === "presence") {
            if (data.role === "receiver") {
              receiverSeenAt = Date.now();
              if (!isUiEnabledNow() && !rootEl.hidden) setOpen(false);
            }
            return;
          }

          if (data.type !== "scale") return;

          const sx = Number(data.scaleX);
          const sy = Number(data.scaleY);
          if (!Number.isFinite(sx) || !Number.isFinite(sy)) return;

          suppressBroadcast = true;
          try {
            setScale(sx, sy);
          } finally {
            suppressBroadcast = false;
          }
        };

        window.addEventListener("message", onMessage);

        if (uiMode !== "none") {
          // Register shortcut for help; in speaker-only mode, only register inside receiver
          if (uiMode !== "speaker" || isReceiver) {
            reveal.registerKeyboardShortcut?.(toggleKey, "Toggle scale menu");
          }

          const keyCodes = Array.isArray(config.keyCodes)
            ? config.keyCodes.map(Number).filter(Number.isFinite)
            : Number.isFinite(config.keyCode)
              ? [Number(config.keyCode)]
              : toggleKey === "^"
                ? [229, 192, 220]
                : toggleKey.length === 1
                  ? [toggleKey.toUpperCase().charCodeAt(0)]
                  : [];

          Array.from(new Set(keyCodes)).forEach((keyCode) => {
            reveal.addKeyBinding?.(
              { keyCode },
              () => {
                if (hasTextFocus()) return;
                if (!isUiEnabledNow()) return;
                toggle();
              },
            );
          });

          xRange.addEventListener("input", onRangeInput, { passive: true });
          yRange.addEventListener("input", onRangeInput, { passive: true });
          closeBtn.addEventListener("click", onClick);
          resetBtn.addEventListener("click", onClick);
          document.addEventListener("keydown", onKeyDown, true);
          setUi();
        } else {
          rootEl.hidden = true;
          rootEl.setAttribute("aria-hidden", "true");
        }

        if (sync && isReceiver) {
          // Let the main window know a receiver exists so it can disable its UI in auto mode.
          const presence = () =>
            broadcast({
              namespace: "hs-scalemenu",
              type: "presence",
              sourceId: instanceId,
              role: "receiver",
              ts: Date.now(),
            });
          presence();
          presenceInterval = window.setInterval(presence, 1000);
          log("presence enabled");
        }

        apply();
        scheduleBroadcast();

        cleanup = () => {
          window.removeEventListener("message", onMessage);
          if (broadcastRaf) cancelAnimationFrame(broadcastRaf);
          if (uiMode !== "none") {
            document.removeEventListener("keydown", onKeyDown, true);
            xRange.removeEventListener("input", onRangeInput);
            yRange.removeEventListener("input", onRangeInput);
            closeBtn.removeEventListener("click", onClick);
            resetBtn.removeEventListener("click", onClick);
          }
          if (presenceInterval) window.clearInterval(presenceInterval);
          rootEl.remove();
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
