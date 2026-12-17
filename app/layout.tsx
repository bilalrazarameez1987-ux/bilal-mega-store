import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { ProductProvider } from "@/components/product-provider";
import { StoreProvider } from "@/components/store-provider";
import { FestiveLights } from "@/components/festive-lights";
import { Toast } from "@/components/toast";
import "./globals.css";

export const metadata: Metadata = {
  title: "Bilal Mega Store | Premium Watches in Pakistan",
  description:
    "Shop AL HERMAIN premium couple watches with day & date displays, diamond-cut details and gift-ready packaging. Delivered across Pakistan.",
};

export const viewport: Viewport = {
  themeColor: "#09090a",
  colorScheme: "dark",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <ProductProvider>
          <StoreProvider>
            <FestiveLights />
            {children}
            <Toast />
          </StoreProvider>
        </ProductProvider>
      </body>
    </html>
  );
}
