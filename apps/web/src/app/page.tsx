import { FeaturedCoursesSection } from "@/components/marketing/featured-courses-section";
import { HeroSection } from "@/components/marketing/hero-section";
import { RoutesSection } from "@/components/marketing/routes-section";
import { TrustSection } from "@/components/marketing/trust-section";
import { fetchPublicCoursesWithFallback } from "@/lib/courses-api";

export default async function Home() {
  const courses = await fetchPublicCoursesWithFallback();

  return (
    <div className="py-8 md:py-12">
      <main className="lm-container space-y-10">
        <HeroSection />
        <TrustSection />
        <RoutesSection />
        <FeaturedCoursesSection courses={courses} />
      </main>
    </div>
  );
}
