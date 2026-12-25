import type { Metadata } from "next";
import { Inter, Montserrat, Playfair_Display, Plus_Jakarta_Sans, Poppins } from "next/font/google";
import { MotionProvider } from "@/components/providers/MotionProvider";
import { AuthProvider } from "@/features/authentication/context/AuthContext";
import { getServerSession } from "@/lib/auth/session";
import "./globals.css";

const poppins = Poppins({
  subsets: ["latin"],
  variable: "--font-poppins",
  weight: ["300", "400", "500", "600", "700"],
  display: "swap",
});

const montserrat = Montserrat({
  subsets: ["latin"],
  variable: "--font-montserrat",
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
  weight: ["600", "700", "800"],
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Antlers",
    template: "%s | Antlers",
  },
  description:
    "Antlers is a community-driven resource sharing platform for borrowing, lending, and swapping items. Where Everything Begins.",
  icons: {
    icon: "/assets/Antlers_logo.png",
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
      }
    : null;

  return (
    <html
      lang="en"
      className={`${poppins.variable} ${montserrat.variable} ${playfair.variable} ${inter.variable} ${jakarta.variable}`}
    >
      <head>
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css"
        />
        <link
          rel="stylesheet"
          href="https://cdn.materialdesignicons.com/7.4.47/css/materialdesignicons.min.css"
        />
        <link
          rel="stylesheet"
          href="https://cdnjs.cloudflare.com/ajax/libs/animate.css/4.1.1/animate.min.css"
        />
        <link
          rel="stylesheet"
          href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.6.0/css/all.min.css"
        />
      </head>
      <body className="antialiased">
        <MotionProvider>
          <AuthProvider initialUser={initialUser}>{children}</AuthProvider>
        </MotionProvider>
      </body>
    </html>
  );
}
