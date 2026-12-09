import { useEffect, useMemo, useState } from "react";
import type { HaEntity, HaLabel, HaServiceCatalog } from "../api";
import type {
  PermissionGroup,
  ServicePermissionGroup
} from "../lib/permissionGroups";
import {
  commonServicesForDomains,
  hasServiceActions,
  servicesForDomain
} from "../lib/serviceCatalog";
import { uniqueEntityIds } from "../lib/entityFilter";
import { Button } from "./ui/button";
import { EntityFilterPanel } from "./EntityFilterPanel";

export type BulkEntityAdd =
  | { kind: "state"; entityIds: string[] }
  | {
      kind: "service";
      domains: { domain: string; entityIds: string[]; services: string[] }[];
    };

type BulkEntityDialogProps = {
  open: boolean;
  entities: HaEntity[];
  labels: HaLabel[];
  labelsAvailable?: boolean;
  services: HaServiceCatalog[];
  groups: PermissionGroup[];
  onClose: () => void;
  onAdd: (addition: BulkEntityAdd) => void;
};

export function BulkEntityDialog({
  open,
  entities,
  labels,
  labelsAvailable,
  services,
  groups,
  onClose,
  onAdd
}: BulkEntityDialogProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [mode, setMode] = useState<"state" | "service">("state");
  const [focusDomain, setFocusDomain] = useState<string | null>(null);
  const [serviceSelections, setServiceSelections] = useState<Record<string, string[]>>({});

  useEffect(() => {
    if (!open) {
      return;
    }

    setSelectedIds([]);
    setMode("state");
    setFocusDomain(null);
    setServiceSelections({});
  }, [open]);

  useEffect(() => {
    if (!open) {
      return;
    }

    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [onClose, open]);

  const existingGroups = useMemo(() => {
    const map = new Map<string, ServicePermissionGroup>();
    for (const group of groups) {
      if (group.kind === "service") {
        map.set(group.domain, group);
      }
    }
    return map;
  }, [groups]);

  const selectedEntities = useMemo(() => {
    const byId = new Map(entities.map((entity) => [entity.entityId, entity]));
    return selectedIds
      .map((entityId) => byId.get(entityId))
      .filter((entity): entity is HaEntity => Boolean(entity));
  }, [entities, selectedIds]);

  const controllableDomains = useMemo(() => {
    const domains = new Set<string>();
    for (const entity of entities) {
      if (hasServiceActions(entity.domain, services)) {
        domains.add(entity.domain);
      }
    }
    return domains;
  }, [entities, services]);

  const serviceSelectedEntities = useMemo(
    () => selectedEntities.filter((entity) => controllableDomains.has(entity.domain)),
    [controllableDomains, selectedEntities]
  );

  const readOnlySelectedEntities = useMemo(
    () => selectedEntities.filter((entity) => !controllableDomains.has(entity.domain)),
    [controllableDomains, selectedEntities]
  );

  const activeSelectedEntities =
    mode === "service" ? serviceSelectedEntities : selectedEntities;

  const selectedDomains = useMemo(
    () => Array.from(new Set(activeSelectedEntities.map((entity) => entity.domain))).sort(),
    [activeSelectedEntities]
  );

  const newDomains = useMemo(
    () => selectedDomains.filter((domain) => !existingGroups.has(domain)),
    [existingGroups, selectedDomains]
  );

  const commonServices = useMemo(
    () => commonServicesForDomains(newDomains, services),
    [newDomains, services]
  );

  function servicesForNewDomain(domain: string): string[] {
    return serviceSelections[domain] ?? commonServices;
  }

  function toggleService(domain: string, service: string): void {
    const current = servicesForNewDomain(domain);
    const next = current.includes(service)
      ? current.filter((value) => value !== service)
      : [...current, service];

    setServiceSelections((previous) => ({ ...previous, [domain]: next }));
  }

  const hasServiceGap =
    mode === "service" &&
    selectedDomains.some((domain) => {
      const existing = existingGroups.get(domain);
      return existing ? existing.services.length === 0 : servicesForNewDomain(domain).length === 0;
    });
  const canAdd = activeSelectedEntities.length > 0 && !hasServiceGap;

  if (!open) {
    return null;
  }

  function removeReadOnlySelections(): void {
    const controllableIds = new Set(serviceSelectedEntities.map((entity) => entity.entityId));
    setSelectedIds((previous) => previous.filter((entityId) => controllableIds.has(entityId)));
  }

  function removeDomain(domain: string): void {
    const domainIds = new Set(
      activeSelectedEntities
        .filter((entity) => entity.domain === domain)
        .map((entity) => entity.entityId)
    );
    setSelectedIds((previous) => previous.filter((entityId) => !domainIds.has(entityId)));
  }

  function handleAdd(): void {
    if (!canAdd) {
      return;
    }

    if (mode === "state") {
      onAdd({ kind: "state", entityIds: uniqueEntityIds(selectedIds) });
    } else {
      onAdd({
        kind: "service",
        domains: selectedDomains.map((domain) => {
          const existing = existingGroups.get(domain);
          return {
            domain,
            entityIds: activeSelectedEntities
              .filter((entity) => entity.domain === domain)
              .map((entity) => entity.entityId),
            services:
              existing && existing.kind === "service"
                ? existing.services
                : servicesForNewDomain(domain)
          };
        })
      });
    }

    onClose();
  }

  const addLabel =
    activeSelectedEntities.length === 0
      ? "Add entities"
      : `Add ${activeSelectedEntities.length} ${
          activeSelectedEntities.length === 1 ? "entity" : "entities"
        }${
          mode === "service" && selectedDomains.length > 0
            ? ` across ${selectedDomains.length} ${
                selectedDomains.length === 1 ? "domain" : "domains"
              }`
            : ""
        }`;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="bulk-entity-title"
        className="max-h-[90vh] w-full max-w-4xl overflow-auto rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5 shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 id="bulk-entity-title" className="text-lg font-semibold">
              Find entities across domains
            </h2>
            <p className="mt-1 text-sm text-[var(--muted)]">
              Filters change what is shown. Add uses the concrete entities selected now.
            </p>
          </div>
          <Button variant="ghost" onClick={onClose}>
            Close
          </Button>
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="rounded-md border border-[var(--border)] p-3">
            <EntityFilterPanel
              entities={entities}
              labels={labels}
              labelsAvailable={labelsAvailable}
              values={selectedIds}
              onChange={setSelectedIds}
              domain={focusDomain}
              allowDomainFilter
              allowedDomains={mode === "service" ? controllableDomains : undefined}
              emptyText={
                mode === "service" ? "No controllable entities match" : "No matching entities"
              }
              onSelectAll={(entityIds) =>
                setSelectedIds((previous) => uniqueEntityIds([...previous, ...entityIds]))
              }
              disabled={false}
            />
          </div>

          <aside className="space-y-4">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase text-[var(--muted)]">Add as</p>
              <label className="flex items-start gap-2 rounded-md border border-[var(--border)] p-2 text-sm">
                <input
                  type="radio"
                  name="bulk-target"
                  checked={mode === "state"}
                  onChange={() => setMode("state")}
                  className="mt-1"
                />
                <span>
                  State reads
                  <span className="block text-xs text-[var(--muted)]">
                    Allow reading the selected entities.
                  </span>
                </span>
              </label>
              <label className="flex items-start gap-2 rounded-md border border-[var(--border)] p-2 text-sm">
                <input
                  type="radio"
                  name="bulk-target"
                  checked={mode === "service"}
                  onChange={() => setMode("service")}
                  className="mt-1"
                />
                <span>
                  Service control
                  <span className="block text-xs text-[var(--muted)]">
                    Create or extend one group per domain. Read-only domains are skipped.
                  </span>
                </span>
              </label>
            </div>

            {mode === "service" && readOnlySelectedEntities.length > 0 ? (
              <div className="rounded-md border border-[var(--warning-border)] bg-[var(--warning-soft)] p-3 text-xs text-[var(--warning)]">
                <p>
                  {readOnlySelectedEntities.length}{" "}
                  {readOnlySelectedEntities.length === 1
                    ? "selected entity is in a domain without service actions and will be skipped."
                    : "selected entities are in domains without service actions and will be skipped."}
                </p>
                <Button
                  size="sm"
                  variant="secondary"
                  className="mt-2"
                  onClick={removeReadOnlySelections}
                >
                  Remove read-only selections
                </Button>
              </div>
            ) : null}

            <div className="rounded-md border border-[var(--border)] bg-[var(--surface-muted)] p-3 text-sm">
              <p className="font-medium">
                {activeSelectedEntities.length}{" "}
                {activeSelectedEntities.length === 1 ? "entity" : "entities"} across{" "}
                {selectedDomains.length} {selectedDomains.length === 1 ? "domain" : "domains"}
              </p>
              <p className="mt-1 text-xs text-[var(--muted)]">
                {selectedEntities.length} selected total
                {mode === "service"
                  ? ` · ${activeSelectedEntities.length} controllable`
                  : ""}
              </p>

              {mode === "service" ? (
                <div className="mt-3 space-y-3">
                  <p className="text-xs text-[var(--muted)]">
                    Services are granted per domain group. Every entity in a group shares the
                    same allowed services.
                  </p>

                  {newDomains.length === 0 ? (
                    <p className="text-xs text-[var(--muted)]">
                      All selected domains already have groups. Their services stay unchanged.
                    </p>
                  ) : commonServices.length === 0 ? (
                    <p className="text-xs text-[var(--warning)]">
                      No common services across the new domains. Choose services per domain.
                    </p>
                  ) : (
                    <div className="text-xs text-[var(--muted)]">
                      <p className="font-medium text-[var(--foreground)]">
                        Common services ({commonServices.length})
                      </p>
                      {commonServices.length > 8 ? (
                        <details className="mt-1">
                          <summary className="cursor-pointer text-[var(--primary)]">
                            Show {commonServices.length} services
                          </summary>
                          <ul className="mt-1 space-y-1">
                            {commonServices.map((service) => (
                              <li key={service} className="font-mono">
                                {service}
                              </li>
                            ))}
                          </ul>
                        </details>
                      ) : (
                        <p className="mt-1 font-mono">{commonServices.join(", ")}</p>
                      )}
                    </div>
                  )}

                  <div className="space-y-3">
                    {selectedDomains.map((domain) => {
                      const existing = existingGroups.get(domain);
                      const domainEntities = activeSelectedEntities.filter(
                        (entity) => entity.domain === domain
                      );
                      const domainServices = servicesForDomain(domain, services);

                      return (
                        <div key={domain} className="rounded-md border border-[var(--border)] p-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold">{domain}</span>
                            <span className="flex items-center gap-2 text-xs text-[var(--muted)]">
                              <span>
                                {domainEntities.length}{" "}
                                {domainEntities.length === 1 ? "entity" : "entities"}
                              </span>
                              <button
                                type="button"
                                className="text-[var(--primary)] hover:underline"
                                onClick={() => setFocusDomain(domain)}
                              >
                                View
                              </button>
                              <button
                                type="button"
                                className="text-[var(--muted)] hover:text-[var(--foreground)] hover:underline"
                                onClick={() => removeDomain(domain)}
                              >
                                Exclude
                              </button>
                            </span>
                          </div>

                          {existing && existing.kind === "service" ? (
                            <p className="mt-1 text-xs text-[var(--muted)]">
                              Existing services apply to the whole group and are unchanged:{" "}
                              {existing.services.join(", ") || "none"}.
                            </p>
                          ) : domainServices.length === 0 ? (
                            <p className="mt-1 text-xs text-[var(--warning)]">
                              No service catalog for this domain. Use state reads or choose a
                              different target.
                            </p>
                          ) : (
                            <div className="mt-2 flex flex-wrap gap-1">
                              {domainServices.map((service) => {
                                const checked = servicesForNewDomain(domain).includes(service);
                                return (
                                  <label
                                    key={service}
                                    className={
                                      checked
                                        ? "flex items-center gap-1 rounded-full border border-[var(--primary-border)] bg-[var(--primary-soft)] px-2 py-1 text-[11px] text-[var(--primary)]"
                                        : "flex items-center gap-1 rounded-full border border-[var(--border)] px-2 py-1 text-[11px] text-[var(--muted)]"
                                    }
                                  >
                                    <input
                                      type="checkbox"
                                      checked={checked}
                                      onChange={() => toggleService(domain, service)}
                                    />
                                    {service}
                                  </label>
                                );
                              })}
                            </div>
                          )}

                          {!existing && domainServices.length > 0 ? (
                            <p className="mt-1 text-xs text-[var(--muted)]">
                              Selected services apply to all {domainEntities.length} entities in
                              this new group.
                            </p>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <p className="mt-2 text-xs text-[var(--muted)]">
                  Adds a state-read permission for the selected entities only.
                </p>
              )}
            </div>

            <p className="text-xs text-[var(--muted)]">
              This adds only the entities listed now. Future entities are not included.
            </p>

            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="ghost" onClick={onClose}>
                Cancel
              </Button>
              <Button onClick={handleAdd} disabled={!canAdd}>
                {addLabel}
              </Button>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
