# bearbones

Two extensions to [PandaCSS](https://panda-css.com): Tailwind-flavored utility
strings inside `css()`, and typed marker symbols for parent-state styling.

Everything else — atomic extraction, conditions, tokens, recipes, the runtime
helpers — comes from Panda unchanged.

> **Status: MVP.** The two extensions work end-to-end with token resolution,
> descendant-selector marker rules, typed `css()` signatures, and a passing
> transform test suite. The set of utility families is still narrow. See
> [Follow-ups](#follow-ups).

## What's new vs. Panda

### 1. Utility strings inside `css()`

Panda's `css()` only takes object styles. `bearbones` extends it to also accept
Tailwind-flavored utility strings, freely mixed with the object form. Multi-arg
merge semantics are unchanged from Panda.

```ts
import { css } from "../styled-system/css";

css("p-4", "bg-blue-500"); // utility strings only
css({ p: 4, bg: "blue.500" }); // object form (Panda's default)
css("p-4", { _hover: "bg-blue-500" }); // mixed
css("p-4", { p: 8 }); // last wins → p: 8
```

The lowering happens at build time. `css('p-4')` is rewritten to
`css({ p: '4' })` before Panda's extractor or runtime sees it, so the emitted
atomic class is identical to what you'd get authoring the object form by hand —
no runtime overhead, full type safety against typos like `'p-44'`.

### 2. Typed marker symbols

Panda has `_groupHover` for parent-state styling, but the anchor is the
`.group` class — a magic string with no type checking, and only one pool per
DOM tree. Tailwind has named groups (`group/card`) but they're also strings,
prone to typos and accidental collision.

`bearbones` declares markers as typed module-scoped symbols:

```ts
// markers.ts
import { marker } from "../styled-system/css";
export const cardMarker = marker("card");
```

```tsx
// Card.tsx
import { css, cx } from "../styled-system/css";
import { cardMarker } from "./markers";

<article className={cx(css("p-4"), cardMarker.anchor)}>
  <h2 className={css("text-lg", { [cardMarker.hover]: "text-blue-500" })}>{title}</h2>
</article>;
```

The parent applies `cardMarker.anchor`. The child styles itself when _its_
`cardMarker` ancestor is hovered. Renaming the symbol via TS rename refactor
propagates to every consumer. Two files declaring `marker('card')` get distinct
hashed condition names so they don't collide.

The emitted CSS uses a descendant-selector atomic class (with `a3f4b2c1`
standing in for the per-marker hash):

```css
.bearbones-marker-card_a3f4b2c1:is(:hover, [data-hover]) .markerHover_card_a3f4b2c1\:c_blue\.500 {
  color: var(--colors-blue-500);
}
```

Multiple markers nest cleanly — `[rowMarker.hover]` and `[cardMarker.hover]` on
the same element produce two distinct atomic rules, each driven by its own
ancestor.

## How it plugs into Panda

Requires Panda 2. Each extension ships as its own package with a Panda plugin
and a Vite plugin that share one transform, so the same lowering runs during
Panda's extraction and in the JavaScript sent to the browser.

```ts
// panda.config.ts
import { defineConfig } from "@pandacss/dev";
import { markersPreset, markersPlugin } from "@klinking/panda-markers";
import { shorthandPlugin } from "@klinking/panda-shorthand";

export default defineConfig({
  presets: ["@pandacss/preset-base", "@pandacss/preset-panda"],
  conditions: markersPreset().conditions,
  plugins: [markersPlugin(), shorthandPlugin()],
  // ...your Panda config
});
```

```ts
// vite.config.ts
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import pandacss from "@pandacss/vite";
import { markersVitePlugin } from "@klinking/panda-markers";
import { shorthandVitePlugin } from "@klinking/panda-shorthand";

export default defineConfig({
  plugins: [pandacss({ transform: true }), markersVitePlugin(), shorthandVitePlugin(), react()],
});
```

The Panda plugins lower source in `parser:before`, so the generated CSS has
the right atomic rules, and patch the generated `css.d.ts` in
`codegen:prepare`, so `css()` accepts utility strings and marker keys.

`@pandacss/vite` is optional. With `transform: true` it compiles static
`css()` calls to class strings at build time, applying the bearbones
`parser:before` hooks as it does. The bearbones Vite plugins are still
required alongside it: Panda leaves `marker("id")` declarations and `css()`
calls with runtime values untouched, and those need lowering before they
reach the browser. Without `@pandacss/vite`, run `panda` (or `panda --watch`)
next to Vite and import `styled-system/styles.css`.

## Repository layout

```
apps/website/             End-to-end demo + visual proof
packages/
  panda-markers/          @klinking/panda-markers: typed parent-state markers
  panda-shorthand/        @klinking/panda-shorthand: utility strings in css()
  panda-utils/            Private helpers shared by both (codegen patching, transform scaffolding)
```

## Local development

Node 26+ and pnpm 12. Install [Vite+'s `vp`
CLI](https://viteplus.dev/guide/install) globally, then:

```bash
vp install                         # also runs `vp config` via prepare
vp run check                       # CI gates on this
vp run fix                         # oxfmt auto-format
vp run website#dev                 # demo at http://localhost:5173
```

## Follow-ups

- **Import aliases** ([#25](https://github.com/klink-ing/bearbones/issues/25)).
  Panda's `importMap` plus tsconfig `paths` lets you import `css` from an
  alias like `#css` instead of a relative path, but bearbones only lowers
  calls imported from a path ending in `styled-system/css`, so aliased
  imports skip lowering today.
- **More utility families** ([#23](https://github.com/klink-ing/bearbones/issues/23),
  [#24](https://github.com/klink-ing/bearbones/issues/24)). Scale values
  already come from the host's resolved Panda tokens: a token added to your
  preset makes the matching `p-X`, `bg-X`, `text-X` utility valid with no
  change here. What's narrow is the set of families. Spacing, color, font
  size and weight, radius and shadow prefixes exist, plus a handful of layout
  keywords; sizing, position, inset, z-index, line-height, letter-spacing,
  border width and opacity don't yet.

Done:

- ~~**Type augmentation.**~~ The demo no longer needs a `TypedCss` cast.
  The plugins' `codegen:prepare` hooks patch Panda's emitted
  `styled-system/css/css.d.ts` directly, widening the `css()` signature to
  accept utility strings + marker condition keys. See
  `packages/panda-markers/src/codegen-patch.ts` and
  `packages/panda-shorthand/src/codegen-patch.ts`.
