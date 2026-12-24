export const INTRO_CONFIG = {
  phases: {
    /** Concentric circles (ms) — last ring finishes at ~0.92s */
    circles: {
      start: 0,
      stagger: 100,
      duration: 620,
    },
    /** Logo pop + ingredients flying out around it (ms) — arrivals by ~1.61s */
    assemble: {
      start: 450,
      logoDuration: 850,
      ingredientDuration: 950,
      ingredientStagger: 70,
    },
    /** Ingredients leave, logo lands in navbar, header fades in (ms) — total 3.6s */
    exit: {
      start: 2650,
      duration: 950,
    },
  },

  /** Gentle looping bob/rotation for the ingredients (and logo) while on screen */
  float: {
    duration: 1300,
    y: 10,
    rotate: 3.5,
    logoScale: 1.03,
    ingredientDelay: 80,
  },

  colors: {
    mustard: "#E3A018",
    chilliRed: "#B3261E",
    leafGreen: "#2F6B3A",
    deepBrown: "#100B06",
  },

  logo: {
    fromScale: 0.6,
    overshootScale: 1.07,
  },

  /**
   * These are the four supplied photos, with real transparent backgrounds.
   * x / y are fractions of viewport width / height: where each item lands
   * before exiting off-screen. Positions mirror the supplied reference layout.
   */
  ingredients: [
    {
      id: "bell-pepper",
      label: "Bell pepper",
      src: "/images/processed/bell-pepper-cutout.png",
      width: 700,
      height: 900,
      x: -0.18,
      y: -0.22,
      rotate: -6,
      size: "clamp(72px, 8.6vw, 170px)",
    },
    {
      id: "cherry",
      label: "Cherry",
      src: "/images/processed/cherry-cutout.png",
      width: 580,
      height: 900,
      x: 0.29,
      y: -0.17,
      rotate: 8,
      size: "clamp(58px, 7.4vw, 150px)",
    },
    {
      id: "pineapple",
      label: "Pineapple",
      src: "/images/processed/pineapple-cutout.png",
      width: 884,
      height: 900,
      x: -0.28,
      y: 0.25,
      rotate: -8,
      size: "clamp(78px, 9.8vw, 196px)",
    },
    {
      id: "peach",
      label: "Peach",
      src: "/images/processed/full%20peach.png",
      width: 900,
      height: 875,
      x: 0.2,
      y: 0.23,
      rotate: 7,
      size: "clamp(86px, 10.8vw, 215px)",
    },
  ] as const,

  logoImage: {
    src: "/images/processed/bucks-sauce-logo-cutout.png",
    width: 760,
    height: 900,
  },
} as const;

export type IngredientId = (typeof INTRO_CONFIG.ingredients)[number]["id"];
