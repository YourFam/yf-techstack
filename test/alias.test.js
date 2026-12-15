import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const root = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
const alias = JSON.parse(readFileSync(new URL("../alias/package.json", import.meta.url), "utf8"));

test("the scoped package and the unscoped alias share one version", () => {
  assert.equal(root.name, "@yourfam/yf-techstack");
  assert.equal(alias.name, "yf-techstack");
  assert.equal(alias.bin["yf-techstack"], "bin/yf-techstack.js");
  assert.equal(alias.version, root.version);
  assert.equal(alias.dependencies["@yourfam/yf-techstack"], root.version);
});
