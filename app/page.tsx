import { Header } from "@/components/header";
import { StoreMarquee } from "@/components/store-marquee";
import { HeroBanner } from "@/components/hero-banner";
import { TrustBar } from "@/components/trust-bar";
import { CategoryGrid } from "@/components/category-grid";
import { About } from "@/components/about";
import { Contact } from "@/components/contact";
import { Footer } from "@/components/footer";
import { CartDrawer } from "@/components/cart-drawer";
import { WhatsAppFloat } from "@/components/whatsapp-float";
import { WelcomeBanner } from "@/components/welcome-banner";
import { listEnabledBannerSlots } from "@/lib/banner-store";
import { getDefaultBannerSlots } from "@/lib/banner-slots";

export const dynamic = "force-dynamic";

export default async function Home() {
  const slots = await listEnabledBannerSlots().catch(() => getDefaultBannerSlots());

  return (
    <>
      <WelcomeBanner />
      <Header />
      <main>
        <StoreMarquee />
        <HeroBanner slots={slots} />
        <TrustBar />
        <CategoryGrid />
        <About />
        <Contact />
      </main>
      <Footer />
      <CartDrawer />
      <WhatsAppFloat />
    </>
  );
}
