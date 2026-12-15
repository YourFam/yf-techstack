const DOT = "\u00b7";

export function dotJoin(parts) {
  return parts.join(` ${DOT} `);
}

export function formatInt(value) {
  const raw = typeof value === "number" ? String(Math.trunc(value)) : String(value);
  const neg = raw.startsWith("-");
  const digits = (neg ? raw.slice(1) : raw).replace(/\D/g, "");
  const grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return neg ? `-${grouped}` : grouped;
}

export function countNoun(count, singular, plural = `${singular}s`) {
  return `${formatInt(count)} ${Number(count) === 1 ? singular : plural}`;
}

export function formatCocomo(raw) {
  if (raw == null) return null;
  const digits = String(raw).replace(/\D/g, "");
  if (!digits) return null;
  return `$${formatInt(digits)} COCOMO estimate`;
}
