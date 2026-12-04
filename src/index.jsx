import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "flag-icons/css/flag-icons.min.css";
import "./styles/base.css";
// Shared components' styles: after the pages (imported through App) and the base styles.
import "./styles/ui.scss";
import "./styles/index.css";

// The page's own <head> tags in the HTML file (the shell's default description, or a prerendered
// public page's title, description, canonical and Open Graph tags) are for crawlers that don't run
// JavaScript. Each page renders its own with React, so these go, or they would be there twice.
document.head.querySelectorAll("[data-seo]").forEach((node) => node.remove());

const container = document.getElementById("root");
// A prerendered public page's HTML is in #root already; React draws the same page over it.
const root = createRoot(container);

root.render(<App />);
