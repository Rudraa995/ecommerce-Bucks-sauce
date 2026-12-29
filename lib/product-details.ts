export type ProductDetailImage = string;

export type ProductDetail = {
  slug: string;
  id: string;
  name: string;
  price: number;
  accent: string;
  bg: string;
  mainBottle: string;
  gallery: string[]; // images for arrows (MAIN + GALLERY_2 + GALLERY_3)
  mascot: string;
  logo: string;
  patternBg: string;
  icons: {
    hfc: string;
    gluten: string;
    additives: string;
    seedOil: string;
  };
  titleLines: string[];
  taglineLines: string[];
  tasteProfile: string[];
  pairsWith: string;
};

const LOGO = "/images/processed/bucks-antlers-logo-cutout.png";
const ICON_HFC = "/images/shop/no-hfc.svg";
const ICON_GLUTEN = "/images/shop/gluten-free.svg";
const ICON_ADDITIVES = "/images/shop/no-additives.svg";
const ICON_SEED_OIL = "/images/shop/no-seed-oils.svg";

export const PRODUCT_DETAILS: ProductDetail[] = [
  {
    slug: "smoked-peach-chipotle",
    id: "smoked-peach-01",
    name: "Smoked Peach Chipotle",
    price: 12,
    accent: "#F0914A",
    bg: "#120C08",
    mainBottle: "/images/processed/peach1.png",
    gallery: [
      "/images/processed/peach2.png",
      "/images/processed/peach3.png",
    ],
    mascot: "/images/shop/hero-peach-mascot.png",
    logo: LOGO,
    patternBg: "",
    icons: {
      hfc: ICON_HFC,
      gluten: ICON_GLUTEN,
      additives: ICON_ADDITIVES,
      seedOil: ICON_SEED_OIL,
    },
    titleLines: ["SMOKED", "PEACH", "CHIPOTLE"],
    taglineLines: [
      "MEET THE FLAVOR THAT",
      "TURNS GOOD FOOD",
      "INTO GREAT FOOD",
    ],
    tasteProfile: [
      "Ripe peach comes first",
      "Smoky chipotle follows",
      "A gentle heat builds",
      "Sweet, smoky finish",
    ],
    pairsWith:
      "Ribs, pulled pork, grilled chicken, smoked sausage, brisket, wings, grilled shrimp and meatloaf.",
  },
  {
    slug: "crushed-pineapple-sriracha",
    id: "crushed-pineapple-02",
    name: "Crushed Pineapple Sriracha",
    price: 12,
    accent: "#F0914A",
    bg: "#120C08",
    mainBottle: "/images/processed/pineapple-bottle-cutout.png",
    gallery: [
      "/images/processed/pineapple-bottle-cutout.png",
      "/images/processed/pineapple-bottle-cutout.png",
    ],
    mascot: "/images/processed/apple-mascot-cutout.png",
    logo: LOGO,
    patternBg: "",
    icons: {
      hfc: ICON_HFC,
      gluten: ICON_GLUTEN,
      additives: ICON_ADDITIVES,
      seedOil: ICON_SEED_OIL,
    },
    titleLines: ["CRUSHED", "PINEAPPLE", "SRIRACHA"],
    taglineLines: ["SWEET HEAT", "WITH A", "TROPICAL KICK"],
    tasteProfile: [
      "Pineapple comes first",
      "Sriracha heat follows",
      "Bright tropical finish",
      "Sweet and spicy",
    ],
    pairsWith: "Chicken, pork, shrimp, tacos, rice bowls and grilled vegetables.",
  },
  {
    slug: "crushed-habanero-garlic",
    id: "crushed-habanero-garlic-03",
    name: "Crushed Habanero Garlic",
    price: 12,
    accent: "#F0914A",
    bg: "#120C08",
    mainBottle: "/images/processed/habanero-bottle-cutout.png",
    gallery: [
      "/images/processed/habanero-bottle-cutout.png",
      "/images/processed/habanero-bottle-cutout.png",
    ],
    mascot: "/images/processed/apple-mascot-cutout.png",
    logo: LOGO,
    patternBg: "",
    icons: {
      hfc: ICON_HFC,
      gluten: ICON_GLUTEN,
      additives: ICON_ADDITIVES,
      seedOil: ICON_SEED_OIL,
    },
    titleLines: ["CRUSHED", "HABANERO", "GARLIC"],
    taglineLines: ["FIERY HEAT", "ROASTED", "GARLIC DEPTH"],
    tasteProfile: [
      "Habanero heat comes first",
      "Roasted garlic follows",
      "Bold lingering spice",
      "Savory finish",
    ],
    pairsWith: "Wings, ribs, pizza, burgers and roasted vegetables.",
  },
  {
    slug: "crushed-cherry-garlic",
    id: "crushed-cherry-garlic-04",
    name: "Crushed Cherry Garlic",
    price: 12,
    accent: "#F0914A",
    bg: "#120C08",
    mainBottle: "/images/processed/cg4-bottle-cutout.png",
    gallery: [
      "/images/processed/cg4-bottle-cutout.png",
      "/images/processed/cg4-bottle-cutout.png",
    ],
    mascot: "/images/processed/apple-mascot-cutout.png",
    logo: LOGO,
    patternBg: "",
    icons: {
      hfc: ICON_HFC,
      gluten: ICON_GLUTEN,
      additives: ICON_ADDITIVES,
      seedOil: ICON_SEED_OIL,
    },
    titleLines: ["CRUSHED", "CHERRY", "GARLIC"],
    taglineLines: ["TART CHERRY", "SAVORY", "GARLIC BITE"],
    tasteProfile: [
      "Cherry tartness first",
      "Roasted garlic follows",
      "Balanced heat builds",
      "Savory finish",
    ],
    pairsWith: "Pork, duck, meatballs, charcuterie and grilled cheese.",
  },
];

export function getProductDetail(slug: string) {
  return PRODUCT_DETAILS.find((p) => p.slug === slug);
}
