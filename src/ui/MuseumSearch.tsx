import {
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
} from 'react';
import { Search } from 'lucide-react';
import { locationIcon } from './locationIcons';
import type { MuseumLocation } from './model';
import { buildSearchEntries, searchMuseum } from './search';

interface MuseumSearchProps {
  searchInput: RefObject<HTMLInputElement | null>;
  onNavigate: (scene: MuseumLocation) => void;
  children: ReactNode;
}

const museumEntries = buildSearchEntries();

export function MuseumSearch({
  searchInput,
  onNavigate,
  children,
}: MuseumSearchProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const listId = useId();
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const hasQuery = query.trim().length > 0;
  const results = hasQuery ? searchMuseum(museumEntries, query) : [];
  const active = Math.min(activeIndex, results.length - 1);

  function handleKey(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing || !results.length) return;

    const direction =
      event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0;
    if (direction) {
      event.preventDefault();
      const next = (active + direction + results.length) % results.length;
      setActiveIndex(next);
      optionRefs.current[next]?.scrollIntoView({ block: 'nearest' });
    }

    if (event.key === 'Enter') {
      event.preventDefault();
      onNavigate(results[active].scene);
    }
  }

  return (
    <div className="museum-search">
      <div className="museum-search__field">
        <Search size={19} aria-hidden="true" />
        <input
          ref={searchInput}
          data-initial-focus
          role="combobox"
          aria-label="Search museum destinations and projects"
          aria-expanded={hasQuery}
          aria-autocomplete="list"
          aria-controls={hasQuery ? listId : undefined}
          aria-activedescendant={
            active >= 0 ? `${listId}-${active}` : undefined
          }
          autoComplete="off"
          type="search"
          placeholder="Search destinations and projects"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setActiveIndex(0);
          }}
          onKeyDown={handleKey}
        />
      </div>
      <div hidden={hasQuery}>{children}</div>
      {hasQuery && (
        <>
          <ul
            className="museum-search__results"
            id={listId}
            role="listbox"
            aria-label="Search results"
          >
            {results.map((result, index) => {
              const Icon = locationIcon(result.scene);
              return (
                <li key={result.scene} role="presentation">
                  <button
                    id={`${listId}-${index}`}
                    type="button"
                    role="option"
                    aria-labelledby={`${listId}-${index}-title`}
                    aria-describedby={`${listId}-${index}-context`}
                    aria-selected={index === active}
                    tabIndex={-1}
                    className="museum-search__option"
                    onPointerMove={() => setActiveIndex(index)}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => onNavigate(result.scene)}
                    ref={(node) => {
                      optionRefs.current[index] = node;
                    }}
                  >
                    <Icon aria-hidden="true" size={18} />
                    <span>
                      <strong id={`${listId}-${index}-title`}>
                        {result.title}
                      </strong>
                      <span id={`${listId}-${index}-context`}>
                        {result.context}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          {results.length === 0 ? (
            <p className="museum-search__empty" role="status">
              No matching destinations or projects.
            </p>
          ) : (
            <p className="museum-search__keys">
              <kbd>↑</kbd> <kbd>↓</kbd> Navigate <kbd>Enter</kbd> Open{' '}
              <kbd>Esc</kbd> Close
            </p>
          )}
        </>
      )}
    </div>
  );
}
