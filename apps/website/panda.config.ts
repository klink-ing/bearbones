import { defineConfig } from "@pandacss/dev";
import { markersPreset, markersPlugin } from "@klinking/panda-markers";
import { shorthandPlugin, typographyPreset } from "@klinking/panda-shorthand";

export default defineConfig({
  preflight: true,
  include: ["./src/**/*.{ts,tsx}"],
  // Type-only tests author dummy `css()` calls solely to exercise the
  // augmented `css()` typing surface — they're never executed and shouldn't
  // contribute classes to the production stylesheet. Skip them at extraction.
  exclude: ["./src/__type-tests__/**/*"],
  outdir: "styled-system",
  jsxFramework: "react",
  // Panda v2 no longer injects default presets; list them explicitly to get
  // the token grid, utility shorthands, and `_hover`-style conditions.
  presets: ["@pandacss/preset-base", "@pandacss/preset-panda", typographyPreset()],
  conditions: markersPreset().conditions,
  // Hook bundles for both plugins. Panda's hook-sharing API
  // (https://panda-css.com/docs/concepts/hooks#sharing-hooks) composes
  // these into a single hook per name.
  plugins: [markersPlugin(), shorthandPlugin()],
  strictPropertyValues: true,
  strictTokens: true,
});
