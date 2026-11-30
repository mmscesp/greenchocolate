'use client';

import { createContext, useContext, useMemo, ReactNode } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { i18n, type Locale } from '@/lib/i18n-config';

// Define the translation key type
export type TranslationKey = string;

// Type for dictionary
export type Dictionary = Record<string, unknown>;

const getNestedTranslation = (dictionary: Dictionary, key: TranslationKey): string | undefined => {
  const directValue = dictionary[key];
  if (typeof directValue === 'string') {
    return directValue;
  }

  const resolvedValue = key
    .split('.')
    .reduce<unknown>((current, segment) => {
      if (!current || typeof current !== 'object' || !(segment in current)) {
        return undefined;
      }

      return (current as Record<string, unknown>)[segment];
    }, dictionary);

  return typeof resolvedValue === 'string' ? resolvedValue : undefined;
};

interface LanguageContextType {
  language: Locale;
  setLanguage: (lang: Locale) => void;
  t: (key: TranslationKey) => string;
  /** The (pruned) client dictionary in scope; extended per route by DictionaryExtension. */
  dictionary: Dictionary;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

interface LanguageProviderProps {
  children: ReactNode;
  locale: Locale;
  dictionary: Dictionary;
}

export function LanguageProvider({ children, locale, dictionary }: LanguageProviderProps) {
  const router = useRouter();
  const pathname = usePathname();

  const setLanguage = (newLang: Locale) => {
    if (newLang === locale) return;

    void (async () => {
      try {
        const response = await fetch('/api/locale', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ locale: newLang }),
        });
        if (!response.ok) {
          console.warn('Locale cookie update failed with status', response.status);
        }
      } catch {
        // Ignore cookie persistence failures; route locale still updates below.
        console.warn('Locale cookie update failed due to a network or origin error.');
      }
    })();

    // Construct new path: Replace /es/about with /en/about
    // We assume the first segment is always the locale due to middleware
    const segments = pathname.split('/');
    if (segments[1] && i18n.locales.includes(segments[1] as Locale)) {
      segments[1] = newLang; // Replace locale segment
    } else {
      segments.splice(1, 0, newLang); // Insert locale at beginning
    }
    const newPath = segments.join('/') || '/';

    router.replace(newPath, { scroll: false });
    router.refresh();
  };

  const t = (key: TranslationKey): string => {
    return getNestedTranslation(dictionary, key) ?? key;
  };

  return (
    <LanguageContext.Provider value={{ language: locale, setLanguage, t, dictionary }}>
      {children}
    </LanguageContext.Provider>
  );
}

/**
 * Adds route-scoped dictionary entries (e.g. the `landing` namespace on editorial pages) on top of
 * the core client dictionary from the locale layout. Rendered by components/i18n/DictionaryScope.
 */
export function DictionaryExtension({ entries, children }: { entries: Dictionary; children: ReactNode }) {
  const parent = useContext(LanguageContext);
  if (parent === undefined) {
    throw new Error('DictionaryExtension must be used within a LanguageProvider');
  }

  const value = useMemo<LanguageContextType>(() => {
    const dictionary = { ...parent.dictionary, ...entries };
    return {
      ...parent,
      dictionary,
      t: (key: TranslationKey) => getNestedTranslation(dictionary, key) ?? key,
    };
  }, [parent, entries]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}

// Hook to get locale for server components
export function useLocale(): Locale {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error('useLocale must be used within a LanguageProvider');
  }
  return context.language;
}
