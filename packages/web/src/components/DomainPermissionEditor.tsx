import { useEffect, useMemo, useRef, useState } from "react";
import type { HaEntity, HaLabel, HaServiceCatalog } from "../api";
import type { PermissionGroup, ServicePermissionGroup, StatePermissionGroup } from "../lib/permissionGroups";
import { uniqueEntityIds } from "../lib/entityFilter";
import { commonDomains, servicesForDomain } from "../lib/serviceCatalog";
import { cn } from "../lib/utils";
import { BulkEntityDialog, type BulkEntityAdd } from "./BulkEntityDialog";
import { DomainPicker, type DomainOption } from "./DomainPicker";
import { EntityPicker } from "./EntityPicker";
import { Button } from "./ui/button";

type DomainPermissionEditorProps = {
  groups: PermissionGroup[];
  onChange: (groups: PermissionGroup[]) => void;
  entities: HaEntity[];
  labels: HaLabel[];
  labelsAvailable?: boolean;
  services: HaServiceCatalog[];
  disabled?: boolean;
};

function serviceGroup(domain: string, services: HaServiceCatalog[]): ServicePermissionGroup {
  const domainServices = servicesForDomain(domain, services);
  return {
    id: domain,
    kind: "service",
    domain,
    services: domainServices.slice(0, Math.min(2, domainServices.length)),
    entityIds: [],
    allowNoEntity: false
  };
}

function stateGroup(): StatePermissionGroup {
  return { id: "state", kind: "state", entityIds: [] };
}

function groupLabel(group: PermissionGroup): string {
  return group.kind === "state" ? "State reads" : group.domain;
}

function groupCount(group: PermissionGroup): number {
  if (group.kind === "state") {
    return group.entityIds.length;
  }
  return group.entityIds.length + (group.allowNoEntity ? 1 : 0);
}

