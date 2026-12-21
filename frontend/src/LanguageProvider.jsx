import { useEffect, useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import { LANGUAGE_STORAGE_KEY, LanguageContext, messages } from './i18n';

function getInitialLanguage() {
  const storedLanguage = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
  return storedLanguage === 'he' ? 'he' : 'en';
}

export default function LanguageProvider({ children }) {
  const [language, setLanguage] = useState(getInitialLanguage);
  const direction = language === 'he' ? 'rtl' : 'ltr';

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = direction;
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
  }, [direction, language]);

  const value = useMemo(() => ({
    language,
    direction,
    locale: language === 'he' ? 'he-IL' : 'en-US',
    monthNames: messages[language].period.months,
    setLanguage,
    t(key, values = {}) {
      const message = key.split('.').reduce((entry, part) => entry?.[part], messages[language]);
      if (typeof message !== 'string') {
        return key;
      }
      return message.replace(/\{(\w+)\}/g, (_, name) => String(values[name] ?? ''));
    },
  }), [direction, language]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

LanguageProvider.propTypes = { children: PropTypes.node };
