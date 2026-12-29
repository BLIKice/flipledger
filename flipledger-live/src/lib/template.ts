import { MILEAGE_RATE } from "./profit";

export const TEMPLATE_FILENAME = "FlipLedger-Reseller-Profit-Tracker.csv";

export function resellerTemplateCsv(): string {
  const header = [
    "Item Name",
    "Marketplace",
    "Status",
    "Purchase Date",
    "COGS",
    "Sale Date",
    "Sale Price",
    "Fee Rate",
    "Marketplace Fee",
    "Shipping Cost",
    "Miles Driven",
    "Mileage Rate",
    "Mileage Deduction",
    "Other Costs",
    "Total Costs",
    "Net Profit",
    "ROI %",
    "Notes",
  ];

  const examples = [
    [
      "MacBook Air M2",
      "eBay",
      "Sold",
      "2026-11-02",
      "520.00",
      "2026-11-18",
      "749.00",
      "0.1325",
      "99.24",
      "28.00",
      "14",
      MILEAGE_RATE.toFixed(2),
      "10.64",
      "0.00",
      "657.88",
      "91.12",
      "17.52",
      "Example row. Replace with your own flips.",
    ],
    [
      "Milwaukee M18 drill kit",
      "FB Marketplace / Local Cash",
      "Sold",
      "2026-11-08",
      "85.00",
      "2026-11-09",
      "165.00",
      "0.0000",
      "0.00",
      "0.00",
      "22",
      MILEAGE_RATE.toFixed(2),
      "16.72",
      "0.00",
      "101.72",
      "63.28",
      "74.45",
      "Local cash sale. No marketplace fee.",
    ],
    [
      "Vintage leather jacket",
      "Poshmark",
      "Sold",
      "2026-10-21",
      "18.00",
      "2026-11-04",
      "88.00",
      "0.2000",
      "17.60",
      "9.50",
      "6",
      MILEAGE_RATE.toFixed(2),
      "4.56",
      "0.00",
      "49.66",
      "38.34",
      "213.00",
      "Poshmark fee is 20% of sale price.",
    ],
    [
      "Nintendo Switch OLED",
      "Mercari",
      "Sold",
      "2026-11-11",
      "175.00",
      "2026-11-20",
      "265.00",
      "0.1000",
      "26.50",
      "14.00",
      "8",
      MILEAGE_RATE.toFixed(2),
      "6.08",
      "0.00",
      "221.58",
      "43.42",
      "24.81",
      "Mercari fee is about 10%.",
    ],
    [
      "Sony WH-1000XM4",
      "eBay",
      "Unsold",
      "2026-12-01",
      "92.00",
      "",
      "",
      "0.1325",
      "",
      "",
      "",
      MILEAGE_RATE.toFixed(2),
      "",
      "",
      "92.00",
      "",
      "",
      "Unsold inventory. Track COGS until it sells.",
    ],
  ];

  const blanks = Array.from({ length: 12 }, () =>
    ["", "", "Sold", "", "", "", "", "", "", "", "", MILEAGE_RATE.toFixed(2), "", "", "", "", "", ""].join(
      ",",
    ),
  );

  const notes = [
    "",
    "How to use this FlipLedger template",
    "1. Replace the example rows with your own flips. Keep one item per row.",
    "2. Fee Rate guide: eBay 0.1325, Mercari 0.10, Poshmark 0.20, FB Marketplace Shipped 0.10, FB Marketplace / Local Cash 0, Kijiji 0.",
    `3. Mileage Deduction = Miles Driven x Mileage Rate. Current IRS business rate used here: ${MILEAGE_RATE.toFixed(2)} per mile (Jul 1-Dec 31 2026).`,
    "4. Marketplace Fee = Sale Price x Fee Rate. Total Costs = COGS + Marketplace Fee + Shipping Cost + Mileage Deduction + Other Costs.",
    "5. Net Profit = Sale Price - Total Costs. ROI % = Net Profit / COGS x 100.",
    "6. Mark Status as Unsold to keep purchase cost in inventory until the item sells.",
    "7. This template is a tracking aid, not tax advice. Confirm rates and deductions for your situation.",
  ];

  return [
    header.join(","),
    ...examples.map((row) => row.map(csvCell).join(",")),
    ...blanks,
    ...notes.map((line) => csvCell(line)),
  ].join("\n") + "\n";
}

function csvCell(value: string): string {
  if (/[",\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}
