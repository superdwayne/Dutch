import {
  Home,
  GraduationCap,
  HelpCircle,
  BookOpen,
  Mic,
  BarChart3,
  Settings,
  NotebookPen,
  Flame,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';

export interface NavItemConfig {
  href: string;
  icon: LucideIcon;
  label: string;
}

// Main navigation items
export const navItems: NavItemConfig[] = [
  { href: '/', icon: Home, label: 'Home' },
  { href: '/daily', icon: Flame, label: 'Daily' },
  { href: '/tutor', icon: Sparkles, label: 'AI Tutor' },
  { href: '/learn', icon: GraduationCap, label: 'Learn' },
  { href: '/quiz', icon: HelpCircle, label: 'Quiz' },
  { href: '/words', icon: BookOpen, label: 'Words' },
  { href: '/diary', icon: NotebookPen, label: 'Diary' },
  { href: '/stats', icon: BarChart3, label: 'Stats' },
  { href: '/settings', icon: Settings, label: 'Settings' },
];

// Mobile bottom nav - limited to 5 most important items
export const mobileNavItems: NavItemConfig[] = [
  { href: '/', icon: Home, label: 'Home' },
  { href: '/daily', icon: Flame, label: 'Daily' },
  { href: '/tutor', icon: Sparkles, label: 'AI' },
  { href: '/learn', icon: GraduationCap, label: 'Learn' },
  { href: '/diary', icon: NotebookPen, label: 'Diary' },
];
