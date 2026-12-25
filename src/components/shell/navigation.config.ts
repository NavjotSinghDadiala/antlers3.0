import type { LucideIcon } from "lucide-react";
import {
  BookOpen,
  Compass,
  Gamepad2,
  HandHelping,
  Home,
  Info,
  LayoutDashboard,
  PackageOpen,
  Sparkles,
  Users,
} from "lucide-react";

export interface NavItem {
  id: string;
  label: string;
  href: string;
  icon: LucideIcon;
  external?: boolean;
  /** If true, unauthenticated clicks initiate Google Sign-In and resume to href */
  requiresAuth?: boolean;
  /** Match exact path or prefix for active state */
  matchExact?: boolean;
}

export interface NavGroup {
  id: string;
  label: string;
  items: NavItem[];
}

export const ANTLERS_NAV_GROUPS: NavGroup[] = [
  {
    id: "explore",
    label: "Explore",
    items: [
      {
        id: "landing",
        label: "Welcome",
        href: "/",
        icon: Sparkles,
        matchExact: true,
      },
      {
        id: "home",
        label: "Discover",
        href: "/home",
        icon: Home,
        matchExact: true,
      },
      {
        id: "what-we-offer",
        label: "What We Offer",
        href: "/home#available-items",
        icon: Compass,
      },
      {
        id: "how-it-works",
        label: "How It Works",
        href: "/home#hero",
        icon: Info,
      },
      {
        id: "community",
        label: "Community",
        href: "/home#available-items",
        icon: Users,
      },
      {
        id: "blog",
        label: "Blog",
        href: "https://blog.antlers.click/",
        icon: BookOpen,
        external: true,
      },
    ],
  },
  {
    id: "participate",
    label: "Participate",
    items: [
      {
        id: "borrow",
        label: "Borrow",
        href: "/dashboard?intent=borrow",
        icon: PackageOpen,
        requiresAuth: true,
      },
      {
        id: "lend",
        label: "Lend",
        href: "/dashboard?intent=lend",
        icon: HandHelping,
        requiresAuth: true,
      },
      {
        id: "swap",
        label: "Swap Game",
        href: "/dashboard?intent=swap",
        icon: Gamepad2,
        requiresAuth: true,
      },
      {
        id: "dashboard",
        label: "Dashboard",
        href: "/dashboard",
        icon: LayoutDashboard,
        requiresAuth: true,
        matchExact: true,
      },
    ],
  },
];
