import type { Metadata } from "next";
import { AdminModerationPanel } from "@/components/admin/admin-moderation-panel";

export const metadata: Metadata = {
  title: "Admin Moderación Cursos",
};

export default function AdminModerationCoursesPage() {
  return <AdminModerationPanel />;
}
