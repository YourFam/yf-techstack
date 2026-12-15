import fs from "node:fs";
import { escapeHtml } from "./html.js";
import { iconListFromModule } from "./icons.js";
import { formatScanDate } from "./output.js";
import { renderDependencies, renderPackages, renderServices, renderTechnologies } from "./render-stack.js";
import { renderTests } from "./render-tests.js";
import { renderUnused } from "./render-unused.js";
import { extractSccSections, languageMismatches, languagesNote, sccPanelBody } from "./scc-report.js";
import { TOOL_LINE } from "./versions.js";

const CSS = fs.readFileSync(new URL("./report.css", import.meta.url), "utf8");

const TABS = [
  ["overview", "Overview"],
  ["languages", "Languages"],
  ["line-length", "Line length"],
  ["hotspots", "Hotspots"],
  ["coupling", "Change coupling"],
  ["authors", "Authors"],
  ["timeline", "Timeline"],
  ["cost", "Cost"],
  ["files", "Files"],
  ["technologies", "Technologies"],
  ["packages", "Packages"],
  ["services", "Services"],
  ["dependencies", "Dependencies"],
  ["tests", "Tests"],
  ["unused", "Unused"],
];

const SCC_IDS = new Set(["overview", "languages", "line-length", "hotspots", "coupling", "authors", "timeline", "cost", "files"]);

const CLIENT = `<script>
(function () {
  var buttons = Array.prototype.slice.call(document.querySelectorAll('[role="tab"]'));
  var panels = Array.prototype.slice.call(document.querySelectorAll('[role="tabpanel"]'));
  function show(id, updateHash) {
    buttons.forEach(function (button) {
      var on = button.id === 'tab-' + id;
      button.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    panels.forEach(function (panel) {
      var on = panel.id === 'panel-' + id;
      if (on) panel.removeAttribute('hidden');
      else panel.setAttribute('hidden', '');
    });
    if (updateHash) history.replaceState(null, '', '#' + id);
  }
  buttons.forEach(function (button) {
    button.addEventListener('click', function () {
      show(button.id.replace('tab-', ''), true);
    });
  });
  var initial = (location.hash || '').replace('#', '');
  if (buttons.some(function (button) { return button.id === 'tab-' + initial; })) show(initial, false);
})();
</script>
<script>
(function () {
  var root = document.documentElement;
  var btn = document.getElementById('theme-toggle');
  function visible() {
    var set = root.getAttribute('data-theme');
    if (set === 'light' || set === 'dark') return set;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  function paint() {
    if (!btn) return;
    var mode = visible();
    btn.textContent = mode === 'dark' ? 'Light theme' : 'Dark theme';
    btn.setAttribute('aria-pressed', mode === 'dark' ? 'true' : 'false');
  }
  paint();
  if (!btn) return;
  btn.addEventListener('click', function () {
    var next = visible() === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('report-theme', next); } catch (e) {}
    paint();
  });
})();
</script>`;

export async function renderPage(input) {
  const icons = input.icons ?? iconListFromModule(await import("simple-icons"));
  const tagline = `${TOOL_LINE}. Scanned ${input.scanRoot} on ${formatScanDate(input.scannedAt)}.`;
  const sections = input.scc?.ok ? extractSccSections(input.scc.reportHtml) : new Map();
  const note = input.scc?.ok && input.stack?.ok
    ? languagesNote(languageMismatches(input.scc.languages, input.stack.languages))
    : "";
  const buttons = TABS.map(([id, label], index) => {
    const selected = index === 0 ? "true" : "false";
    return `<button type="button" role="tab" id="tab-${id}" aria-selected="${selected}" aria-controls="panel-${id}">${label}</button>`;
  }).join("");
  const panels = TABS.map(([id], index) => {
    const hidden = index === 0 ? "" : " hidden";
    return `<div class="panel" role="tabpanel" id="panel-${id}" aria-labelledby="tab-${id}"${hidden}>${panelBody(id, input, sections, note, icons)}</div>`;
  }).join("");
  return `<!doctype html>
<html lang="en">
<head>
<script>
(function () {
  try {
    var saved = localStorage.getItem('report-theme');
    if (saved === 'light' || saved === 'dark') document.documentElement.setAttribute('data-theme', saved);
  } catch (e) {}
})();
</script>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(input.basename)}</title>
  <style>
${CSS}
  </style>
</head>
<body>
<div class="wrap">
  <header class="hero">
    <div class="crumb">yf-techstack</div>
    <h1 class="title">${escapeHtml(input.basename)}</h1>
    <p class="tagline">${escapeHtml(tagline)}</p>
    <div class="actions"><button type="button" id="theme-toggle" aria-pressed="false">Dark theme</button></div>
  </header>
  <div class="tabbar" role="tablist" aria-label="Report sections">
    ${buttons}
  </div>
  ${panels}
</div>
${CLIENT}
</body>
</html>
`;
}

function panelBody(id, input, sections, note, icons) {
  if (SCC_IDS.has(id)) return sccPanelBody({ id, sections, failed: !input.scc?.ok, note });
  if (!input.stack?.ok && ["technologies", "packages", "services", "dependencies"].includes(id)) {
    const titles = {
      technologies: "Detected technologies",
      packages: "Packages and apps",
      services: "Services and tools it named",
      dependencies: "Dependencies",
    };
    return `<div class="stack"><h2>${titles[id]}</h2><p class="lede">This scan failed.</p></div>`;
  }
  if (id === "technologies") return renderTechnologies(input.stack.techs, icons);
  if (id === "packages") return renderPackages(input.stack.childs);
  if (id === "services") return renderServices(input.stack.childs);
  if (id === "dependencies") return renderDependencies(input.stack.dependencies);
  if (id === "tests") return renderTests(input);
  if (id === "unused") return renderUnused(input.knip);
  return "";
}
