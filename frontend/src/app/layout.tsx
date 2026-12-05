import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Oliva Mens & Colive | PG Accommodation in Madhapur",
    template: "%s | Oliva Mens & Colive",
  },
  description: "Oliva Mens & Colive in Madhapur, Hyderabad: 1, 2 and 3 sharing AC/Non-AC rooms, monthly and daily rates, meals and resident facilities.",
  applicationName: "Oliva Mens & Colive",
  openGraph: {
    title: "Oliva Mens & Colive | PG Accommodation in Madhapur",
    description: "Comfortable shared accommodation, meals and resident facilities in Madhapur, Hyderabad.",
    type: "website",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
