/**
 * Utility-string vocabulary for bearbones.
 *
 * Each entry maps a Tailwind v4-flavored utility name to the Panda style-object
 * fragment that produces the same atomic class. The transform uses this table
 * during `parser:before` to lower `css('p-4')` into `css({ p: '4' })`.
 *
 * Most utilities come from FAMILIES: a token category crossed with a set of
 * Tailwind prefixes, each prefix lowering to one Panda style key. Values are
 * read from the host project's resolved Panda tokens in `config:resolved`, so
 * adding a spacing token to your preset makes the matching `p-X` / `top-X` /
 * `gap-X` utility valid without any change here. Adding a family is one
 * entry in FAMILIES; the runtime map and the `BearbonesUtilityName` type in
 * the patched `css.d.ts` are both derived from the populated map.
 *
 * KEYWORD_FRAGMENTS holds the utilities that aren't token-driven (`flex`,
 * `relative`, `overflow-hidden`, …).
 */

import { TYPE_EMPHASIS_FRAGMENTS } from "./typography.ts";

export type StyleFragment = Record<string, unknown>;

/**
 * Shape of the slice of Panda's resolved tokens we read. Matches the
 * `Tokens` type from `@pandacss/types/tokens` structurally — we don't import
 * it because it would drag pkg-types into the bundle (see codegen-patch.ts
 * for the same reasoning around Artifact).
 */
export interface PandaTokens {
  spacing?: unknown;
  sizes?: unknown;
  colors?: unknown;
  fontSizes?: unknown;
  fontWeights?: unknown;
  radii?: unknown;
  shadows?: unknown;
  zIndex?: unknown;
  /**
   * Not a token category: Panda keeps text styles in `config.theme.textStyles`.
   * The plugin passes them alongside the tokens so the `type-*` family can
   * read them like any other.
   */
  textStyles?: unknown;
}

/**
 * A token-driven utility family. Every prefix is crossed with every token in
 * the category (plus `values`), and `{prefix}-{value}` lowers to
 * `{ [pandaKey]: value }`.
 */
export interface UtilityFamily {
  /** Token category the values come from. Omit for a family of fixed values only. */
  tokens?: keyof PandaTokens;
  /** Tailwind prefix → the Panda style key it lowers to. */
  prefixes: Readonly<Record<string, string>>;
  /**
   * Non-token values Panda's own utility accepts for these keys, such as
   * `auto`, `screen` or `1/2`. They pass through to Panda verbatim, so Panda
   * resolves them exactly as it would in the object form.
   */
  values?: readonly string[];
  /**
   * Also emit Tailwind-style negatives for every non-zero token: `-top-4`
   * lowers to `{ top: "-4" }`. Panda derives negative spacing tokens itself
   * when it builds the token dictionary, so they never appear in the
   * resolved config this map is built from.
   */
  negative?: boolean;
  /**
   * Write dotted token paths with dashes in the utility name (`blue.500` →
   * `bg-blue-500`). The lowered value keeps the dotted path.
   */
  dashPath?: boolean;
  /** A bare `{prefix}` utility and the value it lowers to (`rounded` → `md`). */
  bare?: string;
  /**
   * Only read tokens under this group, and leave the group out of the
   * utility name: with group `type`, text style `type.body.200` becomes
   * `type-body-200` (not `type-type-body-200`) and still lowers to the full
   * path.
   */
  group?: string;
}

/** Fractions Panda's `width` utilities accept (preset-base `widthValues`). */
const WIDTH_FRACTIONS = [
  "1/2",
  "1/3",
  "2/3",
  "1/4",
  "2/4",
  "3/4",
  "1/5",
  "2/5",
  "3/5",
  "4/5",
  "1/6",
  "2/6",
  "3/6",
  "4/6",
  "5/6",
  "1/12",
  "2/12",
  "3/12",
  "4/12",
  "5/12",
  "6/12",
  "7/12",
  "8/12",
  "9/12",
  "10/12",
  "11/12",
];

