export type ProductImage = {
  src: string;
  width: number;
  height: number;
};

export type Product = {
  id: string;
  number: string;
  name: string;
  /** Circle artwork behind the bottle. */
  circle: string;
  jar: string;
  /** Big fruit overlapping the bottle's lower-left side. */
  fruit: ProductImage;
  /** Smaller fruit piece floating at the upper-right. */
  piece: ProductImage;
  /** Flaticon UIcons (regular rounded) icon name used as the animated emoji face. Omit when the artwork already has a face. */
  emoji?: string;
  /** Mirror the fruit layout: big fruit lower-right and small piece upper-left. */
  mirrored?: boolean;
  /** Render the big fruit at a smaller size. */
  compactFruit?: boolean;
  /** Render the big fruit even smaller. */
  smallFruit?: boolean;
  /** Short line announced to assistive tech with the slide. */
  tagline: string;
};

const ORANGE_CIRCLE = "/images/processed/orange-circle-cutout.png";
const PEACH_JAR = "/images/processed/jar-peach-chipotle-cutout.png";
const PEACH_WHOLE: ProductImage = {
  src: "/images/processed/peach-whole-cutout.png",
  width: 1000,
  height: 964,
};
const PEACH_SLICE: ProductImage = {
  src: "/images/processed/peach-slice-cutout.png",
  width: 1100,
  height: 1020,
};

const TAN_CIRCLE = "/images/processed/tan-circle-cutout.png";
const PINEAPPLE_JAR = "/images/processed/pineapple-bottle-cutout.png";
const PINEAPPLE_WEDGE: ProductImage = {
  src: "/images/processed/pineapple-wedge-cutout.png",
  width: 1049,
  height: 1100,
};
const PINEAPPLE_CHUNK: ProductImage = {
  src: "/images/processed/pineapple-chunk-cutout.png",
  width: 1100,
  height: 980,
};

const CHERRY_CIRCLE = "/images/processed/cherry-circle-cutout.png";
const HABANERO_JAR = "/images/processed/habanero-bottle-cutout.png";
const CHERRY_PEPPER: ProductImage = {
  src: "/images/processed/cherry-pepper-cutout.png",
  width: 726,
  height: 1100,
};
const CHERRY_GARLIC: ProductImage = {
  src: "/images/processed/cherry-garlic-cutout.png",
  width: 1100,
  height: 1030,
};

const CHERRY4_CIRCLE = "/images/processed/cg4-circle-cutout.png";
const CHERRY4_JAR = "/images/processed/cg4-bottle-cutout.png";
const CHERRY4_CHERRY: ProductImage = {
  src: "/images/processed/cg4-cherry-cutout.png",
  width: 821,
  height: 1100,
};
const CHERRY4_GARLIC: ProductImage = {
  src: "/images/processed/cg4-garlic-cutout.png",
  width: 1100,
  height: 1051,
};

/**
 * Single source of truth for every product slide. Add, remove or reorder
 * entries here and the slider (number, name and artwork) updates.
 */
export const PRODUCTS: Product[] = [
  {
    id: "smoked-peach-01",
    number: "01",
    name: "Smoked Peach Chipotle",
    circle: ORANGE_CIRCLE,
    jar: PEACH_JAR,
    fruit: PEACH_WHOLE,
    piece: PEACH_SLICE,
    emoji: "grin-beam",
    tagline: "Small-batch BBQ sauce with a smoky peach kick.",
  },
  {
    id: "crushed-pineapple-02",
    number: "02",
    name: "Crushed Pineapple Sriracha",
    circle: TAN_CIRCLE,
    jar: PINEAPPLE_JAR,
    fruit: PINEAPPLE_WEDGE,
    piece: PINEAPPLE_CHUNK,
    emoji: "face-sunglasses",
    tagline: "Crushed pineapple, sriracha heat and a sweet tropical kick.",
  },
  {
    id: "crushed-habanero-garlic-03",
    number: "03",
    name: "Crushed Habanero Garlic",
    circle: CHERRY_CIRCLE,
    jar: HABANERO_JAR,
    fruit: CHERRY_PEPPER,
    piece: CHERRY_GARLIC,
    mirrored: true,
    smallFruit: true,
    tagline: "Crushed habanero, roasted garlic and a fiery BBQ kick.",
  },
  {
    id: "crushed-cherry-garlic-04",
    number: "04",
    name: "Crushed Cherry Garlic",
    circle: CHERRY4_CIRCLE,
    jar: CHERRY4_JAR,
    fruit: CHERRY4_CHERRY,
    piece: CHERRY4_GARLIC,
    compactFruit: true,
    tagline: "Crushed cherry, roasted garlic and a savoury BBQ kick.",
  },
];
