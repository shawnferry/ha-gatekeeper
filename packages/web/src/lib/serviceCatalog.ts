import type { HaServiceCatalog } from "../api";

export const commonDomains = ["light", "switch", "script", "fan", "cover", "button"];

export const fallbackServices: Record<string, string[]> = {
  light: ["turn_on", "turn_off", "toggle"],
  switch: ["turn_on", "turn_off"],
  script: ["turn_on"],
  fan: ["turn_on", "turn_off", "toggle"],
  cover: ["open_cover", "close_cover", "stop_cover"],
  button: ["press"]
};

export function servicesForDomain(domain: string, services: HaServiceCatalog[]): string[] {
  return services.find((entry) => entry.domain === domain)?.services ?? fallbackServices[domain] ?? [];
}

export function hasServiceActions(domain: string, services: HaServiceCatalog[]): boolean {
  return servicesForDomain(domain, services).length > 0;
}

export function commonServicesForDomains(
  domains: string[],
  services: HaServiceCatalog[]
): string[] {
  const uniqueDomains = Array.from(new Set(domains));
  if (uniqueDomains.length === 0) {
    return [];
  }

  const [first, ...rest] = uniqueDomains.map((domain) => servicesForDomain(domain, services));
  return first.filter((service) => rest.every((domainServices) => domainServices.includes(service)));
}