/** Fractions Panda's `height` utilities accept (preset-base `heightValues`). */
const HEIGHT_FRACTIONS = WIDTH_FRACTIONS.filter((f) => !f.endsWith("/12"));

/**
 * Every token-driven family, in the order they populate the map. Order
 * matters where names overlap: a later family's entry replaces an earlier
 * one's (font size `text-lg` beats a hypothetical color token `lg`).
 */
export const FAMILIES: readonly UtilityFamily[] = [
  {
    tokens: "spacing",
    prefixes: {
      p: "p",
      px: "px",
      py: "py",
      pl: "pl",
      pr: "pr",
      pt: "pt",
      pb: "pb",
      m: "m",
      mx: "mx",
      my: "my",
      ml: "ml",
      mr: "mr",
      mt: "mt",
      mb: "mb",
      gap: "gap",
    },
  },
  {
    tokens: "colors",
    prefixes: { bg: "bg", text: "color", border: "borderColor" },
    dashPath: true,
  },
  // `text-{size}` disambiguates from the color `text-{family}-{shade}` by
  // segment count: font size tokens are single-segment names.
  { tokens: "fontSizes", prefixes: { text: "fontSize" } },
  { tokens: "fontWeights", prefixes: { font: "fontWeight" } },
  // Bare `rounded` and `shadow` match Tailwind's defaults.
  { tokens: "radii", prefixes: { rounded: "rounded" }, bare: "md" },
  { tokens: "shadows", prefixes: { shadow: "shadow" }, bare: "sm" },
  {
    tokens: "sizes",
    prefixes: { w: "w", "min-w": "minW", "max-w": "maxW", size: "boxSize" },
    values: ["auto", "screen", ...WIDTH_FRACTIONS],
  },
  {
    tokens: "sizes",
    prefixes: { h: "h", "min-h": "minH", "max-h": "maxH" },
    values: ["auto", "screen", "svh", "lvh", "dvh", ...HEIGHT_FRACTIONS],
  },
  { tokens: "spacing", prefixes: { inset: "inset" }, values: ["auto"], negative: true },
  {
    tokens: "spacing",
    prefixes: {
      "inset-x": "insetX",
      "inset-y": "insetY",
      top: "top",
      right: "right",
      bottom: "bottom",
      left: "left",
    },
    negative: true,
  },
  // Tailwind's z-index scale, plus any `zIndex` tokens the project defines.
  {
    tokens: "zIndex",
    prefixes: { z: "zIndex" },
    values: ["0", "10", "20", "30", "40", "50", "auto"],
  },
  // `type-<use>-<size>[-<weight>]` from the `type.*` text styles that
  // `typographyPreset()` generates (or a project writes by hand).
  { tokens: "textStyles", group: "type", prefixes: { type: "textStyle" }, dashPath: true },
];

/**
 * Standalone utility names that don't fit a token-driven scale. Most are
 * direct CSS values (display, alignment); a few are convenience aliases.
 */
