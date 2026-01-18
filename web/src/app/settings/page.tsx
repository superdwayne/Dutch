'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getSettings, updateSettings } from '@/lib/services/database';
import { type Settings } from '@/lib/db';
import { useAuth } from '@/components/AuthProvider';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Settings as SettingsIcon, Moon, Sun, Bell, BookOpen, Check, User, LogOut, LogIn } from 'lucide-react';
import Link from 'next/link';

export default function SettingsPage() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [showSaved, setShowSaved] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  
  const { user, signOut, isConfigured } = useAuth();
  const router = useRouter();

  useEffect(() => {
    async function loadSettings() {
      const s = await getSettings();
      setSettings(s);
      setIsLoading(false);
    }
    loadSettings();
  }, []);
  
  const handleSignOut = async () => {
    setSigningOut(true);
    await signOut();
    setSigningOut(false);
    router.push('/');
  };

  // Apply theme to document
  useEffect(() => {
    if (settings?.theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [settings?.theme]);

  async function handleSave(updates: Partial<Settings>) {
    if (!settings) return;
    
    setIsSaving(true);
    const newSettings = { ...settings, ...updates };
    setSettings(newSettings);
    
    await updateSettings(updates);
    
    setIsSaving(false);
    setShowSaved(true);
    setTimeout(() => setShowSaved(false), 2000);
  }

  if (isLoading || !settings) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[50vh]">
        <p className="text-gray-500 dark:text-gray-400">Loading settings...</p>
      </div>
    );
  }

  const quizLengthOptions = [5, 10, 15, 20];

  return (
    <div className="p-6 max-w-2xl mx-auto">
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold mb-2 dark:text-white">Settings</h1>
          <p className="text-gray-600 dark:text-gray-400">Customize your learning experience</p>
        </div>
        {showSaved && (
          <span className="flex items-center gap-1 text-green-600 dark:text-green-400 text-sm">
            <Check className="h-4 w-4" />
            Saved
          </span>
        )}
      </div>

      <div className="space-y-6">
        {/* Account Section */}
        <Card className="dark:bg-gray-800 dark:border-gray-700">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 dark:text-white">
              <User className="h-5 w-5" />
              Account
            </CardTitle>
            <CardDescription className="dark:text-gray-400">
              {user ? 'Manage your account and sync progress' : 'Sign in to sync your progress across devices'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {user ? (
              <div className="space-y-4">
                <div className="flex items-center gap-3 p-3 bg-muted rounded-lg">
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                    <User className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <p className="font-medium dark:text-white">{user.email}</p>
                    <p className="text-sm text-muted-foreground">Signed in</p>
                  </div>
                </div>
                <Button 
                  variant="outline" 
                  className="w-full" 
                  onClick={handleSignOut}
                  disabled={signingOut}
                >
                  <LogOut className="h-4 w-4 mr-2" />
                  {signingOut ? 'Signing out...' : 'Sign Out'}
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-sm text-muted-foreground">
                  {isConfigured 
                    ? 'Sign in to sync your learning progress across devices.'
                    : 'Configure Supabase to enable account features and progress sync.'
                  }
                </p>
                <Link href="/login">
                  <Button className="w-full">
                    <LogIn className="h-4 w-4 mr-2" />
                    {isConfigured ? 'Sign In' : 'Setup Account'}
                  </Button>
                </Link>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Theme Setting */}
        <Card className="dark:bg-gray-800 dark:border-gray-700">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 dark:text-white">
              {settings.theme === 'dark' ? (
                <Moon className="h-5 w-5" />
              ) : (
                <Sun className="h-5 w-5" />
              )}
              Theme
            </CardTitle>
            <CardDescription className="dark:text-gray-400">
              Choose between light and dark mode
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex gap-3">
              <Button
                variant={settings.theme === 'light' ? 'default' : 'outline'}
                onClick={() => handleSave({ theme: 'light' })}
                className="flex-1"
              >
                <Sun className="h-4 w-4 mr-2" />
                Light
              </Button>
              <Button
                variant={settings.theme === 'dark' ? 'default' : 'outline'}
                onClick={() => handleSave({ theme: 'dark' })}
                className="flex-1"
              >
                <Moon className="h-4 w-4 mr-2" />
                Dark
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Quiz Length Setting */}
        <Card className="dark:bg-gray-800 dark:border-gray-700">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 dark:text-white">
              <BookOpen className="h-5 w-5" />
              Default Quiz Length
            </CardTitle>
            <CardDescription className="dark:text-gray-400">
              Number of questions in each quiz session
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex gap-2">
              {quizLengthOptions.map((length) => (
                <Button
                  key={length}
                  variant={settings.defaultQuizLength === length ? 'default' : 'outline'}
                  onClick={() => handleSave({ defaultQuizLength: length })}
                  className="flex-1"
                >
                  {length}
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Daily Reminder Setting */}
        <Card className="dark:bg-gray-800 dark:border-gray-700">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 dark:text-white">
              <Bell className="h-5 w-5" />
              Daily Reminder
            </CardTitle>
            <CardDescription className="dark:text-gray-400">
              Get notified to practice daily
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600 dark:text-gray-400">
                {settings.dailyReminderEnabled ? 'Reminders are enabled' : 'Reminders are disabled'}
              </span>
              <button
                onClick={() => handleSave({ dailyReminderEnabled: !settings.dailyReminderEnabled })}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  settings.dailyReminderEnabled ? 'bg-primary' : 'bg-gray-300 dark:bg-gray-600'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    settings.dailyReminderEnabled ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
            <p className="mt-2 text-xs text-gray-500 dark:text-gray-500">
              Note: Browser notification support coming soon
            </p>
          </CardContent>
        </Card>

        {/* App Info */}
        <Card className="dark:bg-gray-800 dark:border-gray-700">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 dark:text-white">
              <SettingsIcon className="h-5 w-5" />
              About
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
              <p><strong className="dark:text-gray-300">Dutch Learning App</strong></p>
              <p>Version 2.0.0</p>
              <p>Built with Next.js, Tailwind CSS, and IndexedDB</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
