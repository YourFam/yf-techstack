import { createRequire } from "node:module";
import fs from "node:fs/promises";
import path from "node:path";
import { costRawFromReport } from "./scc-report.js";
import { ensureScc } from "./scc-bin.js";
import { spawnCapture } from "./spawn.js";

const require = createRequire(import.meta.url);

export async function runScan(options) {
  const log = options.log ?? (() => {});
  const spawn = options.spawn ?? spawnCapture;
  const result = {
    scc: { ok: false },
    stack: { ok: false },
    vitest: { ok: false },
    playwright: { ok: false },
    knip: { ok: false },
  };

  await step(options, log, "scc", async () => {
    const sccPath = await ensureScc(options);
    const jsonPath = path.join(options.outputDir, "scc.json");
    const htmlPath = path.join(options.outputDir, "scc-report.html");
    const title = path.basename(options.scanRoot) || options.scanRoot;
    const jsonRun = await spawn(sccPath, ["--format", "json", "-o", jsonPath, options.scanRoot], { cwd: options.scanRoot });
    const htmlRun = await spawn(sccPath, [`--report=${htmlPath}`, "--report-title", title, options.scanRoot], { cwd: options.scanRoot });
    if (jsonRun.code !== 0 || htmlRun.code !== 0) {
      throw new Error(firstLine(jsonRun.stderr) || firstLine(htmlRun.stderr) || "scc failed");
    }
    const languages = JSON.parse(await fs.readFile(jsonPath, "utf8"));
    const reportHtml = await fs.readFile(htmlPath, "utf8");
    if (!Array.isArray(languages) || !reportHtml.trim()) throw new Error("scc produced no report");
    result.scc = {
      ok: true,
      languages,
      reportHtml,
      costRaw: costRawFromReport(reportHtml),
    };
  });

  await step(options, log, "@specfy/stack-analyser", async () => {
    const flat = options.analyse ? await options.analyse(options.scanRoot) : await analyse(options.scanRoot);
    const payload = plain(flat);
    await fs.writeFile(path.join(options.outputDir, "stack-analyser.json"), `${JSON.stringify(payload, null, 2)}\n`);
    result.stack = {
      ok: true,
      techs: payload.techs ?? [],
      childs: payload.childs ?? [],
      dependencies: payload.dependencies ?? [],
      languages: payload.languages ?? {},
    };
  });

  await step(options, log, "test-inventory", async () => {
    const cli = options.testInventoryCli ?? packageBin("test-inventory");
    result.vitest = await inventory(spawn, cli, "vitest", path.join(options.outputDir, "vitest-inventory.json"), options.scanRoot);
    result.playwright = await inventory(spawn, cli, "playwright", path.join(options.outputDir, "playwright-inventory.json"), options.scanRoot);
    if (!result.vitest.ok || !result.playwright.ok) throw new Error("test-inventory did not produce JSON");
  });

  if (!(await exists(path.join(options.scanRoot, "knip.json")))) {
    log("knip: not configured\n");
    result.knip = { ok: true, configured: false };
    return result;
  }

  await step(options, log, "knip", async () => {
    const cli = options.knipCli ?? packageBin("knip");
    const run = await spawn(process.execPath, [cli, "--reporter", "json"], { cwd: options.scanRoot });
    const parsed = parseJsonOutput(run.stdout);
    if ((run.code !== 0 && run.code !== 1) || !parsed) {
      throw new Error(firstLine(run.stderr) || "knip failed");
    }
    const raw = parsed.raw.endsWith("\n") ? parsed.raw : `${parsed.raw}\n`;
    await fs.writeFile(path.join(options.outputDir, "knip-report.json"), raw);
    result.knip = {
      ok: true,
      configured: true,
      files: parsed.value.files ?? [],
      issues: parsed.value.issues ?? [],
    };
  });

  return result;
}

async function inventory(spawn, cli, framework, outputPath, scanRoot) {
  const run = await spawn(process.execPath, [cli, "--framework", framework, "--output", outputPath], { cwd: scanRoot });
  let parsed = await readJson(outputPath);
  if (!parsed) {
    const found = parseJsonOutput(run.stdout);
    if (found) {
      parsed = found.value;
      const raw = found.raw.endsWith("\n") ? found.raw : `${found.raw}\n`;
      await fs.writeFile(outputPath, raw);
    }
  }
  if (!parsed || typeof parsed.summary?.testCount !== "number") return { ok: false };
  return {
    ok: true,
    frameworkVersion: parsed.frameworkVersion,
    summary: parsed.summary,
    configs: parsed.configs ?? [],
    files: parsed.files ?? [],
    tests: parsed.tests ?? [],
  };
}

async function analyse(scanRoot) {
  const { analyser, FSProvider, flatten } = await import("@specfy/stack-analyser");
  await import("@specfy/stack-analyser/dist/autoload.js");
  const analysed = await analyser({ provider: new FSProvider({ path: scanRoot }) });
  return flatten(analysed, { merge: true }).toJson(scanRoot);
}

function plain(value) {
  if (value && typeof value.toJson === "function") return value.toJson();
  return value;
}

function packageBin(packageName) {
  const pkgPath = require.resolve(`${packageName}/package.json`);
  const pkg = require(pkgPath);
  const bin = typeof pkg.bin === "string" ? pkg.bin : pkg.bin[packageName];
  return path.join(path.dirname(pkgPath), bin);
}

async function readJson(file) {
  try {
    return JSON.parse(await fs.readFile(file, "utf8"));
  } catch {
    return null;
  }
}

function parseJsonOutput(stdout) {
  const text = String(stdout ?? "").trim();
  if (!text) return null;
  try {
    return { value: JSON.parse(text), raw: text };
  } catch {
    // Knip can print a warning before the JSON object.
  }
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  const raw = text.slice(start, end + 1);
  try {
    return { value: JSON.parse(raw), raw };
  } catch {
    return null;
  }
}

async function exists(file) {
  try {
    await fs.access(file);
    return true;
  } catch {
    return false;
  }
}

async function step(options, log, name, fn) {
  log(`${name}: started\n`);
  try {
    await fn();
    log(`${name}: finished\n`);
  } catch (error) {
    log(`${name}: failed\n`);
    const line = firstLine(error instanceof Error ? error.message : String(error));
    if (line && options.stderr) options.stderr.write(`${name}: ${line}\n`);
  }
}

function firstLine(value) {
  return String(value ?? "").split(/\r?\n/).map((line) => line.trim()).find(Boolean) ?? "";
}
