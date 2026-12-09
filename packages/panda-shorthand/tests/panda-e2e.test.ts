/**
 * End-to-end check against Panda's real engine: lower utility strings in
 * `parser:before`, run `panda cssgen`, and assert on the emitted declarations.
 *
 * The transform tests check the object form a utility lowers to. This one
 * checks that Panda accepts that object form (fractions, `screen`, negative
 * spacing, raw z-index values) and emits the CSS a Tailwind user expects.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { beforeAll, describe, expect, it } from "vite-plus/test";

const PKG_DIR = fileURLToPath(new URL("..", import.meta.url));
const PANDA_BIN = join(PKG_DIR, "node_modules", ".bin", "panda");
const FIXTURE_DIR = join(PKG_DIR, "tests", ".panda-e2e");

const CONFIG = `
import { defineConfig } from "@pandacss/dev";
import { shorthandPlugin } from "../../src/index.ts";

export default defineConfig({
  presets: ["@pandacss/preset-base", "@pandacss/preset-panda"],
  plugins: [shorthandPlugin()],
  include: ["./src/**/*.ts"],
  outdir: "styled-system",
  preflight: false,
});
`;

/** utility string → a declaration Panda must emit for it. */
const CASES: Array<[string, string]> = [
  // Sizing
  ["w-1/2", "width: 50%"],
  ["w-screen", "width: 100vw"],
  ["w-full", "width: var(--sizes-full)"],
  ["w-prose", "width: var(--sizes-prose)"],
  ["h-dvh", "height: 100dvh"],
  ["min-h-screen", "min-height: 100vh"],
  ["max-w-md", "max-width: var(--sizes-md)"],
  ["size-8", "width: var(--sizes-8)"],
  // Position and inset
  ["relative", "position: relative"],
  ["sticky", "position: sticky"],
  ["inset-0", "inset: var(--spacing-0)"],
  ["inset-auto", "inset: auto"],
  ["inset-x-4", "inset-inline: var(--spacing-4)"],
  ["top-2", "top: var(--spacing-2)"],
  ["-left-4", "left: calc(var(--spacing-4) * -1)"],
  ["z-10", "z-index: 10"],
  // Flex and overflow
  ["flex-col", "flex-direction: column"],
  ["flex-wrap", "flex-wrap: wrap"],
  ["grow", "flex-grow: 1"],
  ["shrink-0", "flex-shrink: 0"],
  ["self-center", "align-self: center"],
  ["overflow-hidden", "overflow: hidden"],
  ["overflow-y-auto", "overflow-y: auto"],
];

let css: string;

beforeAll(() => {
  rmSync(FIXTURE_DIR, { recursive: true, force: true });
  mkdirSync(join(FIXTURE_DIR, "src"), { recursive: true });
  writeFileSync(join(FIXTURE_DIR, "panda.config.ts"), CONFIG);
  const source = [
    `import { css } from "../styled-system/css";`,
    ...CASES.map(([utility]) => `css(${JSON.stringify(utility)});`),
  ].join("\n");
  writeFileSync(join(FIXTURE_DIR, "src", "styles.ts"), source);
  const run = (...args: string[]) =>
    execFileSync(PANDA_BIN, args, { cwd: FIXTURE_DIR, encoding: "utf8", stdio: "pipe" });
  run("codegen");
  run("cssgen", "--outfile", "out.css");
  css = readFileSync(join(FIXTURE_DIR, "out.css"), "utf8").replace(/\s+/g, " ");
}, 60_000);

describe("utility families through Panda's engine", () => {
  it.each(CASES)("%s emits %s", (_utility, declaration) => {
    expect(css).toContain(`${declaration};`);
  });
});
