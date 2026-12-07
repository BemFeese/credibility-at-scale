import type { ReactNode } from "react";
import type { Metadata } from "next";

import "./admin.css";

export const metadata: Metadata = {
  title: {
    default: "Administration",
    template: "%s — Administration",
  },
  robots: { index: false, follow: false, nocache: true },
};

export default function AdminRootLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return children;
}
