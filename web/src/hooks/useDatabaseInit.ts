'use client';

import { useEffect, useState } from 'react';
import { seedDatabase } from '@/lib/data/seedWords';

/**
 * Hook to initialize the database on app startup.
 * Seeds the database with initial vocabulary if it's empty.
 */
export function useDatabaseInit() {
  const [isInitialized, setIsInitialized] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    async function initDatabase() {
      try {
        await seedDatabase();
        setIsInitialized(true);
      } catch (err) {
        console.error('Failed to initialize database:', err);
        setError(err instanceof Error ? err : new Error('Failed to initialize database'));
      }
    }

    initDatabase();
  }, []);

  return { isInitialized, error };
}
