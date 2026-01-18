'use client';

import Link from 'next/link';
import { NavItem } from './NavItem';
import { navItems } from './navConfig';
import { useAuth } from '@/components/AuthProvider';
import { User, LogIn } from 'lucide-react';

export function Sidebar() {
  const { user, loading, isConfigured } = useAuth();

  return (
    <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 border-r border-border bg-sidebar">
      <div className="flex flex-col flex-1 min-h-0">
        {/* Logo / App name */}
        <div className="flex items-center h-16 px-6 border-b border-border">
          <h1 className="text-xl font-bold text-primary">Dutch</h1>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-4 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => (
            <NavItem
              key={item.href}
              href={item.href}
              icon={item.icon}
              label={item.label}
              variant="sidebar"
            />
          ))}
        </nav>

        {/* User section */}
        <div className="p-4 border-t border-border">
          {loading ? (
            <div className="flex items-center gap-3 px-3 py-2">
              <div className="w-8 h-8 rounded-full bg-muted animate-pulse" />
              <div className="flex-1 h-4 bg-muted animate-pulse rounded" />
            </div>
          ) : user ? (
            <Link
              href="/settings"
              className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-muted transition-colors"
            >
              <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                <User className="w-4 h-4 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">
                  {user.email?.split('@')[0] || 'User'}
                </p>
                <p className="text-xs text-muted-foreground">Signed in</p>
              </div>
            </Link>
          ) : (
            <Link
              href="/login"
              className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-muted transition-colors"
            >
              <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center">
                <LogIn className="w-4 h-4 text-muted-foreground" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium">
                  {isConfigured ? 'Sign In' : 'Setup Login'}
                </p>
                <p className="text-xs text-muted-foreground">
                  {isConfigured ? 'Sync your progress' : 'Configure authentication'}
                </p>
              </div>
            </Link>
          )}
        </div>
      </div>
    </aside>
  );
}
