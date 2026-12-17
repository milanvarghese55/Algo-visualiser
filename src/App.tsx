import { useEffect, useState } from 'react';
import { PathfindingView } from './components/PathfindingView';
import { SortingView } from './components/SortingView';
import { StructuresView } from './components/StructuresView';

type Tab = 'sorting' | 'pathfinding' | 'structures';

const TABS: { id: Tab; label: string; kicker: string }[] = [
  { id: 'sorting', label: 'Sorting', kicker: 'Comparisons and swaps' },
  { id: 'pathfinding', label: 'Pathfinding', kicker: 'Frontiers and costs' },
  { id: 'structures', label: 'Structures', kicker: 'Pointers and trees' },
];

function readTab(): Tab {
  const hash = window.location.hash.replace('#', '');
  if (hash === 'pathfinding' || hash === 'structures' || hash === 'sorting') return hash;
  return 'sorting';
}

export default function App() {
  const [tab, setTab] = useState<Tab>(readTab);

  useEffect(() => {
    const onHash = () => setTab(readTab());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const select = (next: Tab) => {
    if (window.location.hash !== `#${next}`) window.location.hash = next;
    setTab(next);
  };

  return (
    <div className="app">
      <header className="header">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <div>
            <p className="eyebrow">CS210 · step traces</p>
            <h1>Algotrace</h1>
          </div>
        </div>
        <nav className="tabs" aria-label="Visualizers">
          {TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              data-testid={`tab-${item.id}`}
              aria-pressed={tab === item.id}
              onClick={() => select(item.id)}
            >
              <strong>{item.label}</strong>
              <span>{item.kicker}</span>
            </button>
          ))}
        </nav>
      </header>
      <main>
        <div hidden={tab !== 'sorting'}>
          <SortingView active={tab === 'sorting'} />
        </div>
        <div hidden={tab !== 'pathfinding'}>
          <PathfindingView active={tab === 'pathfinding'} />
        </div>
        <div hidden={tab !== 'structures'}>
          <StructuresView active={tab === 'structures'} />
        </div>
      </main>
      <footer className="footer">
        Every algorithm records an immutable trace first. Play, pause, step, and scrub only move an
        index.
      </footer>
    </div>
  );
}
