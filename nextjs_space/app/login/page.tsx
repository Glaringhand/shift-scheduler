
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/login-form";

export default async function LoginPage() {
  const session = await getServerSession(authOptions);

  if (session?.user) {
    // Redirect ADMIN and MANAGER (Team Lead) to admin dashboard
    if (session.user.role === "ADMIN" || session.user.role === "MANAGER") {
      redirect("/admin/dashboard");
    } else {
      redirect("/employee/dashboard");
    }
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="max-w-md w-full neu-modal p-10">
        <div className="text-center mb-8">
          <div className="w-20 h-20 neu-raised rounded-full flex items-center justify-center mx-auto mb-6">
            <svg className="w-10 h-10 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3a1 1 0 011-1h6a1 1 0 011 1v4h3a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9a2 2 0 012-2h3z" />
            </svg>
          </div>
          <h1 className="text-3xl font-bold text-foreground">Shift Scheduler</h1>
          <p className="text-muted-foreground mt-2">Sign in to manage your schedule</p>
        </div>

        <LoginForm />

        <div className="mt-8 text-center text-sm text-muted-foreground neu-flat p-4 rounded-xl">
          <p className="font-medium text-foreground mb-2">Demo Accounts:</p>
          <p className="mt-1">Admin: admin@shiftscheduler.com</p>
          <p>Employee: sarah.johnson@company.com</p>
          <p className="text-xs mt-2 opacity-75">Password: admin123 / employee123</p>
        </div>
      </div>
    </div>
  );
}