export function DomainPermissionEditor({
  groups,
  onChange,
  entities,
  labels,
  labelsAvailable,
  services,
  disabled
}: DomainPermissionEditorProps) {
  const [selectedId, setSelectedId] = useState(groups[0]?.id ?? "light");
  const [bulkOpen, setBulkOpen] = useState(false);
  const [addingDomain, setAddingDomain] = useState(false);
  const [previewDomain, setPreviewDomain] = useState<string | null>(null);
  const [previewServices, setPreviewServices] = useState<string[]>([]);
  const groupNav = useRef<HTMLDivElement>(null);
  const pendingGroupFocus = useRef(false);
  const selectedGroup = groups.find((group) => group.id === selectedId) ?? groups[0];

  useEffect(() => {
    if (!previewDomain) {
      return;
    }

    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setPreviewDomain(null);
      }
    }

    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [previewDomain]);

  const domainOptions = useMemo<DomainOption[]>(() => {
    const entityCounts = new Map<string, number>();
    entities.forEach((entity) =>
      entityCounts.set(entity.domain, (entityCounts.get(entity.domain) ?? 0) + 1)
    );

    const addedDomains = new Set(
      groups.flatMap((group) => (group.kind === "service" ? [group.domain] : []))
    );

    return Array.from(
      new Set([
        ...commonDomains,
        ...services.map((service) => service.domain),
        ...entities.map((entity) => entity.domain)
      ])
    )
      .sort()
      .map((domain) => ({
        domain,
        serviceCount: servicesForDomain(domain, services).length,
        entityCount: entityCounts.get(domain) ?? 0,
        added: addedDomains.has(domain)
      }));
  }, [entities, groups, services]);

  const hasStateGroup = groups.some((group) => group.kind === "state");

  useEffect(() => {
    if (!selectedGroup && groups[0]) {
      setSelectedId(groups[0].id);
    }
  }, [groups, selectedGroup]);

  useEffect(() => {
    if (!pendingGroupFocus.current) return;
    groupNav.current?.querySelector<HTMLButtonElement>("button[aria-pressed='true']")?.focus();
    pendingGroupFocus.current = false;
  }, [groups, selectedId]);

  const replaceGroup = (nextGroup: PermissionGroup) => {
    onChange(groups.map((group) => (group.id === nextGroup.id ? nextGroup : group)));
  };

  const removeSelectedGroup = () => {
    if (!selectedGroup || groups.length === 1) return;
    const nextGroups = groups.filter((group) => group.id !== selectedGroup.id);
    pendingGroupFocus.current = true;
    onChange(nextGroups);
    setSelectedId(nextGroups[0]?.id ?? "light");
  };

  const addServiceGroup = (domain: string) => {
    const nextGroup = serviceGroup(domain, services);
    pendingGroupFocus.current = true;
    onChange([...groups, nextGroup]);
    setSelectedId(nextGroup.id);
    setAddingDomain(false);
  };

  const addStateGroup = () => {
    const nextGroup = stateGroup();
    pendingGroupFocus.current = true;
    onChange([...groups, nextGroup]);
    setSelectedId(nextGroup.id);
    setAddingDomain(false);
  };

  const emptyGroupCount = groups.filter((group) =>
    group.kind === "state"
      ? group.entityIds.length === 0
      : group.entityIds.length === 0 && !group.allowNoEntity
  ).length;

  const openPreview = (domain: string) => {
    setPreviewDomain(domain);
    setPreviewServices([]);
  };

  const addEntityLessGroup = () => {
    if (!previewDomain || previewServices.length === 0) {
      return;
    }

    const existing = groups.find(
      (group): group is ServicePermissionGroup =>
        group.kind === "service" && group.domain === previewDomain
    );

    pendingGroupFocus.current = true;
    if (existing) {
      onChange(
        groups.map((group) =>
          group.id === existing.id
            ? {
                ...existing,
                allowNoEntity: true,
                services: Array.from(new Set([...existing.services, ...previewServices]))
              }
            : group
        )
      );
      setSelectedId(existing.id);
    } else {
      const nextGroup: ServicePermissionGroup = {
        id: previewDomain,
        kind: "service",
        domain: previewDomain,
        services: previewServices,
        entityIds: [],
        allowNoEntity: true
      };
      onChange([...groups, nextGroup]);
      setSelectedId(nextGroup.id);
    }

    setPreviewDomain(null);
    setPreviewServices([]);
    setAddingDomain(false);
  };

  const removeEmptyGroups = () => {
    const nextGroups = groups.filter((group) =>
      group.kind === "state"
        ? group.entityIds.length > 0
        : group.entityIds.length > 0 || group.allowNoEntity
    );
    onChange(nextGroups);
    setSelectedId(nextGroups[0]?.id ?? "light");
  };

  const handleBulkAdd = (addition: BulkEntityAdd) => {
    if (addition.kind === "state") {
      const existing = groups.find(
        (group): group is StatePermissionGroup => group.kind === "state"
      );

      if (existing) {
        onChange(
          groups.map((group) =>
            group.id === existing.id
              ? {
                  ...existing,
                  entityIds: uniqueEntityIds([...existing.entityIds, ...addition.entityIds])
                }
              : group
          )
        );
        setSelectedId(existing.id);
      } else {
        const nextGroup: StatePermissionGroup = {
          id: "state",
          kind: "state",
          entityIds: uniqueEntityIds(addition.entityIds)
        };
        onChange([...groups, nextGroup]);
        setSelectedId(nextGroup.id);
      }
      return;
    }

    const nextGroups = [...groups];
    for (const domainAddition of addition.domains) {
      const index = nextGroups.findIndex(
        (group) => group.kind === "service" && group.domain === domainAddition.domain
      );

      if (index >= 0) {
        const existing = nextGroups[index] as ServicePermissionGroup;
        nextGroups[index] = {
          ...existing,
          entityIds: uniqueEntityIds([...existing.entityIds, ...domainAddition.entityIds])
        };
      } else {
        nextGroups.push({
          id: domainAddition.domain,
          kind: "service",
          domain: domainAddition.domain,
          services: domainAddition.services,
          entityIds: uniqueEntityIds(domainAddition.entityIds),
          allowNoEntity: false
        });
      }
    }

    onChange(nextGroups);
    const lastDomain = addition.domains[addition.domains.length - 1]?.domain;
    if (lastDomain) {
      setSelectedId(lastDomain);
    }
  };

  const serviceOptions =
    selectedGroup?.kind === "service" ? servicesForDomain(selectedGroup.domain, services) : [];
  const previewAvailableServices = previewDomain
    ? servicesForDomain(previewDomain, services)
    : [];

  return (
    <>
      <div className="grid gap-4 lg:grid-cols-[220px_1fr]">
        <aside className="lg:rounded-lg lg:border lg:border-[var(--border)] lg:bg-[var(--surface-muted)] lg:p-3">
        <div className="mb-3 hidden items-center justify-between gap-3 lg:flex">
          <p className="text-xs font-semibold uppercase text-[var(--muted)]">Domains</p>
          <span className="text-xs text-[var(--muted)]">{groups.length} groups</span>
        </div>

        <div ref={groupNav} className="flex gap-2 overflow-x-auto lg:block lg:space-y-2">
          {groups.map((group) => {
            const selected = group.id === selectedGroup?.id;
            return (
              <button
                key={group.id}
                type="button"
                disabled={disabled}
                aria-pressed={selected}
                onClick={() => setSelectedId(group.id)}
                className={cn(
                  "flex shrink-0 items-center justify-between gap-3 rounded-md px-3 py-2 text-left text-sm transition-colors lg:w-full",
                  selected
                    ? "border border-[var(--primary-border)] bg-[var(--primary-soft)] text-[var(--primary)]"
                    : "border border-transparent text-[var(--muted)] hover:bg-[var(--surface)] hover:text-[var(--foreground)]"
                )}
              >
                <span className="font-medium">{groupLabel(group)}</span>
                <span className="text-xs">{groupCount(group)}</span>
              </button>
            );
          })}
        </div>

        <div className="mt-2 flex flex-wrap gap-2 lg:mt-4 lg:border-t lg:border-[var(--border)] lg:pt-3">
          <Button
            size="sm"
            variant="secondary"
            disabled={disabled}
            aria-expanded={addingDomain}
            onClick={() => setAddingDomain((value) => !value)}
          >
            Add domain
          </Button>
          <Button size="sm" variant="secondary" disabled={disabled || hasStateGroup} onClick={addStateGroup}>
            Add state reads
          </Button>
          <Button size="sm" variant="secondary" disabled={disabled} onClick={() => setBulkOpen(true)}>
            Find entities across domains
          </Button>
          {emptyGroupCount > 0 ? (
            <button type="button" className="text-xs text-[var(--muted)] hover:text-[var(--foreground)]" disabled={disabled} onClick={removeEmptyGroups}>
              Remove empty domains ({emptyGroupCount})
            </button>
          ) : null}
          {addingDomain ? (
            <div className="w-full">
              <DomainPicker options={domainOptions} onSelect={addServiceGroup} onPreview={openPreview} disabled={disabled} />
            </div>
          ) : null}
        </div>
      </aside>

      <section className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4">
        {!selectedGroup ? (
          <div className="rounded-md bg-[var(--surface-muted)] p-4 text-sm text-[var(--muted)]">
            Add a domain or state-read group to begin.
          </div>
        ) : selectedGroup.kind === "state" ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-semibold">State reads</h3>
                <p className="text-sm text-[var(--muted)]">Allow reading selected entity states.</p>
              </div>
              <Button
                size="sm"
                variant="danger"
                disabled={disabled || groups.length === 1}
                onClick={removeSelectedGroup}
              >
                Remove
              </Button>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold uppercase text-[var(--muted)]">
                Readable entities
              </label>
              <EntityPicker
                entities={entities}
                labels={labels}
                labelsAvailable={labelsAvailable}
                values={selectedGroup.entityIds}
                onChange={(entityIds) => replaceGroup({ ...selectedGroup, entityIds })}
                domain={null}
                allowDomainFilter
                confirmDescription="These entities will be added for state reads."
                disabled={disabled}
              />
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-semibold">{selectedGroup.domain}</h3>
                <p className="hidden text-sm text-[var(--muted)] sm:block">
                  Control selected {selectedGroup.domain} entities.
                </p>
              </div>
              <Button
                size="sm"
                variant="danger"
                disabled={disabled || groups.length === 1}
                onClick={removeSelectedGroup}
              >
                Remove
              </Button>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase text-[var(--muted)]">Allowed services</p>
              <p className="hidden text-xs text-[var(--muted)] sm:block">
                These services apply to every selected {selectedGroup.domain} entity in this group.
              </p>
              <div className="flex flex-wrap gap-2">
                {serviceOptions.length === 0 ? (
                  <p className="text-sm text-[var(--muted)]">No services are available for this domain.</p>
                ) : (
                  serviceOptions.map((service) => {
                    const checked = selectedGroup.services.includes(service);
                    return (
                      <label
                        key={service}
                        className={cn(
                          "flex items-center gap-2 rounded-full border px-3 py-2 text-sm",
                          checked
                            ? "border-[var(--primary-border)] bg-[var(--primary-soft)] text-[var(--primary)]"
                            : "border-[var(--border)] bg-[var(--surface)] text-[var(--muted)]"
                        )}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled={disabled}
                          onChange={(event) => {
                            const nextServices = event.target.checked
                              ? [...selectedGroup.services, service]
                              : selectedGroup.services.filter((item) => item !== service);
                            replaceGroup({ ...selectedGroup, services: nextServices });
                          }}
                        />
                        {service}
                      </label>
                    );
                  })
                )}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold uppercase text-[var(--muted)]">
                Allowed entities
              </label>
              <EntityPicker
                entities={entities}
                labels={labels}
                labelsAvailable={labelsAvailable}
                values={selectedGroup.entityIds}
                onChange={(entityIds) => replaceGroup({ ...selectedGroup, entityIds })}
                domain={selectedGroup.domain}
                confirmDescription={`These entities will be added to ${selectedGroup.domain} with ${
                  selectedGroup.services.join(", ") || "no services"
                }.`}
                disabled={disabled}
              />
            </div>

            <details key={selectedGroup.id} open={selectedGroup.allowNoEntity || undefined} className="border-t border-[var(--border)] pt-3">
              <summary className="cursor-pointer text-xs text-[var(--muted)]">Advanced options</summary>
              <label className="mt-2 flex items-center gap-3 rounded-md border border-[var(--border)] bg-[var(--surface-muted)] p-3 text-sm">
                <input
                  type="checkbox"
                  checked={selectedGroup.allowNoEntity}
                  disabled={disabled}
                  onChange={(event) =>
                    replaceGroup({ ...selectedGroup, allowNoEntity: event.target.checked })
                  }
                />
                <span>
                  Allow service calls without an entity target
                  <span className="block text-xs text-[var(--muted)]">
                    Use only for Home Assistant services that are intentionally entity-less.
                  </span>
                </span>
              </label>
            </details>
          </div>
        )}
        </section>
      </div>

      <BulkEntityDialog
        open={bulkOpen}
        entities={entities}
        labels={labels}
        labelsAvailable={labelsAvailable}
        services={services}
        groups={groups}
        onClose={() => setBulkOpen(false)}
        onAdd={handleBulkAdd}
      />

      {previewDomain ? (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm"
          onClick={() => setPreviewDomain(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="domain-preview-title"
            className="w-full max-w-md rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5 shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="domain-preview-title" className="text-lg font-semibold">
              {previewDomain} services
            </h2>
            <p className="mt-2 text-sm text-[var(--muted)]">
              This domain has no entities in the current catalog. Select services to add it as
              an entity-less service group.
            </p>
            {previewAvailableServices.length > 0 ? (
              <div className="mt-3 space-y-1 rounded-md border border-[var(--border)] bg-[var(--surface-muted)] p-3">
                {previewAvailableServices.map((service) => {
                  const checked = previewServices.includes(service);
                  return (
                    <label
                      key={service}
                      className="flex items-center gap-2 text-xs text-[var(--foreground)]"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setPreviewServices((previous) =>
                            checked
                              ? previous.filter((value) => value !== service)
                              : [...previous, service]
                          )
                        }
                        disabled={disabled}
                      />
                      <span className="font-mono">{service}</span>
                    </label>
                  );
                })}
              </div>
            ) : (
              <p className="mt-3 text-sm text-[var(--muted)]">No services available.</p>
            )}
            <div className="mt-4 flex flex-wrap justify-end gap-2">
              <Button variant="ghost" onClick={() => setPreviewDomain(null)}>
                Close
              </Button>
              <Button
                onClick={addEntityLessGroup}
                disabled={disabled || previewServices.length === 0}
              >
                Add entity-less domain
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
