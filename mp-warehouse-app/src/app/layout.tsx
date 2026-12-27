import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MP Warehouse Pro — SPA LED GOLD SK",
  description: "Warehouse management and reconciliation",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ar"
      dir="rtl"
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
