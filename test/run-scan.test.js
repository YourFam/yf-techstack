import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { sccAsset } from "../src/scc-bin.js";
import { runScan } from "../src/run-scan.js";

test("pinned scc archives have sha256 digests", () => {
  const asset = sccAsset("win32", "x64");
  assert.equal(asset.name, "scc_Windows_x86_64.zip");
  assert.equal(asset.sha256.length, 64);
  assert.match(asset.url, /\/v4\.1\.0\/scc_Windows_x86_64\.zip$/);
});

test("a run keeps each tool's JSON and treats knip exit 1 as a finished inventory", async () => {
  const scanRoot = await fs.mkdtemp(path.join(os.tmpdir(), "yf-scan-"));
  const outputDir = await fs.mkdtemp(path.join(os.tmpdir(), "yf-out-"));
  await fs.writeFile(path.join(scanRoot, "knip.json"), "{}\n");
  const lines = [];
  const result = await runScan({
    scanRoot,
    outputDir,
    sccPath: "scc",
    testInventoryCli: "test-inventory.js",
    knipCli: "knip.js",
    log: (line) => lines.push(line),
    analyse: async () => ({ techs: ["nodejs"], childs: [{ tech: null, name: "app" }], dependencies: [["npm", "vitest", "1.0.0"]], languages: {} }),
    spawn: async (_command, args) => {
      if (args[0] === "--format") {
        await fs.writeFile(path.join(outputDir, "scc.json"), JSON.stringify([{ Name: "JavaScript", Code: 3, Count: 1 }]));
        return { code: 0, stdout: "", stderr: "" };
      }
      if (String(args[0]).startsWith("--report=")) {
        const html = `<section><h2>Cost estimate</h2><div class="label">Cost to develop</div><div class="value">$10</div></section>`;
        await fs.writeFile(path.join(outputDir, "scc-report.html"), html);
        return { code: 0, stdout: "", stderr: "" };
      }
      if (args.includes("--framework")) {
        const framework = args[args.indexOf("--framework") + 1];
        const output = args[args.indexOf("--output") + 1];
        await fs.writeFile(output, JSON.stringify({
          frameworkVersion: "1.0.0",
          summary: { testCount: framework === "vitest" ? 4 : 0 },
          configs: [],
          files: [],
          tests: [],
        }));
        return { code: 0, stdout: "", stderr: "" };
      }
      return {
        code: 1,
        stdout: `${JSON.stringify({ files: ["a.js"], issues: [{ exports: [{ name: "go" }] }] })}\n`,
        stderr: "",
      };
    },
  });

  assert.equal(result.scc.ok, true);
  assert.equal(result.scc.costRaw, "$10");
  assert.equal(result.stack.techs[0], "nodejs");
  assert.equal(result.vitest.summary.testCount, 4);
  assert.equal(result.playwright.summary.testCount, 0);
  assert.equal(result.knip.ok, true);
  assert.equal(result.knip.files[0], "a.js");
  assert.match(lines.join(""), /scc: started\nscc: finished\n/);
  assert.match(lines.join(""), /knip: started\nknip: finished\n/);
  const stored = JSON.parse(await fs.readFile(path.join(outputDir, "knip-report.json"), "utf8"));
  assert.equal(stored.files[0], "a.js");
  const analyser = JSON.parse(await fs.readFile(path.join(outputDir, "stack-analyser.json"), "utf8"));
  assert.equal(analyser.techs[0], "nodejs");
});

test("a missing knip.json is not a failed scan", async () => {
  const scanRoot = await fs.mkdtemp(path.join(os.tmpdir(), "yf-scan-"));
  const outputDir = await fs.mkdtemp(path.join(os.tmpdir(), "yf-out-"));
  const lines = [];
  const result = await runScan({
    scanRoot,
    outputDir,
    sccPath: "scc",
    testInventoryCli: "test-inventory.js",
    log: (line) => lines.push(line),
    analyse: async () => { throw new Error("analyser broke"); },
    spawn: async () => ({ code: 1, stdout: "", stderr: "no json" }),
  });
  assert.equal(result.scc.ok, false);
  assert.equal(result.stack.ok, false);
  assert.equal(result.vitest.ok, false);
  assert.equal(result.knip.configured, false);
  assert.match(lines.join(""), /scc: failed\n/);
  assert.match(lines.join(""), /@specfy\/stack-analyser: failed\n/);
  assert.match(lines.join(""), /test-inventory: failed\n/);
  assert.match(lines.join(""), /knip: not configured\n/);
  assert.equal(await fs.access(path.join(outputDir, "knip-report.json")).then(() => true, () => false), false);
});
