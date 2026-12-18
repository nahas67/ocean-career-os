import { Plus } from 'lucide-react';
import type { PrimaryTab } from '../types/career';

interface TopBarProps {
  activeTab: PrimaryTab;
  onSelectTab: (tab: PrimaryTab) => void;
  onOpenQuickAdd: () => void;
}

const NAV_ITEMS: Array<{ id: PrimaryTab; label: string }> = [
  { id: 'radar', label: 'Radar' },
  { id: 'cv-studio', label: 'CV Studio' },
  { id: 'apply-sprint', label: 'Apply Sprint' },
  { id: 'inbox', label: 'Job Inbox' },
];

export function TopBar({ activeTab, onSelectTab, onOpenQuickAdd }: TopBarProps) {
  return (
    <header className="print:hidden sticky top-0 z-30 border-b border-slate-800/80 bg-[#090d16]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-4 px-4 sm:gap-8 sm:px-6 lg:px-8">
        <span className="font-display text-base font-bold tracking-tight text-slate-50 whitespace-nowrap shrink-0">
          Ocean Career OS
        </span>

        <nav
          aria-label="Primary sections"
          role="tablist"
          className="hidden md:flex h-full items-center gap-7"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onSelectTab(item.id)}
                className={`relative flex h-full items-center text-sm font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/70 ${
                  isActive
                    ? 'text-slate-50'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-0.5 bg-cyan-400"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={onOpenQuickAdd}
          className="inline-flex items-center gap-1.5 rounded-md bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 whitespace-nowrap shrink-0"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Add Job JD</span>
        </button>
      </div>

      {/* Compact scrollable mobile tab strip */}
      <nav
        aria-label="Primary sections mobile"
        role="tablist"
        className="flex md:hidden items-center gap-5 overflow-x-auto border-t border-slate-800/60 px-4"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onSelectTab(item.id)}
              className={`relative py-2.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                isActive ? 'text-slate-50' : 'text-slate-400'
              }`}
            >
              {item.label}
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-0.5 bg-cyan-400"
                />
              )}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
