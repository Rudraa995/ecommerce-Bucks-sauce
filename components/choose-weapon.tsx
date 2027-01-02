"use client";


import { useEffect, useRef, useState, type CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { gsap, BUCKS_EASE } from "@/lib/gsap";
import { useCart } from "@/components/cart-provider";

function splitChars(text: string) {
  return text.split("").map((char, index) => (
    <span
      key={index}
      className="char inline-block"
      style={{ opacity: 0, willChange: "transform, opacity" }}
    >
      {char === " " ? "\u00A0" : char}
    </span>
  ));
}

type WeaponCard = {
  title: string;
  bg: string;
  bottle: string;
  fruit: string;
  fruitStyle: CSSProperties;
  fruitRotate?: number;
  hoverFruit: string;
  hoverFruitStyle?: CSSProperties;
};

const CARDS: WeaponCard[] = [
  {
    title: "Crushed Pineapple\nSriracha",
    bg: "#BE8D3F",
    bottle: "/images/processed/pineapple-bottle-cutout.png",
    fruit: "/images/processed/pineapple-chunk-cutout.png",
    fruitStyle: { width: "34%", top: "38%", right: "12%" },
    fruitRotate: 0,
    hoverFruit: "/images/processed/pineapple-wedge-cutout.png",
  },
  {
    title: "Crushed Habanero\nGarlic",
    bg: "#F15726",
    bottle: "/images/processed/habanero-bottle-cutout.png",
    fruit: "/images/processed/cherry-pepper-cutout.png",
    fruitStyle: { width: "34%", top: "32%", right: "12%" },
    fruitRotate: 15,
    hoverFruit: "/images/processed/orangle-chilli.png",
    hoverFruitStyle: { width: "40%", left: "10%" },
  },
  {
    title: "Crushed Cherry\nGarlic",
    bg: "#DA1F27",
    bottle: "/images/processed/cg4-bottle-cutout.png",
    fruit: "/images/processed/cg4-cherry-cutout.png",
    fruitStyle: { width: "34%", top: "32%", right: "12%" },
    fruitRotate: 30,
    hoverFruit: "/images/processed/cherry.png",
    hoverFruitStyle: { width: "38%", left: "12%" },
  },
  {
    title: "Smoked Peach\nChipotle",
    bg: "#EF8F4A",
    bottle: "/images/processed/jar-peach-chipotle-cutout.png",
    fruit: "/images/processed/peach-slice-cutout.png",
    fruitStyle: { width: "28%", top: "40%", right: "18%" },
    hoverFruit: "/images/processed/peach-whole-cutout.png",
  },
];

const WEAPON_PRODUCTS = [
  { id: "crushed-pineapple-02", slug: "crushed-pineapple-sriracha", name: "Crushed Pineapple Sriracha", image: "/images/processed/pineapple-bottle-cutout.png", price: 200 },
  { id: "crushed-habanero-garlic-03", slug: "crushed-habanero-garlic", name: "Crushed Habanero Garlic", image: "/images/processed/habanero-bottle-cutout.png", price: 200 },
  { id: "crushed-cherry-garlic-04", slug: "crushed-cherry-garlic", name: "Crushed Cherry Garlic", image: "/images/processed/cg4-bottle-cutout.png", price: 200 },
  { id: "smoked-peach-01", slug: "smoked-peach-chipotle", name: "Smoked Peach Chipotle", image: "/images/processed/jar-peach-chipotle-cutout.png", price: 200 },
];

export function WeaponCards({ className = "" }: { className?: string }) {
  const [hovered, setHovered] = useState<number | null>(null);
  const { addItem } = useCart();

  return (
    <div
      className={`flex w-full snap-x snap-mandatory gap-[13px] overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:grid md:grid-cols-2 md:overflow-visible md:pb-0 lg:grid-cols-4 ${className}`}
    >
      {CARDS.map((card, index) => {
        const isHovered = hovered === index;
        return (
          <div
            key={card.title}
            className="relative aspect-[459/731] w-[72vw] max-w-[320px] shrink-0 snap-center overflow-hidden md:w-auto md:max-w-none"
            style={{ backgroundColor: card.bg, borderRadius: 12 }}
            onMouseEnter={() => setHovered(index)}
            onMouseLeave={() => setHovered(null)}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-2.5 z-[1] rounded-[10px] border border-dashed border-[#F5E4C7]/30"
            />
            <h3
              style={{
                fontFamily: "Oswald, sans-serif",
                fontWeight: 700,
                fontSize: isHovered
                  ? "clamp(16px, 1.6vw, 28px)"
                  : "clamp(20px, 2.2vw, 38px)",
                lineHeight: 0.95,
                textTransform: "uppercase",
                textAlign: "center",
                color: "#F5E4C7",
                margin: 0,
                padding: "40px 16px 0",
                whiteSpace: "pre-line",
                transition: "font-size 0.5s ease-out",
              }}
            >
              {card.title}
            </h3>
            <motion.div
              className="pointer-events-none absolute z-0"
              style={card.fruitStyle}
              initial={false}
              animate={
                isHovered
                  ? { opacity: 0, scale: 0.85 }
                  : { opacity: 1, scale: 1 }
              }
              transition={{ duration: 0.35, ease: "easeOut" }}
            >
              <motion.div
                animate={{ y: [0, -10, 0] }}
                transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
              >
                <Image
                  src={card.fruit}
                  alt=""
                  aria-hidden="true"
                  width={1100}
                  height={1100}
                  sizes="(max-width: 768px) 30vw, 12vw"
                  className="h-auto w-full object-contain"
                  style={{ transform: `rotate(${card.fruitRotate ?? 0}deg)` }}
                />
              </motion.div>
            </motion.div>
            <Image
              src={card.bottle}
              alt={`${card.title} sauce bottle`}
              width={459}
              height={1100}
              sizes="(max-width: 768px) 40vw, 16vw"
              className="pointer-events-none absolute left-1/2 z-20 w-auto -translate-x-1/2 object-contain drop-shadow-[0_18px_22px_rgba(0,0,0,0.35)]"
              style={{
                height: isHovered ? "55%" : "62%",
                bottom: isHovered ? "22%" : "12%",
                transition: "height 0.5s ease-out, bottom 0.5s ease-out",
              }}
            />
            <motion.div
              className="pointer-events-none absolute z-[2]"
              style={{
                left: "50%",
                bottom: isHovered ? "50%" : "46%",
                width: "65%",
                x: "-50%",
                transition: "bottom 0.5s ease-out",
              }}
              initial={{ scale: 0.6, opacity: 0 }}
              animate={isHovered ? { scale: 1, opacity: 1 } : { scale: 0.6, opacity: 0 }}
              transition={{ duration: 0.5, ease: "easeOut" }}
            >
              <Image
                src="/images/processed/bucks-antlers-logo-cutout.png"
                alt=""
                aria-hidden="true"
                width={1100}
                height={624}
                sizes="(max-width: 768px) 50vw, 18vw"
                className="h-auto w-full object-contain"
              />
            </motion.div>
            {isHovered && (
              <motion.div
                className="pointer-events-none absolute z-30"
                style={{ width: "30%", bottom: "33%", left: "17%", ...card.hoverFruitStyle }}
                initial={{ x: -12, y: 8, opacity: 0 }}
                animate={{ x: 0, y: 0, opacity: 1 }}
                transition={{ duration: 0.5, ease: "easeOut" }}
              >
                <Image
                  src={card.hoverFruit}
                  alt=""
                  aria-hidden="true"
                  width={1100}
                  height={1100}
                  sizes="(max-width: 768px) 30vw, 12vw"
                  className="h-auto w-full object-contain"
                />
              </motion.div>
            )}
            <motion.div
              className="absolute bottom-[4%] left-[6%] right-[6%] z-30 flex flex-col gap-2 max-md:!opacity-100 max-md:!translate-y-0"
              initial={{ y: 20, opacity: 0 }}
              animate={isHovered ? { y: 0, opacity: 1 } : { y: 20, opacity: 0 }}
              transition={{ duration: 0.5, ease: "easeOut" }}
            >
              <button
                type="button"
                onClick={() => addItem(WEAPON_PRODUCTS[index])}
                className="flex w-full items-center justify-between rounded-[8px] border border-[#F5E4C7] bg-[#F5E4C7] px-4 py-2"
              >
                <span
                  style={{
                    fontFamily: "Oswald, sans-serif",
                    fontWeight: 700,
                    fontSize: "clamp(12px, 1.2vw, 18px)",
                    color: "#100B06",
                    textTransform: "uppercase",
                  }}
                >
                  Add to cart
                </span>
                <span
                  style={{
                    fontFamily: "Oswald, sans-serif",
                    fontWeight: 700,
                    fontSize: "clamp(12px, 1.2vw, 18px)",
                    color: "#100B06",
                  }}
                >
                  ₹200.00
                </span>
              </button>
              <Link
                href={`/shop/${WEAPON_PRODUCTS[index].slug}`}
                className="flex items-center justify-between rounded-[8px] border border-[#F5E4C7] bg-transparent px-4 py-2 transition-colors hover:bg-[#100B06]/25"
              >
                <span
                  style={{
                    fontFamily: "Oswald, sans-serif",
                    fontWeight: 700,
                    fontSize: "clamp(12px, 1.2vw, 18px)",
                    color: "#F5E4C7",
                    textTransform: "uppercase",
                  }}
                >
                  View product
                </span>
                <ArrowUpRight
                  className="h-4 w-4"
                  style={{ color: "#F5E4C7" }}
                  aria-hidden="true"
                />
              </Link>
            </motion.div>
          </div>
        );
      })}
    </div>
  );
}

export function ChooseWeapon() {
  const sectionRef = useRef<HTMLElement>(null);
  const chooseRef = useRef<HTMLHeadingElement>(null);
  const weaponRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      [chooseRef, weaponRef].forEach((ref) => {
        if (!ref.current) return;
        const chars = ref.current.querySelectorAll<HTMLElement>(".char");
        gsap.fromTo(
          chars,
          { opacity: 0, y: 60 },
          {
            opacity: 1,
            y: 0,
            duration: 0.7,
            ease: BUCKS_EASE,
            stagger: 0.06,
            scrollTrigger: {
              trigger: ref.current,
              start: "top 85%",
              toggleActions: "play none none none",
            },
          },
        );
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      aria-label="Choose your weapon"
      className="flex flex-col items-center justify-center overflow-visible bg-[#100B07] px-4 pt-8 pb-20 text-center"
    >
      <h2
        ref={chooseRef}
        className="choose leading-none whitespace-nowrap"
        style={{ fontSize: "9vw", lineHeight: 1 }}
      >
        {splitChars("CHOOSE YOUR")}
      </h2>
      <h2
        ref={weaponRef}
        className="weapon leading-none whitespace-nowrap"
        style={{
          fontSize: "22vw",
          lineHeight: 1,
        }}
      >
        {splitChars("WEAPON")}
      </h2>

      <WeaponCards className="mt-10" />
    </section>
  );
}