const KEYWORD_FRAGMENTS: Record<string, StyleFragment> = {
  flex: { display: "flex" },
  grid: { display: "grid" },
  block: { display: "block" },
  inline: { display: "inline" },
  "inline-block": { display: "inline-block" },
  hidden: { display: "none" },
  "items-start": { alignItems: "flex-start" },
  "items-center": { alignItems: "center" },
  "items-end": { alignItems: "flex-end" },
  "justify-start": { justifyContent: "flex-start" },
  "justify-center": { justifyContent: "center" },
  "justify-between": { justifyContent: "space-between" },
  "justify-end": { justifyContent: "flex-end" },
  // Fallbacks for projects without a `sizes.full` token. With one, the
  // sizing family replaces these with `{ w: "full" }`, which Panda resolves
  // to the same 100%.
  "w-full": { width: "100%" },
  "h-full": { height: "100%" },
  "flex-row": { flexDirection: "row" },
  "flex-row-reverse": { flexDirection: "row-reverse" },
  "flex-col": { flexDirection: "column" },
  "flex-col-reverse": { flexDirection: "column-reverse" },
  "flex-wrap": { flexWrap: "wrap" },
  "flex-wrap-reverse": { flexWrap: "wrap-reverse" },
  "flex-nowrap": { flexWrap: "nowrap" },
  grow: { flexGrow: 1 },
  "grow-0": { flexGrow: 0 },
  shrink: { flexShrink: 1 },
  "shrink-0": { flexShrink: 0 },
  "self-auto": { alignSelf: "auto" },
  "self-start": { alignSelf: "flex-start" },
  "self-end": { alignSelf: "flex-end" },
  "self-center": { alignSelf: "center" },
  "self-stretch": { alignSelf: "stretch" },
  "self-baseline": { alignSelf: "baseline" },
  static: { position: "static" },
  relative: { position: "relative" },
  absolute: { position: "absolute" },
  fixed: { position: "fixed" },
  sticky: { position: "sticky" },
  ...overflowKeywords(),
};

function overflowKeywords(): Record<string, StyleFragment> {
  const out: Record<string, StyleFragment> = {};
  for (const value of ["auto", "hidden", "clip", "visible", "scroll"]) {
    out[`overflow-${value}`] = { overflow: value };
    out[`overflow-x-${value}`] = { overflowX: value };
    out[`overflow-y-${value}`] = { overflowY: value };
  }
  return out;
}

/**
 * Mutable shared map. Initialized with just the keyword utilities at module
 * load — call `populateUtilityMapFromTokens()` (typically from Panda's
 * `config:resolved` hook) to add the token-driven entries.
 *
 * Tests that exercise the transform directly without going through the hook
 * pipeline should call `populateUtilityMapFromTokens()` manually with a
 * mock token tree first.
 */
const UTILITY_MAP = new Map<string, StyleFragment>();

function seedKeywords(): void {
  for (const [name, fragment] of Object.entries(KEYWORD_FRAGMENTS)) {
    UTILITY_MAP.set(name, fragment);
  }
}

seedKeywords();

/**
 * Walk a Panda token tree (e.g. `tokens.spacing` or `tokens.colors`) and
 * collect every leaf token's dotted path. A leaf is any object with a
 * `value` field; intermediate nodes are walked recursively.
 *
 *   { 0: { value: '0' }, 4: { value: '1rem' } }       → ['0', '4']
 *   { blue: { 50: { value: '...' } }, black: { value: '#000' } }
 *                                                      → ['blue.50', 'black']
 */
function collectTokenPaths(node: unknown, prefix: string[] = []): string[] {
  if (node == null || typeof node !== "object") return [];
  // A token leaf: any object that has a `value` field. Panda tokens may carry
  // additional metadata (description, deprecated) on the same leaf object,
  // but `value` is the consistent marker.
  if ("value" in (node as Record<string, unknown>)) {
    return prefix.length === 0 ? [] : [prefix.join(".")];
  }
  const out: string[] = [];
  for (const [key, child] of Object.entries(node as Record<string, unknown>)) {
    out.push(...collectTokenPaths(child, [...prefix, key]));
  }
  return out;
}

/** The utility name for one prefix/value pair of a family. */
function utilityName(family: UtilityFamily, prefix: string, value: string): string {
  const path = family.dashPath ? value.replace(/\./g, "-") : value;
  return `${prefix}-${path}`;
}

