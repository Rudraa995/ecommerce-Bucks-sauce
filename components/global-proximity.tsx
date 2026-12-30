"use client";

import { useEffect } from "react";

const SKIP = new Set([
  "SCRIPT",
  "STYLE",
  "NOSCRIPT",
  "CODE",
  "PRE",
  "TEXTAREA",
  "INPUT",
  "SELECT",
  "OPTION",
]);

const RADIUS = 100;
const FROM = "'wght' 400, 'opsz' 9";
const TO = "'wght' 1000, 'opsz' 40";

function parseSettings(s: string) {
  const m = new Map<string, number>();
  s.split(",")
    .map((p) => p.trim())
    .filter(Boolean)
    .forEach((p) => {
      const [name, value] = p.split(/\s+/);
      m.set(name.replace(/['"]/g, ""), parseFloat(value));
    });
  return m;
}

const fromMap = parseSettings(FROM);
const toMap = parseSettings(TO);
const axes = Array.from(fromMap.entries()).map(([axis, fromValue]) => ({
  axis,
  fromValue,
  toValue: toMap.get(axis) ?? fromValue,
}));

function strengthAt(distance: number, radius: number) {
  if (distance >= radius) return 0;
  return 1 - distance / radius;
}

function interpolate(level: number) {
  return axes
    .map(({ axis, fromValue, toValue }) => `'${axis}' ${fromValue + (toValue - fromValue) * level}`)
    .join(", ");
}

export function GlobalProximity() {
  useEffect(() => {
    const letters: HTMLElement[] = [];

    const shouldSkip = (el: Element | null) => {
      let cur: Element | null = el;
      while (cur) {
        if (SKIP.has(cur.tagName)) return true;
        cur = cur.parentElement;
      }
      return false;
    };

    // Wrap text nodes
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        const parent = node.parentElement;
        if (!parent || shouldSkip(parent)) return NodeFilter.FILTER_REJECT;
        if (parent.classList && parent.classList.contains("gp-letter")) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      },
    });

    const textNodes: Text[] = [];
    while (walker.nextNode()) textNodes.push(walker.currentNode as Text);

    textNodes.forEach((tn) => {
      const text = tn.nodeValue || "";
      const parent = tn.parentNode;
      if (!parent) return;
      const wrapper = document.createElement("span");
      wrapper.className = "gp-text";
      wrapper.style.display = "inline";
      for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        const span = document.createElement("span");
        span.className = "gp-letter";
        span.textContent = ch === " " ? "\u00A0" : ch;
        span.style.display = "inline-block";
        span.style.fontVariationSettings = FROM;
        wrapper.appendChild(span);
        letters.push(span);
      }
      parent.replaceChild(wrapper, tn);
    });

    let raf = 0;
    const onMove = (e: MouseEvent) => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const x = e.clientX;
        const y = e.clientY;
        letters.forEach((letter) => {
          const rect = letter.getBoundingClientRect();
          const cx = rect.left + rect.width / 2;
          const cy = rect.top + rect.height / 2;
          const dist = Math.hypot(x - cx, y - cy);
          const level = strengthAt(dist, RADIUS);
          letter.style.fontVariationSettings = level === 0 ? FROM : interpolate(level);
        });
      });
    };
    const onLeave = () => {
      letters.forEach((letter) => {
        letter.style.fontVariationSettings = FROM;
      });
    };

    window.addEventListener("mousemove", onMove, { passive: true });
    document.documentElement.addEventListener("mouseleave", onLeave);

    return () => {
      window.removeEventListener("mousemove", onMove);
      document.documentElement.removeEventListener("mouseleave", onLeave);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return null;
}
