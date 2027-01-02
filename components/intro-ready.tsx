"use client";


import { createContext, useContext } from "react";

/**
 * True once the intro overlay has finished playing. Sections that animate
 * themselves in (hero words, product labels) wait for this so their entrance
 * is visible instead of playing hidden behind the overlay.
 */
const IntroReadyContext = createContext(false);

export const IntroReadyProvider = IntroReadyContext.Provider;

export function useIntroReady() {
  return useContext(IntroReadyContext);
}
