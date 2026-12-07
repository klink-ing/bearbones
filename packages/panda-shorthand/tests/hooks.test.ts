import { describe, it, expect } from "vite-plus/test";
import { shorthandPlugin, shorthandVitePlugin, TRANSFORM_CODE_FILTER } from "../src/index.ts";

describe("hook filters", () => {
  it("gives Panda's parser:before a code filter matching the transform's early exit", () => {
    const hook = (shorthandPlugin().hooks as any)["parser:before"];
    expect(hook.filter.code.include).toBe(TRANSFORM_CODE_FILTER);
    expect(typeof hook.handler).toBe("function");
  });

  it("filters Vite transforms by script id and code", () => {
    const { filter } = shorthandVitePlugin().transform;
    expect(filter.code).toBe(TRANSFORM_CODE_FILTER);
    expect(filter.id.test("/src/Demo.tsx")).toBe(true);
    expect(filter.id.test("/src/styles.css")).toBe(false);
  });

  it("matches only files that import from styled-system", () => {
    expect(TRANSFORM_CODE_FILTER.test(`import { css } from "../styled-system/css";`)).toBe(true);
    expect(TRANSFORM_CODE_FILTER.test(`export const add = (a, b) => a + b;`)).toBe(false);
  });
});
