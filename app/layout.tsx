import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Polygon Drawer",
  description: "Draw polygons in 3D with Three.js",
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
