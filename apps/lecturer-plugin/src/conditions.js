const OPERATORS = ['equals','includes','exists','gt','gte','lt','lte'];
export function validateCondition(c, propertyKeys) {
  if (!c || typeof c !== 'object') throw new Error('A condition must be an object.');
  if (Object.hasOwn(c, 'all') || Object.hasOwn(c, 'any')) {
    if (Object.hasOwn(c, 'all') && Object.hasOwn(c, 'any')) throw new Error('Choose either all or any at each condition level.');
    if (Object.hasOwn(c, 'property') || OPERATORS.some(op => Object.hasOwn(c, op))) throw new Error('Do not combine all/any and a direct comparison in one condition.');
    const list = c.all ?? c.any;
    if (!Array.isArray(list) || !list.length) throw new Error('all/any requires non-empty conditions.');
    for (const item of list) validateCondition(item, propertyKeys);
    return;
  }
  if (!propertyKeys.has(c.property)) throw new Error(`Unknown condition property: ${c.property}`);
  if (OPERATORS.filter(op => Object.hasOwn(c, op)).length !== 1) throw new Error('Use exactly one comparison per style condition.');
  if (Object.hasOwn(c, 'exists') && typeof c.exists !== 'boolean') throw new Error('exists must be boolean.');
  for (const op of ['gt','gte','lt','lte']) if (Object.hasOwn(c, op) && !Number.isFinite(c[op])) throw new Error('Numeric comparisons require a finite number.');
}
export function matches(c, values) {
  if (c.all) return c.all.every(x => matches(x, values));
  if (c.any) return c.any.some(x => matches(x, values));
  const value = values[c.property];
  if (Object.hasOwn(c, 'exists')) return (value !== undefined && value !== null && value !== '') === c.exists;
  if (Object.hasOwn(c, 'equals')) return value === c.equals;
  if (Object.hasOwn(c, 'includes')) return Array.isArray(value) ? value.includes(c.includes) : false;
  if (typeof value !== 'number' || !Number.isFinite(value)) return false;
  if (Object.hasOwn(c, 'gt')) return value > c.gt;
  if (Object.hasOwn(c, 'gte')) return value >= c.gte;
  if (Object.hasOwn(c, 'lt')) return value < c.lt;
  if (Object.hasOwn(c, 'lte')) return value <= c.lte;
  return false;
}

/** Shared by the field editor and the read-only outline type menu. */
export function choiceAllowed(choice,values,kind) {
  return !choice.legacy &&
    (!choice.contexts || choice.contexts.some(key=>values.$context?.includes(key))) &&
    (!choice.kinds || choice.kinds.includes(kind)) &&
    (!choice.when || matches(choice.when,values));
}
