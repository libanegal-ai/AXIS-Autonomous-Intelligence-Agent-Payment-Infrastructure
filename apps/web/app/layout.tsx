import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AXIS",
  description: "Autonomous intelligence and agent payment infrastructure"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
