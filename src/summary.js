import { dotJoin, formatCocomo, formatInt } from "./format.js";

const LABEL = 15;
const KNIP_NOTE = "Knip follows knip.json in the scanned directory.";

export function languageShares(languages) {
  const total = languages.reduce((sum, lang) => sum + Number(lang.Code || 0), 0);
  return [...languages]
    .sort((a, b) => Number(b.Code || 0) - Number(a.Code || 0) || String(a.Name).localeCompare(String(b.Name)))
    .slice(0, 3)
    .map((lang) => {
      const share = total === 0 ? 0 : Math.round((Number(lang.Code || 0) / total) * 100);
      return `${lang.Name} ${share}%`;
    })
    .join(" \u00b7 ");
}

export function knipCounts(report) {
  const issues = Array.isArray(report?.issues) ? report.issues : [];
  const sum = (key) => issues.reduce((count, issue) => count + (Array.isArray(issue?.[key]) ? issue[key].length : 0), 0);
  return {
    files: Array.isArray(report?.files) ? report.files.length : 0,
    exports: sum("exports"),
    types: sum("types"),
    dependencies: sum("dependencies") + sum("devDependencies") + sum("optionalPeerDependencies"),
  };
}

export function summaryRows(result) {
  return [
    ["Size", sizeValue(result)],
    ["Languages", languagesValue(result)],
    ["Cost", costValue(result)],
    ["Technologies", stackCount(result, (stack) => stack.techs.length)],
    ["Packages", stackCount(result, (stack) => stack.childs.filter((child) => child.tech == null).length)],
    ["Dependencies", stackCount(result, (stack) => stack.dependencies.length)],
    ["Services", stackCount(result, (stack) => stack.childs.filter((child) => child.tech != null).length)],
    ["Tests", testsValue(result)],
    ["Unused", unusedValue(result).primary],
  ];
}

export function scanExitCode(result) {
  return summaryRows(result).some(([, value]) => value === "failed") ? 2 : 0;
}

export function summaryText({ scanRoot, noOverwrite, result }) {
  const lines = [`yf-techstack  ${scanRoot}`, ""];
  for (const [label, value] of summaryRows(result)) lines.push(label.padEnd(LABEL) + value);
  const unused = unusedValue(result);
  if (unused.note) lines.push(`${" ".repeat(LABEL)}${unused.note}`);
  lines.push("");
  if (noOverwrite) lines.push("--no-overwrite does not apply to a summary.");
  lines.push("No files written.");
  return `${lines.join("\n")}\n`;
}

function sizeValue(result) {
  if (!result.scc?.ok) return "failed";
  const languages = result.scc.languages ?? [];
  const files = languages.reduce((sum, lang) => sum + Number(lang.Count || 0), 0);
  const code = languages.reduce((sum, lang) => sum + Number(lang.Code || 0), 0);
  return dotJoin([`${formatInt(files)} files`, `${formatInt(code)} code lines`]);
}

function languagesValue(result) {
  if (!result.scc?.ok) return "failed";
  const shares = languageShares(result.scc.languages ?? []);
  return shares || "none";
}

function costValue(result) {
  if (!result.scc?.ok) return "failed";
  return formatCocomo(result.scc.costRaw) ?? "failed";
}

function stackCount(result, read) {
  if (!result.stack?.ok) return "failed";
  return formatInt(read(result.stack));
}

function testsValue(result) {
  if (!result.vitest?.ok || !result.playwright?.ok) return "failed";
  const vitest = Number(result.vitest.summary?.testCount || 0);
  const playwright = Number(result.playwright.summary?.testCount || 0);
  return dotJoin([`Vitest ${formatInt(vitest)}`, `Playwright ${formatInt(playwright)}`]);
}

function unusedValue(result) {
  if (!result.knip || result.knip.configured === false) {
    return result.knip?.configured === false
      ? { primary: "not configured" }
      : { primary: "failed" };
  }
  if (!result.knip.ok) return { primary: "failed" };
  const counts = knipCounts(result.knip);
  return {
    primary: dotJoin([
      `${formatInt(counts.files)} files`,
      `${formatInt(counts.exports)} exports`,
      `${formatInt(counts.types)} types`,
      `${formatInt(counts.dependencies)} dependencies`,
    ]),
    note: KNIP_NOTE,
  };
}
