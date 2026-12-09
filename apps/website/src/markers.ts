import { marker } from "../styled-system/css";

// Module-level marker declarations. The `@klinking/panda-markers`
// parser:before hook rewrites each `marker(...)` call to a synthesized
// object literal at build time, so this file ships zero runtime code
// beyond a frozen literal.
export const cardMarker = marker("card");
export const rowMarker = marker("row");
export const outerMarker = marker("outer");
export const innerMarker = marker("inner");
// Unlabeled: the build labels it with the variable name (`panelMarker`).
export const panelMarker = marker();
