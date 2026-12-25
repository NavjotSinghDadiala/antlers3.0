import type { Item } from "@/types/item";

export const demoItems: Item[] = [
  {
    id: "1",
    slug: "dslr-camera-kit",
    name: "DSLR Camera Kit",
    description:
      "Canon camera with tripod and extra battery for events and travel shoots.",
    image:
      "https://images.unsplash.com/photo-1510127034890-ba27508e9f1c?auto=format&fit=crop&w=1200&q=80",
    location: "Mumbai",
    category: "sports_equipment",
    type: "borrow",
    isAvailable: true,
    owner: { id: "u1", username: "Aarav" },
  },
  {
    id: "2",
    slug: "electric-drill",
    name: "Electric Drill",
    description:
      "Heavy-duty drill with multiple bits. Great for home repair and workshop tasks.",
    image:
      "https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&w=1200&q=80",
    location: "Pune",
    category: "tools",
    type: "borrow",
    isAvailable: true,
    owner: { id: "u2", username: "Isha" },
  },
  {
    id: "3",
    slug: "guitar-beginner-pack",
    name: "Guitar Beginner Pack",
    description: "Acoustic guitar with strap and tuner for beginners.",
    image:
      "https://images.unsplash.com/photo-1510915361894-db8b60106cb1?auto=format&fit=crop&w=1200&q=80",
    location: "Delhi",
    category: "musical_instruments",
    type: "swap",
    isAvailable: true,
    owner: { id: "u3", username: "Rohan" },
  },
];
