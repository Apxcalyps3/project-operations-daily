/**
 * Theme Context
 * Manages active theme state (dark/light/matrix) and persists to localStorage.
 */

import React, { createContext, useContext, useState, useEffect } from 'react';

const ThemeContext = createContext();

/* ============================================================
   Theme Provider
   ============================================================ */
export const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('op_theme') || 'dark';
    } catch {
      return 'dark';
    }
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'light' ? '#e2ede5' : '#000000');
    }
    try {
      localStorage.setItem('op_theme', theme);
    } catch {
      // Ignore storage access restrictions in private browsing / iframes
    }
  }, [theme]);

  useEffect(() => {
    const syncFromStorage = () => {
      try {
        const next = localStorage.getItem('op_theme') || 'dark';
        setTheme(next);
      } catch {
        // ignore storage restrictions
      }
    };
    window.addEventListener('pod:local-data-restored', syncFromStorage);
    return () => window.removeEventListener('pod:local-data-restored', syncFromStorage);
  }, []);

  const toggleTheme = (newTheme) => {
    setTheme(newTheme);
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

/* ============================================================
   Hook
   ============================================================ */
export const useTheme = () => useContext(ThemeContext);

