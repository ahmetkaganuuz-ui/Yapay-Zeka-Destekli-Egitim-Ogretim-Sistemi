'use client';

import { useEffect, useRef, useState } from 'react';
import { useI18n } from '@/lib/i18n';

export interface AutocompleteSuggestion {
  label: string;
  hint?: string;
}

interface AutocompleteInputProps {
  value: string;
  onChange: (value: string) => void;
  suggestions: AutocompleteSuggestion[];
  placeholder?: string;
  className?: string;
  ariaLabel?: string;
}

const PERMISSION_KEY = 'yorunge:autocomplete-ok';

/**
 * Google tarzı öneri kutusu. Önerileri göstermek için kullanıcıdan bir kez
 * izin ister; izin tarayıcıda saklanır. "Şimdi değil" derse öneriler kapalı kalır.
 */
export function AutocompleteInput({
  value,
  onChange,
  suggestions,
  placeholder,
  className = 'input',
  ariaLabel,
}: AutocompleteInputProps) {
  const { t } = useI18n();
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [focused, setFocused] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(PERMISSION_KEY);
      setAllowed(raw === '1' ? true : raw === '0' ? false : null);
    } catch {
      setAllowed(null);
    }
  }, []);

  useEffect(() => {
    const onDown = (event: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) setFocused(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  function decide(ok: boolean) {
    try {
      window.localStorage.setItem(PERMISSION_KEY, ok ? '1' : '0');
    } catch {
      // depolama kapalıysa oturum boyunca geçerli olur
    }
    setAllowed(ok);
  }

  const hasQuery = value.trim().length > 0;
  const showList = allowed === true && focused && hasQuery && suggestions.length > 0;
  const showPrompt = allowed === null && focused && hasQuery;

  return (
    <div ref={wrapRef} className="relative">
      <input
        className={className}
        value={value}
        aria-label={ariaLabel}
        placeholder={placeholder}
        autoComplete="off"
        onChange={(event) => onChange(event.target.value)}
        onFocus={() => setFocused(true)}
      />

      {showPrompt && (
        <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-neon-cyan/35 bg-neon-cyan/10 px-3 py-2 text-[11px] text-white/80">
          <span>{t('teacher.suggestPrompt')}</span>
          <span className="flex gap-1.5">
            <button
              type="button"
              className="btn-primary px-2.5 py-1 text-[11px]"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => decide(true)}
            >
              {t('teacher.allow')}
            </button>
            <button
              type="button"
              className="btn-secondary px-2.5 py-1 text-[11px]"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => decide(false)}
            >
              {t('teacher.notNow')}
            </button>
          </span>
        </div>
      )}

      {allowed === false && focused && hasQuery && (
        <button
          type="button"
          className="mt-1 text-[11px] font-semibold text-neon-cyan hover:underline"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => decide(true)}
        >
          {t('teacher.enableSuggest')}
        </button>
      )}

      {showList && (
        <ul className="absolute left-0 right-0 top-full z-30 mt-1 max-h-56 overflow-y-auto rounded-xl border border-white/15 bg-space-800 p-1 shadow-xl">
          {suggestions.map((item) => (
            <li key={`${item.label}-${item.hint ?? ''}`}>
              <button
                type="button"
                className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-white/85 hover:bg-white/10"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  onChange(item.label);
                  setFocused(false);
                }}
              >
                <span className="truncate">
                  <span className="mr-1 text-white/35">🔍</span>
                  {item.label}
                </span>
                {item.hint && <span className="shrink-0 text-[10px] text-white/40">{item.hint}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
