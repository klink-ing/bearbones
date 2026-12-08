import { describe, it, expect, beforeEach } from "vite-plus/test";
import { transform } from "../src/transform.ts";
import { populateUtilityMapFromTokens, resolveUtility } from "../src/utility-map.ts";

// Minimal token tree exercising the same shapes Panda emits — just enough
// to cover everything the transform tests use (p-4, bg-blue-500, gap, etc.).
// Production runs populate this from `config.theme.tokens` at config:resolved.
const MOCK_TOKENS = {
  spacing: {
    "0": { value: "0" },
    "4": { value: "1rem" },
    "8": { value: "2rem" },
  },
  colors: {
    blue: {
      "500": { value: "#3b82f6" },
      "800": { value: "#1e40af" },
    },
    white: { value: "#fff" },
  },
  fontSizes: {},
  fontWeights: {},
  radii: {},
  shadows: {},
  sizes: {
    "4": { value: "1rem" },
    full: { value: "100%" },
    prose: { value: "60ch" },
  },
  zIndex: {
    modal: { value: 1000 },
  },
  textStyles: {
    xs: { value: { fontSize: "xs" } },
    type: {
      body: {
        "200": { value: { fontSize: "var(--type-body-200-size)" } },
        "200-medium": { value: { fontSize: "var(--type-body-200-size)" } },
      },
    },
  },
};

beforeEach(() => {
  populateUtilityMapFromTokens(MOCK_TOKENS);
});

describe("transform", () => {
  it("lowers a single utility string in a css() call", () => {
    const result = transform({
      filePath: "/virtual/file.tsx",
      source: `
import { css } from "../styled-system/css";
export const x = css("p-4");
      `.trim(),
    });
    expect(result.content).toBeDefined();
    expect(result.content).toContain('css({"p":"4"})');
  });

  it("lowers multiple utility strings as separate args (preserving merge order)", () => {
    const result = transform({
      filePath: "/virtual/file.tsx",
      source: `
import { css } from "../styled-system/css";
export const x = css("p-4", "bg-blue-500");
      `.trim(),
    });
    expect(result.content).toContain('css({"p":"4"}, {"bg":"blue.500"})');
  });

  it("lowers utility strings inside a condition object value", () => {
    const result = transform({
      filePath: "/virtual/file.tsx",
      source: `
import { css } from "../styled-system/css";
export const x = css("p-4", { _hover: "bg-blue-500" });
      `.trim(),
    });
    expect(result.content).toContain('"_hover":{"bg":"blue.500"}');
  });

  it("lowers an array of utility strings under a condition (last wins)", () => {
    const result = transform({
      filePath: "/virtual/file.tsx",
      source: `
import { css } from "../styled-system/css";
export const x = css({ _hover: ["bg-blue-500", "text-white"] });
      `.trim(),
    });
    expect(result.content).toContain('"_hover":{"bg":"blue.500","color":"white"}');
  });

  it("lowers utility strings inside nested arrays (Panda 2 StyleList)", () => {
    const result = transform({
      filePath: "/virtual/file.tsx",
      source: `
import { css } from "../styled-system/css";
export const x = css(["p-4", ["bg-blue-500", ["text-white"]]]);
      `.trim(),
    });
    expect(result.content).toContain('"p":"4"');
    expect(result.content).toContain('"bg":"blue.500"');
    expect(result.content).toContain('"color":"white"');
  });

  it("passes through files with no styled-system imports unchanged", () => {
    const source = "export const x = 1;";
    const result = transform({
      filePath: "/virtual/plain.ts",
      source,
    });
    expect(result.content).toBeUndefined();
  });

  it("recognizes css imports from styled-system paths", () => {
    const result = transform({
      filePath: "/virtual/file.tsx",
      source: `
import { css } from "../../styled-system/css";
export const x = css("flex");
      `.trim(),
    });
    expect(result.content).toContain('css({"display":"flex"})');
  });

  it("leaves marker imports alone (handled by @klinking/panda-markers)", () => {
    // The shorthand transform must not throw or rewrite anything when the
    // file uses marker() — that's the markers plugin's domain.
    const source = `
import { marker } from "../styled-system/css";
export const cardMarker = marker("card");
    `.trim();
    const result = transform({
      filePath: "/virtual/markers.ts",
      source,
    });
    expect(result.content).toBeUndefined();
  });

  it("does not rewrite computed-key relational chains (markers' job)", () => {
    // The markers plugin handles these. With shorthand alone, the css()
    // call has a computed key that shorthand can't resolve, so it bails out
    // and leaves the source unchanged.
    const result = transform({
      filePath: "/virtual/file.tsx",
      source: `
import { css, marker } from "../styled-system/css";
const m = marker("g");
export const x = css({ [m("&:focus-within").is.siblingBefore]: "p-4" });
      `.trim(),
    });
    expect(result.content).toBeUndefined();
  });
});

