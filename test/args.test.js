import assert from "node:assert/strict";
import test from "node:test";
import { parseArgs } from "../src/args.js";

test("parses the documented flags", () => {
  const args = parseArgs(["--path", "D:\\Build\\monorepo", "--no-overwrite", "--summary", "-y"]);
  assert.equal(args.error, undefined);
  assert.equal(args.path, "D:\\Build\\monorepo");
  assert.equal(args.noOverwrite, true);
  assert.equal(args.summary, true);
  assert.equal(args.yes, true);
});

test("accepts --version and -V", () => {
  assert.equal(parseArgs(["--version"]).version, true);
  assert.equal(parseArgs(["-V"]).version, true);
  assert.equal(parseArgs(["--version"]).error, undefined);
});

test("accepts --path= and --yes", () => {
  const args = parseArgs(["--path=D:\\Build\\monorepo", "--yes"]);
  assert.equal(args.path, "D:\\Build\\monorepo");
  assert.equal(args.yes, true);
});

test("rejects a missing path value, a repeated path, and an unknown flag", () => {
  assert.match(parseArgs(["--path"]).error, /needs a directory/);
  assert.match(parseArgs(["--path", "--summary"]).error, /needs a directory/);
  assert.match(parseArgs(["--path", "a", "--path", "b"]).error, /more than once/);
  assert.match(parseArgs(["--quiet"]).error, /Unknown argument/);
});
