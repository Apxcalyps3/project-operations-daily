/**
 * Theme Context
 * Manages active theme state (dark/light/matrix) and persists to localStorage.
 */

import React, { createContext, useContext, useState, useEffect } from 'react';

const ThemeContext = createContext();

const VALID_HUB_COLS = new Set(['auto', '1', '2', '3', '4', '5']);

function readStoredHubCols() {
  try {
    const raw = localStorage.getItem('op_hub_cols') || 'auto';
    return VALID_HUB_COLS.has(raw) ? raw : 'auto';
  } catch {
    return 'auto';
  }
}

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

  const [hubCols, setHubColsState] = useState(readStoredHubCols);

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
    if (hubCols === 'auto') {
      document.documentElement.removeAttribute('data-hub-cols');
    } else {
      document.documentElement.setAttribute('data-hub-cols', hubCols);
    }
    try {
      localStorage.setItem('op_hub_cols', hubCols);
    } catch {
      // Ignore storage access restrictions in private browsing / iframes
    }
  }, [hubCols]);

  useEffect(() => {
    const syncFromStorage = () => {
      try {
        const next = localStorage.getItem('op_theme') || 'dark';
        setTheme(next);
      } catch {
        // ignore storage restrictions
      }
      setHubColsState(readStoredHubCols());
    };
    window.addEventListener('pod:local-data-restored', syncFromStorage);
    return () => window.removeEventListener('pod:local-data-restored', syncFromStorage);
  }, []);

  const toggleTheme = (newTheme) => {
    setTheme(newTheme);
  };

  const setHubCols = (nextCols) => {
    const key = String(nextCols || 'auto');
    setHubColsState(VALID_HUB_COLS.has(key) ? key : 'auto');
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, hubCols, setHubCols }}>
      {children}
    </ThemeContext.Provider>
  );
};

/* ============================================================
   Hook
   ============================================================ */
export const useTheme = () => useContext(ThemeContext);

