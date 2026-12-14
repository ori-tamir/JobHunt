import type { Metadata } from "next";
import { Assistant, Frank_Ruhl_Libre } from "next/font/google";
import "./globals.css";

const body = Assistant({ variable: "--ff-body", subsets: ["hebrew", "latin"], weight: ["400", "500", "600", "700"] });
const display = Frank_Ruhl_Libre({ variable: "--ff-display", subsets: ["hebrew", "latin"], weight: ["500", "700"] });

export const metadata: Metadata = {
  title: { default: "JobHunt", template: "%s · JobHunt" },
  description: "הכנה לראיונות עבודה לסטודנטים להנדסת חשמל, מחשבים ומדעי המחשב.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="he" dir="rtl" className={`${body.variable} ${display.variable} h-full`}>
      <body className="min-h-full bg-paper text-ink">{children}</body>
    </html>
  );
}
