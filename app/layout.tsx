import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://readme-maker.kayanshah.com"),
  title: "README Maker — Build a GitHub Profile README",
  description: "Create, preview, and download a polished GitHub profile README with Kayan Shah's free README Maker.",
  alternates: { canonical: "/" },
  icons: {
    icon: "/ks-favicon-32.png",
    apple: "/ks-logo-180.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
