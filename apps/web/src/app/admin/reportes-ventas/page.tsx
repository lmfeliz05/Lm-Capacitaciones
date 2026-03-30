import type { Metadata } from "next";
import { AdminSalesReportPanel } from "@/components/admin/admin-sales-report-panel";

export const metadata: Metadata = {
  title: "Admin Reporte de Ventas",
};

export default function AdminSalesReportPage() {
  return <AdminSalesReportPanel />;
}
