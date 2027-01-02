"use client";


import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AnimatePresence,
  MotionConfig,
  motion,
  type PanInfo,
} from "framer-motion";
import { useParams, useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  Flame,
  Menu,
  Minus,
  Pause,
  Play,
  Plus,
  ShoppingBasket,
  Zap,
} from "lucide-react";
import { PRODUCT_DETAILS, getProductDetail } from "@/lib/product-details";
import { useCart } from "@/components/cart-provider";
import { MobileMenu } from "@/components/mobile-menu";
import { IngredientsSection } from "@/components/ingredients-section";
import { WeaponCards } from "@/components/choose-weapon";
import { Reviews } from "@/components/reviews";
import { SiteFooter } from "@/components/site-footer";

const BEBAS = "var(--font-bebas), 'Bebas Neue', sans-serif";
const OSWALD = "var(--font-oswald), 'Oswald', sans-serif";
const INTER_TIGHT = "var(--font-inter-tight), 'Inter Tight', sans-serif";
const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

const BOTTLE_CUTOUTS: Record<string, string> = {
  "smoked-peach-chipotle": "/images/processed/jar-peach-chipotle-cutout.png",
  "crushed-pineapple-sriracha": "/images/processed/pineapple-bottle-cutout.png",
  "crushed-habanero-garlic": "/images/processed/habanero-bottle-cutout.png",
  "crushed-cherry-garlic": "/images/processed/cg4-bottle-cutout.png",
};

const slideVariants = {
  enter: (direction: number) => ({
    x: direction >= 0 ? "100%" : "-100%",
    opacity: 0.35,
    scale: 1.04,
  }),
  center: {
    x: 0,
    opacity: 1,
    scale: 1,
    transition: { duration: 0.48, ease: EASE_OUT },
  },
  exit: (direction: number) => ({
    x: direction >= 0 ? "-35%" : "35%",
    opacity: 0,
    scale: 0.98,
    transition: { duration: 0.38, ease: EASE_OUT },
  }),
};

