
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export default async function HomePage() {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    redirect("/login");
  }

  // Redirect based on role
  // Both ADMIN and MANAGER (Team Lead) go to admin dashboard
  if (session.user.role === "ADMIN" || session.user.role === "MANAGER") {
    redirect("/admin/dashboard");
  } else {
    redirect("/employee/dashboard");
  }
}
