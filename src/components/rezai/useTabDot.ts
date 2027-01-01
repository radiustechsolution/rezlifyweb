"use client";

import { useEffect } from "react";

/** While `active`, the browser tab's icon is the spinning dot from the building steps. */
export function useTabDot(active: boolean) {
  useEffect(() => {
    if (!active) return;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 64;
    const x = canvas.getContext("2d");
    if (!x || !x.createConicGradient) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Use the page's own icon tags, and put them back exactly as they were afterwards.
    let links = [...document.querySelectorAll<HTMLLinkElement>('link[rel~="icon"]')];
    let added: HTMLLinkElement | null = null;
    if (!links.length) {
      added = document.createElement("link");
      added.rel = "icon";
      document.head.appendChild(added);
      links = [added];
    }
    const before = links.map((link) => ({ link, href: link.getAttribute("href"), type: link.getAttribute("type") }));

    const draw = () => {
      const t = calm ? 0 : Date.now() / 1000;
      const ring = x.createConicGradient((t * 5) % (Math.PI * 2), 32, 32);
      ["#0fa66e", "#1dcf9f", "#9be15d", "#19c3c9", "#3b9bf0", "#0fa66e"].forEach((colour, i) => ring.addColorStop(i / 5, colour));
      x.clearRect(0, 0, 64, 64);
      x.fillStyle = ring;
      x.beginPath();
      x.arc(32, 32, calm ? 26 : 24 + 5 * Math.sin(t * 5), 0, Math.PI * 2);
      x.fill();
      const url = canvas.toDataURL("image/png");
      for (const link of links) {
        link.type = "image/png";
        link.href = url;
      }
    };
    draw();
    const timer = window.setInterval(draw, 120);

    return () => {
      window.clearInterval(timer);
      added?.remove();
      for (const { link, href, type } of before) {
        if (link === added) continue;
        if (href === null) link.removeAttribute("href");
        else link.setAttribute("href", href);
        if (type === null) link.removeAttribute("type");
        else link.setAttribute("type", type);
      }
    };
  }, [active]);
}
