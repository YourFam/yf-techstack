import assert from "node:assert/strict";
import test from "node:test";
import { formatCocomo } from "../src/format.js";
import { knipCounts, languageShares, scanExitCode, summaryText } from "../src/summary.js";

function approvedResult() {
  return {
    scc: {
      ok: true,
      costRaw: "$12390642",
      languages: [
        { Name: "TypeScript", Code: 168421, Count: 1165 },
        { Name: "Python", Code: 76232, Count: 500 },
        { Name: "JavaScript", Code: 53719, Count: 280 },
        { Name: "Other", Code: 44172, Count: 500 },
      ],
    },
    stack: {
      ok: true,
      techs: Array.from({ length: 34 }, (_, i) => `t${i}`),
      childs: [
        ...Array.from({ length: 12 }, () => ({ tech: null })),
        ...Array.from({ length: 10 }, () => ({ tech: "github" })),
      ],
      dependencies: Array.from({ length: 173 }, () => ["npm", "left-pad", "1.0.0"]),
    },
    vitest: { ok: true, summary: { testCount: 1502 } },
    playwright: { ok: true, summary: { testCount: 12 } },
    knip: {
      ok: true,
      configured: true,
      files: Array.from({ length: 43 }, () => "a.js"),
      issues: [{
        exports: Array.from({ length: 293 }, () => ({ name: "a" })),
        types: Array.from({ length: 228 }, () => ({ name: "t" })),
        dependencies: Array.from({ length: 36 }, () => ({ name: "d" })),
        devDependencies: Array.from({ length: 5 }, () => ({ name: "d" })),
        optionalPeerDependencies: [{ name: "d" }],
      }],
    },
  };
}

const APPROVED = [
  "yf-techstack  D:\\Build\\monorepo",
  "",
  "Size           2,445 files \u00b7 342,544 code lines",
  "Languages      TypeScript 49% \u00b7 Python 22% \u00b7 JavaScript 16%",
  "Cost           $12,390,642 COCOMO estimate",
  "Technologies   34",
  "Packages       12",
  "Dependencies   173",
  "Services       10",
  "Tests          Vitest 1,502 \u00b7 Playwright 12",
  "Unused         43 files \u00b7 293 exports \u00b7 228 types \u00b7 42 dependencies",
  "               Knip follows knip.json in the scanned directory.",
  "",
  "No files written.",
  "",
].join("\n");

test("the approved monorepo summary keeps its layout", () => {
  assert.equal(formatCocomo("$12390642"), "$12,390,642 COCOMO estimate");
  assert.equal(formatCocomo("$12,390,641"), "$12,390,641 COCOMO estimate");
  const text = summaryText({ scanRoot: "D:\\Build\\monorepo", noOverwrite: false, result: approvedResult() });
  assert.equal(text, APPROVED);
  assert.equal(scanExitCode(approvedResult()), 0);
});

test("language shares use code lines, and knip sums the four unused lists", () => {
  const { scc, knip } = approvedResult();
  assert.equal(languageShares(scc.languages), "TypeScript 49% \u00b7 Python 22% \u00b7 JavaScript 16%");
  assert.deepEqual(knipCounts(knip), { files: 43, exports: 293, types: 228, dependencies: 42 });
});

test("a missing knip.json is not configured, and a failed tool is failed", () => {
  const result = approvedResult();
  result.knip = { ok: true, configured: false };
  result.vitest = { ok: false };
  const text = summaryText({ scanRoot: "D:\\Build\\monorepo", noOverwrite: true, result });
  assert.match(text, /Tests {10}failed\n/);
  assert.match(text, /Unused {9}not configured\n/);
  assert.doesNotMatch(text, /Knip follows/);
  assert.match(text, /--no-overwrite does not apply to a summary\.\nNo files written\.\n$/);
  assert.equal(scanExitCode(result), 2);
});

test("a missing cost figure fails that row only", () => {
  const result = approvedResult();
  result.scc.costRaw = null;
  const text = summaryText({ scanRoot: "D:\\Build\\monorepo", noOverwrite: false, result });
  assert.match(text, /Size {11}2,445 files/);
  assert.match(text, /Cost {11}failed\n/);
  assert.equal(scanExitCode(result), 2);
});
