import type { Metadata } from "next";
import { Montserrat, Open_Sans } from "next/font/google";

import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

const openSans = Open_Sans({
  variable: "--font-w3-kop",
  subsets: ["latin"],
  weight: ["700", "800"],
  display: "swap",
});

const montserrat = Montserrat({
  variable: "--font-w3-body",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Winter3Daagse Visual Radio",
  description:
    "Broadcast overlays, now playing en regietafel voor Winter3Daagse Visual Radio.",
};

export default function RootLayout({
  children,
}: LayoutProps<"/">) {
  return (
    <html
      lang="nl"
      className={`${openSans.variable} ${montserrat.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-transparent font-sans text-w3-nacht">
        {children}
        <Toaster />
      </body>
    </html>
  );
}
