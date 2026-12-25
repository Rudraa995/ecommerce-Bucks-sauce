"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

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
};

const CARDS: WeaponCard[] = [
  {
    title: "Crushed Pineapple\nSriracha",
    bg: "#BE8D3F",
    bottle: "/images/processed/pineapple-bottle-cutout.png",
    fruit: "/images/processed/pineapple-chunk-cutout.png",
    fruitStyle: { width: "34%", top: "38%", right: "12%" },
    fruitRotate: 0,
  },
  {
    title: "Crushed Habanero\nGarlic",
    bg: "#F15726",
    bottle: "/images/processed/habanero-bottle-cutout.png",
    fruit: "/images/processed/cherry-pepper-cutout.png",
    fruitStyle: { width: "34%", top: "32%", right: "12%" },
    fruitRotate: 15,
  },
  {
    title: "Crushed Cherry\nGarlic",
    bg: "#DA1F27",
    bottle: "/images/processed/cg4-bottle-cutout.png",
    fruit: "/images/processed/cg4-cherry-cutout.png",
    fruitStyle: { width: "34%", top: "32%", right: "12%" },
    fruitRotate: 30,
  },
  {
    title: "Smoked Peach\nChipotle",
    bg: "#EF8F4A",
    bottle: "/images/processed/jar-peach-chipotle-cutout.png",
    fruit: "/images/processed/peach-slice-cutout.png",
    fruitStyle: { width: "28%", top: "40%", right: "18%" },
  },
];

export function ChooseWeapon() {
  const [hovered, setHovered] = useState<number | null>(null);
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
            ease: "power3.out",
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
        className="font-[var(--font-anton)] uppercase leading-none whitespace-nowrap"
        style={{ fontSize: "9vw", color: "#f5e3c8", lineHeight: 1 }}
      >
        {splitChars("CHOOSE YOUR")}
      </h2>
      <h2
        ref={weaponRef}
        className="font-[var(--font-anton)] uppercase leading-none whitespace-nowrap"
        style={{
          fontSize: "22vw",
          color: "#100b06",
          WebkitTextStroke: "2px #f5e3c8",
          lineHeight: 1,
        }}
      >
        {splitChars("WEAPON")}
      </h2>

      <div className="mt-10 grid w-full grid-cols-4 gap-[13px]">
        {CARDS.map((card, index) => {
          const isHovered = index === 0 && hovered === 0;
          return (
            <div
              key={card.title}
              className="relative aspect-[459/731] overflow-hidden"
              style={{ backgroundColor: card.bg, borderRadius: 12 }}
              onMouseEnter={() => setHovered(index)}
              onMouseLeave={() => setHovered(null)}
            >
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
              {index !== 0 && (
                <motion.div
                  className="pointer-events-none absolute z-0"
                  style={card.fruitStyle}
              animate={{ y: [0, -10, 0] }}
              transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
            >
              <img
                src={card.fruit}
                alt=""
                aria-hidden="true"
                className="h-auto w-full object-contain"
                style={{ transform: `rotate(${card.fruitRotate ?? 0}deg)` }}
              />
            </motion.div>
              )}
            <img
              src={card.bottle}
              alt={`${card.title} sauce bottle`}
              className="pointer-events-none absolute left-1/2 z-20 w-auto -translate-x-1/2 object-contain drop-shadow-[0_18px_22px_rgba(0,0,0,0.35)]"
              style={{ height: isHovered ? "56%" : "62%", bottom: isHovered ? "18%" : "12%", transition: "height 0.5s ease-out, bottom 0.5s ease-out" }}
            />
            <motion.div
              className="pointer-events-none absolute z-1"
              style={{ left: "50%", bottom: isHovered ? "50%" : "46%", width: "65%", x: "-50%", transition: "bottom 0.5s ease-out" }}
              initial={{ scale: 0.6, opacity: 0 }}
              animate={isHovered ? { scale: 1, opacity: 1 } : { scale: 0.6, opacity: 0 }}
              transition={{ duration: 0.5, ease: "easeOut" }}
            >
              <img
                src="/images/processed/bucks-antlers-logo-cutout.png"
                alt=""
                aria-hidden="true"
                className="h-auto w-full object-contain"
              />
            </motion.div>
            <motion.img
              src="/images/processed/pineapple-wedge-cutout.png"
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 z-1 -translate-x-1/2 object-contain"
              style={{ width: "50%", bottom: "68%" }}
              initial={{ scale: 0.7, opacity: 0 }}
              animate={isHovered ? { scale: 1, opacity: 1 } : { scale: 0.7, opacity: 0 }}
              transition={{ duration: 0.5, ease: "easeOut" }}
            />
            {isHovered && (
              <>
                <motion.div
                  className="pointer-events-none absolute z-0"
                  style={{ width: "20%", bottom: "22%", left: "12%" }}
                  initial={{ x: 0, opacity: 0 }}
                  animate={{ x: -12, opacity: 1 }}
                  transition={{ duration: 0.5, ease: "easeOut" }}
                >
                  <img
                    src="/images/processed/pineapple-wedge-cutout.png"
                    alt=""
                    aria-hidden="true"
                    className="h-auto w-full object-contain"
                  />
                </motion.div>

              </>
            )}
            <motion.div
              className="absolute bottom-[4%] left-[6%] right-[6%] z-30 flex flex-col gap-2 max-md:!opacity-100 max-md:!translate-y-0"
              initial={{ y: 20, opacity: 0 }}
              animate={isHovered ? { y: 0, opacity: 1 } : { y: 20, opacity: 0 }}
              transition={{ duration: 0.5, ease: "easeOut" }}
            >
                <div className="flex items-center justify-between rounded-[8px] border border-cream/30 bg-black/20 px-4 py-2">
                  <span
                    style={{
                      fontFamily: "Oswald, sans-serif",
                      fontWeight: 700,
                      fontSize: "clamp(12px, 1.2vw, 18px)",
                      color: "#F5E4C7",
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
                      color: "#F5E4C7",
                    }}
                  >
                    $12.00
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-[8px] border border-cream/30 bg-black/20 px-4 py-2">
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
                  <ArrowRight
                    className="h-4 w-4"
                    style={{ color: "#F5E4C7" }}
                    aria-hidden="true"
                  />
                </div>
              </motion.div>
          </div>
          );
        })}
      </div>
    </section>
  );
}
