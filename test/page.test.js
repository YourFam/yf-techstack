import assert from "node:assert/strict";
import test from "node:test";
import { letterTile } from "../src/icons.js";
import { renderPage } from "../src/page.js";
import { costRawFromReport, languageMismatches, languagesNote } from "../src/scc-report.js";

const ICONS = [
  { slug: "typescript", title: "TypeScript", svg: "<svg id=\"ts\"></svg>" },
  { slug: "nodedotjs", title: "Node.js", svg: "<svg id=\"node\"></svg>" },
  { slug: "gnubash", title: "GNU Bash", svg: "<svg id=\"bash\"></svg>" },
  { slug: "leftpad", title: "Left Pad", svg: "<svg id=\"lp\"></svg>" },
];

const REPORT = `
<section><h2><span class="num">01</span> Overview</h2><p>D:\\Build\\monorepo\\src</p></section>
<section><h2><span class="num">02</span> Languages</h2><p>languages</p></section>
<section><h2><span class="num">03</span> Line length</h2><p>lines</p></section>
<section><h2><span class="num">08</span> Cost estimate</h2>
  <div class="metric"><div class="label">Cost to develop</div><div class="value">$12390642</div></div>
</section>
<section><h2><span class="num">09</span> Files</h2><p>D:\\Build\\monorepo\\a.ts</p></section>
`;

function input(overrides = {}) {
  return {
    basename: "monorepo",
    scanRoot: "D:\\Build\\monorepo",
    scannedAt: new Date(2026, 11, 15, 14, 30, 22),
    icons: ICONS,
    scc: {
      ok: true,
      languages: [
        { Name: "TypeScript", Count: 1165, Code: 10 },
        { Name: "Python", Count: 500, Code: 10 },
      ],
      reportHtml: REPORT,
    },
    stack: {
      ok: true,
      techs: ["typescript", "jsx", "nodejs", "bash", "objectivec", "leftpad"],
      languages: { TypeScript: 3265, Python: 22684 },
      childs: [
        {
          name: "yourfam-platform",
          tech: null,
          path: ["\\", "\\package.json"],
          techs: ["nodejs", "jsx"],
          dependencies: [
            ["python", "openai", "1.75.0"],
            ["npm", "openai", "^6.33.0"],
          ],
        },
        { name: "GitHub", tech: "github", path: ["\\package.json"], techs: [], dependencies: [] },
      ],
      dependencies: [
        ["python", "openai", "1.75.0"],
        ["npm", "openai", "^6.33.0"],
        ["docker", "postgres", "15-alpine"],
      ],
    },
    vitest: {
      ok: true,
      frameworkVersion: "4.1.5",
      summary: { testCount: 1, fileCount: 1, parameterizedCount: 0, diagnosticCount: 0 },
      configs: [{ relativeFilePath: "pkg/vitest.config.ts", projects: [{ testDir: "pkg" }] }],
      files: [{ relativeFilePath: "pkg/a.test.ts", config: "pkg/vitest.config.ts", testCount: 1 }],
      tests: [{ relativeFilePath: "pkg/a.test.ts", fullName: "pkg > adds" }],
    },
    playwright: {
      ok: true,
      frameworkVersion: "1.58.0",
      summary: { testCount: 0, fileCount: 0, skipCount: 0, diagnosticCount: 0 },
      configs: [],
      files: [],
      tests: [],
    },
    knip: {
      ok: true,
      configured: true,
      files: ["src\\unused.ts"],
      issues: [{
        file: "src\\app.ts",
        exports: [{ name: "go", line: 4 }],
        types: [{ name: "Id", line: 2 }],
        dependencies: [{ name: "left-pad", line: 8 }],
        devDependencies: [],
        optionalPeerDependencies: [],
        unlisted: [{ name: "rimraf", line: 3 }],
        binaries: [{ name: "vitest" }],
        duplicates: [[{ name: "Card", line: 1 }, { name: "default", line: 9 }]],
      }],
    },
    ...overrides,
  };
}

test("letter tiles use the first two letters of the label", () => {
  assert.equal(letterTile("JSX"), "JS");
  assert.equal(letterTile("Heroicons"), "He");
  assert.equal(letterTile("Objective-C"), "Ob");
  assert.equal(letterTile("OpenAI"), "Op");
  assert.equal(letterTile("Playwright"), "Pl");
});

test("the languages note names the file-count disagreement", () => {
  const pairs = languageMismatches(
    [{ Name: "Python", Count: 500 }, { Name: "TypeScript", Count: 1165 }, { Name: "JSON", Count: 101 }],
    { Python: 22684, TypeScript: 3265, JSON: 101 },
  );
  const note = languagesNote(pairs);
  assert.match(note, /does not skip <span class="path">venv<\/span>/);
  assert.match(note, /22,684 Python files and 3,265 TypeScript files/);
  assert.match(note, /scc says 500 Python files and 1,165 TypeScript files/);
  assert.equal(languageMismatches([{ Name: "JSON", Count: 101 }], { JSON: 101 }).length, 0);
});

test("the cost figure is the Cost to develop value", () => {
  assert.equal(costRawFromReport(REPORT), "$12390642");
});

test("the page keeps the fifteen tabs, themes, logos, and tool sections", async () => {
  const html = await renderPage(input());
  assert.match(html, /<div class="crumb">yf-techstack<\/div>/);
  assert.match(html, /<title>monorepo<\/title>/);
  assert.match(html, /<h1 class="title">monorepo<\/h1>/);
  assert.match(html, /Scanned D:\\Build\\monorepo on 15 Dec 2026/);
  assert.match(html, /localStorage.getItem\('report-theme'\)/);
  for (const id of ["overview", "languages", "line-length", "hotspots", "coupling", "authors", "timeline", "cost", "files", "technologies", "packages", "services", "dependencies", "tests", "unused"]) {
    assert.match(html, new RegExp(`id="tab-${id}"`));
    assert.match(html, new RegExp(`id="panel-${id}"`));
  }
  assert.match(html, /This section is not available\./);
  assert.match(html, /\$12390642/);
  assert.match(html, /D:\/Build\/monorepo\/src/);
  assert.match(html, /data:image\/svg\+xml,/);
  assert.match(html, /<span class="tech-mono">JS<\/span>/);
  assert.match(html, /<span class="tech-mono">Ob<\/span>/);
  assert.match(html, /Left Pad/);
  assert.match(html, /packages\/brand|package.json/);
  assert.match(html, /<h3>docker <span class='count'>1<\/span><\/h3>[\s\S]*<h3>npm/);
  const dependencies = html.slice(html.indexOf('id="panel-dependencies"'), html.indexOf('id="panel-tests"'));
  assert.doesNotMatch(dependencies, /<img /);
  assert.match(html, /Pytest is not in this scan/);
  assert.match(html, /Knip was not configured|using the repo's knip.json/);
  assert.match(html, /Card \(line 1\), default \(line 9\)/);
  assert.match(html, /src\/unused.ts/);
  assert.doesNotMatch(html, /src="logos\//);
  assert.match(html, /22,684 Python files/);
});

test("a failed tool still leaves the other tabs in the page", async () => {
  const html = await renderPage(input({
    scc: { ok: false },
    stack: { ok: false },
    vitest: { ok: false },
    knip: { ok: true, configured: false },
  }));
  const overview = html.slice(html.indexOf('id="panel-overview"'), html.indexOf('id="panel-languages"'));
  assert.match(overview, /This scan failed\./);
  assert.match(html, /Knip was not configured\./);
  assert.match(html, /id="tab-unused"/);
});
