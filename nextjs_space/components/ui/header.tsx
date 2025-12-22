

'use client';

import { signOut, useSession } from 'next-auth/react';
import {
  Calendar,
  LogOut,
  User,
  Settings,
  Bell,
  Menu,
  X,
  Moon,
  Sun
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useTheme } from 'next-themes';

export function Header() {
  const { data: session } = useSession() || {};
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [notificationCount, setNotificationCount] = useState(0);
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const router = useRouter();

  const isEmployee = session?.user?.role === 'EMPLOYEE';

  // Prevent hydration mismatch
  useEffect(() => {
    setMounted(true);
  }, []);

  // Fetch notification count for employees
  useEffect(() => {
    if (!isEmployee) return;

    const fetchNotifications = async () => {
      try {
        const response = await fetch('/api/time-off');
        if (response.ok) {
          const data = await response.json();
          // Count requests that are approved or denied and updated in last 7 days
          const recentResponses = (data.timeOffRequests || []).filter((req: any) => {
            if (req.status === 'PENDING') return false;
            const updatedAt = new Date(req.updatedAt || req.createdAt);
            const sevenDaysAgo = new Date();
            sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
            return updatedAt > sevenDaysAgo;
          });
          setNotificationCount(recentResponses.length);
        }
      } catch (error) {
        console.error('Error fetching notifications:', error);
      }
    };

    fetchNotifications();
    // Refresh every 60 seconds
    const interval = setInterval(fetchNotifications, 60000);
    return () => clearInterval(interval);
  }, [isEmployee]);

  const handleSignOut = () => {
    signOut({ callbackUrl: '/login' });
  };

  const handleNotificationClick = () => {
    if (isEmployee) {
      router.push('/employee/dashboard?tab=time-off');
    }
  };

  const toggleTheme = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  };

  return (
    <header className="neu-flat border-b border-border/50 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo and Title */}
          {/* Logo and Title */}
          <div className="flex items-center gap-4 relative">
            <div className="flex items-center">
              {/* Floating Logo Container */}
              <div className="absolute top-0 left-0 w-28 h-28 z-50 transform -translate-y-2 transition-transform hover:scale-105 filter drop-shadow-2xl">
                <img
                  src="/st_logo_final.png"
                  alt="ShiftIt Logo"
                  className="w-full h-full object-contain"
                />
              </div>

              {/* Spacer for Title (pushing it right) */}
              <div className="ml-36 pt-2">
                <h1 className="text-4xl font-black italic tracking-[0.2em] uppercase filter drop-shadow-lg transform skew-x-[-10deg]">
                  <span className="bg-clip-text text-transparent bg-gradient-to-b from-gray-700 via-gray-800 to-black dark:from-white dark:via-gray-200 dark:to-gray-400">
                    SHIFT
                  </span>
                  <span className="ml-4 bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-purple-700 dark:from-blue-400 dark:to-purple-500">
                    IT
                  </span>
                </h1>
              </div>
            </div>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-4">
            {/* User Info */}
            <div className="flex items-center gap-3">
              <div className="text-right">
                <p className="text-sm font-medium text-foreground">
                  {session?.user?.name}
                </p>
                <p className="text-xs text-muted-foreground capitalize">
                  {session?.user?.role?.toLowerCase()}
                </p>
              </div>
              <div className="w-10 h-10 neu-pressed rounded-full flex items-center justify-center">
                <User className="w-5 h-5 text-primary" />
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2">
              <button
                onClick={toggleTheme}
                className="neu-button p-2.5 text-muted-foreground hover:text-primary transition-colors duration-200"
                title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              >
                {mounted && theme === 'dark' ? (
                  <Sun className="w-5 h-5" />
                ) : (
                  <Moon className="w-5 h-5" />
                )}
              </button>
              <button
                onClick={handleNotificationClick}
                className="neu-button p-2.5 text-muted-foreground hover:text-primary relative"
              >
                <Bell className="w-5 h-5" />
                {notificationCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-semibold">
                    {notificationCount > 9 ? '9+' : notificationCount}
                  </span>
                )}
              </button>
              <button className="neu-button p-2.5 text-muted-foreground hover:text-primary">
                <Settings className="w-5 h-5" />
              </button>
              <button
                onClick={handleSignOut}
                className="neu-button p-2.5 text-muted-foreground hover:text-destructive"
                title="Sign Out"
                type="button"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="md:hidden neu-button p-2.5 text-muted-foreground"
          >
            {isMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile Menu */}
        {isMenuOpen && (
          <div className="md:hidden border-t border-border/50 py-4">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 neu-pressed rounded-full flex items-center justify-center">
                <User className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-sm font-medium text-foreground">
                  {session?.user?.name}
                </p>
                <p className="text-xs text-muted-foreground capitalize">
                  {session?.user?.role?.toLowerCase()}
                </p>
              </div>
            </div>

            <div className="flex gap-2 mb-2">
              <button
                onClick={toggleTheme}
                className="flex-1 neu-button flex items-center justify-center gap-2 p-3 text-foreground"
              >
                {mounted && theme === 'dark' ? (
                  <>
                    <Sun className="w-4 h-4" />
                    <span className="text-sm">Light Mode</span>
                  </>
                ) : (
                  <>
                    <Moon className="w-4 h-4" />
                    <span className="text-sm">Dark Mode</span>
                  </>
                )}
              </button>
            </div>

            <div className="flex gap-2">
              <button
                onClick={handleNotificationClick}
                className="flex-1 neu-button flex items-center justify-center gap-2 p-3 text-foreground relative"
              >
                <Bell className="w-4 h-4" />
                <span className="text-sm">Notifications</span>
                {notificationCount > 0 && (
                  <span className="absolute top-2 left-12 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-semibold">
                    {notificationCount > 9 ? '9+' : notificationCount}
                  </span>
                )}
              </button>
              <button className="flex-1 neu-button flex items-center justify-center gap-2 p-3 text-foreground">
                <Settings className="w-4 h-4" />
                <span className="text-sm">Settings</span>
              </button>
              <button
                onClick={handleSignOut}
                className="flex-1 neu-button flex items-center justify-center gap-2 p-3 text-destructive"
              >
                <LogOut className="w-4 h-4" />
                <span className="text-sm">Sign Out</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
