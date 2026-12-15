import { countNoun, formatInt } from "./format.js";
import { displayPath, escapeHtml } from "./html.js";
import { TEST_INVENTORY_VERSION } from "./versions.js";

export function renderTests({ vitest, playwright }) {
  if (!vitest?.ok || !playwright?.ok) {
    return `<div class="stack"><h2>Tests</h2><p class="lede">This scan failed.</p></div>`;
  }
  const vSummary = vitest.summary ?? {};
  const pSummary = playwright.summary ?? {};
  const vVersion = vitest.frameworkVersion ? ` ${vitest.frameworkVersion}` : "";
  const pVersion = playwright.frameworkVersion ? ` ${playwright.frameworkVersion}` : "";
  const vDirs = configDirs(vitest);
  const pDirs = configDirs(playwright);
  const extra = [];
  if (Number(vSummary.parameterizedCount || 0) > 0) {
    extra.push(`${formatInt(vSummary.parameterizedCount)} Vitest tests are parameterized.`);
  }
  const diagnostics = Number(vSummary.diagnosticCount || 0) + Number(pSummary.diagnosticCount || 0);
  if (diagnostics > 0) extra.push(`${formatInt(diagnostics)} diagnostics.`);
  const areas = mergedAreas(vitest, playwright);
  const rows = [...areas.keys()].sort((a, b) => a.localeCompare(b)).map((area) => {
    const item = areas.get(area);
    return `<tr><td class='path'>${escapeHtml(area)}</td><td class='num'>${formatInt(item.vitest.files)}</td><td class='num'>${formatInt(item.vitest.tests)}</td><td class='num'>${formatInt(item.playwright.files)}</td><td class='num'>${formatInt(item.playwright.tests)}</td></tr>`;
  }).join("");
  const cards = [...areas.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .filter(([, item]) => item.files.length > 0)
    .map(([area, item]) => renderArea(area, item))
    .join("");
  return `<div class="stack"><h2>Tests</h2>
  <p class="lede">From test-inventory ${TEST_INVENTORY_VERSION}, read from source. The suite was not run. Vitest${escapeHtml(vVersion)} and Playwright${escapeHtml(pVersion)}. Pytest is not in this scan.</p>
  <div class="metrics">
    <div class="metric"><b>${formatInt(vSummary.testCount || 0)}</b><span>Vitest tests</span></div>
    <div class="metric"><b>${formatInt(vSummary.fileCount || 0)}</b><span>Vitest files in ${countNoun((vitest.configs ?? []).length, "config")}</span></div>
    <div class="metric"><b>${formatInt(pSummary.testCount || 0)}</b><span>Playwright tests</span></div>
    <div class="metric"><b>${formatInt(pSummary.skipCount || 0)}</b><span>Playwright skipped</span></div>
  </div>
  <p class="lede">The tool followed each runner config. Vitest configs: ${escapeHtml(vDirs.length ? vDirs.join(", ") : "none")}. ${escapeHtml(playwrightConfigLabel(pDirs))}${extra.length ? ` ${extra.join(" ")}` : ""}</p>
  <table><thead><tr><th>Area</th><th class="num">Vitest files</th><th class="num">Vitest tests</th><th class="num">Playwright files</th><th class="num">Playwright tests</th></tr></thead><tbody>${rows}</tbody></table>
  ${cards}</div>`;
}

function playwrightConfigLabel(dirs) {
  if (dirs.length === 0) return "Playwright config: none.";
  if (dirs.length === 1) return `Playwright config: ${dirs[0]}.`;
  return `Playwright configs: ${dirs.join(", ")}.`;
}

function renderArea(area, item) {
  const files = item.files.map((file) => {
    const titles = (file.tests ?? []).map((entry) => `<li>${escapeHtml(entry.fullName || entry.title || "")}</li>`).join("");
    return `<details><summary class='path'>${escapeHtml(displayPath(file.relativeFilePath))} <span class='count'>${formatInt((file.tests ?? []).length)}</span></summary><ul class='titles'>${titles}</ul></details>`;
  }).join("");
  const testCount = item.files.reduce((sum, file) => sum + (file.tests ?? []).length, 0);
  return `<article class='card'><h3>${escapeHtml(area)} <span class='count'>${countNoun(testCount, "test")} in ${countNoun(item.files.length, "file")}</span></h3>${files}</article>`;
}

function mergedAreas(vitest, playwright) {
  const areas = new Map();
  const ensure = (name) => {
    if (!areas.has(name)) {
      areas.set(name, {
        vitest: { files: 0, tests: 0 },
        playwright: { files: 0, tests: 0 },
        files: [],
      });
    }
    return areas.get(name);
  };
  addInventory(areas, ensure, vitest, "vitest");
  addInventory(areas, ensure, playwright, "playwright");
  return areas;
}

function addInventory(areas, ensure, inventory, key) {
  const dirByConfig = new Map();
  for (const config of inventory.configs ?? []) {
    dirByConfig.set(config.relativeFilePath, displayPath(config.projects?.[0]?.testDir || dirnamePosix(config.relativeFilePath)));
  }
  const testsByFile = new Map();
  for (const entry of inventory.tests ?? []) {
    const file = displayPath(entry.relativeFilePath);
    if (!testsByFile.has(file)) testsByFile.set(file, []);
    testsByFile.get(file).push(entry);
  }
  const seen = new Set();
  for (const file of inventory.files ?? []) {
    const relative = displayPath(file.relativeFilePath);
    const area = dirByConfig.get(file.config) || dirnamePosix(relative);
    const bucket = ensure(area);
    bucket[key].files += 1;
    bucket[key].tests += Number(file.testCount || 0);
    bucket.files.push({ relativeFilePath: relative, tests: testsByFile.get(relative) ?? [] });
    seen.add(relative);
  }
  for (const [relative, tests] of testsByFile) {
    if (seen.has(relative)) continue;
    const area = dirnamePosix(relative);
    const bucket = ensure(area);
    bucket.files.push({ relativeFilePath: relative, tests });
  }
  if ((inventory.files ?? []).length === 0 && (inventory.configs ?? []).length > 0) {
    for (const dir of dirByConfig.values()) ensure(dir);
  }
}

function configDirs(inventory) {
  return (inventory.configs ?? []).map((config) => displayPath(config.projects?.[0]?.testDir || dirnamePosix(config.relativeFilePath)));
}

function dirnamePosix(filePath) {
  const normalized = displayPath(filePath);
  const index = normalized.lastIndexOf("/");
  return index === -1 ? normalized : normalized.slice(0, index);
}
