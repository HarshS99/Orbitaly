"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { SessionProvider, useSession } from "next-auth/react";
import { getTranslations, type Language } from "@/config/i18n";

export type ThemeMode = "light" | "dark";
export type TextScale = "normal" | "large" | "xlarge";

interface OrbitlyContextValue {
  language: Language;
  setLanguage: (lang: Language) => void;
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  textScale: TextScale;
  setTextScale: (scale: TextScale) => void;
  unreadNotifications: number;
  refreshNotificationsCount: () => Promise<void>;
  t: ReturnType<typeof getTranslations>;
}

const OrbitlyContext = createContext<OrbitlyContextValue | null>(null);

function OrbitlyStateProvider({ children }: { children: React.ReactNode }) {
  const { data: session, status } = useSession();
  const [language, setLanguageState] = useState<Language>("en");
  const [theme, setThemeState] = useState<ThemeMode>("light");
  const [textScale, setTextScaleState] = useState<TextScale>("normal");
  const [unreadNotifications, setUnreadNotifications] = useState(0);

  // Hydrate guest defaults from localStorage
  useEffect(() => {
    const savedLang = localStorage.getItem("orbitly_lang");
    if (savedLang === "en" || savedLang === "hi") setLanguageState(savedLang);
    const savedTheme = localStorage.getItem("orbitly_theme");
    if (savedTheme === "light" || savedTheme === "dark") setThemeState(savedTheme);
    const savedScale = localStorage.getItem("orbitly_text_scale");
    if (savedScale === "normal" || savedScale === "large" || savedScale === "xlarge") {
      setTextScaleState(savedScale);
    }
  }, []);

  // Apply theme & text scale to <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    root.setAttribute("data-text-scale", textScale);
    root.lang = language;
  }, [theme, textScale, language]);

  const refreshNotificationsCount = useCallback(async () => {
    if (status !== "authenticated") {
      setUnreadNotifications(0);
      return;
    }
    try {
      const res = await fetch("/api/notifications", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setUnreadNotifications(data.unreadCount ?? 0);
      }
    } catch {
      // ignore offline
    }
  }, [status]);

  // Sync user preferences from persistent storage when logged in
  useEffect(() => {
    if (status !== "authenticated" || !session?.user?.id) return;
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/user/preferences");
        if (res.ok && active) {
          const { preferences } = await res.json();
          if (preferences) {
            if (preferences.language === "en" || preferences.language === "hi") {
              setLanguageState(preferences.language);
            }
            if (preferences.theme === "light" || preferences.theme === "dark") {
              setThemeState(preferences.theme);
            }
            if (
              preferences.textScale === "normal" ||
              preferences.textScale === "large" ||
              preferences.textScale === "xlarge"
            ) {
              setTextScaleState(preferences.textScale);
            }
          }
        }
      } catch {
        // ignore
      }
      if (active) await refreshNotificationsCount();
    })();
    return () => {
      active = false;
    };
  }, [status, session?.user?.id, refreshNotificationsCount]);

  const persistPreference = async (patch: Record<string, string>) => {
    if (status !== "authenticated") return;
    try {
      await fetch("/api/user/preferences", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
    } catch {
      // ignore
    }
  };

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem("orbitly_lang", lang);
    void persistPreference({ language: lang });
  };

  const setTheme = (next: ThemeMode) => {
    setThemeState(next);
    localStorage.setItem("orbitly_theme", next);
    void persistPreference({ theme: next });
  };

  const toggleTheme = () => {
    setTheme(theme === "light" ? "dark" : "light");
  };

  const setTextScale = (scale: TextScale) => {
    setTextScaleState(scale);
    localStorage.setItem("orbitly_text_scale", scale);
    void persistPreference({ textScale: scale });
  };

  return (
    <OrbitlyContext.Provider
      value={{
        language,
        setLanguage,
        theme,
        setTheme,
        toggleTheme,
        textScale,
        setTextScale,
        unreadNotifications,
        refreshNotificationsCount,
        t: getTranslations(language),
      }}
    >
      {children}
    </OrbitlyContext.Provider>
  );
}

export function OrbitlyProvider({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <OrbitlyStateProvider>{children}</OrbitlyStateProvider>
    </SessionProvider>
  );
}

export function useOrbitly() {
  const ctx = useContext(OrbitlyContext);
  if (!ctx) throw new Error("useOrbitly must be used inside OrbitlyProvider");
  return ctx;
}
