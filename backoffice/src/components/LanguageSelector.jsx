import { useTranslation } from 'react-i18next';
import i18next from 'i18next';

const LANGUAGES = [
  { code: 'pt-BR', flag: '🇧🇷', label: 'PT' },
  { code: 'en',    flag: '🇺🇸', label: 'EN' },
  { code: 'de',    flag: '🇩🇪', label: 'DE' },
];

export default function LanguageSelector() {
  const { i18n } = useTranslation();
  const current = i18n.language;

  const handleChange = (code) => {
    i18next.changeLanguage(code);
    localStorage.setItem('we-lang', code);
  };

  return (
    <div className="flex items-center gap-1">
      {LANGUAGES.map(({ code, flag, label }) => {
        const isActive = current === code || current?.startsWith(code.split('-')[0] + '-') && code === current;
        const active = current === code;
        return (
          <button
            key={code}
            onClick={() => handleChange(code)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              fontFamily: 'DM Sans, sans-serif',
              fontSize: 11,
              fontWeight: 500,
              padding: '3px 8px',
              borderRadius: 4,
              border: 'none',
              cursor: 'pointer',
              background: active ? '#111110' : 'transparent',
              color: active ? '#FFFFFF' : '#B0ADA8',
              transition: 'background 0.15s, color 0.15s',
            }}
            onMouseEnter={(e) => {
              if (!active) {
                e.currentTarget.style.background = '#F0EDE8';
                e.currentTarget.style.color = '#3A3838';
              }
            }}
            onMouseLeave={(e) => {
              if (!active) {
                e.currentTarget.style.background = 'transparent';
                e.currentTarget.style.color = '#B0ADA8';
              }
            }}
          >
            <span style={{ fontSize: 13 }}>{flag}</span>
            <span>{label}</span>
          </button>
        );
      })}
    </div>
  );
}
