import Image from "next/image";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { formatINR } from "@/lib/admin/format";
import type { ProductFormInput } from "@/lib/admin/products/types";

export function ProductCardPreview({ input }: { input: ProductFormInput }) {
  const mainImage = input.images[input.mainImageIndex]?.url || input.images[0]?.url;
  const labels = input.labels.filter(Boolean);

  return (
    <div
      className="overflow-hidden rounded-2xl border border-white/10 shadow-[0_18px_48px_rgba(0,0,0,0.28)]"
      style={{ backgroundColor: input.cardBg || "#120C08" }}
    >
      <div className="relative flex aspect-[4/3] items-center justify-center p-6">
        {mainImage ? (
          <Image
            src={mainImage}
            alt={input.name || "Product preview"}
            width={220}
            height={220}
            unoptimized
            className="h-auto max-h-[78%] w-auto object-contain drop-shadow-[0_18px_30px_rgba(0,0,0,0.45)]"
          />
        ) : (
          <div className="flex h-24 w-24 items-center justify-center rounded-2xl border border-dashed border-white/20 text-[12px] text-white/50">
            No image
          </div>
        )}
      </div>
      <div className="space-y-3 bg-black/35 p-5 backdrop-blur-sm">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/60">
            {input.bottleSize || "Bottle size"}
          </p>
          <h3 className="mt-1 text-[18px] font-semibold leading-tight text-white">
            {input.name || "Product name"}
          </h3>
          {input.shortDescription && (
            <p className="mt-1 text-[12.5px] leading-[1.5] text-white/70">
              {input.shortDescription}
            </p>
          )}
        </div>
        <div className="flex items-end gap-2">
          <span className="text-[20px] font-semibold tabular-nums text-white">
            {input.price ? formatINR(Number(input.price)) : "₹0"}
          </span>
          {input.compareAtPrice && Number(input.compareAtPrice) > 0 && (
            <span className="text-[13px] tabular-nums text-white/45 line-through">
              {formatINR(Number(input.compareAtPrice))}
            </span>
          )}
        </div>
        {labels.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {labels.map((label) => (
              <span
                key={label}
                className="rounded-full border border-white/15 bg-[var(--admin-card)]/10 px-2.5 py-1 text-[10.5px] font-medium text-white/85"
              >
                {label}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
