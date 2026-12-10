import type { Metadata } from "next";
import "@fontsource-variable/space-grotesk";
import "./globals.css";

export const metadata: Metadata = {
  title: "Orbit Grid • Learn CSS Grid",
  description: "Repair an orbital station across 48 interactive CSS Grid missions.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
