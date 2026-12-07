import { defineConfig } from "vite-plus";
import react from "@vitejs/plugin-react";
import pandacss from "@pandacss/vite";
import { markersVitePlugin } from "@klinking/panda-markers";
import { shorthandVitePlugin } from "@klinking/panda-shorthand";

export default defineConfig({
  // `pandacss()` runs codegen, serves the stylesheet into `src/index.css`,
  // and with `transform: true` compiles static `css()` calls to class
  // strings. Its transform is `order: "pre"`, so it runs before the
  // bearbones plugins regardless of array position, and it applies the
  // plugins' `parser:before` hooks itself when compiling a call site.
  //
  // The bearbones Vite plugins are still required: Panda leaves code it
  // doesn't compile untouched, which includes every `marker("id")`
  // declaration and any `css()` call with runtime values. They must come
  // before React so their lowering runs before the JSX transform, and
  // markers runs before shorthand so relational keys are literal strings
  // by the time shorthand walks the AST.
  plugins: [pandacss({ transform: true }), markersVitePlugin(), shorthandVitePlugin(), react()],
});
