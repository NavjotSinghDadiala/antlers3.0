import { redirect } from "next/navigation";
import { getServerSession } from "@/lib/auth/session";
import { AntlersLogo } from "@/components/shared/AntlersLogo";
import { GoogleSignInButton } from "@/features/authentication/components/GoogleSignInButton";
import { sanitizeReturnTo } from "@/features/authentication/utils/safe-redirect";

export const metadata = {
  title: "Continue with Google",
  robots: { index: false, follow: false },
};

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ returnTo?: string }>;
}) {
  const params = await searchParams;
  const safeReturnTo = sanitizeReturnTo(params.returnTo, "/dashboard");

  const session = await getServerSession();
  if (session) {
    redirect(safeReturnTo);
  }

  return (
    <section className="antlers-grid-bg flex min-h-dvh items-center justify-center px-6 py-16">
      <div className="glass-panel w-full max-w-md rounded-3xl p-8 text-center shadow-[0_24px_60px_-18px_rgba(36,75,56,0.16)] dark:shadow-[0_24px_80px_rgba(0,0,0,0.5)] sm:p-10">
        <div className="flex justify-center">
          <AntlersLogo size="lg" />
        </div>

        <h1 className="mt-7 font-[family-name:var(--font-playfair)] text-2xl font-bold tracking-tight text-[#29332D] dark:text-[#f5f3ee]">
          Continue to Antlers
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-[#5B665E] dark:text-[#a3b0aa]">
          Sign in with your Google account to resume your action—no passwords or
          forms required.
        </p>

        <div className="mt-8 flex justify-center">
          <GoogleSignInButton
            redirectTo={safeReturnTo}
            variant="primary"
            size="lg"
            className="w-full"
          />
        </div>
      </div>
    </section>
  );
}
