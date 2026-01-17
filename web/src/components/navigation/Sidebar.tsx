'use client';

import { NavItem } from './NavItem';
import { navItems } from './navConfig';

export function Sidebar() {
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
      </div>
    </aside>
  );
}
