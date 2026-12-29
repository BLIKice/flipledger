export const MILEAGE_RATE = 0.76;
export const MILEAGE_RATE_LABEL = "IRS 2026 H2 business rate, $0.76/mile";

export type MarketplaceId =
  | "ebay"
  | "mercari"
  | "poshmark"
  | "fb_shipped"
  | "fb_local"
  | "kijiji"
  | "local";

export type Marketplace = {
  id: MarketplaceId;
  label: string;
  shortLabel: string;
  feeRate: number;
};

export const MARKETPLACES: Marketplace[] = [
  { id: "ebay", label: "eBay", shortLabel: "eBay", feeRate: 0.1325 },
  { id: "mercari", label: "Mercari", shortLabel: "Mercari", feeRate: 0.1 },
  { id: "poshmark", label: "Poshmark", shortLabel: "Poshmark", feeRate: 0.2 },
  { id: "fb_shipped", label: "FB Marketplace Shipped", shortLabel: "FB Shipped", feeRate: 0.1 },
  { id: "fb_local", label: "FB Marketplace / Local Cash", shortLabel: "Local cash", feeRate: 0 },
  { id: "kijiji", label: "Kijiji", shortLabel: "Kijiji", feeRate: 0 },
  { id: "local", label: "Local / Other", shortLabel: "Local / Other", feeRate: 0 },
];

export const WAITLIST_MARKETPLACES = [
  { id: "ebay", label: "eBay" },
  { id: "facebook", label: "Facebook Marketplace" },
  { id: "mercari", label: "Mercari" },
  { id: "poshmark", label: "Poshmark" },
  { id: "local", label: "Local / Other" },
] as const;

export type WaitlistMarketplaceId = (typeof WAITLIST_MARKETPLACES)[number]["id"];

export type Flip = {
  id: string;
  name: string;
  marketplace: MarketplaceId;
  cogs: number;
  salePrice: number;
  shipping: number;
  miles: number;
};

export type FlipMath = Flip & {
  feeRate: number;
  fees: number;
  mileage: number;
  totalCosts: number;
  netProfit: number;
  roi: number;
};

export function marketplaceById(id: MarketplaceId): Marketplace {
  return MARKETPLACES.find((m) => m.id === id) ?? MARKETPLACES[0];
}

export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function computeFlip(flip: Flip): FlipMath {
  const feeRate = marketplaceById(flip.marketplace).feeRate;
  const salePrice = Math.max(0, flip.salePrice);
  const cogs = Math.max(0, flip.cogs);
  const shipping = Math.max(0, flip.shipping);
  const miles = Math.max(0, flip.miles);
  const fees = roundMoney(salePrice * feeRate);
  const mileage = roundMoney(miles * MILEAGE_RATE);
  const totalCosts = roundMoney(cogs + fees + shipping + mileage);
  const netProfit = roundMoney(salePrice - totalCosts);
  const roi = cogs > 0 ? roundMoney((netProfit / cogs) * 100) : 0;
  return { ...flip, feeRate, fees, mileage, totalCosts, netProfit, roi };
}

export type LedgerSummary = {
  revenue: number;
  costs: number;
  netProfit: number;
  averageRoi: number;
  cogs: number;
};

export function summarize(flips: Flip[]): LedgerSummary {
  const rows = flips.map(computeFlip);
  const revenue = roundMoney(rows.reduce((sum, row) => sum + row.salePrice, 0));
  const costs = roundMoney(rows.reduce((sum, row) => sum + row.totalCosts, 0));
  const netProfit = roundMoney(revenue - costs);
  const cogs = roundMoney(rows.reduce((sum, row) => sum + row.cogs, 0));
  const averageRoi = cogs > 0 ? roundMoney((netProfit / cogs) * 100) : 0;
  return { revenue, costs, netProfit, averageRoi, cogs };
}

export const SAMPLE_FLIPS: Flip[] = [
  {
    id: "sample-macbook",
    name: "MacBook Air M2",
    marketplace: "ebay",
    cogs: 520,
    salePrice: 749,
    shipping: 28,
    miles: 14,
  },
  {
    id: "sample-milwaukee",
    name: "Milwaukee M18 drill kit",
    marketplace: "fb_local",
    cogs: 85,
    salePrice: 165,
    shipping: 0,
    miles: 22,
  },
  {
    id: "sample-jacket",
    name: "Vintage leather jacket",
    marketplace: "poshmark",
    cogs: 18,
    salePrice: 88,
    shipping: 9.5,
    miles: 6,
  },
  {
    id: "sample-switch",
    name: "Nintendo Switch OLED",
    marketplace: "mercari",
    cogs: 175,
    salePrice: 265,
    shipping: 14,
    miles: 8,
  },
];

export const SAMPLE_UNSOLD = [
  { name: "Sony WH-1000XM4", marketplace: "eBay", cogs: 92 },
  { name: "Patagonia fleece", marketplace: "Poshmark", cogs: 24 },
  { name: "DeWalt impact driver", marketplace: "Kijiji", cogs: 55 },
];

export function formatMoney(value: number): string {
  const sign = value < 0 ? "-" : "";
  return `${sign}$${Math.abs(value).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatPct(value: number): string {
  return `${value.toLocaleString("en-US", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })}%`;
}

export function csvEscape(value: string | number): string {
  const text = String(value);
  if (/[",\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export function flipsToCsv(flips: Flip[]): string {
  const header = [
    "Item Name",
    "Marketplace",
    "COGS",
    "Sale Price",
    "Fee Rate",
    "Marketplace Fee",
    "Shipping Cost",
    "Miles Driven",
    "Mileage Rate",
    "Mileage Deduction",
    "Total Costs",
    "Net Profit",
    "ROI %",
  ];
  const rows = flips.map(computeFlip).map((row) =>
    [
      csvEscape(row.name),
      csvEscape(marketplaceById(row.marketplace).label),
      row.cogs.toFixed(2),
      row.salePrice.toFixed(2),
      row.feeRate.toFixed(4),
      row.fees.toFixed(2),
      row.shipping.toFixed(2),
      row.miles.toFixed(1),
      MILEAGE_RATE.toFixed(2),
      row.mileage.toFixed(2),
      row.totalCosts.toFixed(2),
      row.netProfit.toFixed(2),
      row.roi.toFixed(2),
    ].join(","),
  );
  return [header.join(","), ...rows].join("\n") + "\n";
}
