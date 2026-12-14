import { Header } from "@/components/header";
import { HeroBanner } from "@/components/hero-banner";
import { TrustBar } from "@/components/trust-bar";
import { CategoryGrid } from "@/components/category-grid";
import { ProductCatalog } from "@/components/product-catalog";
import { About } from "@/components/about";
import { Contact } from "@/components/contact";
import { Footer } from "@/components/footer";
import { CartDrawer } from "@/components/cart-drawer";
import { WhatsAppFloat } from "@/components/whatsapp-float";

export default function Home() {
  return (
    <>
      <Header />
      <main>
        <HeroBanner />
        <TrustBar />
        <CategoryGrid />
        <ProductCatalog />
        <About />
        <Contact />
      </main>
      <Footer />
      <CartDrawer />
      <WhatsAppFloat />
    </>
  );
}
