import { formatInt } from "./format.js";
import { escapeHtml } from "./html.js";

const SCC_TABS = [
  ["overview", /\boverview\b/i],
  ["languages", /\blanguages\b/i],
  ["line-length", /line length/i],
  ["hotspots", /\bhotspots\b/i],
  ["coupling", /\bcoupling\b/i],
  ["authors", /\bauthors\b/i],
  ["timeline", /\btimeline\b/i],
  ["cost", /\bcost\b/i],
  ["files", /\bfiles\b/i],
];

export function extractSccSections(reportHtml) {
  const found = new Map();
  if (!reportHtml) return found;
  for (const match of String(reportHtml).matchAll(/<section\b[^>]*>[\s\S]*?<\/section>/gi)) {
    const html = match[0].replace(/\\/g, "/");
    const heading = html.match(/<h2\b[^>]*>([\s\S]*?)<\/h2>/i);
    const text = heading ? heading[1].replace(/<[^>]+>/g, " ") : "";
    const tab = SCC_TABS.find(([, pattern]) => pattern.test(text));
    if (!tab || found.has(tab[0])) continue;
    found.set(tab[0], html);
  }
  return found;
}

export function costRawFromReport(reportHtml) {
  const cost = extractSccSections(reportHtml).get("cost") ?? "";
  const match = cost.match(/Cost to develop<\/div>\s*<div class="value">([^<]*)<\/div>/i);
  return match ? match[1].trim() : null;
}

export function languageMismatches(sccLanguages, analyserLanguages) {
  const byName = new Map((sccLanguages ?? []).map((lang) => [lang.Name, Number(lang.Count || 0)]));
  const pairs = [];
  for (const [name, raw] of Object.entries(analyserLanguages ?? {})) {
    if (!byName.has(name)) continue;
    const analyser = Number(raw || 0);
    const scc = byName.get(name);
    if (analyser !== scc) pairs.push({ name, analyser, scc });
  }
  pairs.sort((a, b) => b.analyser - a.analyser || a.name.localeCompare(b.name));
  return pairs;
}

export function languagesNote(pairs) {
  if (!pairs.length) return "";
  return `<div class="note"><p>stack-analyser also counts files by extension while it walks. It skips <span class="path">node_modules</span> and does not skip <span class="path">venv</span>. On this repo that count says ${filePhrase(pairs, "analyser")}. scc says ${filePhrase(pairs, "scc")}. This page uses the scc numbers for size.</p></div>`;
}

export function insertLanguagesNote(sectionHtml, noteHtml) {
  if (!noteHtml) return sectionHtml;
  const at = sectionHtml.lastIndexOf("</section>");
  if (at < 0) return `${sectionHtml}${noteHtml}`;
  return `${sectionHtml.slice(0, at)}${noteHtml}${sectionHtml.slice(at)}`;
}

export function sccPanelBody({ id, sections, failed, note }) {
  if (failed) return `<p class="lede">This scan failed.</p>`;
  const section = sections.get(id);
  if (!section) return `<p class="lede">This section is not available.</p>`;
  if (id === "languages") return insertLanguagesNote(section, note);
  return section;
}

function filePhrase(pairs, key) {
  const parts = pairs.map((pair) => `${formatInt(pair[key])} ${escapeHtml(pair.name)} files`);
  if (parts.length <= 1) return parts[0] ?? "";
  if (parts.length === 2) return `${parts[0]} and ${parts[1]}`;
  return `${parts.slice(0, -1).join(", ")}, and ${parts.at(-1)}`;
}
