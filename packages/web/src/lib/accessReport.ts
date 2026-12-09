import type { TokenPermission } from "../api";

export type AccessReportEntity = {
  entityId: string;
  services: string[];
};

export type AccessReportDomain = {
  domain: string;
  services: string[];
  noEntityServices: string[];
  entities: AccessReportEntity[];
};

export type AccessReport = {
  domains: AccessReportDomain[];
  stateReads: string[];
  totals: {
    domains: number;
    services: number;
    entities: number;
    stateReads: number;
  };
};

type DomainAccumulator = {
  services: Set<string>;
  noEntityServices: Set<string>;
  entities: Map<string, Set<string>>;
};

export function buildAccessReport(permissions: TokenPermission[]): AccessReport {
  const domains = new Map<string, DomainAccumulator>();
  const stateReads = new Set<string>();

  for (const permission of permissions) {
    if (permission.kind === "state") {
      for (const entityId of permission.entityIds) {
        stateReads.add(entityId);
      }
      continue;
    }

    let domain = domains.get(permission.domain);
    if (!domain) {
      domain = {
        services: new Set<string>(),
        noEntityServices: new Set<string>(),
        entities: new Map<string, Set<string>>()
      };
      domains.set(permission.domain, domain);
    }

    for (const service of permission.services) {
      domain.services.add(service);
      if (permission.allowNoEntity) {
        domain.noEntityServices.add(service);
      }
    }

    for (const entityId of permission.entityIds) {
      let entityServices = domain.entities.get(entityId);
      if (!entityServices) {
        entityServices = new Set<string>();
        domain.entities.set(entityId, entityServices);
      }
      for (const service of permission.services) {
        entityServices.add(service);
      }
    }
  }

  const reportDomains = Array.from(domains.entries())
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([domain, accumulator]) => ({
      domain,
      services: Array.from(accumulator.services).sort(),
      noEntityServices: Array.from(accumulator.noEntityServices).sort(),
      entities: Array.from(accumulator.entities.entries())
        .sort(([left], [right]) => left.localeCompare(right))
        .map(([entityId, services]) => ({
          entityId,
          services: Array.from(services).sort()
        }))
    }));

  const uniqueServices = new Set(
    reportDomains.flatMap((domain) => domain.services.map((service) => `${domain.domain}.${service}`))
  );
  const uniqueEntities = new Set(
    reportDomains.flatMap((domain) => domain.entities.map((entity) => entity.entityId))
  );

  return {
    domains: reportDomains,
    stateReads: Array.from(stateReads).sort(),
    totals: {
      domains: reportDomains.length,
      services: uniqueServices.size,
      entities: uniqueEntities.size,
      stateReads: stateReads.size
    }
  };
}
