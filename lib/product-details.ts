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
  bigHeadingLines: string[];
  fruitImage: string;
  heatLevel: 1 | 2 | 3 | 4 | 5;
  heatLabel: string;
  chefStory: string;
  chefList: string[];
  chefIcon: string;
  ingredients: string;
  nutrition: {
    servingSize: string;
    servingsPerContainer: string;
    calories: string;
    totalFat: string;
    totalFatDV: string;
    saturatedFat: string;
    saturatedFatDV: string;
    transFat: string;
    cholesterol: string;
    cholesterolDV: string;
    sodium: string;
    sodiumDV: string;
    totalCarbohydrate: string;
    totalCarbohydrateDV: string;
    dietaryFiber: string;
    dietaryFiberDV: string;
    totalSugars: string;
    addedSugars: string;
    addedSugarsDV: string;
    protein: string;
  };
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
    price: 200,
    accent: "#F0914A",
    bg: "#120C08",
    mainBottle: "/images/processed/peach1.png",
    gallery: [
      "/images/processed/peach2.png",
      "/images/processed/peach3.png",
      "/images/processed/peach5.png",
      "/images/processed/peach6.png",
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
    bigHeadingLines: ["THE SAUCE THAT", "TASTES TOO GOOD", "TO BE TRUE"],
    fruitImage: "/images/processed/peach-whole-cutout.png",
    heatLevel: 3,
    heatLabel: "Medium Heat",
    chefStory:
      "We start with real peaches, add smoky chipotle, garlic and spices, and let them do the work. Sweet first, then smoke, then a little heat. No fake smoke, no heavy syrup. Just a really good BBQ sauce.",
    chefList: [
      "NO PRESERVATIVES",
      "NO ARTIFICIAL FLAVORS",
      "NO HIGH FRUCTOSE CORN SYRUP",
      "SWEET MEETS SMOKE MEETS WOW",
      "MADE BY A CHEF WHO LOVES GOOD SAUCE",
    ],
    chefIcon: "/images/processed/peach-slice-cutout.png",
    ingredients:
      "Crushed Tomatoes (Tomatoes, Tomato Juice, Citric Acid), Real Peaches, Pure Cane Sugar, Apple Cider Vinegar, Chipotle Peppers in Adobo (Chipotle Peppers, Water, Tomato Paste, Vinegar, Sea Salt, Spices), Garlic, Onion, Smoked Paprika, Sea Salt, Black Pepper, Spices.",
    nutrition: {
      servingSize: "2 tbsp (34g)",
      servingsPerContainer: "About 13",
      calories: "45",
      totalFat: "0g",
      totalFatDV: "0%",
      saturatedFat: "0g",
      saturatedFatDV: "0%",
      transFat: "0g",
      cholesterol: "0mg",
      cholesterolDV: "0%",
      sodium: "210mg",
      sodiumDV: "9%",
      totalCarbohydrate: "11g",
      totalCarbohydrateDV: "4%",
      dietaryFiber: "1g",
      dietaryFiberDV: "4%",
      totalSugars: "9g",
      addedSugars: "6g",
      addedSugarsDV: "12%",
      protein: "0g",
    },
  },
  {
    slug: "crushed-pineapple-sriracha",
    id: "crushed-pineapple-02",
    name: "Crushed Pineapple Sriracha",
    price: 200,
    accent: "#BF8E41",
    bg: "#120C08",
    mainBottle: "/images/processed/pineapple1.png",
    gallery: [
      "/images/processed/pineapple2.png",
      "/images/processed/pineapple3.png",
      "/images/processed/pineapple4.png",
      "/images/processed/pineapple5.png",
      "/images/processed/pineapple6.png",
    ],
    mascot: "/images/processed/pineapple-cutout.png",
    logo: LOGO,
    patternBg: "",
    icons: {
      hfc: ICON_HFC,
      gluten: ICON_GLUTEN,
      additives: ICON_ADDITIVES,
      seedOil: ICON_SEED_OIL,
    },
    titleLines: ["CRUSHED", "PINEAPPLE", "SRIRACHA"],
    taglineLines: [
      "MEET THE FLAVOR THAT",
      "MAKES EVERY HOME COOK",
      "LOOK LIKE A CHEF",
    ],
    tasteProfile: [
      "Juicy pineapple comes first",
      "Sriracha heat builds slowly",
      "Clean, balanced, zesty finish",
      "Medium heat: sweet, then warm",
    ],
    pairsWith:
      "BBQ chicken pizza, wings, shrimp skewers, grilled salmon, pork, rice bowls, stir fry, noodles and crispy tofu.",
    bigHeadingLines: ["THE SAUCE THAT", "TASTES TOO GOOD", "TO BE TRUE"],
    fruitImage: "/images/processed/pineapple-cutout.png",
    heatLevel: 3,
    heatLabel: "Medium Heat",
    chefStory:
      "We start with real pineapple, add sriracha, garlic and spices, and keep it simple. Sweet first, then a bright kick of heat. No fake flavor, no heavy syrup. Just a really good sauce.",
    chefList: [
      "NO PRESERVATIVES",
      "NO ARTIFICIAL FLAVORS",
      "NO HIGH FRUCTOSE CORN SYRUP",
      "SWEET MEETS HEAT MEETS WOW",
      "MADE BY A CHEF WHO LOVES GOOD SAUCE",
    ],
    chefIcon: "/images/processed/pineapple-chunk-cutout.png",
    ingredients:
      "Real Pineapple, Distilled Vinegar, Pure Cane Sugar, Red Chili Peppers, Tomato Puree, Roasted Garlic, Lime Juice, Sea Salt, Smoked Paprika, Spices.",
    nutrition: {
      servingSize: "2 tbsp (34g)",
      servingsPerContainer: "About 13",
      calories: "45",
      totalFat: "0g",
      totalFatDV: "0%",
      saturatedFat: "0g",
      saturatedFatDV: "0%",
      transFat: "0g",
      cholesterol: "0mg",
      cholesterolDV: "0%",
      sodium: "195mg",
      sodiumDV: "8%",
      totalCarbohydrate: "11g",
      totalCarbohydrateDV: "4%",
      dietaryFiber: "0g",
      dietaryFiberDV: "0%",
      totalSugars: "9g",
      addedSugars: "5g",
      addedSugarsDV: "10%",
      protein: "0g",
    },
  },
  {
    slug: "crushed-habanero-garlic",
    id: "crushed-habanero-garlic-03",
    name: "Crushed Habanero Garlic",
    price: 200,
    accent: "#F15726",
    bg: "#120C08",
    mainBottle: "/images/processed/h1.png",
    gallery: [
      "/images/processed/h2.png",
      "/images/processed/h3.png",
      "/images/processed/h4.png",
      "/images/processed/h5.png",
      "/images/processed/h6.png",
    ],
    mascot: "/images/processed/cherry-pepper-cutout.png",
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
    bigHeadingLines: ["THE SAUCE THAT", "TASTES TOO GOOD", "TO BE TRUE"],
    fruitImage: "/images/processed/cherry-pepper-cutout.png",
    heatLevel: 5,
    heatLabel: "Fiery Hot",
    chefStory:
      "We start with real ingredients, add heat, garlic and spices, and keep it simple. No fake flavor. Just a really good sauce.",
    chefList: [
      "NO PRESERVATIVES",
      "NO ARTIFICIAL FLAVORS",
      "NO HIGH FRUCTOSE CORN SYRUP",
      "SWEET MEETS HEAT MEETS WOW",
      "MADE BY A CHEF WHO LOVES GOOD SAUCE",
    ],
    chefIcon: "/images/processed/cherry-cutout.png",
    ingredients:
      "Crushed Tomatoes, Habanero Peppers, Roasted Garlic, Apple Cider Vinegar, Pure Cane Sugar, Onion, Lime Juice, Sea Salt, Smoked Paprika, Black Pepper, Spices.",
    nutrition: {
      servingSize: "2 tbsp (34g)",
      servingsPerContainer: "About 13",
      calories: "40",
      totalFat: "0g",
      totalFatDV: "0%",
      saturatedFat: "0g",
      saturatedFatDV: "0%",
      transFat: "0g",
      cholesterol: "0mg",
      cholesterolDV: "0%",
      sodium: "220mg",
      sodiumDV: "10%",
      totalCarbohydrate: "9g",
      totalCarbohydrateDV: "3%",
      dietaryFiber: "1g",
      dietaryFiberDV: "4%",
      totalSugars: "7g",
      addedSugars: "5g",
      addedSugarsDV: "10%",
      protein: "1g",
    },
  },
  {
    slug: "crushed-cherry-garlic",
    id: "crushed-cherry-garlic-04",
    name: "Crushed Cherry Garlic",
    price: 200,
    accent: "#DA1F27",
    bg: "#120C08",
    mainBottle: "/images/processed/cherry1.png",
    gallery: [
      "/images/processed/cherry2.png",
      "/images/processed/cherry3.png",
      "/images/processed/cherry4.png",
      "/images/processed/cherry5.png",
      "/images/processed/cherry6.png",
    ],
    mascot: "/images/processed/cg4-cherry-cutout.png",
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
    bigHeadingLines: ["THE SAUCE THAT", "TASTES TOO GOOD", "TO BE TRUE"],
    fruitImage: "/images/processed/cg4-cherry-cutout.png",
    heatLevel: 1,
    heatLabel: "Mild Heat",
    chefStory:
      "We start with real ingredients, add heat, garlic and spices, and keep it simple. No fake flavor. Just a really good sauce.",
    chefList: [
      "NO PRESERVATIVES",
      "NO ARTIFICIAL FLAVORS",
      "NO HIGH FRUCTOSE CORN SYRUP",
      "SWEET MEETS HEAT MEETS WOW",
      "MADE BY A CHEF WHO LOVES GOOD SAUCE",
    ],
    chefIcon: "/images/processed/cg4-cherry-cutout.png",
    ingredients:
      "Crushed Dark Cherries, Tomato Puree, Apple Cider Vinegar, Roasted Garlic, Pure Cane Sugar, Onion, Sea Salt, Black Pepper, Mild Chili Spices.",
    nutrition: {
      servingSize: "2 tbsp (34g)",
      servingsPerContainer: "About 13",
      calories: "50",
      totalFat: "0g",
      totalFatDV: "0%",
      saturatedFat: "0g",
      saturatedFatDV: "0%",
      transFat: "0g",
      cholesterol: "0mg",
      cholesterolDV: "0%",
      sodium: "185mg",
      sodiumDV: "8%",
      totalCarbohydrate: "12g",
      totalCarbohydrateDV: "4%",
      dietaryFiber: "1g",
      dietaryFiberDV: "4%",
      totalSugars: "10g",
      addedSugars: "5g",
      addedSugarsDV: "10%",
      protein: "0g",
    },
  },
];

export function getProductDetail(slug: string) {
  return PRODUCT_DETAILS.find((p) => p.slug === slug);
}
