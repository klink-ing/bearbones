import { describe, it, expect } from "vite-plus/test";
import { markersPreset } from "../src/preset.ts";

describe("markersPreset", () => {
  it("registers condition keys without the underscore Panda adds", () => {
    const keys = Object.keys(markersPreset().conditions.extend);
    expect(keys).toEqual(["dark", "light"]);
  });
});
