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
import { shorthandPlugin, typographyPreset } from "../../src/index.ts";

export default defineConfig({
  presets: ["@pandacss/preset-base", "@pandacss/preset-panda", typographyPreset()],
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

const TYPE_UTILITIES = [
  "type-body-200",
  "type-title-400-heavy",
  "type-code-100",
  "type-bold",
  "text-lg",
];

let css: string;

beforeAll(() => {
  rmSync(FIXTURE_DIR, { recursive: true, force: true });
  mkdirSync(join(FIXTURE_DIR, "src"), { recursive: true });
  writeFileSync(join(FIXTURE_DIR, "panda.config.ts"), CONFIG);
  const source = [
    `import { css } from "../styled-system/css";`,
    ...[...CASES.map(([utility]) => utility), ...TYPE_UTILITIES].map(
      (utility) => `css(${JSON.stringify(utility)});`,
    ),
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

/** The declarations of the first rule whose selector matches exactly. */
function rule(selector: string): string | undefined {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return css.match(new RegExp(`(?:^|[{}]) ?${escaped} \\{([^}]*)\\}`))?.[1];
}

describe("typography preset through Panda's engine", () => {
  it("defines each use's settings as :root custom properties, resolving token references", () => {
    expect(css).toContain("--type-body-200-size: var(--font-sizes-sm);");
    expect(css).toContain("--type-body-font: var(--fonts-sans);");
    expect(css).toContain("--type-code-100-size: calc(var(--font-sizes-xs) * 0.9);");
  });

  it("emits one composition class per type style, setting every text property", () => {
    const body = rule(".textStyle_type\\.body\\.200");
    expect(body).toBeDefined();
    for (const declaration of [
      "font-family: var(--type-body-font)",
      "font-size: var(--type-body-200-size)",
      "line-height: var(--type-body-200-lh)",
      "letter-spacing: var(--type-body-200-ls)",
      "font-weight: var(--type-body-weight)",
      "font-variation-settings: var(--type-body-var)",
      "font-style: normal",
      "text-transform: none",
      // body's <b> is the quieter medium weight
      "--type-bold-weight: var(--type-body-weight-medium)",
    ]) {
      expect(body).toContain(`${declaration};`);
    }
    const heavy = rule(".textStyle_type\\.title\\.400-heavy");
    expect(heavy).toContain("font-weight: var(--type-title-weight-bold);");
    expect(heavy).toContain("font-family: var(--type-title-font-bold, var(--type-title-font));");
  });

  it("puts type styles in a layer that atomic utilities override", () => {
    const compositions = css.indexOf("@layer compositions");
    expect(compositions).toBeGreaterThan(-1);
    expect(css.indexOf(".textStyle_type\\.body\\.200")).toBeGreaterThan(compositions);
    // `text-lg` is an unlayered rule in `utilities`, which beats the nested
    // `compositions` layer regardless of source order.
    expect(css.slice(0, compositions)).toMatch(/@layer utilities \{.*\.fs_lg \{/);
  });

  it("styles <b> and <i> from the nearest type-* ancestor's settings", () => {
    expect(rule("b, strong")).toContain("font-weight: var(--type-bold-weight, bold);");
    expect(rule("i, em")).toContain("font-style: var(--type-italic-style, italic);");
  });

  it("applies body-300 to html", () => {
    expect(rule("html")).toContain("font-size: var(--type-body-300-size);");
  });

  it("emits type-bold as atomic utilities that fall back to the element's own type style", () => {
    expect(css).toContain("font-family: var(--type-bold-family, var(--type-font, inherit));");
  });
});
