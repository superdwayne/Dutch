'use client';

import { useDatabaseInit } from '@/hooks/useDatabaseInit';

interface DatabaseProviderProps {
  children: React.ReactNode;
}

/**
 * Provider component that initializes the database on app startup.
 * Wraps the app and ensures database is seeded with initial vocabulary.
 */
export function DatabaseProvider({ children }: DatabaseProviderProps) {
  const { isInitialized, error } = useDatabaseInit();

  // We don't block rendering while initializing
  // The database operations are async and non-blocking
  if (error) {
    console.error('Database initialization error:', error);
  }

  return <>{children}</>;
}
