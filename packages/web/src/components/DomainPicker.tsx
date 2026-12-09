import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { cn } from "../lib/utils";
import { Input } from "./ui/input";

export type DomainOption = {
  domain: string;
  serviceCount: number;
  entityCount: number;
  added: boolean;
};

type DomainPickerProps = {
  options: DomainOption[];
  onSelect: (domain: string) => void;
  onPreview?: (domain: string) => void;
  disabled?: boolean;
};

function domainDetail(option: DomainOption): string {
  if (option.added) return "Added";
  if (option.entityCount === 0) {
    return option.serviceCount > 0
      ? `No entities · ${option.serviceCount} service${option.serviceCount === 1 ? "" : "s"}`
      : "No entities";
  }
  if (option.serviceCount === 0) return "No services";
  return `${option.serviceCount} service${option.serviceCount === 1 ? "" : "s"}`;
}

export function DomainPicker({ options, onSelect, onPreview, disabled }: DomainPickerProps) {
  const [query, setQuery] = useState("");
  const [requestedIndex, setRequestedIndex] = useState(0);
  const baseId = useId();
  const inputId = `${baseId}-search`;
  const listId = `${baseId}-list`;
  const listRef = useRef<HTMLDivElement | null>(null);

  const availableCount = options.filter(
    (option) => !option.added && option.entityCount > 0
  ).length;

  const filtered = useMemo(() => {
    const lowered = query.trim().toLowerCase();
    if (!lowered) return options;
    return options.filter((option) => option.domain.toLowerCase().includes(lowered));
  }, [options, query]);

  const activeIndex = Math.min(requestedIndex, Math.max(filtered.length - 1, 0));
  const activeOption = disabled ? undefined : filtered[activeIndex];
  const activeId = activeOption ? `${baseId}-option-${activeIndex}` : undefined;

  useEffect(() => {
    if (!activeId) return;
    const node = listRef.current?.querySelector(`#${CSS.escape(activeId)}`);
    node?.scrollIntoView({ block: "nearest" });
  }, [activeId]);

  const choose = (option: DomainOption | undefined) => {
    if (!option || option.added || disabled) return;
    if (option.entityCount === 0) {
      onPreview?.(option.domain);
      return;
    }
    onSelect(option.domain);
    setQuery("");
    setRequestedIndex(0);
  };

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      if (filtered.length === 0) return;
      event.preventDefault();
      const delta = event.key === "ArrowDown" ? 1 : -1;
      setRequestedIndex((activeIndex + delta + filtered.length) % filtered.length);
      return;
    }

    if (event.key === "Enter") {
      event.preventDefault();
      choose(activeOption);
      return;
    }

    if (event.key === "Escape" && query) {
      event.preventDefault();
      setQuery("");
      setRequestedIndex(0);
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={inputId}
          className="text-xs font-semibold uppercase text-[var(--muted)]"
        >
          Add domain
        </label>
        <span className="text-xs text-[var(--muted)]">
          {availableCount === 0 ? "None available" : `${availableCount} available`}
        </span>
      </div>

      <Input
        id={inputId}
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setRequestedIndex(0);
        }}
        onKeyDown={handleKeyDown}
        placeholder="Search domains"
        autoComplete="off"
        spellCheck={false}
        disabled={disabled}
        role="combobox"
        aria-expanded="true"
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={activeId}
        className="h-8"
      />

      <div
        id={listId}
        ref={listRef}
        role="listbox"
        aria-label="Domains"
        className="max-h-48 overflow-auto rounded-md border border-[var(--border)] bg-[var(--surface)] p-1"
      >
        {filtered.length === 0 ? (
          <p className="px-2 py-2 text-xs text-[var(--muted)]">
            {query.trim() ? `No domains match "${query.trim()}".` : "No domains to add."}
          </p>
        ) : (
          filtered.map((option, index) => {
            const isActive = Boolean(activeOption) && index === activeIndex;
            const unavailable = option.added || Boolean(disabled);
            const previewOnly = option.entityCount === 0;
            return (
              <div
                key={option.domain}
                id={`${baseId}-option-${index}`}
                role="option"
                aria-disabled={option.added || undefined}
                onMouseDown={(event) => event.preventDefault()}
                onMouseEnter={() => setRequestedIndex(index)}
                onClick={() => choose(option)}
                className={cn(
                  "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left transition-colors",
                  unavailable
                    ? "cursor-not-allowed text-[var(--muted)] opacity-60"
                    : previewOnly
                      ? "cursor-pointer text-[var(--muted)] hover:bg-[var(--surface-muted)]"
                      : "cursor-pointer text-[var(--foreground)] hover:bg-[var(--surface-muted)]",
                  isActive &&
                    "bg-[var(--primary-soft)] text-[var(--primary)] ring-1 ring-inset ring-[var(--primary)]"
                )}
              >
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-sm font-medium">{option.domain}</span>
                  <span className="truncate text-xs text-[var(--muted)]">{domainDetail(option)}</span>
                </span>
                <span className="shrink-0 text-xs tabular-nums text-[var(--muted)]">
                  {option.entityCount}
                </span>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}