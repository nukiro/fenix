import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "fenix",
};

type RootLayoutProps = Readonly<{
  children: ReactNode;
}>;

// Next.js requires a default export.
export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
