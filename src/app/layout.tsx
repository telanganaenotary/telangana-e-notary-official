import type { Metadata } from "next";
import "./globals.css";

// Day 1 empty shell. Day 2 replaces this with the (site) and (studio) root layouts.
export const metadata: Metadata = {
  title: "Telangana eNotary",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
