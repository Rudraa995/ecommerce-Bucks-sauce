import { ProductSlider } from "@/components/product-slider";

export default function HomePage() {
  return (
    <main
      id="main-content"
      className="-mt-0 pb-0 pt-0 sm:-mt-2 md:-mt-4 lg:-mt-6"
    >
      <div id="hero" className="px-4 sm:px-6 lg:px-10">
        <h1 className="mx-auto w-fit max-w-full origin-top text-center font-display text-[clamp(2.5rem,7vw,8.3rem)] uppercase leading-[0.86] tracking-[0.01em] text-cream [transform:scaleX(1.1)_scaleY(0.94)]">
          <span className="block">
            <span className="hero-outline">The BBQ sauce</span> that
          </span>
          <span className="block">makes other sauces</span>
          <span className="block">insecure</span>
        </h1>
      </div>

      <ProductSlider />
    </main>
  );
}
