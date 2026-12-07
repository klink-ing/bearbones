import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it, expect } from "vite-plus/test";
import { applyCssDtsPatches, patchPandaArtifacts, type PandaArtifact } from "@klinking/panda-utils";
import { buildCssDtsPatches, shorthandPatchContributor } from "../src/codegen-patch.ts";
import { loadTemplate } from "../src/codegen-templates.ts";

// Fixture is named `.d.ts.txt` (not `.d.ts`) so oxfmt and tsc skip it.
// We need Panda's *exact* emitted bytes — including its single-quote import
// style and missing trailing semicolons — to assert that our AST-based
// splice locator handles the real shape Panda emits.
const FIXTURE_PATH = join(__dirname, "fixtures", "panda-css.d.ts.txt");
const FIXTURE_SOURCE = readFileSync(FIXTURE_PATH, "utf8");

const SAMPLE_UTILITIES = ["p-4", "bg-blue-500", "flex"] as const;

const PKG_DIR = join(fileURLToPath(new URL(".", import.meta.url)), "..");
const VP_BIN = join(PKG_DIR, "..", "..", "node_modules", ".bin", "vp");

function format(source: string, filename = "css.d.ts"): string {
  return execFileSync(VP_BIN, ["fmt", `--stdin-filepath=${filename}`], {
    input: source,
    cwd: PKG_DIR,
    encoding: "utf8",
  });
}

function patchDts(source: string, utils: readonly string[]): string {
  return applyCssDtsPatches(source, buildCssDtsPatches(source, utils));
}

describe("buildCssDtsPatches", () => {
  it("injects BearbonesUtilityName / BearbonesNested / BearbonesSystemStyleObject", () => {
    const patched = format(patchDts(FIXTURE_SOURCE, SAMPLE_UTILITIES));
    expect(patched).toContain("export type BearbonesUtilityName =");
    expect(patched).toContain("export type BearbonesNested<P>");
    expect(patched).toContain("export type BearbonesSystemStyleObject");
  });

  it("rewrites the Styles type alias to point at BearbonesSystemStyleObject", () => {
    const patched = format(patchDts(FIXTURE_SOURCE, SAMPLE_UTILITIES));
    expect(patched).toContain(
      "type Styles = BearbonesSystemStyleObject | undefined | null | false",
    );
    expect(patched).not.toContain("type Styles = SystemStyleObject | undefined | null | false");
  });

  it("includes every utility name passed in as a quoted union member", () => {
    const patched = format(patchDts(FIXTURE_SOURCE, SAMPLE_UTILITIES));
    for (const name of SAMPLE_UTILITIES) {
      expect(patched).toContain(`"${name}"`);
    }
  });

  it("emits `never` when no utilities are passed", () => {
    const patched = format(patchDts(FIXTURE_SOURCE, []));
    expect(patched).toContain("export type BearbonesUtilityName = never;");
  });

  it("imports the Panda helper types it references", () => {
    const patched = format(patchDts(FIXTURE_SOURCE, SAMPLE_UTILITIES));
    expect(patched).toContain(
      'import type { Condition, CssVarProperties, Selector, SystemProperties } from "../types/system";',
    );
  });

  it("preserves the rest of Panda's emitted file (CssFunction, css const)", () => {
    const patched = format(patchDts(FIXTURE_SOURCE, SAMPLE_UTILITIES));
    expect(patched).toContain("interface CssFunction");
    expect(patched).toContain("export declare const css: CssFunction;");
  });

  it("does NOT inject any marker types (those belong to @klinking/panda-markers)", () => {
    const patched = format(patchDts(FIXTURE_SOURCE, SAMPLE_UTILITIES));
    expect(patched).not.toContain("BearbonesMarker");
    expect(patched).not.toContain("export declare function marker");
  });

  it("throws a self-diagnosing error when the Styles type alias is missing", () => {
    const broken = FIXTURE_SOURCE.replace(/type Styles = .*?\n/s, "// no Styles alias here\n");
    expect(() => buildCssDtsPatches(broken, SAMPLE_UTILITIES)).toThrow(
      /`Styles` type alias not found/,
    );
  });

  it("locates anchors despite benign whitespace drift in Panda's emit", () => {
    const drifted = FIXTURE_SOURCE.replace(
      "type Styles = SystemStyleObject | undefined | null | false",
      "\n\ntype  Styles  =  SystemStyleObject  |  undefined  |  null  |  false\n",
    );
    expect(() => patchDts(drifted, SAMPLE_UTILITIES)).not.toThrow();
    const patched = format(patchDts(drifted, SAMPLE_UTILITIES));
    expect(patched).toContain("type Styles = BearbonesSystemStyleObject");
  });

  it("matches snapshot for a representative utility list", () => {
    const patched = format(patchDts(FIXTURE_SOURCE, SAMPLE_UTILITIES));
    expect(patched).toMatchSnapshot();
  });
});

describe("patchPandaArtifacts (shorthand contributor)", () => {
  it("patches the css.d.ts file inside the css artifact", () => {
    const artifacts: PandaArtifact[] = [
      {
        id: "css",
        files: [
          { path: "css/css.d.ts", code: FIXTURE_SOURCE, dependencies: [] },
          {
            path: "css/css.js",
            code: "/* runtime */\nexport const css = ...;\n",
            dependencies: [],
          },
        ],
      },
    ];
    const out = patchPandaArtifacts(artifacts, shorthandPatchContributor);
    const cssDts = out[0]?.files.find((f) => f.path === "css/css.d.ts");
    expect(cssDts?.code).toContain("BearbonesSystemStyleObject");
    // Shorthand does NOT touch the runtime artifact — only types.
    const cssJs = out[0]?.files.find((f) => f.path === "css/css.js");
    expect(cssJs?.code).toBe("/* runtime */\nexport const css = ...;\n");
  });

  it("leaves unrelated artifacts unchanged", () => {
    const artifacts: PandaArtifact[] = [
      {
        id: "cva",
        files: [{ path: "css/cva.d.ts", code: "// cva content", dependencies: [] }],
      },
    ];
    const out = patchPandaArtifacts(artifacts, shorthandPatchContributor);
    expect(out[0]).toEqual(artifacts[0]);
  });
});

describe("loadTemplate", () => {
  it("returns the css-d-ts-injected template with the utility-names sentinel", () => {
    const source = loadTemplate("css-d-ts-injected");
    expect(source).toContain("// ---bearbones-template-emit-below---");
    expect(source).toContain('"__BEARBONES_UTILITY_NAMES__"');
  });
});