describe("utility families", () => {
  function lower(utility: string): string | undefined {
    const result = transform({
      filePath: "/virtual/file.tsx",
      source: `import { css } from "../styled-system/css";\nexport const x = css(${JSON.stringify(utility)});`,
    });
    return result.content?.match(/css\((.*)\)/)?.[1];
  }

  it.each([
    // Sizing: sizes tokens plus the non-token values Panda's width/height accept.
    ["w-4", { w: "4" }],
    ["w-full", { w: "full" }],
    ["w-1/2", { w: "1/2" }],
    ["w-11/12", { w: "11/12" }],
    ["w-auto", { w: "auto" }],
    ["w-screen", { w: "screen" }],
    ["min-w-prose", { minW: "prose" }],
    ["max-w-full", { maxW: "full" }],
    ["h-dvh", { h: "dvh" }],
    ["min-h-screen", { minH: "screen" }],
    ["max-h-1/2", { maxH: "1/2" }],
    ["size-4", { boxSize: "4" }],
    // Position keywords.
    ["static", { position: "static" }],
    ["relative", { position: "relative" }],
    ["absolute", { position: "absolute" }],
    ["fixed", { position: "fixed" }],
    ["sticky", { position: "sticky" }],
    // Inset: spacing tokens, Tailwind-style negatives, `inset-auto`.
    ["inset-0", { inset: "0" }],
    ["inset-auto", { inset: "auto" }],
    ["inset-x-4", { insetX: "4" }],
    ["inset-y-8", { insetY: "8" }],
    ["top-4", { top: "4" }],
    ["right-0", { right: "0" }],
    ["bottom-8", { bottom: "8" }],
    ["left-4", { left: "4" }],
    ["-top-4", { top: "-4" }],
    ["-inset-x-8", { insetX: "-8" }],
    // Z-index: Tailwind's fixed scale plus zIndex tokens.
    ["z-10", { zIndex: "10" }],
    ["z-auto", { zIndex: "auto" }],
    ["z-modal", { zIndex: "modal" }],
    // Flex and layout keywords.
    ["flex-row", { flexDirection: "row" }],
    ["flex-col", { flexDirection: "column" }],
    ["flex-wrap", { flexWrap: "wrap" }],
    ["flex-nowrap", { flexWrap: "nowrap" }],
    ["grow", { flexGrow: 1 }],
    ["grow-0", { flexGrow: 0 }],
    ["shrink", { flexShrink: 1 }],
    ["shrink-0", { flexShrink: 0 }],
    ["self-center", { alignSelf: "center" }],
    ["self-stretch", { alignSelf: "stretch" }],
    ["overflow-hidden", { overflow: "hidden" }],
    ["overflow-x-auto", { overflowX: "auto" }],
    ["overflow-y-scroll", { overflowY: "scroll" }],
    // Type styles: only the `type.*` text style group, with the group left
    // out of the name.
    ["type-body-200", { textStyle: "type.body.200" }],
    ["type-body-200-medium", { textStyle: "type.body.200-medium" }],
  ])("lowers %s", (utility, expected) => {
    expect(lower(utility)).toBe(JSON.stringify(expected));
  });

  it.each(["-top-0", "top--4", "w-1/7", "h-1/12", "z-15", "-p-4", "type-xs", "type-body-900"])(
    "leaves unknown %s unlowered",
    (utility) => {
      expect(lower(utility) ?? JSON.stringify(utility)).toBe(JSON.stringify(utility));
    },
  );
});

describe("type-bold / type-italic", () => {
  it("exist only when the project has type.* text styles", () => {
    expect(resolveUtility("type-bold")).toMatchObject({
      fontWeight: "var(--type-bold-weight, bold)",
    });
    populateUtilityMapFromTokens({ ...MOCK_TOKENS, textStyles: {} });
    expect(resolveUtility("type-bold")).toBeUndefined();
    expect(resolveUtility("type-italic")).toBeUndefined();
  });
});
