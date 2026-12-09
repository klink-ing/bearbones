# @klinking/panda-shorthand

Write Tailwind-style utility strings in [Panda CSS](https://panda-css.com)'s `css()`, rewritten to object styles at build time with no runtime cost.

```sh
pnpm add -D @klinking/panda-shorthand
```

Requires Panda 2 (`@pandacss/dev`).

## Usage

```ts
import { css } from "../styled-system/css";

css("p-4", "bg-blue-500"); // utility strings only
css({ p: 4, bg: "blue.500" }); // object form (Panda's default)
css("p-4", { _hover: "bg-blue-500" }); // mixed
css("p-4", { p: 8 }); // last wins → p: 8
```

`css("p-4")` is rewritten to `css({ p: "4" })` before Panda's extractor or runtime sees it, so the atomic class is the same as writing the object form by hand. Typos like `"p-44"` fail type checking.

## Setup

```ts
// panda.config.ts
import { defineConfig } from "@pandacss/dev";
import { shorthandPlugin } from "@klinking/panda-shorthand";

export default defineConfig({
  presets: ["@pandacss/preset-base", "@pandacss/preset-panda"],
  plugins: [shorthandPlugin()],
});
```

```ts
// vite.config.ts
import { defineConfig } from "vite";
import { shorthandVitePlugin } from "@klinking/panda-shorthand";

export default defineConfig({
  plugins: [shorthandVitePlugin()],
});
```

The Panda plugin lowers utility strings before Panda extracts styles, and types them in the generated `css.d.ts`. The Vite plugin does the same lowering for the JavaScript sent to the browser. Without it, the browser gets raw utility strings that Panda's runtime can't resolve.

See the [bearbones README](https://github.com/klink-ing/bearbones#readme) for how it fits with `@klinking/panda-markers` and `@pandacss/vite`.

## License

MIT
