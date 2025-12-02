
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { AdminDashboard } from "@/components/admin/admin-dashboard";

export default async function AdminDashboardPage() {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    redirect("/login");
  }

  // Allow both ADMIN and MANAGER (Team Lead) to access admin dashboard
  if (session.user.role !== "ADMIN" && session.user.role !== "MANAGER") {
    redirect("/employee/dashboard");
  }

  return <AdminDashboard />;
}
