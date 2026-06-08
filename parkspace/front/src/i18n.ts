import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import ru from './locales/ru.json';
import en from './locales/en.json';
import kk from './locales/kk.json';

const saved = localStorage.getItem('parkspace_lang');
const browser = navigator.language.split('-')[0];
const lng = saved ?? (['ru', 'en', 'kk'].includes(browser) ? browser : 'ru');

i18n.use(initReactI18next).init({
  resources: {
    ru: { translation: ru },
    en: { translation: en },
    kk: { translation: kk },
  },
  lng,
  fallbackLng: 'ru',
  interpolation: { escapeValue: false },
});

export default i18n;
