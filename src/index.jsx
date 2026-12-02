import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "flag-icons/css/flag-icons.min.css";
import "./styles/tailwind.css";
// Shared components' styles: after the pages (imported through App) and the base styles.
import "./styles/ui.scss";
import "./styles/index.css";

const container = document.getElementById("root");
const root = createRoot(container);

root.render(<App />);
