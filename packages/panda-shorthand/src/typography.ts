/**
 * The `type-<use>-<size>[-<weight>]` typography system.
 *
 * One utility string names the role of a piece of text and sets every text
 * property at once — family, size, line-height, letter-spacing, weight,
 * variation settings, style and transform — so a call site doesn't assemble
 * a look from `text-*`, `font-*`, `leading-*` and `tracking-*`, and no text
 * property leaks in from an ancestor.
 *
 * `typographyPreset()` turns a table of uses into three things Panda
 * already understands:
 *
 *   - `:root` custom properties (`--type-body-font`, `--type-body-200-size`,
 *     …) in `globalCss`. Every value lives in one of these, so a use can be
 *     retuned in one place and an ancestor can override one for a subtree.
 *   - A text style per use × size × weight under the `type` group
 *     (`type.body.200`, `type.body.200-medium`). The shorthand plugin derives
 *     the `type-*` utility strings from these, so a project can also add
 *     its own `type.*` text styles by hand.
 *   - `<b>`/`<strong>` and `<i>`/`<em>` rules in `globalCss` that read the
 *     nearest `type-*` ancestor's emphasis settings through inherited
 *     custom properties.
 *
 * Panda emits text styles into a `compositions` layer nested inside
 * `utilities`, so an atomic utility on the same element (`text-lg`,
 * `type-bold`) wins over the text style.
 *
 * Line-heights are unitless and letter-spacing is in `em`, so a size
 * override on top of a `type-*` class scales leading and tracking with it.
 *
 * Emphasis: each text style sets `--type-bold-*` and `--type-italic-*` from
 * its use's optional emphasis settings. A setting a use doesn't declare
 * leaves the property guaranteed-invalid, so the `<b>`/`<i>` rules fall back
 * to what the browser does unaided: bold for `<b>`, italic for `<i>`,
 * `inherit` for everything else. `inherit`, not `bolder` (relative, and it
 * resolves down off a parent lighter than 400) and not `initial` (which on
 * font-weight means normal).
 */

import {
  definePreset,
  type GlobalStyleObject,
  type TextStyles as PandaTextStyles,
} from "@pandacss/dev";

/** One size step of a use. Values may use Panda token references (`{fontSizes.sm}`). */
export interface TypeSize {
  size: string;
  /** Unitless, so a font-size override scales the leading with it. */
  lineHeight: string | number;
  /** In `em`, so a font-size override scales the tracking with it. Default `0`. */
  letterSpacing?: string;
}

/** A role text can play: body copy, a heading, a label… */
export interface TypeUse {
  /** `font-family`. Token references allowed (`{fonts.sans}`). */
  font: string;
  /** Family for `-heavy` and `<b>`, for faces that ship bold as a separate cut. */
  fontBold?: string;
  /** `font-variation-settings`. Default `normal`. */
  variation?: string;
  /** The unnamed (regular) weight. */
  weight: string | number;
  /** Enables the `-medium` variant. */
  medium?: string | number;
  /** Enables the `-heavy` variant. */
  heavy?: string | number;
  /**
   * Which weight `<b>` and `type-bold` use inside this use. Default `heavy`.
   * Body text often wants the quieter `medium`.
   */
  bold?: "medium" | "heavy";
  /** `font-variation-settings` for `<b>`. */
  boldVariation?: string;
  /** Family, style, weight and variation for `<i>`, e.g. a separate italic face. */
  italicFont?: string;
  italicStyle?: string;
  italicWeight?: string | number;
  italicVariation?: string;
  /** `text-transform`. Default `none`. */
  transform?: string;
  /** Size steps, keyed by name. Convention: `100` is the smallest size the use comes in. */
  sizes: Record<string, TypeSize>;
}

