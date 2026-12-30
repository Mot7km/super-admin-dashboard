import { createContext, useContext } from 'react'

export type Locale = 'en' | 'ar'
export type TranslationDictionary = Record<string, unknown>

export type LanguageContextValue = {
  locale: Locale
  isRtl: boolean
  t: (key: string) => string
  toggleLocale: () => void
}

export const LanguageContext = createContext<LanguageContextValue | undefined>(undefined)

export const useTranslation = () => {
  const context = useContext(LanguageContext)

  if (!context) {
    throw new Error('useTranslation must be used within a LanguageProvider')
  }

  return context
}
