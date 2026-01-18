'use client';

import { NavItem } from './NavItem';
import { mobileNavItems } from './navConfig';

export function BottomNav() {
  return (
    <nav className="md:hidden fixed bottom-0 inset-x-0 bg-background border-t border-border safe-area-bottom">
      <div className="flex items-center justify-around px-2 py-1">
        {mobileNavItems.map((item) => (
          <NavItem
            key={item.href}
            href={item.href}
            icon={item.icon}
            label={item.label}
            variant="bottom"
          />
        ))}
      </div>
    </nav>
  );
}