export interface TypographyOptions {
  /** The uses to generate. Default `DEFAULT_TYPE_USES`. */
  uses?: Record<string, TypeUse>;
  /**
   * Text style applied to `html`, as `<use>-<size>[-<weight>]`, so text
   * outside any `type-*` class still renders as the system says. `false`
   * leaves `html` alone. Default `body-300`.
   */
  root?: string | false;
}

/** Tailwind's line-height for each Panda font size, as a unitless ratio. */
const LEADING = {
  xs: "calc(1 / 0.75)",
  sm: "calc(1.25 / 0.875)",
  md: 1.5,
  lg: "calc(1.75 / 1.125)",
} as const;

/** Monospace runs visually large; code is set at 90% with the same line box. */
const CODE_SCALE = 0.9;

function codeSize(size: keyof typeof LEADING): TypeSize {
  return {
    size: `calc({fontSizes.${size}} * ${CODE_SCALE})`,
    lineHeight: `calc(${LEADING[size]} / ${CODE_SCALE})`,
  };
}

/**
 * The default uses, ported from the typography system this one is modeled
 * on. `display` stands in for a brand face: override its `font` (and
 * `fontBold`, if the face ships a separate heavy cut) per project.
 */
export const DEFAULT_TYPE_USES: Record<string, TypeUse> = {
  // Interface text: one or two lines inside a component.
  body: {
    font: "{fonts.sans}",
    weight: 400,
    medium: 500,
    heavy: 600,
    bold: "medium",
    sizes: {
      100: { size: "{fontSizes.xs}", lineHeight: LEADING.xs },
      200: { size: "{fontSizes.sm}", lineHeight: LEADING.sm },
      300: { size: "{fontSizes.md}", lineHeight: LEADING.md },
      400: { size: "{fontSizes.lg}", lineHeight: LEADING.lg },
    },
  },
  // Secondary and meta text: timestamps, helper text, counts.
  caption: {
    font: "{fonts.sans}",
    weight: 400,
    medium: 500,
    heavy: 600,
    bold: "medium",
    sizes: {
      100: { size: "{fontSizes.xs}", lineHeight: LEADING.xs },
    },
  },
  // Continuous reading text, on looser leading than body.
  paragraph: {
    font: "{fonts.sans}",
    weight: 400,
    heavy: 600,
    sizes: {
      200: { size: "{fontSizes.sm}", lineHeight: 1.625 },
      300: { size: "{fontSizes.md}", lineHeight: 1.75 },
    },
  },
  // Headings: tight leading, tracking that tightens as the size grows.
  title: {
    font: "{fonts.sans}",
    weight: 600,
    heavy: 700,
    sizes: {
      100: { size: "{fontSizes.md}", lineHeight: 1.25, letterSpacing: "-0.01em" },
      200: { size: "{fontSizes.lg}", lineHeight: 1.25, letterSpacing: "-0.01em" },
      300: { size: "{fontSizes.xl}", lineHeight: 1.25, letterSpacing: "-0.01em" },
      400: { size: "{fontSizes.2xl}", lineHeight: 1.2, letterSpacing: "-0.02em" },
      500: { size: "{fontSizes.3xl}", lineHeight: 1.2, letterSpacing: "-0.02em" },
      600: { size: "{fontSizes.4xl}", lineHeight: 1.1, letterSpacing: "-0.025em" },
    },
  },
  // Uppercase, tracked section labels and eyebrows.
  label: {
    font: "{fonts.sans}",
    weight: 600,
    heavy: 700,
    transform: "uppercase",
    sizes: {
      100: { size: "{fontSizes.xs}", lineHeight: LEADING.xs, letterSpacing: "0.05em" },
      200: { size: "{fontSizes.sm}", lineHeight: LEADING.sm, letterSpacing: "0.05em" },
    },
  },
  // Monospace, for anything a machine produced or will consume.
  code: {
    font: "{fonts.mono}",
    weight: 400,
    heavy: 600,
    sizes: {
      100: codeSize("xs"),
      200: codeSize("sm"),
      300: codeSize("md"),
    },
  },
  // The brand face: wordmarks and the rare hero figure.
  display: {
    font: "{fonts.sans}",
    weight: 800,
    heavy: 900,
    sizes: {
      100: { size: "1.2rem", lineHeight: 1, letterSpacing: "-0.01em" },
      200: { size: "1.35rem", lineHeight: 1, letterSpacing: "-0.01em" },
      300: { size: "{fontSizes.2xl}", lineHeight: 1, letterSpacing: "-0.01em" },
    },
  },
};

