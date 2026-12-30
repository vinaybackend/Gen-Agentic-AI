import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { App } from "../src/app.jsx";

window.__mountApp = () => {
  const root = createRoot(document.querySelector("#app"));
  root.render(<App />);
  window.__unmountApp = () => root.unmount();
};
window.__act = act;
