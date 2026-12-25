import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { MotionProvider } from "@/components/providers/MotionProvider";
import { AntlersShell } from "@/components/shell/AntlersShell";
import { AuthProvider } from "@/features/authentication/context/AuthContext";
import { getServerSession } from "@/lib/auth/session";
import { ANTLERS_MEDIA } from "@/lib/media/cloudinary-assets";
import { getSiteUrl } from "@/lib/seo/site-url";
import "./globals.css";

const poppins = localFont({
  src: [
    { path: "./fonts/poppins-300.woff2", weight: "300", style: "normal" },
    { path: "./fonts/poppins-400.woff2", weight: "400", style: "normal" },
    { path: "./fonts/poppins-500.woff2", weight: "500", style: "normal" },
    { path: "./fonts/poppins-600.woff2", weight: "600", style: "normal" },
    { path: "./fonts/poppins-700.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-poppins",
  display: "swap",
  preload: true,
});

const playfair = localFont({
  src: [
    { path: "./fonts/playfair-600.woff2", weight: "600", style: "normal" },
    { path: "./fonts/playfair-700.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-playfair",
  display: "swap",
  preload: false,
});

const montserrat = localFont({
  src: [
    { path: "./fonts/montserrat-600.woff2", weight: "600", style: "normal" },
    { path: "./fonts/montserrat-700.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-montserrat",
  display: "swap",
  preload: false,
});

const APP_URL = getSiteUrl();

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#120f0d",
};

export const metadata: Metadata = {
  metadataBase: new URL(APP_URL),
  applicationName: "Antlers",
  title: {
    default: "Antlers — Where Everything Begins",
    template: "%s | Antlers",
  },
  description:
    "Antlers is a community-driven resource sharing platform for borrowing, lending, donating, and swapping items. Where Everything Begins.",
  icons: {
    icon: "/assets/Antlers_logo.png",
    apple: "/assets/Antlers_logo.png",
  },
  openGraph: {
    type: "website",
    siteName: "Antlers",
    title: "Antlers — Where Everything Begins",
    description:
      "Community-driven borrowing, lending, donating, and item swapping built on trust.",
    url: "/",
    images: [
      {
        url: ANTLERS_MEDIA.logoMedium,
        width: 256,
        height: 256,
        alt: "Antlers Community Resource Sharing",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Antlers — Where Everything Begins",
    description:
      "Community-driven borrowing, lending, donating, and item swapping built on trust.",
    images: [ANTLERS_MEDIA.logoMedium],
  },
  keywords: [
    "Antlers",
    "community sharing",
    "borrow items",
    "lend items",
    "item swap",
    "circular community",
  ],
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await getServerSession();
  const initialUser = session
    ? {
        uid: session.uid,
        email: session.email,
        displayName: session.displayName,
        photoURL: session.photoURL,
        role: session.role,
        isAdmin: session.isAdmin,
      }
    : null;

  return (
    <html
      lang="en"
      className={`${poppins.variable} ${playfair.variable} ${montserrat.variable}`}
    >
      <head>
        <link
          rel="preconnect"
          href="https://res.cloudinary.com"
          crossOrigin="anonymous"
        />
      </head>
      <body className="antialiased">
        <MotionProvider>
          <AuthProvider initialUser={initialUser}>
            <AntlersShell>{children}</AntlersShell>
          </AuthProvider>
        </MotionProvider>
      </body>
    </html>
  );
}
