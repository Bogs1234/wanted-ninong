import type { Metadata, Viewport } from "next";
import { Baloo_2, Nunito } from "next/font/google";
import { ServiceWorkerRegister } from "@/components/pwa/ServiceWorkerRegister";
import { Providers } from "./providers";
import "./globals.css";

const baloo = Baloo_2({
  variable: "--font-baloo",
  subsets: ["latin"],
  weight: ["700", "800"],
});

const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin"],
  weight: ["600", "700", "800"],
});

export const metadata: Metadata = {
  title: "Wanted: Ninong",
  description: "Hanapin si Ninong! A Christmas game for the whole family.",
  manifest: "/manifest.webmanifest",
  applicationName: "Wanted: Ninong",
  appleWebApp: {
    capable: true,
    title: "Wanted: Ninong",
    statusBarStyle: "default",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#17603A",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${baloo.variable} ${nunito.variable} h-full antialiased`}>
      <body className="min-h-full">
        {/*
          Phone-width column: 390px design, max 480px on desktop.
          overflow-x-clip (not hidden, which would break the sticky nav) so a big headline
          stamping in at 1.8x never makes the page scroll sideways.
        */}
        <div className="relative mx-auto flex min-h-dvh w-full max-w-[480px] flex-col overflow-x-clip bg-cream">
          <Providers>{children}</Providers>
        </div>
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
