import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

type CheckoutLogoProps = {
  className?: string;
  imageClassName?: string;
};

/** Full Bucks Sauce logo linking back to the storefront home. */
export function CheckoutLogo({
  className,
  imageClassName = "h-[192px]",
}: CheckoutLogoProps) {
  return (
    <Link
      href="/"
      aria-label="Bucks Sauce home"
      className={cn(
        "inline-flex shrink-0 rounded-[6px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F5E4C7]",
        className,
      )}
    >
      <Image
        src="/images/processed/bucks-sauce-logo-cutout.png"
        alt="Bucks Sauce"
        width={760}
        height={900}
        priority
        sizes="220px"
        draggable={false}
        className={cn("w-auto select-none object-contain", imageClassName)}
      />
    </Link>
  );
}
