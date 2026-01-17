import {
  Home,
  GraduationCap,
  HelpCircle,
  BookOpen,
  Mic,
  BarChart3,
  Settings,
  type LucideIcon,
} from 'lucide-react';

export interface NavItemConfig {
  href: string;
  icon: LucideIcon;
  label: string;
}

export const navItems: NavItemConfig[] = [
  { href: '/', icon: Home, label: 'Home' },
  { href: '/learn', icon: GraduationCap, label: 'Learn' },
  { href: '/quiz', icon: HelpCircle, label: 'Quiz' },
  { href: '/words', icon: BookOpen, label: 'Words' },
  { href: '/audio', icon: Mic, label: 'Audio' },
  { href: '/stats', icon: BarChart3, label: 'Stats' },
  { href: '/settings', icon: Settings, label: 'Settings' },
];
