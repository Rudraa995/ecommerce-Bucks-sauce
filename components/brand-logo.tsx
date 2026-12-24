import Image from "next/image";
import { INTRO_CONFIG } from "@/lib/intro-config";
import { cn } from "@/lib/utils";

type BrandLogoProps = {
  variant?: "header" | "hero";
  className?: string;
};

/**
 * Uses the supplied Bucks Sauce logo with its background removed.
 * Both variants keep the same aspect ratio so the intro logo can scale
 * into the header slot without any visible mismatch.
 */
export function BrandLogo({ variant = "header", className }: BrandLogoProps) {
  const isHero = variant === "hero";
  const { src, width, height } = INTRO_CONFIG.logoImage;

  return (
    <span
      aria-hidden="true"
      className={cn("inline-flex select-none items-center", className)}
    >
      <Image
        src={src}
        alt=""
        width={width}
        height={height}
        priority
        unoptimized
        sizes={isHero ? "(max-width: 768px) 60vw, 25vw" : "64px"}
        className={cn(
          "w-auto object-contain",
          isHero
            ? "h-[clamp(10rem,26vw,21rem)]"
            : "h-[clamp(4.5rem,12vw,6.5rem)] md:h-[clamp(5.5rem,9.6vw,9.5rem)] lg:h-[clamp(6.5rem,11.5vw,13.5rem)]",
        )}
      />
    </span>
  );
}
