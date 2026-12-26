import type { LucideIcon } from "lucide-react";
import {
  BookOpen,
  Calendar,
  CheckSquare,
  Compass,
  Gamepad2,
  Gift,
  HandHelping,
  Home,
  Info,
  LayoutDashboard,
  PackageOpen,
  RefreshCw,
  ShieldCheck,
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
        href: "/what-we-offer",
        icon: Compass,
        matchExact: true,
      },
      {
        id: "how-it-works",
        label: "How It Works",
        href: "/how-it-works",
        icon: Info,
        matchExact: true,
      },
      {
        id: "community",
        label: "Community",
        href: "/community",
        icon: Users,
        matchExact: true,
      },
      {
        id: "games",
        label: "Games",
        href: "/games",
        icon: Gamepad2,
        matchExact: true,
      },
      {
        id: "swap-events",
        label: "Swap Events",
        href: "/swap-events",
        icon: RefreshCw,
        matchExact: true,
      },
      {
        id: "blog",
        label: "Blog",
        href: "/blog",
        icon: BookOpen,
        matchExact: true,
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

export const ANTLERS_ADMIN_NAV_GROUP: NavGroup = {
  id: "admin-console",
  label: "Admin Console",
  items: [
    {
      id: "admin-overview",
      label: "Admin Overview",
      href: "/admin",
      icon: ShieldCheck,
      requiresAuth: true,
      matchExact: true,
    },
    {
      id: "admin-moderation",
      label: "Moderation",
      href: "/admin?tab=moderation",
      icon: CheckSquare,
      requiresAuth: true,
    },
    {
      id: "admin-users",
      label: "Members",
      href: "/admin?tab=users",
      icon: Users,
      requiresAuth: true,
    },
    {
      id: "admin-swaps",
      label: "Swap Events",
      href: "/admin?tab=swaps",
      icon: Calendar,
      requiresAuth: true,
    },
    {
      id: "admin-mystery-box",
      label: "Mystery Box",
      href: "/admin/mystery-box",
      icon: Gift,
      requiresAuth: true,
    },
  ],
};
