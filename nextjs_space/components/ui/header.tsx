

'use client';

import { signOut, useSession } from 'next-auth/react';
import { 
  Calendar, 
  LogOut, 
  User, 
  Settings,
  Bell,
  Menu,
  X
} from 'lucide-react';
import { useState } from 'react';

export function Header() {
  const { data: session } = useSession() || {};
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const handleSignOut = () => {
    signOut({ callbackUrl: '/login' });
  };

  return (
    <header className="neu-flat border-b border-border/50 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo and Title */}
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 neu-raised rounded-xl flex items-center justify-center">
                <Calendar className="w-5 h-5 text-primary" />
              </div>
              <h1 className="text-xl font-bold text-foreground hidden sm:block">
                Shift Scheduler
              </h1>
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
              <button className="neu-button p-2.5 text-muted-foreground hover:text-primary">
                <Bell className="w-5 h-5" />
              </button>
              <button className="neu-button p-2.5 text-muted-foreground hover:text-primary">
                <Settings className="w-5 h-5" />
              </button>
              <button
                onClick={handleSignOut}
                className="neu-button p-2.5 text-muted-foreground hover:text-destructive"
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
            
            <div className="flex gap-2">
              <button className="flex-1 neu-button flex items-center justify-center gap-2 p-3 text-foreground">
                <Bell className="w-4 h-4" />
                <span className="text-sm">Notifications</span>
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
