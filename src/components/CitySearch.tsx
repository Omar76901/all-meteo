import { useEffect, useRef, useState } from 'react';
import { searchCities } from '../api/geocoding';
import type { City } from '../domain/types';
import { useI18n } from '../state/i18n';

export function CitySearch({ onSelect }: { onSelect: (c: City) => void }) {
  const { t, lang } = useI18n();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<City[]>([]);
  const [open, setOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    clearTimeout(timer.current);
    if (query.trim().length < 2) { setResults([]); return; }
    timer.current = setTimeout(() => {
      searchCities(query, lang).then(r => { setResults(r); setOpen(true); }).catch(() => setResults([]));
    }, 300);
    return () => clearTimeout(timer.current);
  }, [query, lang]);

  return (
    <div className="search">
      <input
        value={query}
        onChange={e => setQuery(e.target.value)}
        onFocus={() => results.length && setOpen(true)}
        placeholder={t.header.search}
        aria-label={t.header.search}
      />
      {open && results.length > 0 && (
        <ul>
          {results.map((c, i) => (
            <li key={`${c.lat},${c.lon},${i}`}>
              <button onClick={() => { onSelect(c); setQuery(''); setOpen(false); }}>
                {c.name} <span className="muted">{c.region ?? ''}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
