"use client";


import { motion, useReducedMotion } from "framer-motion";

const CREAM = "#F5E4C8";
const BG = "#110B07";
const MUSTARD = "#BF8D3E";
const ORANGE = "#F05627";
const RED = "#DB1F26";

const easeCard = [0.22, 1, 0.36, 1] as const;

type ListItem = { bold?: string; text: string };

type CardData = {
  bg: string;
  heading: string;
  items: ListItem[];
  bold: boolean;
};

const MUSTARD_CARD: CardData = {
  bg: MUSTARD,
  heading: "Why carry Bucks Sauce",
  bold: true,
  items: [
    { bold: "A flavor to remember", text: "people talk about it" },
    { bold: "Honest ingredients", text: "names your customers know" },
    { bold: "A bold bottle", text: "glass that stands out on the shelf" },
    { bold: "A real story", text: "chef-made in small batches" },
    { bold: "Repeat buyers", text: "customers come back" },
  ],
};

const ORANGE_CARD: CardData = {
  bg: ORANGE,
  heading: "What our partners get",
  bold: true,
  items: [
    { bold: "Wholesale pricing", text: "healthy margin on every bottle" },
    { bold: "Easy ordering", text: "a simple process" },
    { bold: "Fast turnaround", text: "quick shipping" },
    { bold: "A menu edge", text: "a sauce that sets you apart" },
    { bold: "Great performance", text: "glazes well on wings, ribs and pizza" },
    { bold: "Free customer education", text: "we help people discover it" },
  ],
};

const RED_CARD: CardData = {
  bg: RED,
  heading: "Who Bucks Sauce works for",
  bold: false,
  items: [
    { text: "Specialty food shops" },
    { text: "Farm markets & co-ops" },
    { text: "Breweries & taprooms" },
    { text: "Butcher shops & meat counters" },
    { text: "BBQ joints & pizza shops" },
    { text: "Restaurants that want better than average" },
  ],
};

function CheckIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      aria-hidden="true"
      className="shrink-0"
    >
      <path
        d="M3 8.5l3 3 7-7"
        stroke={CREAM}
        strokeWidth="1.5"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function BigWord({ word, tilt }: { word: string; tilt: number }) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      initial={reduced ? false : { opacity: 0, scale: 0.8 }}
      whileInView={reduced ? undefined : { opacity: 1, scale: 1 }}
      viewport={{ once: true, amount: 0.3 }}
      transition={{ duration: 0.6, ease: "easeOut" }}
      className="flex h-full w-full items-center justify-center"
      style={{ backgroundColor: BG }}
    >
      <span
        className="uppercase"
        style={{
          fontFamily: '"Anton", sans-serif',
          fontSize: "clamp(96px, 13vw, 250px)",
          lineHeight: 1,
          color: CREAM,
          transform: `rotate(${tilt}deg)`,
          display: "inline-block",
        }}
      >
        {word}
      </span>
    </motion.div>
  );
}

function Card({ data }: { data: CardData }) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      initial={reduced ? false : { opacity: 0, y: 60 }}
      whileInView={reduced ? undefined : { opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.7, ease: easeCard }}
      className="flex flex-col p-6 md:p-[2.6vw] md:min-h-[36vw]"
      style={{
        backgroundColor: data.bg,
        borderRadius: "12px",
        color: CREAM,
      }}
    >
      <h3
        className="uppercase"
        style={{
          fontFamily: '"Anton", sans-serif',
          fontSize: "clamp(44px, 6vw, 115px)",
          lineHeight: 0.95,
          color: CREAM,
          textAlign: "left",
        }}
      >
        {data.heading}
      </h3>

      <ul
        className="mt-[4vw] flex flex-col"
        style={{ borderTop: `1px dashed rgba(245,228,200,0.2)` }}
      >
        {data.items.map((item, index) => (
          <motion.li
            key={index}
            initial={reduced ? false : { opacity: 0, x: -20 }}
            whileInView={reduced ? undefined : { opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{
              duration: 0.4,
              delay: index * 0.06,
              ease: easeCard,
            }}
            className="flex items-start gap-[28px]"
            style={{
              paddingTop: "14px",
              paddingBottom: "14px",
              borderTop:
                index === 0
                  ? "none"
                  : `1px dashed rgba(245,228,200,0.2)`,
            }}
          >
            <span style={{ marginTop: "4px" }}>
              <CheckIcon />
            </span>
            <span
              style={{
                fontFamily: "var(--font-inter), Inter, sans-serif",
                fontSize: "clamp(16px, 1.15vw, 22px)",
                lineHeight: 1.5,
                color: CREAM,
              }}
            >
              {data.bold && item.bold ? (
                <>
                  <span style={{ fontWeight: 700 }}>{item.bold}</span>
                  {" \u2014 "}
                  {item.text}
                </>
              ) : (
                item.text
              )}
            </span>
          </motion.li>
        ))}
      </ul>
    </motion.div>
  );
}

export function WholesaleNiche() {
  const rows = [
    {
      key: "why",
      left: <BigWord word="WHY?" tilt={-3} />,
      right: <Card data={MUSTARD_CARD} />,
      leftFirst: true,
    },
    {
      key: "what",
      left: <Card data={ORANGE_CARD} />,
      right: <BigWord word="WHAT?" tilt={2.5} />,
      leftFirst: true,
    },
    {
      key: "who",
      left: <BigWord word="WHO?" tilt={-2} />,
      right: <Card data={RED_CARD} />,
      leftFirst: true,
    },
  ];

  return (
    <section
      aria-label="Why, what, who"
      className="w-full"
      style={{ backgroundColor: BG, padding: "0 13px" }}
    >
      {rows.map((row, index) => (
        <div
          key={row.key}
          className="md:sticky md:top-0"
          style={{
            zIndex: index + 1,
            backgroundColor: BG,
            paddingTop: index === 0 ? 0 : "24px",
          }}
        >
          <div
            className="grid grid-cols-1 md:grid-cols-2"
            style={{ columnGap: "12px" }}
          >
            <div className={row.key === "what" ? "order-2 md:order-1" : "order-1"}>
              {row.left}
            </div>
            <div className={row.key === "what" ? "order-1 md:order-2" : "order-2"}>
              {row.right}
            </div>
          </div>
        </div>
      ))}
    </section>
  );
}
