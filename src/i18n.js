import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

import translationES from './locales/es/translation.json';
import translationEN from './locales/en/translation.json';
import translationGL from './locales/gl/translation.json';
import translationPT from './locales/pt/translation.json';
import translationIT from './locales/it/translation.json';

const resources = {
    es: {
        translation: translationES
    },
    en: {
        translation: translationEN
    },
    gl: {
        translation: translationGL
    },
    pt: {
        translation: translationPT
    },
    it: {
        translation: translationIT
    }
};

i18n
    .use(LanguageDetector)
    .use(initReactI18next)
    .init({
        resources,
        fallbackLng: 'es', // Default language
        supportedLngs: ['es', 'en', 'gl', 'pt', 'it'], // Explicitly supported languages
        load: 'languageOnly', // Transform en-US -> en
        debug: import.meta.env.DEV, // Enable debug in development

        interpolation: {
            escapeValue: false // React already safes from xss
        },
        react: {
            useSuspense: false
        },
        detection: {
            order: ['queryString', 'cookie', 'localStorage', 'navigator', 'htmlTag'],
            caches: ['localStorage', 'cookie']
        }
    });

export default i18n;