type Weight = "regular" | "medium" | "heavy";

/** Custom property holding a use's weight: `--type-body-weight[-medium|-bold]`. */
function weightVar(use: string, weight: Weight): string {
  const suffix = weight === "regular" ? "" : weight === "medium" ? "-medium" : "-bold";
  return `var(--type-${use}-weight${suffix})`;
}

/** The `:root` custom properties for one use. */
function rootVars(name: string, use: TypeUse): Record<string, string> {
  const p = `--type-${name}`;
  const vars: Record<string, string> = {
    [`${p}-font`]: use.font,
    [`${p}-var`]: use.variation ?? "normal",
    [`${p}-weight`]: String(use.weight),
  };
  if (use.medium !== undefined) vars[`${p}-weight-medium`] = String(use.medium);
  if (use.heavy !== undefined) vars[`${p}-weight-bold`] = String(use.heavy);
  const optional: Array<[string, string | number | undefined]> = [
    ["font-bold", use.fontBold],
    ["bold-var", use.boldVariation],
    ["italic-font", use.italicFont],
    ["italic-style", use.italicStyle],
    ["italic-weight", use.italicWeight],
    ["italic-var", use.italicVariation],
  ];
  for (const [key, value] of optional) {
    if (value !== undefined) vars[`${p}-${key}`] = String(value);
  }
  for (const [size, step] of Object.entries(use.sizes)) {
    vars[`${p}-${size}-size`] = step.size;
    vars[`${p}-${size}-lh`] = String(step.lineHeight);
    vars[`${p}-${size}-ls`] = step.letterSpacing ?? "0";
  }
  return vars;
}

/** The declarations of one `type.<use>.<size>[-<weight>]` text style. */
function textStyle(
  name: string,
  use: TypeUse,
  size: string,
  weight: Weight,
): Record<string, string> {
  const p = `--type-${name}`;
  const boldWeight = (use.bold ?? "heavy") === "medium" ? "medium" : "heavy";
  // Heavy swaps to the bold cut where the use declares one.
  const family = weight === "heavy" ? `var(${p}-font-bold, var(${p}-font))` : `var(${p}-font)`;
  return {
    "--type-bold-family": `var(${p}-font-bold)`,
    "--type-bold-var": `var(${p}-bold-var)`,
    "--type-bold-weight": weightVar(name, boldWeight),
    "--type-italic-family": `var(${p}-italic-font)`,
    "--type-italic-style": `var(${p}-italic-style)`,
    "--type-italic-var": `var(${p}-italic-var)`,
    "--type-italic-weight": `var(${p}-italic-weight)`,
    // The element's own resolved values, for `type-bold`/`type-italic` on
    // the same element to fall back to instead of the parent's.
    "--type-font": family,
    "--type-var": `var(${p}-var)`,
    "--type-weight": weightVar(name, weight),
    fontFamily: family,
    fontSize: `var(${p}-${size}-size)`,
    lineHeight: `var(${p}-${size}-lh)`,
    letterSpacing: `var(${p}-${size}-ls)`,
    fontWeight: weightVar(name, weight),
    fontVariationSettings: `var(${p}-var)`,
    fontStyle: "normal",
    textTransform: use.transform ?? "none",
  };
}

type TypeTextStyles = Record<string, Record<string, { value: Record<string, string> }>>;

