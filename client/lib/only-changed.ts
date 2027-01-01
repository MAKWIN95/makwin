/**
 * The fields that are different from when the form was opened. Saving just these, a phone that had
 * the profile open since yesterday does not put back what was changed from another one.
 */
export function onlyChanged<T extends Record<string, unknown>>(before: T | null, after: T): Partial<T> {
  if (!before) return after;
  return Object.fromEntries(Object.entries(after).filter(([key, value]) => value !== before[key])) as Partial<T>;
}
