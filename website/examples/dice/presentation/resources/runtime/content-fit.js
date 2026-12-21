/* Fit slide content: let Fit to slide and Fill free space media give up or take
   height before the whole content area is scaled. Rules: slide-content-fitting
   and media-sizing specifications. */
(function (global) {
  'use strict';
  const MODES = new Set(['off', 'fit', 'fill']);

  function finite(value, name) {
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
      throw new RangeError(name + ' must be a finite, non-negative number');
    }
    return value;
  }

  /**
   * Distribute one bounded box's free or missing height among its media.
   * Fill media share free height equally. On overflow, Shrink first and
   * Fill space media give up height in proportion to the distance from their
   * minimum. Off media never change. Fill media never grow beyond their
   * maximum (the height at which they reach their column width). Returns the
   * new heights and the overflow that remains for the uniform content scale.
   */
  function distribute(boxHeight, contentHeight, media) {
    finite(boxHeight, 'boxHeight');
    finite(contentHeight, 'contentHeight');
    const items = media.map((item) => {
      if (!MODES.has(item.mode)) throw new RangeError('Unknown media size mode: ' + item.mode);
      const maximum = item.maximum === undefined || item.maximum === Infinity ? Infinity : finite(item.maximum, 'maximum');
      return { mode: item.mode, preferred: finite(item.preferred, 'preferred'), minimum: finite(item.minimum, 'minimum'), maximum };
    });
    const heights = items.map((item) => item.preferred);
    const free = boxHeight - contentHeight;
    if (free >= 0) {
      // Share free height equally; a medium at its maximum passes its share on.
      let remaining = free;
      let open = items.map((item, i) => i).filter((i) => items[i].mode === 'fill' && heights[i] < items[i].maximum);
      while (remaining > 1e-9 && open.length) {
        const share = remaining / open.length;
        for (const i of open) {
          const give = Math.min(share, items[i].maximum - heights[i]);
          heights[i] += give;
          remaining -= give;
        }
        open = open.filter((i) => heights[i] < items[i].maximum - 1e-9);
      }
      return { heights, residual: 0 };
    }
    const overflow = -free;
    const budgets = items.map((item) => (item.mode === 'off' ? 0 : Math.max(0, item.preferred - item.minimum)));
    const total = budgets.reduce((sum, budget) => sum + budget, 0);
    const reduction = Math.min(overflow, total);
    if (total > 0) budgets.forEach((budget, i) => { heights[i] -= budget * (reduction / total); });
    return { heights, residual: overflow - reduction };
  }

  /**
   * Logical height the box's children need, measured from their rendered
   * boxes. Unlike scrollHeight it also reports free space, and it ignores
   * margin and ink overhang that a scale change cannot resolve.
   */
  function needed(box) {
    const rect = box.getBoundingClientRect();
    if (!rect.height) return box.scrollHeight;
    const perVisual = box.offsetHeight / rect.height;
    let bottom = rect.top;
    for (const child of box.children) {
      const r = child.getBoundingClientRect();
      if (r.width || r.height) bottom = Math.max(bottom, r.bottom);
    }
    return (bottom - rect.top) * perVisual + (parseFloat(getComputedStyle(box).paddingBottom) || 0);
  }

  /** Boxes whose height is bounded: the content area and, in grid layouts, its cells. */
  function boundedBoxes(layout) {
    return getComputedStyle(layout).display === 'grid' ? [layout, ...layout.children] : [layout];
  }

  /** Scale the whole content area until no bounded box overflows. */
  function uniformScale(content, layout) {
    let scale = 1;
    // Grow the logical canvas as it shrinks visually. Bounded grid cells are
    // measured too, so overflow is caught before it overlaps the next row.
    // Auto-height cells cannot overflow; only the content area bounds them.
    const boxes = boundedBoxes(layout);
    for (let pass = 0; pass < 8; pass++) {
      let overflow = 1;
      for (const box of boxes) {
        const height = needed(box);
        // Tolerate a couple of pixels of rounding before shrinking.
        if (box.clientHeight > 0 && height > box.clientHeight + 2) {
          overflow = Math.max(overflow, height / box.clientHeight);
        }
      }
      if (overflow <= 1) break;
      scale /= overflow;
      content.style.setProperty('--pub-content-scale', String(scale));
    }
    return scale;
  }

  /**
   * Fit slide content for one displayed Slide and return the applied content
   * scale (1 when nothing was reduced). Returns null when the Slide has no
   * measurable content area.
   */
  function fitSlide(slide, content) {
    const layout = content && content.querySelector(':scope > .pub-children');
    if (!layout) return null;
    content.classList.add('pub-fit-content');
    content.style.setProperty('--pub-content-scale', '1');
    if (!content.clientHeight) return null;
    autoscaleMedia(layout);
    return uniformScale(content, layout);
  }

  const SIZED = 'pub-media-sized';
  const DEFAULT_MINIMUM = 0.25;
  const PASSES = 3;

  /** Restore every adjustable medium to its rendered (preferred) height. */
  function resetMedia(media) {
    for (const element of media) {
      if (element.dataset.pubAuthoredHeight === undefined) element.dataset.pubAuthoredHeight = element.style.height;
      element.style.height = element.dataset.pubAuthoredHeight;
      element.classList.remove(SIZED);
    }
  }

  /** The bounded box a medium adjusts within: its top-level grid cell, otherwise the content area. */
  function boxFor(layout, element) {
    if (getComputedStyle(layout).display === 'grid') {
      const cell = [...layout.children].find((child) => child.contains(element));
      if (cell) return cell;
    }
    return layout;
  }

  /** Resolve the minimum height in px; percentages and the default refer to the unscaled box. */
  function minimumHeight(element, box) {
    const authored = element.dataset.pubMinHeight;
    if (!authored) return box.clientHeight * DEFAULT_MINIMUM;
    const percent = /^([0-9.]+)%$/.exec(authored);
    if (percent) return box.clientHeight * Number(percent[1]) / 100;
    const probe = document.createElement('div');
    probe.style.cssText = 'position:absolute;visibility:hidden;height:' + authored;
    element.parentElement.appendChild(probe);
    const height = probe.offsetHeight;
    probe.remove();
    return height;
  }

  /** Width-to-height ratio of a loaded picture or video; null when unknown or not intrinsic. */
  function ratio(element) {
    const width = element.naturalWidth || element.videoWidth, height = element.naturalHeight || element.videoHeight;
    return width && height ? width / height : null;
  }

  /** The height at which a medium reaches its column width; Infinity without an intrinsic ratio. */
  function maximumHeight(element) {
    const proportion = ratio(element);
    // The lightbox button hugs the image. Its surrounding column limits growth.
    const wrapper = element.parentElement;
    const parent = wrapper?.classList.contains('pub-lightbox') ? wrapper.parentElement : wrapper;
    if (!proportion || !parent) return Infinity;
    const style = getComputedStyle(parent);
    const width = parent.clientWidth - (parseFloat(style.paddingLeft) || 0) - (parseFloat(style.paddingRight) || 0);
    return width > 0 ? width / proportion : Infinity;
  }

  /**
   * Steps 1-3 of the fitting order: start from preferred heights (limited by the
   * column width), let Fill free space media take free height, and let Fit to
   * slide and Fill free space media give up height, per box.
   */
  function autoscaleMedia(layout) {
    const media = [...layout.querySelectorAll('[data-pub-media-size]')];
    if (!media.length) return;
    resetMedia(media);
    const boxes = new Map();
    for (const element of media) {
      const box = boxFor(layout, element);
      if (!boxes.has(box)) boxes.set(box, []);
      const maximum = maximumHeight(element);
      let current = element.offsetHeight;
      // The frame keeps the picture's proportions: a narrow column lowers the start height.
      if (current > maximum) {
        element.classList.add(SIZED);
        element.style.height = maximum + 'px';
        current = maximum;
      }
      boxes.get(box).push({
        element,
        mode: element.dataset.pubMediaSize,
        current,
        maximum,
        minimum: Math.min(minimumHeight(element, box), current),
      });
    }
    for (let pass = 0; pass < PASSES; pass++) {
      let changed = false;
      for (const [box, items] of boxes) {
        const result = distribute(box.clientHeight, needed(box),
          items.map((item) => ({ mode: item.mode, preferred: item.current, minimum: item.minimum, maximum: item.maximum })));
        result.heights.forEach((height, i) => {
          const item = items[i];
          if (Math.abs(height - item.current) < 0.5) return;
          item.element.classList.add(SIZED);
          item.element.style.height = height + 'px';
          item.current = height;
          changed = true;
        });
      }
      if (!changed && pass > 0) break;
    }
  }

  const api = { distribute, fitSlide };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else global.LecturerContentFit = api;
})(typeof window === 'undefined' ? globalThis : window);
