import type { Metadata } from "next";
import { cookies } from "next/headers";
import { AppRouterCacheProvider } from "@mui/material-nextjs/v16-appRouter";
import Providers from "./providers";
import { AuthGate, AuthProvider } from "@/components/Auth";
import NavBar from "@/components/NavBar";
import { LANGUAGE_COOKIE, LOCALE, MESSAGES, parseLanguage } from "@/lib/i18n";

const readLanguage = async () => parseLanguage((await cookies()).get(LANGUAGE_COOKIE)?.value);

export async function generateMetadata(): Promise<Metadata> {
  const t = MESSAGES[await readLanguage()];
  return { title: t.appName, description: t.appDescription };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const language = await readLanguage();
  return (
    <html lang={LOCALE[language]}>
      <body>
        <AppRouterCacheProvider>
          <Providers language={language}>
            <AuthProvider>
              <NavBar />
              <main style={{ padding: "clamp(8px, 2vw, 16px)" }}>
                <AuthGate>{children}</AuthGate>
              </main>
            </AuthProvider>
          </Providers>
        </AppRouterCacheProvider>
      </body>
    </html>
  );
}
