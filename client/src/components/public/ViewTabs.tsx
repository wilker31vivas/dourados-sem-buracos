import { useRef, type KeyboardEvent } from "react";

export type ViewTab = "mapa" | "lista";

type ViewTabsProps = {
  value: ViewTab;
  onChange: (tab: ViewTab) => void;
};

const TABS: { id: ViewTab; label: string; path: string }[] = [
  {
    id: "mapa",
    label: "Mapa",
    path: "M9 4 3 6.5v13L9 17l6 2.5 6-2.5v-13L15 6.5 9 4Z M9 4v13 M15 6.5v13",
  },
  {
    id: "lista",
    label: "Lista",
    path: "M8.5 6h12M8.5 12h12M8.5 18h12",
  },
];

// Underlined tabs: the selected one is marked by a terracotta bar plus a
// colour/weight change, so the state does not depend on colour alone.
const TAB_CLASS = {
  active:
    "relative flex-1 min-h-11 rounded-t-lg px-4 py-2.5 font-display text-sm font-bold text-brand",
  idle: "relative flex-1 min-h-11 rounded-t-lg px-4 py-2.5 font-display text-sm font-semibold text-ink-muted transition-colors hover:text-ink",
};

// Full ARIA tabs: roving tabindex (only the selected tab is reached with Tab),
// arrow/Home/End keys to move between them, and ids that bind tab <-> panel.
// Icons are hidden from screen readers so the name is just "Mapa"/"Lista".
export function ViewTabs({ value, onChange }: ViewTabsProps) {
  const tabRefs = useRef<Partial<Record<ViewTab, HTMLButtonElement | null>>>({});

  function select(nextIndex: number): void {
    const next = TABS[nextIndex];
    onChange(next.id);
    tabRefs.current[next.id]?.focus();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>): void {
    const currentIndex = TABS.findIndex((item) => item.id === value);
    switch (event.key) {
      case "ArrowRight":
        event.preventDefault();
        select((currentIndex + 1) % TABS.length);
        break;
      case "ArrowLeft":
        event.preventDefault();
        select((currentIndex - 1 + TABS.length) % TABS.length);
        break;
      case "Home":
        event.preventDefault();
        select(0);
        break;
      case "End":
        event.preventDefault();
        select(TABS.length - 1);
        break;
      default:
        break;
    }
  }

  return (
    <div
      className="mb-4 flex gap-1 border-b border-hairline"
      role="tablist"
      aria-label="Visualização"
      onKeyDown={handleKeyDown}
    >
      {TABS.map((item) => {
        const selected = item.id === value;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            id={`tab-${item.id}`}
            aria-controls={`painel-${item.id}`}
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            ref={(element) => {
              tabRefs.current[item.id] = element;
            }}
            onClick={() => onChange(item.id)}
            className={selected ? TAB_CLASS.active : TAB_CLASS.idle}
          >
            <span className="inline-flex items-center gap-1.5">
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="size-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinejoin="round"
              >
                <path d={item.path} strokeLinecap="round" />
              </svg>
              {item.label}
            </span>
            {selected && (
              <span
                aria-hidden="true"
                className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-brand"
              />
            )}
          </button>
        );
      })}
    </div>
  );
}
