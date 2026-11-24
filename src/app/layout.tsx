import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import "./globals.css";
export const metadata: Metadata = {
  title: {
    default: "Evenly — A little more together",
    template: "%s · Evenly",
  },
  description:
    "A calmer space for student group projects. Find clarity, share the work, and make progress together.",
};
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={GeistSans.variable}>{children}</body>
    </html>
  );
}
