/**
 * End-to-end check against Panda's real engine: lower marker chains in
 * `parser:before`, run `panda cssgen`, and assert on the emitted selectors.
 *
 * The other tests check the selector strings markers *produce*. This one
 * checks what Panda *does* with them, which Panda 2 changed (comma-list
 * scoping, `:is()` wrapping, `:has()` rule ordering).
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import Specificity from "@bramus/specificity";
import { beforeAll, describe, expect, it } from "vite-plus/test";

const PKG_DIR = fileURLToPath(new URL("..", import.meta.url));
const PANDA_BIN = join(PKG_DIR, "node_modules", ".bin", "panda");
const FIXTURE_DIR = join(PKG_DIR, "tests", ".panda-e2e");

const CONFIG = `
import { defineConfig } from "@pandacss/dev";
import { markersPlugin, markersPreset } from "../../src/index.ts";

export default defineConfig({
  presets: ["@pandacss/preset-base"],
  conditions: markersPreset().conditions,
  plugins: [markersPlugin()],
  include: ["./src/**/*.ts"],
  outdir: "styled-system",
  preflight: false,
});
`;

// One color per case so each rule can be found by its declaration.
const SOURCE = `
import { css, marker } from "../styled-system/css";

const card = marker("card");

css({ [card._hover.is.ancestor]: { color: "red" } });
css({ [card._hover.is.descendant]: { color: "orange" } });
css({ [card("&:focus").is.siblingBefore]: { color: "yellow" } });
css({ [card("&:focus").is.siblingAfter]: { color: "green" } });
css({ [card("&:focus").is.siblingAny]: { color: "blue" } });
css({ [card(".foo:has(&) ~ &").is.ancestor]: { color: "purple" } });
css({ [card("[data-state=open] &").is.descendant]: { color: "pink" } });
`;

/** color -> selector, with the styled element's class and marker hash normalized. */
let rules: Map<string, string>;

function normalize(selector: string): string {
  return selector
    .replace(/\.\\\[(?:\\.|[^\\\s{,])*?\\\]\\:c_\w+/g, ".X")
    .replace(/bearbones-marker-card_[0-9a-f]+/g, "M")
    .replace(/\s+/g, " ")
    .trim();
}

beforeAll(() => {
  rmSync(FIXTURE_DIR, { recursive: true, force: true });
  mkdirSync(join(FIXTURE_DIR, "src"), { recursive: true });
  writeFileSync(join(FIXTURE_DIR, "panda.config.ts"), CONFIG);
  writeFileSync(join(FIXTURE_DIR, "src", "styles.ts"), SOURCE);
  const run = (...args: string[]) =>
    execFileSync(PANDA_BIN, args, { cwd: FIXTURE_DIR, encoding: "utf8", stdio: "pipe" });
  run("codegen");
  run("cssgen", "--outfile", "out.css");

  const css = readFileSync(join(FIXTURE_DIR, "out.css"), "utf8");
  rules = new Map();
  for (const match of css.matchAll(/([^{}]+)\{\s*color:\s*(\w+);?\s*\}/g)) {
    rules.set(match[2]!, normalize(match[1]!));
  }
}, 60_000);

describe("marker selectors through Panda's engine", () => {
  it.each([
    ["red", "ancestor", ":where(.M:is(:hover, [data-hover])) .X"],
    ["orange", "descendant", ".X:where(:has(.M:is(:hover, [data-hover])))"],
    ["yellow", "siblingBefore", ":where(.M:focus) ~ .X"],
    ["green", "siblingAfter", ".X:where(:has(~ .M:focus))"],
    ["blue", "siblingAny", ".X:where(:has(~ .M:focus)), :where(.M:focus) ~ .X"],
    ["purple", "multi-& condition", ":where(.foo:has(.M) ~ .M) .X"],
    ["pink", "parent-nesting condition", ".X:where(:has([data-state=open] .M))"],
  ])("%s: %s", (color, _relation, expected) => {
    expect(rules.get(color)).toBe(expected);
  });

  it("keeps every emitted selector at the styled element's own specificity (0,1,0)", () => {
    expect(rules.size).toBe(7);
    for (const [color, selector] of rules) {
      for (const s of Specificity.calculate(selector)) {
        expect([color, s.toArray()]).toEqual([color, [0, 1, 0]]);
      }
    }
  });
});
