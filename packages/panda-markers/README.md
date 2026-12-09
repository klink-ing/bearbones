# @klinking/panda-markers

Typed, collision-free parent-state selectors for [Panda CSS](https://panda-css.com), like Tailwind's named groups, compiled away at build time.

```sh
pnpm add -D @klinking/panda-markers
```

Requires Panda 2 (`@pandacss/dev` and `@pandacss/preset-base`).

## Usage

Declare a marker with `marker()` from Panda's generated `styled-system/css`:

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

Two files that each declare `marker("card")` get distinct hashed names, so they don't collide.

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
