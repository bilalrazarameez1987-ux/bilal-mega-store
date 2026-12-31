import { unstable_cache } from "next/cache";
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

export const revalidate = 300;

const getCachedEnabledBannerSlots = unstable_cache(
  async () => listEnabledBannerSlots(),
  ["enabled-banner-slots"],
  { tags: ["banners"], revalidate: 300 },
);

export default async function Home() {
  const slots = await getCachedEnabledBannerSlots().catch(() => getDefaultBannerSlots());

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
