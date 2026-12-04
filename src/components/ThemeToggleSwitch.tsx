import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export function ThemeToggleSwitch({ compact = false }: { compact?: boolean }) {
  const { isDark, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label={`Dark mode ${isDark ? 'ON' : 'OFF'}`}
      onClick={toggleTheme}
      title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      className={`inline-flex items-center gap-2 rounded-xl border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1677D2] ${
        compact ? 'px-2.5 py-1.5' : 'px-3 py-1.5'
      } ${
        isDark
          ? 'bg-[#17263D] border-[#2B4163] text-slate-100 hover:bg-[#1E314E]'
          : 'bg-[#F5F9FD] border-[#DCEBFA] text-[#173B63] hover:bg-[#EAF5FF]'
      }`}
    >
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
        {isDark ? (
          <Moon className="w-3.5 h-3.5 text-[#69B7F7] shrink-0" />
        ) : (
          <Sun className="w-3.5 h-3.5 text-[#1677D2] shrink-0" />
        )}
        <span className={compact ? 'hidden sm:inline' : ''}>Dark</span>
      </span>

      <span
        aria-hidden="true"
        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors duration-200 ${
          isDark ? 'bg-[#1677D2]' : 'bg-slate-300'
        }`}
      >
        <span
          className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow-xs transition-transform duration-200 ${
            isDark ? 'translate-x-4.5' : 'translate-x-0.5'
          }`}
        />
      </span>

      <span
        className={`text-[11px] font-bold tracking-wide uppercase tabular-nums ${
          isDark ? 'text-[#69B7F7]' : 'text-[#173B63]/65'
        }`}
      >
        {isDark ? 'ON' : 'OFF'}
      </span>
    </button>
  );
}
