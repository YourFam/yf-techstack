import { createRequire } from "node:module";

const require = createRequire(import.meta.url);

export const PACKAGE_VERSION = require("../package.json").version;
export const SCC_VERSION = "4.1.0";
export const STACK_ANALYSER_VERSION = "1.27.6";
export const TEST_INVENTORY_VERSION = "0.16.0";
export const KNIP_VERSION = "5.74.0";

export const TOOL_LINE = `scc ${SCC_VERSION}, @specfy/stack-analyser ${STACK_ANALYSER_VERSION}, test-inventory ${TEST_INVENTORY_VERSION}, and Knip ${KNIP_VERSION}`;
