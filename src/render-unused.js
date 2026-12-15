import { countNoun, formatInt } from "./format.js";
import { displayPath, escapeHtml } from "./html.js";
import { knipCounts } from "./summary.js";
import { KNIP_VERSION } from "./versions.js";

const KINDS = [
  ["dependencies", "dependency"],
  ["devDependencies", "devDependency"],
  ["optionalPeerDependencies", "optional peer"],
];

export function renderUnused(knip) {
  if (!knip || (knip.configured !== false && !knip.ok)) {
    return `<div class="stack"><h2>Unused</h2><p class="lede">This scan failed.</p></div>`;
  }
  if (knip.configured === false) {
    return `<div class="stack"><h2>Unused</h2><p class="lede">Knip was not configured.</p></div>`;
  }
  const counts = knipCounts(knip);
  const unlisted = collect(knip, "unlisted");
  const binaries = collect(knip, "binaries");
  const duplicates = collectGroups(knip, "duplicates");
  return `<div class="stack"><h2>Unused</h2>
  <p class="lede">From Knip ${KNIP_VERSION}, using the repo's knip.json. A dependency listed here can still be used by code Knip did not read.</p>
  <div class="metrics">
    <div class="metric"><b>${formatInt(counts.files)}</b><span>unused files</span></div>
    <div class="metric"><b>${formatInt(counts.exports)}</b><span>unused exports</span></div>
    <div class="metric"><b>${formatInt(counts.dependencies)}</b><span>unused dependencies</span></div>
    <div class="metric"><b>${formatInt(counts.types)}</b><span>unused types</span></div>
  </div>
  <h3>Unused files <span class="count">${formatInt(counts.files)}</span></h3>
  <ul class="titles">${(knip.files ?? []).map((file) => `<li class='path'>${escapeHtml(displayPath(file))}</li>`).join("")}</ul>
  <h3>Unused exports <span class="count">${formatInt(counts.exports)}</span></h3>
  ${groupedDetails(collect(knip, "exports"))}
  <h3>Unused dependencies <span class="count">${formatInt(counts.dependencies)}</span></h3>
  ${dependencyTable(knip)}
  <h3>Unused types <span class="count">${formatInt(counts.types)}</span></h3>
  ${groupedDetails(collect(knip, "types"))}
  <h3>Also reported</h3>
  <p class="lede">${countNoun(unlisted.length, "import")} of packages that are not listed in package.json, ${countNoun(binaries.length, "unused binary", "unused binaries")}, ${countNoun(duplicates.length, "duplicate export")}.</p>
  <h3>Unlisted <span class="count">${formatInt(unlisted.length)}</span></h3>
  ${groupedDetails(unlisted)}
  <h3>Binaries <span class="count">${formatInt(binaries.length)}</span></h3>
  ${groupedDetails(binaries)}
  <h3>Duplicates <span class="count">${formatInt(duplicates.length)}</span></h3>
  ${duplicateDetails(duplicates)}
</div>`;
}

function collect(knip, key) {
  const rows = [];
  for (const issue of knip.issues ?? []) {
    for (const item of issue[key] ?? []) rows.push({ file: issue.file, ...item });
  }
  return rows;
}

function collectGroups(knip, key) {
  const rows = [];
  for (const issue of knip.issues ?? []) {
    for (const group of issue[key] ?? []) rows.push({ file: issue.file, symbols: group });
  }
  return rows;
}

function groupedDetails(items) {
  const byFile = new Map();
  for (const item of items) {
    const file = displayPath(item.file || "");
    if (!byFile.has(file)) byFile.set(file, []);
    byFile.get(file).push(item);
  }
  return [...byFile.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([file, rows]) => {
    const lis = rows.map((row) => {
      const line = row.line == null ? "" : ` <span class='count'>line ${escapeHtml(row.line)}</span>`;
      return `<li><span class='path'>${escapeHtml(row.name)}</span>${line}</li>`;
    }).join("");
    return `<details><summary class='path'>${escapeHtml(file)} <span class='count'>${rows.length}</span></summary><ul class='titles'>${lis}</ul></details>`;
  }).join("");
}

function duplicateDetails(groups) {
  const byFile = new Map();
  for (const group of groups) {
    const file = displayPath(group.file || "");
    if (!byFile.has(file)) byFile.set(file, []);
    byFile.get(file).push(group.symbols ?? []);
  }
  return [...byFile.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([file, rows]) => {
    const lis = rows.map((symbols) => {
      const label = symbols.map((symbol) => {
        const line = symbol.line == null ? "" : ` (line ${symbol.line})`;
        return `${escapeHtml(symbol.name)}${line}`;
      }).join(", ");
      return `<li>${label}</li>`;
    }).join("");
    return `<details><summary class='path'>${escapeHtml(file)} <span class='count'>${rows.length}</span></summary><ul class='titles'>${lis}</ul></details>`;
  }).join("");
}

function dependencyTable(knip) {
  const rows = [];
  for (const issue of knip.issues ?? []) {
    for (const [key, kind] of KINDS) {
      for (const item of issue[key] ?? []) {
        rows.push({ kind, name: item.name, file: displayPath(issue.file || "") });
      }
    }
  }
  rows.sort((a, b) => String(a.name).localeCompare(String(b.name)) || a.file.localeCompare(b.file));
  const body = rows.map((row) => `<tr><td>${escapeHtml(row.kind)}</td><td>${escapeHtml(row.name)}</td><td class='path'>${escapeHtml(row.file)}</td></tr>`).join("");
  return `<table><thead><tr><th>Kind</th><th>Package</th><th>Listed in</th></tr></thead><tbody>${body}</tbody></table>`;
}