/** Every text style for a set of uses, keyed `type.<use>.<size>[-<weight>]`. */
export function buildTypeTextStyles(uses: Record<string, TypeUse>): TypeTextStyles {
  const styles: TypeTextStyles = {};
  for (const [name, use] of Object.entries(uses)) {
    const group: TypeTextStyles[string] = {};
    const weights: Weight[] = ["regular"];
    if (use.medium !== undefined) weights.push("medium");
    if (use.heavy !== undefined) weights.push("heavy");
    for (const size of Object.keys(use.sizes)) {
      for (const weight of weights) {
        const key = weight === "regular" ? size : `${size}-${weight}`;
        group[key] = { value: textStyle(name, use, size, weight) };
      }
    }
    styles[name] = group;
  }
  return styles;
}

/** `<b>`/`<i>` as the nearest `type-*` ancestor defines them. */
const EMPHASIS_CSS = {
  "b, strong": {
    fontFamily: "var(--type-bold-family, inherit)",
    fontVariationSettings: "var(--type-bold-var, inherit)",
    fontWeight: "var(--type-bold-weight, bold)",
  },
  "i, em": {
    fontFamily: "var(--type-italic-family, inherit)",
    fontStyle: "var(--type-italic-style, italic)",
    fontVariationSettings: "var(--type-italic-var, inherit)",
    fontWeight: "var(--type-italic-weight, inherit)",
  },
};

/**
 * `type-bold` and `type-italic`: `<b>` and `<i>` as utilities, for an element
 * that can't change its tag (a link, a truncating span). They fall back
 * through `--type-font`/`--type-var`/`--type-weight`, so on the same element
 * as a `type-*` class they keep its family and weight rather than the
 * parent's. Atomic, so they beat the text style on the same element.
 */
export const TYPE_EMPHASIS_FRAGMENTS: Record<string, Record<string, string>> = {
  "type-bold": {
    fontFamily: "var(--type-bold-family, var(--type-font, inherit))",
    fontVariationSettings: "var(--type-bold-var, var(--type-var, inherit))",
    fontWeight: "var(--type-bold-weight, bold)",
  },
  "type-italic": {
    fontFamily: "var(--type-italic-family, var(--type-font, inherit))",
    fontStyle: "var(--type-italic-style, italic)",
    fontVariationSettings: "var(--type-italic-var, var(--type-var, inherit))",
    fontWeight: "var(--type-italic-weight, var(--type-weight, inherit))",
  },
};

/**
 * Panda preset for the `type-*` typography system. Add it to `presets:`
 * next to `shorthandPlugin()` in `plugins:`; the plugin turns the
 * `type.*` text styles into `type-*` utility strings.
 */
export function typographyPreset(options: TypographyOptions = {}) {
  const uses = options.uses ?? DEFAULT_TYPE_USES;
  const root = options.root ?? "body-300";
  const rootVarsCss: Record<string, string> = {};
  for (const [name, use] of Object.entries(uses)) Object.assign(rootVarsCss, rootVars(name, use));

  const globalCss: Record<string, Record<string, string>> = {
    ":root": rootVarsCss,
    ...EMPHASIS_CSS,
  };
  const textStyles = buildTypeTextStyles(uses);
  if (root !== false) {
    const [use = "", ...rest] = root.split("-");
    const key = rest.join("-");
    if (!textStyles[use]?.[key]) {
      throw new Error(
        `@klinking/panda-shorthand typographyPreset: root ${JSON.stringify(root)} is not a ` +
          `generated type style. Pass "<use>-<size>[-<weight>]", e.g. "body-300", or false.`,
      );
    }
    globalCss.html = { textStyle: `type.${use}.${key}` };
  }

  // The generated objects are plain string maps; Panda's style types can't
  // see that every key is a CSS property or custom property.
  return definePreset({
    name: "@klinking/panda-shorthand/typography",
    theme: { extend: { textStyles: { type: textStyles } as unknown as PandaTextStyles } },
    globalCss: globalCss as GlobalStyleObject,
  });
}