/** Add every utility a family produces for the given tokens to the map. */
function populateFamily(family: UtilityFamily, tokens: PandaTokens): void {
  let tokenPaths = family.tokens ? collectTokenPaths(tokens[family.tokens]) : [];
  // [the value as it appears in the utility name, the value Panda receives]
  let entries: Array<[string, string]> = tokenPaths.map((path) => [path, path]);
  if (family.group !== undefined) {
    const groupPrefix = `${family.group}.`;
    tokenPaths = tokenPaths.filter((path) => path.startsWith(groupPrefix));
    entries = tokenPaths.map((path) => [path.slice(groupPrefix.length), path]);
  }
  entries = [...(family.values ?? []).map((v): [string, string] => [v, v]), ...entries];
  for (const [prefix, pandaKey] of Object.entries(family.prefixes)) {
    for (const [name, value] of entries) {
      UTILITY_MAP.set(utilityName(family, prefix, name), { [pandaKey]: value });
    }
    if (family.negative) {
      for (const path of tokenPaths) {
        if (path === "0" || path.startsWith("-")) continue;
        UTILITY_MAP.set(`-${utilityName(family, prefix, path)}`, { [pandaKey]: `-${path}` });
      }
    }
    if (family.bare !== undefined) {
      UTILITY_MAP.set(prefix, { [pandaKey]: family.bare });
    }
  }
}

/**
 * Build the token-driven utility entries from a resolved Panda token tree.
 * Idempotent: clears the previous map (preserving the keyword seed) and
 * re-populates from scratch, so calling this multiple times during a
 * dev-server session keeps the map in sync with config changes.
 */
export function populateUtilityMapFromTokens(tokens: PandaTokens | undefined): void {
  // Reset to just the keywords so multiple calls don't accumulate stale
  // entries from prior token sets.
  UTILITY_MAP.clear();
  seedKeywords();

  if (!tokens) return;
  for (const family of FAMILIES) populateFamily(family, tokens);

  // `type-bold`/`type-italic` only mean something inside the type system.
  if (collectTokenPaths(tokens.textStyles).some((path) => path.startsWith("type."))) {
    for (const [name, fragment] of Object.entries(TYPE_EMPHASIS_FRAGMENTS)) {
      UTILITY_MAP.set(name, fragment);
    }
  }
}

/**
 * Resolve a single utility-string name to its style fragment.
 *
 * Returns `undefined` for unknown names so the transform can decide whether
 * to error or pass the call through unchanged. (MVP errors only on truly
 * unrecognized literal strings — runtime variables are always passed through.)
 */
export function resolveUtility(name: string): StyleFragment | undefined {
  return UTILITY_MAP.get(name);
}

/**
 * Snapshot of every recognized utility name. Consumed by `codegen-patch.ts`
 * to emit the `BearbonesUtilityName` type union into the patched `css.d.ts`.
 */
export function listUtilities(): readonly string[] {
  return Array.from(UTILITY_MAP.keys());
}

/**
 * Serialize the populated utility map to a JSON string. Used to share the
 * map across processes — Panda's extraction runs in `panda --watch` while
 * the runtime transform runs in `vp dev`. The Panda hook writes this string
 * to a cache file; the Vite plugin reads it and hydrates the map on startup.
 *
 * Without this hand-off, the Vite plugin's transform would see an empty map
 * (only the keyword seed), reject every token-driven utility string at
 * lower-time, and ship raw `'p-4'` strings to Panda's runtime — which would
 * then fail to produce matching atomic classNames.
 */
export function serializeUtilityMap(): string {
  return JSON.stringify(Array.from(UTILITY_MAP.entries()));
}

/**
 * Reset the map and re-populate from a JSON string previously produced by
 * `serializeUtilityMap`. Intended for cross-process map hand-off, not for
 * routine usage.
 */
export function hydrateUtilityMap(json: string): void {
  let entries: Array<[string, StyleFragment]>;
  try {
    entries = JSON.parse(json) as Array<[string, StyleFragment]>;
  } catch {
    // Malformed cache — fall through to a keyword-only seed. The transform
    // will pass token-driven utilities through unchanged; Panda's runtime
    // will surface the resulting empty classNames as a visible bug.
    return;
  }
  UTILITY_MAP.clear();
  for (const [k, v] of entries) {
    UTILITY_MAP.set(k, v);
  }
}
