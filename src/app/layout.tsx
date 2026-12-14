import type { Metadata, Viewport } from "next";
import { Heebo, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const body = Heebo({ variable: "--ff-body", subsets: ["hebrew", "latin"], weight: ["400", "500", "700", "800"] });
const mono = JetBrains_Mono({ variable: "--ff-mono", subsets: ["latin"], weight: ["500"] });

export const metadata: Metadata = {
  title: { default: "JobHunt", template: "%s · JobHunt" },
  description: "הכנה לראיונות עבודה לסטודנטים להנדסת חשמל, מחשבים ומדעי המחשב.",
};

export const viewport: Viewport = { themeColor: "#0d2a22" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="he" dir="rtl" className={`${body.variable} ${mono.variable} h-full`}>
      <body className="min-h-full bg-paper text-ink">{children}</body>
    </html>
  );
}
