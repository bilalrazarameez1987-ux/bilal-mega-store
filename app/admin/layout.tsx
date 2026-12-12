import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./admin.css";

export const metadata: Metadata = {
  title: "Admin Panel | Bilal Mega Store",
  description: "Manage products, pricing and inventory for Bilal Mega Store.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#09090a",
  colorScheme: "dark",
};

export default function AdminLayout({ children }: Readonly<{ children: ReactNode }>) {
  return children;
}
