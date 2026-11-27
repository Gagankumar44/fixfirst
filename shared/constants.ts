export const CATEGORY_IDS = [
  "computers",
  "smartphones",
  "internet",
  "software",
  "other",
  "unknown",
] as const;

export type CategoryId = (typeof CATEGORY_IDS)[number];

export interface CategoryMeta {
  id: Exclude<CategoryId, "unknown">;
  label: string;
  description: string;
  starters: string[];
}

export const CATEGORIES: CategoryMeta[] = [
  {
    id: "computers",
    label: "Computers & Laptops",
    description: "Slowdowns, overheating, startup, battery, or USB issues",
    starters: [
      "My laptop is getting very hot",
      "My laptop keeps shutting down unexpectedly",
      "My computer is running very slow",
    ],
  },
  {
    id: "smartphones",
    label: "Smartphones",
    description: "Battery drain, charging, app crashes, or storage",
    starters: [
      "My phone battery is draining very quickly",
      "My phone won't charge when plugged in",
      "My phone keeps freezing on apps",
    ],
  },
  {
    id: "internet",
    label: "Internet & Connectivity",
    description: "Wi-Fi drops, slow speeds, Bluetooth, or network errors",
    starters: [
      "My Wi-Fi keeps disconnecting",
      "My Bluetooth headphones won't connect",
      "Internet works on my phone but not my laptop",
    ],
  },
  {
    id: "software",
    label: "Software & Apps",
    description: "Crashes, frozen apps, login errors, or failed updates",
    starters: [
      "An application crashes whenever I open it",
      "A software update keeps failing",
      "An app keeps freezing and not responding",
    ],
  },
  {
    id: "other",
    label: "Other Devices",
    description: "Printers, monitors, headphones, keyboards, appliances",
    starters: [
      "My printer isn't printing anything",
      "My external monitor says no signal",
      "My laptop isn't detecting my USB drive",
    ],
  },
];
