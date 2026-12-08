import { describe, expect, it } from "vite-plus/test";
import { buildTypeTextStyles, DEFAULT_TYPE_USES, typographyPreset } from "../src/typography.ts";

describe("buildTypeTextStyles", () => {
  const styles = buildTypeTextStyles(DEFAULT_TYPE_USES);

  it("generates a style per size and declared weight", () => {
    expect(Object.keys(styles.body!).sort()).toEqual([
      "100",
      "100-heavy",
      "100-medium",
      "200",
      "200-heavy",
      "200-medium",
      "300",
      "300-heavy",
      "300-medium",
      "400",
      "400-heavy",
      "400-medium",
    ]);
    // title declares no medium weight
    expect(Object.keys(styles.title!)).not.toContain("100-medium");
    expect(Object.keys(styles.title!)).toContain("100-heavy");
  });

  it("points <b> at the use's chosen weight", () => {
    expect(styles.body!["200"]!.value["--type-bold-weight"]).toBe("var(--type-body-weight-medium)");
    expect(styles.title!["200"]!.value["--type-bold-weight"]).toBe("var(--type-title-weight-bold)");
  });

  it("applies the use's text transform", () => {
    expect(styles.label!["100"]!.value.textTransform).toBe("uppercase");
    expect(styles.body!["100"]!.value.textTransform).toBe("none");
  });
});

describe("typographyPreset", () => {
  it("defines only the emphasis settings a use declares", () => {
    const preset = typographyPreset({
      uses: {
        prose: {
          font: "Serif",
          italicFont: "Serif Italic",
          weight: 400,
          sizes: { 100: { size: "1rem", lineHeight: 1.5 } },
        },
      },
      root: "prose-100",
    });
    const globalCss = preset.globalCss as Record<string, Record<string, string>>;
    const root = globalCss[":root"]!;
    expect(root["--type-prose-italic-font"]).toBe("Serif Italic");
    expect(root).not.toHaveProperty("--type-prose-italic-style");
    expect(root["--type-prose-100-ls"]).toBe("0");
    expect(globalCss.html).toEqual({ textStyle: "type.prose.100" });
  });

  it("rejects a root style that isn't generated", () => {
    expect(() => typographyPreset({ root: "body-900" })).toThrow(/root "body-900"/);
  });

  it("leaves html alone with root: false", () => {
    expect(typographyPreset({ root: false }).globalCss).not.toHaveProperty("html");
  });
});
