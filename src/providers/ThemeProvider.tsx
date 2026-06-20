'use client';

import React, { useEffect } from 'react';
import { useOrgStore } from '@/store/useOrgStore';

export default function ThemeProvider({ children }: { children: React.ReactNode }) {
  const theme = useOrgStore((state) => state.theme);

  useEffect(() => {
    const root = window.document.documentElement;
    root.classList.remove('light', 'dark', 'theme-glass');
    
    if (theme === 'glass') {
      root.classList.add('dark', 'theme-glass');
    } else {
      root.classList.add(theme);
    }
  }, [theme]);

  return <>{children}</>;
}
