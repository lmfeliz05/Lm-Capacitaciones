import type { Metadata } from "next";
import { AdminStudentProgressPanel } from "@/components/admin/admin-student-progress-panel";

export const metadata: Metadata = {
  title: "Admin Reporte de Avance",
};

export default function AdminStudentProgressPage() {
  return <AdminStudentProgressPanel />;
}
