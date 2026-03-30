import type { Metadata } from "next";
import { AdminCategoriesPanel } from "@/components/admin/admin-categories-panel";

export const metadata: Metadata = {
  title: "Admin Categorías",
};

export default function AdminCategoriesPage() {
  return <AdminCategoriesPanel />;
}
