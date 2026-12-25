"use client";

import { useEffect, useRef } from "react";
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
          fontSize: "30vw",
          color: "#100b06",
          WebkitTextStroke: "2px #f5e3c8",
          lineHeight: 1,
        }}
      >
        {splitChars("WEAPON")}
      </h2>
    </section>
  );
}