export default function ProductDetailPage() {
  const params = useParams();
  const router = useRouter();
  const slug = (params?.slug as string) ?? "";
  const product = useMemo(() => getProductDetail(slug), [slug]);
  const { addItem, openCart, totalQuantity } = useCart();

  const [[imgIndex, direction], setSlide] = useState<[number, number]>([0, 1]);
  const [pack, setPack] = useState<"1" | "3">("1");
  const [qty, setQty] = useState(1);
  const [menuOpen, setMenuOpen] = useState(false);
  const [videoPlaying, setVideoPlaying] = useState(false);
  const [bannerHovered, setBannerHovered] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const images = useMemo(() => {
    if (!product) return [];
    return [product.mainBottle, ...product.gallery].filter(Boolean);
  }, [product]);

  const safeImages = images.length ? images : [""];
  const relatedProducts = useMemo(
    () => PRODUCT_DETAILS.filter((p) => p.slug !== slug),
    [slug],
  );

  useEffect(() => {
    setSlide([0, 1]);
    setPack("1");
    setQty(1);
    setVideoPlaying(false);
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [slug]);

  useEffect(() => {
    if (!product) router.replace("/shop");
  }, [product, router]);

  const goTo = useCallback(
    (nextIdx: number, dir?: number) => {
      if (safeImages.length <= 1) return;
      const wrapped =
        ((nextIdx % safeImages.length) + safeImages.length) % safeImages.length;
      setSlide(([prev]) => [
        wrapped,
        dir !== undefined ? dir : wrapped >= prev ? 1 : -1,
      ]);
    },
    [safeImages.length],
  );

  const goPrev = useCallback(() => goTo(imgIndex - 1, -1), [goTo, imgIndex]);
  const goNext = useCallback(() => goTo(imgIndex + 1, 1), [goTo, imgIndex]);

  const handleDragEnd = (
    _: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo,
  ) => {
    if (safeImages.length <= 1) return;
    if (info.offset.x < -55 || info.velocity.x < -400) {
      goNext();
    } else if (info.offset.x > 55 || info.velocity.x > 400) {
      goPrev();
    }
  };

  const toggleVideo = () => {
    const el = videoRef.current;
    if (!el) return;
    if (el.paused) {
      el.play().catch(() => {});
    } else {
      el.pause();
    }
  };

  if (!product) return null;

  const bottleCount = qty * (pack === "3" ? 3 : 1);
  const fullPrice = product.price * bottleCount;
  const packSavings = Math.floor(bottleCount / 3) * 50;
  const finalPrice = fullPrice - packSavings;

  const handleAddToCart = () => {
    addItem(
      {
        id: product.id,
        name: product.name,
        image: BOTTLE_CUTOUTS[product.slug] ?? product.mainBottle,
        price: product.price,
      },
      bottleCount,
    );
    openCart();
  };

  const currentIdx = imgIndex % safeImages.length;
  const isLongTitle = product.slug === "crushed-pineapple-sriracha";

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#120C08] text-[#F5E4C8]">
        {/* Top promotional marquee banner */}
        <div className="fixed left-0 right-0 top-0 z-40 flex h-[50px] items-center overflow-hidden bg-black text-cream">
          <div
            className="marquee-track flex w-max items-center gap-[56px] whitespace-nowrap text-[20px] uppercase leading-none tracking-[0.08em] sm:text-[22px]"
            style={{ fontFamily: BEBAS, fontWeight: 400 }}
          >
            {Array.from({ length: 8 }, (_, i) => (
              <Link
                key={i}
                href="/shop#build-pack"
                className="flex items-center gap-[56px] transition-opacity hover:opacity-85"
              >
                <span className="flex items-center gap-3">
                  <Zap
                    className="h-4 w-4 text-[#F0914A]"
                    aria-hidden="true"
                  />
                  <span className="text-[#9E9180]">
                    BUILD YOUR OWN 3-PACK &amp;
                  </span>
                  <span className="text-[#F5E4C8]">SAVE ₹50</span>
                </span>
              </Link>
            ))}
          </div>
        </div>

        {/* Floating top-right controls */}
        <div className="fixed right-[10px] top-[10px] z-50 flex gap-[6px]">
          <button
            type="button"
            onClick={openCart}
            aria-label={`Open cart, ${totalQuantity} items`}
            className="group relative flex h-[54px] w-[54px] items-center justify-center rounded-[10px] border-[1.5px] border-[#F5E4C8] bg-[#120C08]/95 text-[#F5E4C8] backdrop-blur-sm transition-colors duration-200 hover:bg-[#F5E4C8] hover:text-[#120C08] sm:h-[60px] sm:w-[60px]"
          >
            <ShoppingBasket className="h-5 w-5" strokeWidth={2.1} />
            <AnimatePresence>
              {totalQuantity > 0 && (
                <motion.span
                  key={totalQuantity}
                  initial={{ scale: 0.4, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.4, opacity: 0 }}
                  className="absolute -right-[5px] -top-[5px] flex h-[22px] min-w-[22px] items-center justify-center rounded-full px-1 text-[11px] font-bold text-[#120C08] shadow"
                  style={{
                    backgroundColor: product.accent,
                    fontFamily: INTER_TIGHT,
                  }}
                >
                  {totalQuantity}
                </motion.span>
              )}
            </AnimatePresence>
          </button>
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Open menu"
            className="flex h-[54px] w-[54px] items-center justify-center rounded-[10px] border-[1.5px] border-[#F5E4C8] bg-[#120C08]/95 text-[#F5E4C8] backdrop-blur-sm transition-colors duration-200 hover:bg-[#F5E4C8] hover:text-[#120C08] sm:h-[60px] sm:w-[60px]"
          >
            <Menu className="h-5 w-5" strokeWidth={2.3} />
          </button>
        </div>

        <MobileMenu open={menuOpen} onClose={() => setMenuOpen(false)} />

        <main id="main-content" className="overflow-x-clip">
          {/* HERO PRODUCT SPLIT SECTION */}
          <section className="mx-auto max-w-[1600px] px-[10px] pt-[60px]">
            <div className="grid grid-cols-1 items-stretch gap-[14px] lg:grid-cols-2">
              {/* LEFT: INTERACTIVE IMAGE GALLERY */}
              <div
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "ArrowLeft") goPrev();
                  if (e.key === "ArrowRight") goNext();
                }}
                aria-label={`${product.name} photo gallery`}
                className="group relative aspect-[3/4] w-full overflow-hidden rounded-[12px] outline-none focus-visible:ring-2 focus-visible:ring-[#F5E4C8] lg:sticky lg:top-[62px] lg:aspect-auto lg:h-[calc(100vh-74px)] lg:min-h-[620px] lg:max-h-[900px]"
                style={{ backgroundColor: product.accent }}
              >
                {/* Logo tab linking home */}
                <Link
                  href="/"
                  aria-label="Bucks Sauce home"
                  className="absolute left-0 top-0 z-30 flex h-[64px] w-[140px] items-center justify-center rounded-br-[12px] bg-[#120C08] transition-transform duration-200 hover:scale-[1.03] sm:h-[70px] sm:w-[152px]"
                >
                  <Image
                    src={product.logo}
                    alt="Bucks Sauce"
                    width={114}
                    height={56}
                    priority
                    className="h-[46px] w-auto object-contain sm:h-[52px]"
                  />
                </Link>

                {/* Animated draggable slide */}
                <AnimatePresence initial={false} custom={direction} mode="popLayout">
                  <motion.div
                    key={`${product.slug}-${currentIdx}`}
                    custom={direction}
                    variants={slideVariants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    drag={safeImages.length > 1 ? "x" : false}
                    dragConstraints={{ left: 0, right: 0 }}
                    dragElastic={0.22}
                    onDragEnd={handleDragEnd}
                    className="absolute inset-0 cursor-grab active:cursor-grabbing"
                  >
                    <Image
                      src={safeImages[currentIdx]}
                      alt={`${product.name} photo ${currentIdx + 1}`}
                      fill
                      priority={currentIdx === 0}
                      sizes="(max-width: 1024px) 100vw, 50vw"
                      className="select-none object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.02]"
                      draggable={false}
                    />
                  </motion.div>
                </AnimatePresence>

                {/* Subtle bottom gradient for controls readability */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-[120px] bg-gradient-to-t from-black/55 via-black/15 to-transparent"
                />

                {/* Prev / Next circular arrows */}
                {safeImages.length > 1 && (
                  <div className="absolute right-[14px] top-1/2 z-30 flex -translate-y-1/2 flex-col gap-[10px] sm:right-[20px]">
                    <button
                      type="button"
                      onClick={goPrev}
                      aria-label="Previous image"
                      className="flex h-[48px] w-[48px] items-center justify-center rounded-full bg-[#F5E4C8] text-[#120C08] shadow-[0_8px_18px_rgba(0,0,0,0.3)] transition-transform duration-200 hover:-translate-y-0.5 hover:scale-105 active:scale-95 sm:h-[58px] sm:w-[58px]"
                    >
                      <ArrowLeft className="h-5 w-5" strokeWidth={2.4} />
                    </button>
                    <button
                      type="button"
                      onClick={goNext}
                      aria-label="Next image"
                      className="flex h-[48px] w-[48px] items-center justify-center rounded-full bg-[#F5E4C8] text-[#120C08] shadow-[0_8px_18px_rgba(0,0,0,0.3)] transition-transform duration-200 hover:translate-y-0.5 hover:scale-105 active:scale-95 sm:h-[58px] sm:w-[58px]"
                    >
                      <ArrowRight className="h-5 w-5" strokeWidth={2.4} />
                    </button>
                  </div>
                )}

                {/* Bottom gallery indicator strip + thumbnails */}
                {safeImages.length > 1 && (
                  <div className="absolute bottom-[14px] left-[14px] right-[14px] z-30 flex items-end justify-between gap-3">
                    <div className="flex items-center gap-2">
                      {safeImages.map((src, i) => {
                        const active = i === currentIdx;
                        return (
                          <button
                            key={`${src}-${i}`}
                            type="button"
                            onClick={() => goTo(i)}
                            aria-label={`View image ${i + 1}`}
                            className={`relative h-[52px] w-[40px] overflow-hidden rounded-[6px] border-2 transition-all duration-200 sm:h-[60px] sm:w-[46px] ${
                              active
                                ? "scale-105 border-[#F5E4C8] opacity-100 shadow-lg"
                                : "border-white/30 opacity-65 hover:opacity-100"
                            }`}
                          >
                            <Image
                              src={src}
                              alt=""
                              fill
                              sizes="50px"
                              className="object-cover"
                            />
                          </button>
                        );
                      })}
                    </div>
                    <span
                      className="rounded-full bg-[#120C08]/80 px-3 py-1 text-[13px] tracking-[0.12em] text-[#F5E4C8] backdrop-blur-sm"
                      style={{ fontFamily: BEBAS }}
                    >
                      {String(currentIdx + 1).padStart(2, "0")} /{" "}
                      {String(safeImages.length).padStart(2, "0")}
                    </span>
                  </div>
                )}
              </div>

              {/* RIGHT: PRODUCT DETAILS & PURCHASE CONTROLS */}
              <div className="relative flex w-full flex-col justify-center overflow-hidden rounded-[12px] px-2 py-8 sm:px-5 lg:px-8 lg:py-10">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{
                    backgroundImage:
                      "url(/images/shop/antler-pattern-circle.svg)",
                    backgroundRepeat: "repeat",
                    opacity: 0.06,
                  }}
                />

                <div className="relative z-10 flex flex-col">
                  {/* Breadcrumb */}
                  <div
                    className="mb-3 flex items-center justify-center gap-2 text-[12px] uppercase tracking-[0.14em] text-[#F5E4C8]/55"
                    style={{ fontFamily: INTER_TIGHT }}
                  >
                    <Link
                      href="/shop"
                      className="transition-colors hover:text-[#F5E4C8]"
                    >
                      Shop
                    </Link>
                    <span>/</span>
                    <span style={{ color: product.accent }}>
                      {product.name}
                    </span>
                  </div>

                  {/* Title + Floating Mascot */}
                  <div className="relative mx-auto w-full max-w-[620px] text-center">
                    <motion.h1
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.55, ease: EASE_OUT }}
                      className="m-0 flex flex-col items-center uppercase text-[#F5E4C8]"
                      style={{
                        fontFamily: BEBAS,
                        fontWeight: 400,
                        fontSize: isLongTitle
                          ? "clamp(58px, 7vw, 102px)"
                          : "clamp(64px, 8vw, 114px)",
                        lineHeight: isLongTitle ? 0.84 : 0.86,
                        letterSpacing: "0.01em",
                      }}
                    >
                      {product.titleLines.map((line, i) => (
                        <motion.span
                          key={line}
                          initial={{ opacity: 0, y: 22 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{
                            duration: 0.5,
                            delay: i * 0.1,
                            ease: EASE_OUT,
                          }}
                          className="block"
                        >
                          {line}
                        </motion.span>
                      ))}
                    </motion.h1>

                    {/* Floating animated mascot */}
                    <motion.div
                      aria-hidden="true"
                      className="pointer-events-none absolute -right-2 bottom-[-18px] w-[88px] sm:right-2 sm:w-[126px] xl:right-[-8px] xl:w-[152px]"
                      animate={{ y: [0, -10, 0], rotate: [-3, 3, -3] }}
                      transition={{
                        duration: 3.4,
                        repeat: Infinity,
                        ease: "easeInOut",
                      }}
                    >
                      <Image
                        src={product.mascot}
                        alt=""
                        width={160}
                        height={160}
                        className="h-auto w-full object-contain drop-shadow-[0_14px_20px_rgba(0,0,0,0.45)]"
                      />
                    </motion.div>
                  </div>

                  {/* Tagline */}
                  <motion.p
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.45, delay: 0.25, ease: EASE_OUT }}
                    className="mx-auto mt-7 text-center uppercase tracking-[0.06em] text-[#F5E4C8]/90"
                    style={{
                      fontFamily: BEBAS,
                      fontSize: "clamp(18px, 1.5vw, 22px)",
                      lineHeight: 1.05,
                    }}
                  >
                    {product.taglineLines.map((line, i) => (
                      <span key={i} className="block">
                        {line}
                      </span>
                    ))}
                  </motion.p>

                  {/* Heat level indicator */}
                  <motion.div
                    initial={{ opacity: 0, scale: 0.94 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.4, delay: 0.32, ease: EASE_OUT }}
                    className="mx-auto mt-5 inline-flex items-center gap-3 rounded-full border border-dashed border-[#F5E4C8]/30 bg-[#1B130D] px-4 py-1.5"
                  >
                    <span
                      className="text-[12px] font-bold uppercase tracking-[0.1em] text-[#F5E4C8]/75"
                      style={{ fontFamily: INTER_TIGHT }}
                    >
                      Heat
                    </span>
                    <div
                      className="flex items-center gap-1"
                      aria-label={`Heat level ${product.heatLevel} out of 5`}
                    >
                      {Array.from({ length: 5 }, (_, i) => {
                        const lit = i < product.heatLevel;
                        return (
                          <Flame
                            key={i}
                            className="h-4 w-4 transition-transform duration-200 hover:scale-125"
                            style={{
                              color: lit ? product.accent : "#3B3128",
                              fill: lit ? product.accent : "transparent",
                            }}
                          />
                        );
                      })}
                    </div>
                    <span
                      className="text-[12px] font-bold uppercase tracking-[0.06em]"
                      style={{
                        color: product.accent,
                        fontFamily: INTER_TIGHT,
                      }}
                    >
                      {product.heatLabel}
                    </span>
                  </motion.div>

                  {/* Taste Profile & Pairs With Cards */}
                  <div className="mt-6 grid grid-cols-1 gap-[12px] sm:grid-cols-2">
                    <motion.div
                      initial={{ opacity: 0, y: 18 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.48,
                        delay: 0.36,
                        ease: EASE_OUT,
                      }}
                      className="rounded-[12px] border border-[#F5E4C8]/80 bg-[#120C08]/60 p-[6px] transition-colors duration-200 hover:border-[#F5E4C8]"
                    >
                      <div className="h-full rounded-[8px] border border-dashed border-[#F5E4C8]/25 p-4 sm:p-5">
                        <h3
                          className="m-0 uppercase leading-none text-[#F5E4C8]"
                          style={{ fontFamily: BEBAS, fontSize: 30 }}
                        >
                          Taste Profile
                        </h3>
                        <ul className="mt-3 space-y-2">
                          {product.tasteProfile.map((item, i) => (
                            <li
                              key={i}
                              className="flex items-start gap-2.5 text-[15px] leading-snug text-[#F5E4C8]/90 sm:text-[16px]"
                              style={{ fontFamily: INTER_TIGHT }}
                            >
                              <span
                                className="mt-[6px] inline-block h-[9px] w-[9px] shrink-0 rounded-full"
                                style={{ backgroundColor: product.accent }}
                              />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </motion.div>

                    <motion.div
                      initial={{ opacity: 0, y: 18 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.48,
                        delay: 0.44,
                        ease: EASE_OUT,
                      }}
                      className="rounded-[12px] border border-[#F5E4C8]/80 bg-[#120C08]/60 p-[6px] transition-colors duration-200 hover:border-[#F5E4C8]"
                    >
                      <div className="h-full rounded-[8px] border border-dashed border-[#F5E4C8]/25 p-4 sm:p-5">
                        <h3
                          className="m-0 uppercase leading-none text-[#F5E4C8]"
                          style={{ fontFamily: BEBAS, fontSize: 30 }}
                        >
                          Pairs With
                        </h3>
                        <p
                          className="mt-3 text-[15px] leading-[1.5] text-[#F5E4C8]/90 sm:text-[16px]"
                          style={{ fontFamily: INTER_TIGHT }}
                        >
                          {product.pairsWith}
                        </p>
                      </div>
                    </motion.div>
                  </div>

                  {/* Clean Label Icons + Purchase Controls */}
                  <motion.div
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.48,
                      delay: 0.52,
                      ease: EASE_OUT,
                    }}
                    className="mt-[12px] grid grid-cols-1 gap-[12px] sm:grid-cols-2"
                  >
                    {/* Clean Label Icons Card */}
                    <div className="flex items-center rounded-[12px] border border-[#F5E4C8]/80 bg-[#120C08]/60 p-4">
                      <div className="grid w-full grid-cols-4 gap-2 sm:grid-cols-2 sm:gap-y-4">
                        {[
                          { icon: product.icons.hfc, label: "NO HFC" },
                          { icon: product.icons.gluten, label: "GLUTEN FREE" },
                          {
                            icon: product.icons.additives,
                            label: "NO ADDITIVES",
                          },
                          {
                            icon: product.icons.seedOil,
                            label: "NO SEED OILS",
                          },
                        ].map((it) => (
                          <div
                            key={it.label}
                            className="group flex flex-col items-center gap-1.5 text-center"
                          >
                            <div className="flex h-[46px] w-[46px] items-center justify-center transition-transform duration-200 group-hover:-translate-y-1 sm:h-[52px] sm:w-[52px]">
                              <Image
                                src={it.icon}
                                alt={it.label}
                                width={52}
                                height={52}
                                className="h-full w-full object-contain"
                              />
                            </div>
                            <span
                              className="text-[11px] font-bold uppercase leading-tight tracking-[0.04em] text-[#F5E4C8]"
                              style={{ fontFamily: INTER_TIGHT }}
                            >
                              {it.label}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Pack / Qty / Add to Cart */}
                    <div className="flex flex-col justify-between gap-[12px]">
                      <div className="flex h-[72px] items-center rounded-[12px] border border-[#F5E4C8]/80 bg-[#120C08]/80">
                        <div className="relative flex h-full flex-1 items-center">
                          <select
                            aria-label="Select pack size"
                            value={pack}
                            onChange={(e) =>
                              setPack(e.target.value as "1" | "3")
                            }
                            className="h-full w-full appearance-none bg-transparent pl-4 pr-9 text-[16px] font-medium text-[#F5E4C8] outline-none sm:text-[17px]"
                            style={{ fontFamily: INTER_TIGHT }}
                          >
                            <option
                              value="1"
                              className="bg-[#120C08] text-[#F5E4C8]"
                            >
                              1 bottle (16oz)
                            </option>
                            <option
                              value="3"
                              className="bg-[#120C08] text-[#F5E4C8]"
                            >
                              3-pack (Save ₹50)
                            </option>
                          </select>
                          <ChevronDown
                            aria-hidden="true"
                            className="pointer-events-none absolute right-3 h-4 w-4 text-[#F5E4C8]/70"
                          />
                        </div>

                        <div className="h-[60%] w-[1px] bg-[#F5E4C8]/30" />

                        <div className="flex h-full items-center gap-3 px-4">
                          <button
                            type="button"
                            onClick={() => setQty((q) => Math.max(1, q - 1))}
                            disabled={qty <= 1}
                            aria-label="Decrease quantity"
                            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#F5E4C8]/30 text-[#F5E4C8] transition-colors hover:bg-[#F5E4C8] hover:text-[#120C08] disabled:cursor-not-allowed disabled:opacity-35"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span
                            className="min-w-[18px] text-center text-[18px] font-semibold"
                            style={{ fontFamily: INTER_TIGHT }}
                          >
                            {qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => setQty((q) => q + 1)}
                            aria-label="Increase quantity"
                            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#F5E4C8]/30 text-[#F5E4C8] transition-colors hover:bg-[#F5E4C8] hover:text-[#120C08]"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      <motion.button
                        type="button"
                        onClick={handleAddToCart}
                        whileHover={{ scale: 1.015 }}
                        whileTap={{ scale: 0.98 }}
                        className="group relative flex h-[74px] w-full items-center justify-between overflow-hidden rounded-[12px] px-6 text-[#120C08] shadow-[0_14px_28px_rgba(0,0,0,0.35)]"
                        style={{
                          backgroundColor: product.accent,
                          fontFamily: BEBAS,
                          fontSize: 28,
                          letterSpacing: "0.04em",
                        }}
                      >
                        <span className="flex items-center gap-2">
                          <span>ADD TO CART</span>
                          {packSavings > 0 && (
                            <span
                              className="rounded-full bg-[#120C08] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.06em] text-[#F5E4C8]"
                              style={{ fontFamily: INTER_TIGHT }}
                            >
                              Save ₹{packSavings}
                            </span>
                          )}
                        </span>
                        <span className="flex items-center gap-2.5">
                          {packSavings > 0 && (
                            <span className="text-[20px] opacity-55 line-through">
                              ₹{fullPrice.toFixed(2)}
                            </span>
                          )}
                          <span>₹{finalPrice.toFixed(2)}</span>
                        </span>
                      </motion.button>
                    </div>
                  </motion.div>
                </div>
              </div>
            </div>
          </section>

          {/* 3-PACK PROMO BANNER */}
          <section className="mx-auto max-w-[1600px] px-[10px] pt-[20px]">
            <Link
              href="/shop#build-pack"
              onMouseEnter={() => setBannerHovered(true)}
              onMouseLeave={() => setBannerHovered(false)}
              className="group block rounded-[14px] bg-[#262219] p-[10px] transition-colors duration-300 hover:bg-[#2E291E]"
            >
              <div className="flex flex-col items-center justify-between gap-6 rounded-[10px] border border-dashed border-[#5A5344] px-6 py-8 sm:px-10 md:flex-row md:py-10 lg:px-16">
                <div className="flex flex-col items-center gap-6 sm:flex-row sm:gap-10">
                  {/* Animated 3-bottle fan */}
                  <div className="relative h-[142px] w-[178px] shrink-0">
                    <Image
                      src="/images/processed/pineapple-bottle-cutout.png"
                      alt=""
                      width={74}
                      height={138}
                      className="absolute bottom-0 left-0 h-[132px] w-auto object-contain drop-shadow-[0_12px_18px_rgba(0,0,0,0.45)] transition-transform duration-300 ease-out"
                      style={{
                        transform: bannerHovered
                          ? "translateX(-12px) rotate(-14deg)"
                          : "translateX(0) rotate(-7deg)",
                        zIndex: 1,
                      }}
                    />
                    <Image
                      src="/images/processed/jar-peach-chipotle-cutout.png"
                      alt=""
                      width={82}
                      height={150}
                      className="absolute bottom-0 left-[48px] h-[144px] w-auto object-contain drop-shadow-[0_16px_22px_rgba(0,0,0,0.5)] transition-transform duration-300 ease-out"
                      style={{
                        transform: bannerHovered
                          ? "translateY(-10px) scale(1.06)"
                          : "translateY(0) scale(1)",
                        zIndex: 3,
                      }}
                    />
                    <Image
                      src="/images/processed/habanero-bottle-cutout.png"
                      alt=""
                      width={74}
                      height={138}
                      className="absolute bottom-0 right-0 h-[132px] w-auto object-contain drop-shadow-[0_12px_18px_rgba(0,0,0,0.45)] transition-transform duration-300 ease-out"
                      style={{
                        transform: bannerHovered
                          ? "translateX(12px) rotate(14deg)"
                          : "translateX(0) rotate(7deg)",
                        zIndex: 2,
                      }}
                    />
                  </div>

                  <div
                    className="text-center uppercase sm:text-left"
                    style={{
                      fontFamily: BEBAS,
                      fontSize: "clamp(42px, 5vw, 72px)",
                      lineHeight: 0.88,
                      color: "#F5E4C8",
                    }}
                  >
                    <div>BUY A 3-PACK &amp;</div>
                    <div
                      style={{
                        color: "transparent",
                        WebkitTextStroke: "1.6px #F5E4C8",
                      }}
                    >
                      SAVE ₹50
                    </div>
                  </div>
                </div>

                <span
                  aria-hidden="true"
                  className="flex h-[84px] w-[84px] shrink-0 items-center justify-center rounded-full bg-[#3A352A] text-[#F5E4C8] transition-all duration-300 group-hover:translate-x-2 group-hover:bg-[#F5E4C8] group-hover:text-[#120C08] md:h-[112px] md:w-[112px]"
                >
                  <ArrowRight className="h-9 w-9 md:h-11 md:w-11" strokeWidth={2} />
                </span>
              </div>
            </Link>
          </section>

          {/* BIG STATEMENT HEADING */}
          <section className="px-[16px] pb-[90px] pt-[100px] md:pb-[120px] md:pt-[140px]">
            <div className="relative mx-auto w-fit max-w-full text-center">
              <h2
                className="m-0 uppercase text-[#F5E4C8]"
                style={{
                  fontFamily: BEBAS,
                  fontWeight: 400,
                  fontSize: "clamp(48px, 10vw, 118px)",
                  lineHeight: 0.88,
                }}
              >
                {product.bigHeadingLines.map((line, i) => (
                  <motion.span
                    key={line}
                    initial={{ opacity: 0, y: 28 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.3 }}
                    transition={{
                      duration: 0.55,
                      delay: i * 0.1,
                      ease: EASE_OUT,
                    }}
                    className="block"
                  >
                    {line}
                  </motion.span>
                ))}
              </h2>

              <motion.div
                aria-hidden="true"
                animate={{ y: [0, -12, 0], rotate: [-4, 4, -4] }}
                transition={{
                  duration: 3.8,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
                className="pointer-events-none mx-auto mt-4 w-[90px] md:absolute md:bottom-[-24px] md:right-[-56px] md:mt-0 md:w-[128px]"
              >
                <Image
                  src={product.fruitImage}
                  alt=""
                  width={130}
                  height={130}
                  className="h-auto w-full object-contain drop-shadow-[0_14px_22px_rgba(0,0,0,0.45)]"
                />
              </motion.div>
            </div>
          </section>

          {/* CHEF STORY & VIDEO SECTION */}
          <section className="mx-auto max-w-[1600px] px-[10px]">
            <div className="grid grid-cols-1 items-stretch gap-[16px] lg:grid-cols-2 lg:gap-[24px]">
              {/* Video column */}
              <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[12px] bg-[#1A130D] sm:aspect-[1/1] lg:aspect-auto lg:min-h-[620px]">
                <video
                  ref={videoRef}
                  src="/videos/Video-1040.mp4"
                  poster="/videos/shef%20video.webp"
                  className="h-full w-full object-cover"
                  playsInline
                  controls={videoPlaying}
                  onPlay={() => setVideoPlaying(true)}
                  onPause={() => setVideoPlaying(false)}
                  onEnded={() => setVideoPlaying(false)}
                />
                {!videoPlaying && (
                  <button
                    type="button"
                    onClick={toggleVideo}
                    aria-label="Play chef story video"
                    className="group absolute left-1/2 top-1/2 flex h-[86px] w-[86px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-[1.5px] border-[#F5E4C8] bg-[#120C08]/85 text-[#F5E4C8] backdrop-blur-sm transition-transform duration-200 hover:scale-110 active:scale-95"
                  >
                    <span className="pointer-events-none absolute inset-0 animate-ping rounded-full border border-[#F5E4C8]/40 opacity-60 [animation-duration:2.6s]" />
                    <Play className="ml-1 h-8 w-8 fill-[#F5E4C8]" />
                  </button>
                )}
                {videoPlaying && (
                  <button
                    type="button"
                    onClick={toggleVideo}
                    aria-label="Pause chef story video"
                    className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full bg-[#120C08]/75 text-[#F5E4C8] opacity-0 backdrop-blur-sm transition-opacity duration-200 hover:opacity-100 focus-visible:opacity-100"
                  >
                    <Pause className="h-5 w-5" />
                  </button>
                )}
              </div>

              {/* Story & dashed checklist */}
              <motion.div
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.6, ease: EASE_OUT }}
                className="flex flex-col justify-between gap-10 rounded-[12px] border border-dashed border-[#4A4238] bg-[#160F0A]/70 p-6 sm:p-8 lg:p-10"
              >
                <p
                  className="m-0 text-[#F5E4C8]"
                  style={{
                    fontFamily: INTER_TIGHT,
                    fontSize: "clamp(24px, 2.8vw, 40px)",
                    lineHeight: 1.15,
                    letterSpacing: "-0.02em",
                  }}
                >
                  {product.chefStory}
                </p>

                <div>
                  {product.chefList.map((item, i) => (
                    <motion.div
                      key={item}
                      initial={{ opacity: 0, x: -16 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true, amount: 0.3 }}
                      transition={{
                        duration: 0.42,
                        delay: i * 0.06,
                        ease: EASE_OUT,
                      }}
                      className="group flex min-h-[52px] items-center gap-4 border-b border-dashed border-[#4A4238] py-2.5 first:border-t"
                    >
                      <Image
                        src={product.chefIcon}
                        alt=""
                        width={22}
                        height={22}
                        className="ml-1 h-[22px] w-[22px] shrink-0 object-contain transition-transform duration-300 group-hover:rotate-12 group-hover:scale-125"
                      />
                      <span
                        className="uppercase tracking-[0.02em] text-[#F5E4C8]"
                        style={{
                          fontFamily: OSWALD,
                          fontSize: "clamp(15px, 1.4vw, 20px)",
                        }}
                      >
                        {item}
                      </span>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            </div>
          </section>

          {/* COMPLETE INGREDIENTS & NUTRITION DECK */}
          <IngredientsSection product={product} />

          {/* CHOOSE YOUR WEAPON */}
          <div className="mx-[10px]">
            <div className="border-t border-dashed border-[#4A4238]" />
          </div>
          <div className="px-[10px]" style={{ paddingTop: 130 }}>
            <div className="mx-auto flex max-w-[1536px] items-center justify-between gap-[20px] max-[899px]:flex-col max-[899px]:items-start">
              <h2
                style={{
                  fontFamily: "var(--font-bebas), 'Bebas Neue', sans-serif",
                  fontWeight: 400,
                  fontSize: "clamp(48px, 12vw, 112px)",
                  color: "#F5E4C8",
                  margin: 0,
                  width: "100%",
                  maxWidth: 880,
                }}
              >
                CHOOSE YOUR WEAPON
              </h2>
              <Link
                href="/shop"
                className="group inline-flex h-[72px] w-[492px] max-[899px]:w-full items-center justify-between rounded-[10px] bg-[#F5E4C8] px-[20px] text-[#120C08] transition-transform duration-200"
              >
                <span
                  style={{
                    fontFamily: "var(--font-bebas), 'Bebas Neue', sans-serif",
                    fontWeight: 400,
                    fontSize: 26,
                  }}
                >
                  VIEW ALL PRODUCTS
                </span>
                <span className="transition-transform duration-200 group-hover:translate-x-[6px]">→</span>
              </Link>
            </div>
            <div className="mt-[88px]">
              <WeaponCards />
            </div>
          </div>

          {/* REVIEWS MARQUEE */}
          <Reviews />
        </main>

        <SiteFooter />
      </div>
    </MotionConfig>
  );
}
