import site from "./site.json";

// Apply buttons: open Luma's form in a popup (script in index.astro), or in a new tab if that script is blocked.
// target="_blank" is needed: without it Umami's click tracking sends the page to Luma instead of leaving the popup open
export const apply = {
  href: site.cta.href,
  target: "_blank",
  "data-luma-action": "checkout",
  "data-luma-event-id": site.cta.lumaEventId,
  "data-umami-event": site.cta.label,
};
