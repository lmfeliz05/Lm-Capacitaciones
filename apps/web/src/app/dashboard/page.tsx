import type { Metadata } from "next";
import { DashboardOverview } from "@/components/dashboard/dashboard-overview";

export const metadata: Metadata = {
  title: "Dashboard",
};

export default function DashboardPage() {
  return (
    <section className="py-8 md:py-10">
      <div className="lm-container">
        <DashboardOverview />
      </div>
    </section>
  );
}
