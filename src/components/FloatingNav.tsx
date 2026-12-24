import { BookOpen, PenLine, Settings2 } from 'lucide-react';

export type AppRoute = 'write' | 'entries' | 'settings';

interface FloatingNavProps {
  active: AppRoute;
  onChange: (route: AppRoute) => void;
}

const NAV_ITEMS: { id: AppRoute; label: string; icon: typeof PenLine }[] = [
  { id: 'write', label: 'Write', icon: PenLine },
  { id: 'entries', label: 'Entries', icon: BookOpen },
  { id: 'settings', label: 'Settings', icon: Settings2 },
];

export function FloatingNav({ active, onChange }: FloatingNavProps) {
  return (
    <div className="floating-nav-wrap">
      <nav className="floating-nav" aria-label="Primary navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = active === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`nav-item ${isActive ? 'is-active' : ''}`}
              onClick={() => onChange(item.id)}
              aria-current={isActive ? 'page' : undefined}
            >
              <Icon size={17} strokeWidth={isActive ? 2.2 : 1.9} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
