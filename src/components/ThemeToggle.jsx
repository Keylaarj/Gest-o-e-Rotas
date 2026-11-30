import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../theme/ThemeContext.jsx';

export default function ThemeToggle({ className = '', style = {} }) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      className={`theme-toggle-btn ${className}`}
      style={style}
      onClick={toggleTheme}
      title={isDark ? 'Mudar para Modo Claro' : 'Mudar para Modo Escuro'}
      aria-label={isDark ? 'Mudar para Modo Claro' : 'Mudar para Modo Escuro'}
    >
      <div className="theme-toggle-icon-wrap">
        {isDark ? (
          <Sun size={18} className="theme-icon sun" />
        ) : (
          <Moon size={18} className="theme-icon moon" />
        )}
      </div>
      <span className="theme-toggle-label">{isDark ? 'Claro' : 'Escuro'}</span>
    </button>
  );
}
