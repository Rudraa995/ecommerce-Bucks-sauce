export const PACK_SIZE = 3;
export const PACK_SAVINGS = 50;

/** Background applied behind each bottle thumbnail in the cart + checkout. */
export const PRODUCT_COLORS: Record<string, string> = {
  "crushed-pineapple-02": "#BE8D3F",
  "crushed-habanero-garlic-03": "#F15726",
  "crushed-cherry-garlic-04": "#DA1F27",
  "smoked-peach-01": "#EF8F4A",
};

/** Square-cropped product photography used for checkout order-summary thumbnails. */
export const PRODUCT_IMAGES: Record<string, string> = {
  "crushed-pineapple-02": "/images/processed/pineapple1.png",
  "crushed-habanero-garlic-03": "/images/processed/h1.png",
  "crushed-cherry-garlic-04": "/images/processed/cherry1.png",
  "smoked-peach-01": "/images/processed/peach1.png",
};

export type PricingInputItem = {
  id: string;
  price: number;
  quantity: number;
};

export type PricedLine = {
  id: string;
  quantity: number;
  /** Line price before the 3-pack discount, in cents. */
  originalCents: number;
  /** This line's share of the 3-pack discount, in cents. */
  savingsCents: number;
  /** Line price after its share of the discount, in cents. */
  totalCents: number;
};

export type CartPricing = {
  totalQuantity: number;
  /** Sum of all lines before the 3-pack discount, in cents. */
  subtotalCents: number;
  packCount: number;
  savingsCents: number;
  /** Final merchandise total after the 3-pack discount, in cents. */
  totalCents: number;
  lineItems: PricedLine[];
};

/**
 * Single source of truth for cart discounts. Every complete group of three
 * bottles saves ₹50. The discount is spread evenly across all bottles and the
 * resulting cents are allocated per line so the line totals always add up to
 * the cart total exactly.
 */
export function getCartPricing(items: PricingInputItem[]): CartPricing {
  const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0);
  const packCount = Math.floor(totalQuantity / PACK_SIZE);
  const savingsCents = packCount * PACK_SAVINGS * 100;

  const lineItems: PricedLine[] = items.map((item) => {
    const originalCents = Math.round(item.price * 100) * item.quantity;
    return {
      id: item.id,
      quantity: item.quantity,
      originalCents,
      savingsCents: 0,
      totalCents: originalCents,
    };
  });

  const subtotalCents = lineItems.reduce(
    (sum, line) => sum + line.originalCents,
    0,
  );

  if (savingsCents > 0 && totalQuantity > 0) {
    const baseShare = Math.floor(savingsCents / totalQuantity);
    let remainder = savingsCents - baseShare * totalQuantity;

    for (const line of lineItems) {
      let lineSavings = baseShare * line.quantity;
      if (remainder > 0) {
        // Hand out the leftover cents one by one to the first lines.
        const extra = Math.min(remainder, line.quantity);
        lineSavings += extra;
        remainder -= extra;
      }
      line.savingsCents = lineSavings;
      line.totalCents = line.originalCents - lineSavings;
    }
  }

  const discountedLineTotal = lineItems.reduce(
    (sum, line) => sum + line.totalCents,
    0,
  );

  return {
    totalQuantity,
    subtotalCents,
    packCount,
    savingsCents,
    totalCents: Math.max(0, discountedLineTotal),
    lineItems,
  };
}

export function formatMoney(cents: number) {
  return `₹${(cents / 100).toFixed(2)}`;
}
