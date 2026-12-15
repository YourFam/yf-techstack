import { countNoun, formatInt } from "./format.js";
import { escapeHtml, displayPaths } from "./html.js";
import { findIcon, letterTile, svgDataUrl } from "./icons.js";
import { knownTechKeys, TECH_GROUPS } from "./tech-groups.js";

export function renderTechnologies(techs, icons) {
  const present = new Set(techs ?? []);
  const known = knownTechKeys();
  const extras = [...present].filter((key) => !known.has(key)).sort((a, b) => a.localeCompare(b));
  const groups = [];
  for (const group of TECH_GROUPS) {
    const cards = group.keys.filter(([key]) => present.has(key));
    if (group.label === "Services") {
      for (const key of extras) {
        const icon = findIcon(key, icons);
        cards.push([key, icon?.title || key]);
      }
    }
    if (cards.length === 0) continue;
    groups.push(renderGroup(group.label, cards, icons));
  }
  return `<div class="stack"><h2>Detected technologies</h2>
  <p class="lede">${formatInt((techs ?? []).length)} technologies, grouped from language down to the services around the product. Logos are Simple Icons. A name with no Simple Icons slug is a letter tile.</p>
  ${groups.join("")}
</div>`;
}

export function renderPackages(childs) {
  const packages = (childs ?? [])
    .filter((child) => child.tech == null)
    .sort((a, b) => String(a.name).localeCompare(String(b.name)));
  const cards = packages.map((child) => {
    const chips = [...(child.techs ?? [])]
      .sort((a, b) => String(a).localeCompare(String(b)))
      .map((tech) => `<span class='chip'>${escapeHtml(tech)}</span>`)
      .join("");
    const deps = child.dependencies ?? [];
    const body = deps.length === 0 ? `<p class='muted'>No dependencies recorded.</p>` : renderDepTables(deps);
    return `<article class='card'><h3>${escapeHtml(child.name)}</h3><p class='path'>${escapeHtml(displayPaths(child.path))}</p><div class='chips'>${chips}</div><details><summary>${formatInt(deps.length)} dependencies</summary>${body}</details></article>`;
  }).join("");
  return `<div class="stack"><h2>Packages and apps</h2>
  <p class="lede">${countNoun(packages.length, "component")} came from a package.json. Open one to see the dependencies stack-analyser attached to it.</p>
  ${cards}</div>`;
}

export function renderServices(childs) {
  const services = (childs ?? [])
    .filter((child) => child.tech != null)
    .sort((a, b) => String(a.name).localeCompare(String(b.name)));
  const rows = services.map((child) => `<tr><td>${escapeHtml(child.name)}</td><td>${escapeHtml(child.tech)}</td><td class='path'>${escapeHtml(displayPaths(child.path))}</td></tr>`).join("");
  return `<div class="stack"><h2>Services and tools it named</h2>
  <p class="lede">These are detections with their own component, separate from the packages above.</p>
  <table><thead><tr><th>Name</th><th>Tech</th><th>Found at</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}

export function renderDependencies(dependencies) {
  const deps = dependencies ?? [];
  const groups = groupDeps(deps);
  const counts = groups.map(([eco, rows]) => `${formatInt(rows.length)} ${eco}`).join(", ");
  return `<div class="stack"><h2>Dependencies</h2>
  <p class="lede">${formatInt(deps.length)} on the flattened result: ${escapeHtml(counts)}.</p>
  ${renderDepTables(deps)}</div>`;
}

function renderGroup(label, cards, icons) {
  const body = cards.map(([key, name]) => `<div class="tech-card">${logoMarkup(key, name, icons)}<span class="tech-name">${escapeHtml(name)}</span></div>`).join("");
  return `<section class="tech-group"><h3>${escapeHtml(label)} <span class="count">${cards.length}</span></h3><div class="tech-grid">${body}</div></section>`;
}

function logoMarkup(key, label, icons) {
  const icon = findIcon(key, icons);
  if (!icon) return `<span class="tech-logo"><span class="tech-mono">${escapeHtml(letterTile(label))}</span></span>`;
  return `<span class="tech-logo"><img src="${svgDataUrl(icon.svg)}" alt=""></span>`;
}

function renderDepTables(deps) {
  return groupDeps(deps).map(([eco, rows]) => {
    const body = rows.map(([ecosystem, name, version]) => `<tr><td>${escapeHtml(ecosystem)}</td><td>${escapeHtml(name)}</td><td class='ver'>${escapeHtml(version ?? "")}</td></tr>`).join("");
    return `<h3>${escapeHtml(eco)} <span class='count'>${rows.length}</span></h3><table><thead><tr><th>Ecosystem</th><th>Package</th><th>Version</th></tr></thead><tbody>${body}</tbody></table>`;
  }).join("");
}

function groupDeps(deps) {
  const map = new Map();
  for (const dep of deps) {
    const eco = dep[0];
    if (!map.has(eco)) map.set(eco, []);
    map.get(eco).push(dep);
  }
  return [...map.entries()]
    .sort((a, b) => String(a[0]).localeCompare(String(b[0])))
    .map(([eco, rows]) => [eco, [...rows].sort((a, b) => String(a[1]).localeCompare(String(b[1])))]);
}
