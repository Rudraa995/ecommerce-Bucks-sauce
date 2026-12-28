"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { CustomEase } from "gsap/CustomEase";
import { MotionPathPlugin } from "gsap/MotionPathPlugin";

export const BUCKS_EASE = "bucksEase";

let registered = false;

if (typeof window !== "undefined" && !registered) {
  gsap.registerPlugin(ScrollTrigger, SplitText, CustomEase, MotionPathPlugin);
  CustomEase.create(BUCKS_EASE, "M0,0 C0.22,1 0.36,1 1,1");
  registered = true;
}

export { gsap, ScrollTrigger, SplitText, CustomEase, MotionPathPlugin };
