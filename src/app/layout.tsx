import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Paisa | Personal Expense Tracker",
  description: "A personal dashboard for tracking income and expenses."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
