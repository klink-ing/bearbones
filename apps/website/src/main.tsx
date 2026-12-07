// Bearbones demo entry point. `@pandacss/vite` fills `index.css` with the
// generated atomic CSS (including everything bearbones extracted), so the
// classes referenced by Demo.tsx have rules to apply.
import "./index.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Demo } from "./Demo.tsx";

const root = document.getElementById("app");
if (!root) throw new Error("missing #app root");
createRoot(root).render(
  <StrictMode>
    <Demo />
  </StrictMode>,
);
