/** Tanzanian mobile numbers in any common form, as +255XXXXXXXXX. Null when it is not one. */
export function normalisePhone(value: string): string | null {
  // Numbers pasted from a contacts app often carry invisible formatting characters.
  const compact = value.replace(/[\s\p{Cf}().\-\u2010-\u2015]/gu, "");
  const match = /^(?:(?:\+|00)?2550?|0)?([67][0-9]{8})$/.exec(compact);
  return match ? `+255${match[1]}` : null;
}
