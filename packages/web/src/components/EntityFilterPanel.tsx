import { useEffect, useMemo, useState } from "react";
import type { HaEntity, HaLabel } from "../api";
import {
  filterEntities,
  groupEntitiesByDomain,
  uniqueEntityIds
} from "../lib/entityFilter";
import { cn } from "../lib/utils";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { ConfirmDialog } from "./ConfirmDialog";
import { Input } from "./ui/input";

const RESULT_LIMIT = 300;

type EntityFilterPanelProps = {
  entities: HaEntity[];
  labels: HaLabel[];
  labelsAvailable?: boolean;
  values: string[];
  onChange: (values: string[]) => void;
  domain?: string | null;
  allowDomainFilter?: boolean;
  allowedDomains?: ReadonlySet<string>;
  onSelectAll?: (entityIds: string[]) => void;
  confirmDescription?: string;
  disabled?: boolean;
  emptyText?: string;
};

function labelBadges(entity: HaEntity, labelNameById: ReadonlyMap<string, string>): string[] {
  const names = (entity.effectiveLabelIds ?? [])
    .map((labelId) => labelNameById.get(labelId))
    .filter((name): name is string => Boolean(name));

  return names;
}

export function EntityFilterPanel({
  entities,
  labels,
  labelsAvailable = true,
  values,
  onChange,
  domain = null,
  allowDomainFilter,
  allowedDomains,
  onSelectAll,
  confirmDescription,
  disabled,
  emptyText = "No matching entities"
}: EntityFilterPanelProps) {
  const domainFilterEnabled = allowDomainFilter ?? !domain;
  const [query, setQuery] = useState("");
  const [domainFilter, setDomainFilter] = useState(domain ?? "all");
  const [selectedLabelIds, setSelectedLabelIds] = useState<string[]>([]);
  const [selectedOnly, setSelectedOnly] = useState(false);
  const [pendingSelectAll, setPendingSelectAll] = useState<string[] | null>(null);

  useEffect(() => {
    setDomainFilter(domain ?? "all");
    setQuery("");
    setSelectedLabelIds([]);
    setSelectedOnly(false);
  }, [allowedDomains, domain, domainFilterEnabled]);

  const labelNameById = useMemo(
    () => new Map(labels.map((label) => [label.labelId, label.name])),
    [labels]
  );

  const visibleEntities = useMemo(
    () =>
      allowedDomains
        ? entities.filter((entity) => allowedDomains.has(entity.domain))
        : entities,
    [allowedDomains, entities]
  );

  const domains = useMemo(
    () => Array.from(new Set(visibleEntities.map((entity) => entity.domain))).sort(),
    [visibleEntities]
  );

  const labelCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const entity of visibleEntities) {
      for (const labelId of new Set(entity.effectiveLabelIds ?? [])) {
        counts.set(labelId, (counts.get(labelId) ?? 0) + 1);
      }
    }
    return counts;
  }, [visibleEntities]);

  const selectedSet = useMemo(() => new Set(values), [values]);
  const sourceEntities = useMemo(
    () =>
      selectedOnly
        ? visibleEntities.filter((entity) => selectedSet.has(entity.entityId))
        : visibleEntities,
    [selectedOnly, selectedSet, visibleEntities]
  );

  const filtered = useMemo(
    () =>
      filterEntities(
        sourceEntities,
        { query, domain: domainFilter, labelIds: selectedLabelIds },
        labelNameById
      ),
    [domainFilter, labelNameById, query, selectedLabelIds, sourceEntities]
  );

  const entityById = useMemo(
    () => new Map(entities.map((entity) => [entity.entityId, entity])),
    [entities]
  );
  const visibleEntityIds = useMemo(
    () => new Set(visibleEntities.map((entity) => entity.entityId)),
    [visibleEntities]
  );
  const visibleSelectedCount = values.filter((entityId) => visibleEntityIds.has(entityId)).length;
  const hiddenSelectedCount = values.length - visibleSelectedCount;

  const matchingIds = useMemo(
    () => filtered.map((entity) => entity.entityId),
    [filtered]
  );
  const matchingSet = useMemo(() => new Set(matchingIds), [matchingIds]);
  const unselectedMatching = matchingIds.filter((entityId) => !selectedSet.has(entityId));
  const missingSelected = values.filter((entityId) => !entityById.has(entityId));

  const fullGroups = groupEntitiesByDomain(filtered);
  const fullGroupByDomain = new Map(fullGroups.map((group) => [group.domain, group]));
  const shownGroups = groupEntitiesByDomain(filtered.slice(0, RESULT_LIMIT));
  const hiddenMatchCount = Math.max(filtered.length - RESULT_LIMIT, 0);
  const hasFilters =
    query.trim() !== "" ||
    selectedLabelIds.length > 0 ||
    selectedOnly ||
    (domainFilterEnabled && domainFilter !== "all");

  function toggle(entityId: string): void {
    if (selectedSet.has(entityId)) {
      onChange(values.filter((value) => value !== entityId));
    } else {
      onChange(uniqueEntityIds([...values, entityId]));
    }
  }

  function clearEntities(entityIds: string[]): void {
    const ids = new Set(entityIds);
    onChange(values.filter((entityId) => !ids.has(entityId)));
  }

  function requestSelectAll(entityIds: string[]): void {
    const ids = uniqueEntityIds(entityIds.filter((entityId) => !selectedSet.has(entityId)));
    if (ids.length === 0) {
      return;
    }

    if (onSelectAll) {
      onSelectAll(ids);
      return;
    }

    setPendingSelectAll(ids);
  }

  function clearMatching(): void {
    onChange(values.filter((entityId) => !matchingSet.has(entityId)));
  }

  function clearFilters(): void {
    setQuery("");
    setSelectedLabelIds([]);
    setSelectedOnly(false);
    if (domainFilterEnabled) {
      setDomainFilter("all");
    }
  }

  const pendingEntities = (pendingSelectAll ?? [])
    .map((entityId) => entityById.get(entityId))
    .filter((entity): entity is HaEntity => Boolean(entity));
  const pendingGroups = groupEntitiesByDomain(pendingEntities);

  return (
    <div className="space-y-3">
      {missingSelected.length > 0 ? (
        <div className="rounded-md border border-[var(--warning-border)] bg-[var(--warning-soft)] p-2 text-xs text-[var(--warning)]">
          <p className="font-medium">Selected but not in the Home Assistant catalog</p>
          <div className="mt-2 flex flex-wrap gap-1">
            {missingSelected.map((entityId) => (
              <button
                key={entityId}
                type="button"
                className="rounded-full border border-[var(--warning-border)] px-2 py-1 font-mono"
                onClick={() => onChange(values.filter((value) => value !== entityId))}
                disabled={disabled}
              >
                {entityId} x
              </button>
            ))}
          </div>
        </div>
      ) : null}

      <div className="grid gap-2 md:grid-cols-[minmax(0,1fr)_10rem]">
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search entities or use light.*"
          aria-label="Search entities"
          autoComplete="off"
          spellCheck={false}
          disabled={disabled}
          className="h-9"
        />

        {domainFilterEnabled ? (
          <select
            value={domainFilter}
            onChange={(event) => setDomainFilter(event.target.value)}
            aria-label="Filter by domain"
            disabled={disabled}
            className="h-9 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 text-sm text-[var(--foreground)]"
          >
            <option value="all">All domains</option>
            {domains.map((domainOption) => (
              <option key={domainOption} value={domainOption}>
                {domainOption}
              </option>
            ))}
          </select>
        ) : (
          <div className="flex h-9 items-center rounded-md border border-[var(--border)] bg-[var(--surface-muted)] px-2 text-xs text-[var(--muted)]">
            Domain: {domain}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <select
          value=""
          onChange={(event) => {
            const labelId = event.target.value;
            if (labelId && !selectedLabelIds.includes(labelId)) {
              setSelectedLabelIds([...selectedLabelIds, labelId]);
            }
          }}
          aria-label="Add label filter"
          disabled={disabled || !labelsAvailable || labels.length === 0}
          className="h-8 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 text-xs text-[var(--foreground)]"
        >
          <option value="">
            {labelsAvailable ? "Add label filter..." : "Labels unavailable"}
          </option>
          {labels
            .filter((label) => !selectedLabelIds.includes(label.labelId))
            .map((label) => (
              <option key={label.labelId} value={label.labelId}>
                {label.name}
                {labelCounts.has(label.labelId) ? ` (${labelCounts.get(label.labelId)})` : ""}
              </option>
            ))}
        </select>

        {!labelsAvailable ? (
          <span className="text-[11px] text-[var(--muted)]">
            Label filtering is unavailable until the Home Assistant registry is reachable.
          </span>
        ) : null}

        {selectedLabelIds.map((labelId) => (
          <button
            key={labelId}
            type="button"
            className="flex items-center gap-2 rounded-full border border-[var(--primary-border)] bg-[var(--primary-soft)] px-2 py-1 text-xs text-[var(--primary)]"
            onClick={() =>
              setSelectedLabelIds(selectedLabelIds.filter((value) => value !== labelId))
            }
            disabled={disabled}
          >
            {labelNameById.get(labelId) ?? labelId}
            <span aria-hidden="true">x</span>
          </button>
        ))}

        <Button
          size="sm"
          variant={selectedOnly ? "default" : "secondary"}
          aria-pressed={selectedOnly}
          onClick={() => setSelectedOnly((value) => !value)}
          disabled={disabled || values.length === 0}
        >
          Selected only ({values.length})
        </Button>

        {hasFilters ? (
          <Button size="sm" variant="ghost" onClick={clearFilters} disabled={disabled}>
            Clear filters
          </Button>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--muted)]">
        <div className="flex flex-wrap items-center gap-2">
          <span>{filtered.length} matching</span>
          {values.length > 0 ? (
            <Badge>{values.length} already selected</Badge>
          ) : null}
          {hiddenSelectedCount > 0 ? (
            <span>{hiddenSelectedCount} in other domains</span>
          ) : null}
          {hiddenMatchCount > 0 ? <span>showing first {RESULT_LIMIT}</span> : null}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="secondary"
            onClick={() => requestSelectAll(matchingIds)}
            disabled={disabled || unselectedMatching.length === 0}
          >
            {unselectedMatching.length === 0
              ? "All matching selected"
              : `Select all ${unselectedMatching.length} matching`}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={clearMatching}
            disabled={disabled || !matchingIds.some((entityId) => selectedSet.has(entityId))}
          >
            Clear matching
          </Button>
        </div>
      </div>

      <div className="max-h-64 overflow-auto rounded-md border border-[var(--border)] bg-[var(--surface)] p-1">
        {filtered.length === 0 ? (
          <p className="px-3 py-6 text-center text-sm text-[var(--muted)]">
            {selectedOnly && values.length === 0 ? "No entities selected" : emptyText}
          </p>
        ) : (
          <div className="space-y-2">
            {shownGroups.map((group) => {
              const fullGroup = fullGroupByDomain.get(group.domain) ?? group;
              const selectedInGroup = fullGroup.entities.filter((entity) =>
                selectedSet.has(entity.entityId)
              );
              const allSelected = selectedInGroup.length === fullGroup.entities.length;

              return (
              <div key={group.domain}>
                <div className="flex items-center justify-between gap-2 px-2 py-1">
                  <span className="text-xs font-semibold uppercase text-[var(--muted)]">
                    {group.domain} ({fullGroup.entities.length})
                  </span>
                  <span className="flex items-center gap-2">
                    {selectedInGroup.length > 0 ? (
                      <button
                        type="button"
                        className="text-xs text-[var(--muted)] hover:underline disabled:opacity-50"
                        title="Remove the selected entities shown in this domain from the permission"
                        onClick={() =>
                          clearEntities(selectedInGroup.map((entity) => entity.entityId))
                        }
                        disabled={disabled}
                      >
                        Clear {selectedInGroup.length} shown
                      </button>
                    ) : null}
                    <button
                      type="button"
                      className="text-xs text-[var(--primary)] hover:underline disabled:opacity-50"
                      onClick={() =>
                        requestSelectAll(fullGroup.entities.map((entity) => entity.entityId))
                      }
                      disabled={disabled || allSelected}
                    >
                      Select all {fullGroup.entities.length}
                    </button>
                  </span>
                </div>

                {group.entities.map((entity) => {
                  const selected = selectedSet.has(entity.entityId);
                  const labelsForEntity = labelBadges(entity, labelNameById);

                  return (
                    <button
                      key={entity.entityId}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => toggle(entity.entityId)}
                      disabled={disabled}
                      className={cn(
                        "flex w-full items-start gap-3 rounded-md px-2 py-2 text-left transition-colors",
                        selected
                          ? "bg-[var(--primary-soft)] text-[var(--primary)]"
                          : "text-[var(--foreground)] hover:bg-[var(--surface-muted)]"
                      )}
                    >
                      <span
                        className={cn(
                          "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border text-[10px]",
                          selected
                            ? "border-[var(--primary-border)] bg-[var(--primary-soft)] text-[var(--primary)]"
                            : "border-[var(--border)]"
                        )}
                      >
                        {selected ? "v" : ""}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">{entity.name}</span>
                        <span className="block truncate font-mono text-xs text-[var(--muted)]">
                          {entity.entityId}
                        </span>
                        {labelsForEntity.length > 0 || entity.stateAvailable === false ? (
                          <span className="mt-1 flex flex-wrap gap-1">
                            {labelsForEntity.slice(0, 3).map((labelName) => (
                              <span
                                key={labelName}
                                className="rounded-full bg-[var(--surface-muted)] px-2 py-0.5 text-[10px] text-[var(--muted)]"
                              >
                                {labelName}
                              </span>
                            ))}
                            {entity.stateAvailable === false ? (
                              <span className="rounded-full bg-[var(--warning-soft)] px-2 py-0.5 text-[10px] text-[var(--warning)]">
                                No state
                              </span>
                            ) : null}
                          </span>
                        ) : null}
                      </span>
                    </button>
                  );
                })}
              </div>
              );
            })}
          </div>
        )}
      </div>

      <p className="text-[11px] text-[var(--muted)]">
        Select all adds the entities that currently match. Future entities are not included.
      </p>

      <ConfirmDialog
        open={pendingSelectAll !== null}
        title={`Add ${pendingSelectAll?.length ?? 0} ${
          pendingSelectAll?.length === 1 ? "entity" : "entities"
        }?`}
        confirmLabel={`Add ${pendingSelectAll?.length ?? 0}`}
        onCancel={() => setPendingSelectAll(null)}
        onConfirm={() => {
          if (pendingSelectAll) {
            onChange(uniqueEntityIds([...values, ...pendingSelectAll]));
          }
          setPendingSelectAll(null);
        }}
        description={
          <div className="space-y-2">
            {confirmDescription ? <p>{confirmDescription}</p> : null}
            <ul className="space-y-1">
              {pendingGroups.map((group) => (
                <li key={group.domain}>
                  {group.domain}: {group.entities.length}
                </li>
              ))}
            </ul>
            <p>Only the entities listed now are added. Future entities are not included.</p>
          </div>
        }
      />
    </div>
  );
}
