# @klinking/panda-markers

Typed, collision-free parent-state selectors for [Panda CSS](https://panda-css.com), like Tailwind's named groups, compiled away at build time.

```sh
pnpm add -D @klinking/panda-markers
```

Requires Panda 2 (`@pandacss/dev` and `@pandacss/preset-base`).

## Usage

Declare a marker with `marker()` from Panda's generated `styled-system/css`, as a `const` at the top level of a module. The plugin only rewrites top-level declarations; a `marker()` inside a function or block is left as a call and throws when it runs.

```ts
// markers.ts
import { marker } from "../styled-system/css";

export const cardMarker = marker("card");
```

The parent applies the marker's anchor class. A child styles itself when its marked ancestor is hovered:

```tsx
import { css, cx } from "../styled-system/css";
import { cardMarker } from "./markers.ts";

<article className={cx(css({ p: 4 }), cardMarker.anchor)}>
  <h2 className={css({ [cardMarker._hover.is.ancestor]: { color: "blue.500" } })}>{title}</h2>
</article>;
```

The string you pass to `marker()` is the marker's label. It becomes the readable part of the anchor class (`bearbones-marker-card_a3f4b2c1`), so you can tell which marker a selector belongs to in DevTools. Code refers to the marker through its variable (`cardMarker`), never the label.

**A label must be unique within its file.** The hash after it comes from the label and the declaring file's path, so two markers in one file with the same label get the same class and act as one marker: styling a child by either one reacts to an ancestor carrying either anchor. Across files, labels can repeat: two files that each declare `marker("card")` get different hashes and don't collide.

The label is optional. `marker()` with no argument uses the variable's name, so `export const cardMarker = marker()` anchors on `bearbones-marker-cardMarker_<hash>`. Markers are top-level declarations, and top-level names can't repeat within a module, so unlabeled markers never collide. A label you pass must be a string literal, because the plugin reads it at build time.

## Setup

```ts
// panda.config.ts
import { defineConfig } from "@pandacss/dev";
import { markersPreset, markersPlugin } from "@klinking/panda-markers";

export default defineConfig({
  presets: ["@pandacss/preset-base", "@pandacss/preset-panda"],
  conditions: markersPreset().conditions,
  plugins: [markersPlugin()],
});
```

```ts
// vite.config.ts
import { defineConfig } from "vite";
import { markersVitePlugin } from "@klinking/panda-markers";

export default defineConfig({
  plugins: [markersVitePlugin()],
});
```

The Panda plugin lowers `marker()` declarations and marker condition keys before Panda extracts styles, and types them in the generated `css.d.ts`. The Vite plugin does the same lowering for the JavaScript sent to the browser.

See the [bearbones README](https://github.com/klink-ing/bearbones#readme) for how it fits with `@klinking/panda-shorthand` and `@pandacss/vite`.

## License

MIT
