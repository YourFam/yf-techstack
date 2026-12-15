export function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function displayPath(value) {
  return String(value ?? "").replace(/\\/g, "/").replace(/^\/+/, "");
}

export function displayPaths(paths) {
  return (paths ?? []).map(displayPath).filter((item) => item.length > 0).join(", ");
}
