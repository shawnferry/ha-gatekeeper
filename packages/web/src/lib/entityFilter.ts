import type { HaEntity } from "../api";

export type EntityFilterState = {
  query: string;
  domain: string;
  labelIds: string[];
};

export function filterEntities(
  entities: HaEntity[],
  filter: EntityFilterState,
  labelNameById: ReadonlyMap<string, string>
): HaEntity[] {
  const matchesQuery = buildQueryMatcher(filter.query);

  return entities.filter((entity) => {
    if (filter.domain !== "all" && entity.domain !== filter.domain) {
      return false;
    }

    const effectiveLabelIds = entity.effectiveLabelIds ?? [];
    if (!filter.labelIds.every((labelId) => effectiveLabelIds.includes(labelId))) {
      return false;
    }

    if (!matchesQuery) {
      return true;
    }

    if (matchesQuery(entity.entityId) || matchesQuery(entity.name)) {
      return true;
    }

    return effectiveLabelIds.some((labelId) => {
      const name = labelNameById.get(labelId);
      return name ? matchesQuery(name) : false;
    });
  });
}

export function buildQueryMatcher(query: string): ((value: string) => boolean) | null {
  const trimmed = query.trim();
  if (!trimmed) {
    return null;
  }

  if (!/[*?]/.test(trimmed)) {
    const lowered = trimmed.toLowerCase();
    return (value) => value.toLowerCase().includes(lowered);
  }

  const pattern = Array.from(trimmed)
    .map((character) => {
      if (character === "*") {
        return ".*";
      }
      if (character === "?") {
        return ".";
      }
      return escapeRegExp(character);
    })
    .join("");

  const regex = new RegExp(`^${pattern}$`, "i");
  return (value) => regex.test(value);
}

export function groupEntitiesByDomain(entities: HaEntity[]): { domain: string; entities: HaEntity[] }[] {
  const groups = new Map<string, HaEntity[]>();

  for (const entity of entities) {
    const existing = groups.get(entity.domain);
    if (existing) {
      existing.push(entity);
    } else {
      groups.set(entity.domain, [entity]);
    }
  }

  return Array.from(groups.entries())
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([domain, groupEntities]) => ({ domain, entities: groupEntities }));
}

export function uniqueEntityIds(values: string[]): string[] {
  return Array.from(new Set(values.filter(Boolean)));
}

function escapeRegExp(value: string): string {
  return value.replace(/[\\^$.*+?()[\]{}|]/g, "\\$&");
}
