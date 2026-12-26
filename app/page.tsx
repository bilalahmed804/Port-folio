import { Contact } from "@/components/contact";
import { Experience } from "@/components/experience";
import { Hero } from "@/components/hero";
import { RideProvider } from "@/components/ride/ride-provider";
import { SiteHeader } from "@/components/site-header";
import { Stack } from "@/components/stack";
import { Work } from "@/components/work";

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main id="top">
        <RideProvider>
          <Hero />
          <Work />
        </RideProvider>
        <Stack />
        <Experience />
        <Contact />
      </main>
    </>
  );
}
