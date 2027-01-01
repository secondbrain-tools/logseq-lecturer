/* Occurrence-local layout. A string identifies a tab or a member of a saved group. */
globalThis.LecturerBrowserLayout = (() => {
  'use strict';
  const leaves = tree => typeof tree === 'string' ? [tree] : tree.children.flatMap(leaves);
  const split = (axis, children) => ({axis, children, weights: children.map(() => 1)});
  const pages = (state, id) => {
    const group = state.entries[id].tree;
    return group ? leaves(group).flatMap(child => pages(state, child)) : [id];
  };
  const presets = ['Two columns', 'Two rows', 'Three columns', 'Three rows',
    'Large left', 'Large right', 'Large top', 'Large bottom'];

  function initial(plan) {
    return {...structuredClone(plan), active: leaves(plan.tree)[0], history: [], serial: 0,
      addresses: plan.display === 'browser', full: false, solo: null};
  }

  function replace(tree, id, value) {
    if (tree === id) return value;
    if (typeof tree === "string") return tree;
    const children = [], weights = [];
    tree.children.forEach((child, i) => {
      const result = replace(child, id, value);
      if (result) { children.push(result); weights.push(tree.weights[i]); }
    });
    return children.length === 1 ? children[0] : {...tree, children, weights};
  }

  function regions(tree, id) {
    if (typeof tree === 'string') return [];
    return [...tree.children.flatMap(child => regions(child, id)), ...(leaves(tree).includes(id) ? [tree] : [])];
  }

  function preset(state, name) {
    const index = presets.indexOf(name), count = index < 2 ? 2 : 3;
    const ids = leaves(state.tree);
    if (index < 0 || ids.length > count) throw Error('Move a pane to tabs first.');
    const extra = state.tabs.filter(id => !ids.includes(id) && state.entries[id].count === 1);
    ids.push(...extra.slice(0, count - ids.length));
    if (ids.length !== count) throw Error('More individual tabs are needed.');
    if (index < 4) return split(index % 2 ? 'rows' : 'columns', ids);
    const horizontal = index < 6, pair = split(horizontal ? 'rows' : 'columns', ids.splice(index % 2 ? 0 : 1, 2));
    return split(horizontal ? 'columns' : 'rows', index % 2 ? [pair, ids[0]] : [ids[0], pair]);
  }

  function transition(current, command) {
    const s = structuredClone(current);
    const {type, source, target = s.active, direction, page} = command;
    const visible = leaves(s.tree);
    const free = id => !s.locks.includes(id);
    const movable = id => {
      if (!free(id)) throw Error('Unlock this entry first.');
    };
    function activate(id) {
      s.active = id;
      s.history = [id, ...s.history.filter(k => k !== id && s.tabs.includes(k))];
      s.solo = null;
    }
    if (!visible.includes(target)) throw Error('Select a visible entry.');
    switch (type) {
      case 'select': {
        if (!s.tabs.includes(source)) throw Error('Unknown tab.');
        if (!visible.includes(source)) {
          const candidates = [...new Set([s.active, ...s.history, ...s.tabs])].filter(id => visible.includes(id) && free(id));
          if (!candidates.length) throw Error('Unlock an entry before switching tabs.');
          const total = visible.reduce((n,id) => n + s.entries[id].count, 0);
          const victim = candidates.find(id => total - s.entries[id].count + s.entries[source].count <= 3);
          if (!victim) throw Error('Move a pane to tabs first. At most three pages can be shown.');
          s.tree = replace(s.tree, victim, source);
        }
        activate(source);
        break;
      }
      case 'lock':
        s.locks = free(target) ? [...s.locks, target] : s.locks.filter(k => k !== target);
        break;
      case 'remove':
        movable(target);
        if (visible.length === 1) throw Error('Keep at least one entry visible.');
        s.tree = replace(s.tree, target, null);
        activate(leaves(s.tree)[0]);
        break;
      case 'swap':
      case 'place': {
        if (!s.tabs.includes(source) || source === target) throw Error('Choose a different tab.');
        movable(source);
        if (type === 'swap') {
          movable(target);
          if (!visible.includes(source)) throw Error('Select a visible pane to swap.');
          s.tree = replace(replace(replace(s.tree, target, '@swap'), source, target), '@swap', source);
        } else {
          if (!['Left','Right','Above','Below'].includes(direction)) throw Error('Choose a direction.');
          const pair = ['Left','Above'].includes(direction) ? [source,target] : [target,source];
          const axis = ['Left','Right'].includes(direction) ? 'columns' : 'rows';
          const next = replace(replace(s.tree, source, null), target, split(axis, pair));
          const after = leaves(next);
          // Moving another pane across a lock also displaces the locked pane.
          for (const id of s.locks) {
            const wasBefore = visible.includes(source) && visible.indexOf(source)<visible.indexOf(id);
            if (wasBefore !== (after.indexOf(source)<after.indexOf(id)))
              throw Error('Unlock this entry before moving a pane across it.');
          }
          const parent = regions(s.tree,target)[0];
          const unchanged = parent?.axis===axis && parent.children.length===2 &&
            pair.every((id,i)=>parent.children[i]===id);
          if (!unchanged) s.tree = next;
        }
        activate(source);
        break;
      }
      case 'preset':
        s.tree = preset(s, command.name);
        s.solo = null;
        break;
      case 'resize': {
        let region = command.group ? s.entries[command.group].tree : s.tree;
        for (const i of command.path) region = region.children[i];
        const w = region.weights, i = command.index, total = w[i] + w[i+1];
        if (!Number.isFinite(command.ratio) || !total) throw Error('Invalid divider.');
        w[i] = Math.min(.85, Math.max(.15, command.ratio)) * total;
        w[i+1] = total - w[i];
        break;
      }
      case 'group': {
        const tree = regions(s.tree, target)[command.region];
        if (!tree) throw Error('Choose a complete split.');
        const ids = leaves(tree);
        ids.forEach(movable);
        const id = 'group-' + ++s.serial;
        s.entries[id] = {label: ids.map(k => s.entries[k].label).join(' + '), tree,
          count: ids.reduce((n,k) => n+s.entries[k].count,0)};
        s.tabs.splice(s.tabs.findIndex(k => ids.includes(k)), 0, id);
        s.tabs = s.tabs.filter(k => !ids.includes(k));
        s.tree = replace(s.tree, tree, id);
        activate(id);
        break;
      }
      case 'ungroup': {
        movable(target);
        const tree = s.entries[target].tree;
        if (!tree) throw Error('Select a group.');
        s.tabs.splice(s.tabs.indexOf(target), 1, ...leaves(tree));
        s.tree = replace(s.tree, target, tree);
        delete s.entries[target];
        activate(leaves(tree)[0]);
        break;
      }
      case 'addresses': s.addresses = !s.addresses; break;
      case 'full': s.full = !s.full; break;
      case 'solo':
        if (!pages(s,target).includes(page)) throw Error('Choose a visible page.');
        activate(target);
        s.solo = current.solo === page ? null : page;
        break;
      default: throw Error('Unknown browser command.');
    }
    const ids = leaves(s.tree), opened = ids.flatMap(id => pages(s,id));
    if (opened.length > 3) throw Error('At most three pages can be shown.');
    if (new Set(opened).size !== opened.length || !ids.includes(s.active) || !s.locks.every(id => ids.includes(id)))
      throw Error('Invalid arrangement.');
    return s;
  }

  function allowed(state, command) {
    try { transition(state, command); return true; } catch { return false; }
  }
  return {initial, leaves, pages, presets, transition, regions, allowed};
})();
