"use client";

import React from "react";
import VariableProximity from "@/components/VariableProximity";

// Elements whose text children must stay plain (form controls, code, scripts).
const SKIP_ELEMENTS = new Set([
  "input",
  "textarea",
  "select",
  "option",
  "script",
  "style",
  "noscript",
  "code",
  "pre",
]);

const PROPS = { radius: 100, smoothing: 0.2 } as const;

function transform(children: React.ReactNode): React.ReactNode {
  if (children == null || typeof children === "boolean") return children;
  if (typeof children === "string" || typeof children === "number") {
    // handled below
  } else if (React.isValidElement(children)) {
    console.log("transform element:", typeof children.type === "string" ? children.type : (children.type as any)?.displayName || (children.type as any)?.name);
  } else if (Array.isArray(children)) {
    console.log("transform array len", children.length);
  }

  if (typeof children === "string") {
    if (children.trim() === "") return children;
    console.log("transforming string:", JSON.stringify(children.slice(0,40)));
    return <VariableProximity label={children} {...PROPS} />;
  }

  if (typeof children === "number") {
    return <VariableProximity label={String(children)} {...PROPS} />;
  }

  if (Array.isArray(children)) {
    return children.map((child, index) => (
      <React.Fragment key={index}>{transform(child)}</React.Fragment>
    ));
  }

  if (React.isValidElement(children)) {
    const type = children.type;

    // Never re-process the component itself (avoids infinite recursion).
    if (type === VariableProximity) return children;

    // Leave form controls / code / scripts untouched.
    if (typeof type === "string" && SKIP_ELEMENTS.has(type)) return children;

    const props = children.props as { children?: React.ReactNode } | null;
    if (!props || props.children == null || typeof props.children === "function") {
      return children;
    }

    return React.cloneElement(children as React.ReactElement, {
      ...props,
      children: transform(props.children),
    } as any);
  }

  return children;
}

export function ProximityText({ children }: { children: React.ReactNode }) {
  let out;
  try {
    out = transform(children);
  } catch (e) {
    console.error("transform error", e);
    out = children;
  }
  console.log("ProximityText render", typeof children, "done");
  return <div data-proximity-root="true">{out}</div>;
}
