import type { Metadata } from "next";
import { MotionProvider } from "@/components/providers/MotionProvider";
import { AntlersShell } from "@/components/shell/AntlersShell";
import { AuthProvider } from "@/features/authentication/context/AuthContext";
import { getServerSession } from "@/lib/auth/session";
import "./globals.css";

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
        isAdmin: session.isAdmin,
      }
    : null;

  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Montserrat:wght@400;500;600;700&family=Playfair+Display:wght@600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Poppins:wght@300;400;500;600;700&display=swap"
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
