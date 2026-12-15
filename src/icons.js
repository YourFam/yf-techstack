export const ICON_ALIASES = {
  bash: "gnubash",
  expojs: "expo",
  gcp: "googlecloud",
  mcp: "modelcontextprotocol",
  nodejs: "nodedotjs",
  reactrouterdom: "reactrouter",
  scss: "sass",
};

export function iconListFromModule(mod) {
  return Object.values(mod).filter((icon) => icon && typeof icon.slug === "string" && typeof icon.svg === "string");
}

export function findIcon(key, icons) {
  const slug = Object.prototype.hasOwnProperty.call(ICON_ALIASES, key) ? ICON_ALIASES[key] : key;
  return (icons ?? []).find((icon) => icon.slug === slug) ?? null;
}

export function letterTile(label) {
  return [...String(label)].filter((char) => /\p{L}/u.test(char)).slice(0, 2).join("");
}

export function svgDataUrl(svg) {
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
