"use client";

import { useEffect } from "react";

/**
 * Removes the Next.js development "N" badge overlay from the bottom-left corner
 * so it does not collide with the sidebar collapse/expand controls.
 */
export function DevIndicatorRemover() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "development") return;

    const applyHideStyle = () => {
      const portal = document.querySelector("nextjs-portal");
      if (!portal || !portal.shadowRoot) return false;

      if (!portal.shadowRoot.querySelector("#hide-devtools-indicator-style")) {
        const style = document.createElement("style");
        style.id = "hide-devtools-indicator-style";
        style.textContent = "#devtools-indicator { display: none !important; }";
        portal.shadowRoot.appendChild(style);
      }
      return true;
    };

    // Attempt immediately
    applyHideStyle();

    // Also observe document for when nextjs-portal is dynamically attached or re-rendered
    const observer = new MutationObserver(() => {
      applyHideStyle();
    });

    observer.observe(document.body, { childList: true, subtree: true });

    return () => {
      observer.disconnect();
    };
  }, []);

  return null;
}

