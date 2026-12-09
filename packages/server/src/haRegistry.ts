import { WebSocket } from "undici";
import type { HaEntity } from "./ha.js";

export type HaRegistryConnection = {
  baseUrl: string;
  token: string;
  addonMode: boolean;
};

export type HaLabel = {
  labelId: string;
  name: string;
};

export type HaRegistryEntity = {
  entityId: string;
  name: string;
  labels: string[];
  deviceId: string | null;
  areaId: string | null;
};

export type HaRegistryDevice = {
  id: string;
  name: string;
  labels: string[];
  areaId: string | null;
};

export type HaRegistryArea = {
  areaId: string;
  name: string;
  labels: string[];
};

export type HaRegistrySnapshot = {
  labels: HaLabel[];
  entities: HaRegistryEntity[];
  devices: HaRegistryDevice[];
  areas: HaRegistryArea[];
  fetchedAt: number;
};

export type HaCatalogEntity = {
  entityId: string;
  domain: string;
  name: string;
  stateAvailable: boolean;
  directLabelIds: string[];
  effectiveLabelIds: string[];
};

export type HaEntityCatalog = {
  entities: HaCatalogEntity[];
  labels: HaLabel[];
  labelsAvailable: boolean;
};

type RawRegistry = {
  labels: unknown;
  entities: unknown;
  devices: unknown;
  areas: unknown;
};

type PendingRequest = {
  resolve: (value: unknown) => void;
  reject: (error: Error) => void;
  timer: NodeJS.Timeout;
};

const REGISTRY_CACHE_TTL_MS = 60_000;
const WS_AUTH_TIMEOUT_MS = 5_000;
const WS_REQUEST_TIMEOUT_MS = 8_000;

let snapshotCache: { snapshot: HaRegistrySnapshot; expiresAt: number } | null = null;
let snapshotInflight: Promise<HaRegistrySnapshot> | null = null;

export function haRegistryWebSocketUrl(baseUrl: string, addonMode: boolean): string {
  const url = new URL(baseUrl);
  url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
  const basePath = url.pathname.replace(/\/+$/, "");

  if (addonMode) {
    url.pathname = `${basePath}/websocket`;
  } else {
    url.pathname = `${basePath}/api/websocket`;
  }

  return url.toString();
}

export async function getHaRegistrySnapshot(
  connection: HaRegistryConnection
): Promise<HaRegistrySnapshot> {
  const now = Date.now();
  if (snapshotCache && snapshotCache.expiresAt > now) {
    return snapshotCache.snapshot;
  }

  if (snapshotInflight) {
    return snapshotInflight;
  }

  snapshotInflight = fetchHaRegistrySnapshot(connection)
    .then((snapshot) => {
      snapshotCache = { snapshot, expiresAt: Date.now() + REGISTRY_CACHE_TTL_MS };
      return snapshot;
    })
    .finally(() => {
      snapshotInflight = null;
    });

  return snapshotInflight;
}

export function resetHaRegistryCache(): void {
  snapshotCache = null;
  snapshotInflight = null;
}

export async function fetchHaRegistrySnapshot(
  connection: HaRegistryConnection
): Promise<HaRegistrySnapshot> {
  const url = haRegistryWebSocketUrl(connection.baseUrl, connection.addonMode);
  const client = await openHaWebSocket(url, connection.token);

  try {
    const [labels, entities, devices, areas] = await Promise.all([
      client.request<unknown>("config/label_registry/list"),
      client.request<unknown>("config/entity_registry/list"),
      client.request<unknown>("config/device_registry/list"),
      client.request<unknown>("config/area_registry/list")
    ]);

    return normalizeRegistrySnapshot({ labels, entities, devices, areas });
  } finally {
    client.close();
  }
}

export function normalizeRegistrySnapshot(raw: RawRegistry): HaRegistrySnapshot {
  const labels = asArray(raw.labels)
    .map(normalizeLabel)
    .filter((label): label is HaLabel => label !== null)
    .sort((left, right) => left.name.localeCompare(right.name));

  const entities = asArray(raw.entities)
    .map(normalizeEntity)
    .filter((entity): entity is HaRegistryEntity => entity !== null)
    .sort((left, right) => left.entityId.localeCompare(right.entityId));

  const devices = asArray(raw.devices)
    .map(normalizeDevice)
    .filter((device): device is HaRegistryDevice => device !== null)
    .sort((left, right) => left.id.localeCompare(right.id));

  const areas = asArray(raw.areas)
    .map(normalizeArea)
    .filter((area): area is HaRegistryArea => area !== null)
    .sort((left, right) => left.areaId.localeCompare(right.areaId));

  return {
    labels,
    entities,
    devices,
    areas,
    fetchedAt: Date.now()
  };
}

export function buildEntityCatalog(
  states: HaEntity[],
  snapshot: HaRegistrySnapshot | null
): HaEntityCatalog {
  const stateById = new Map(states.map((entity) => [entity.entityId, entity]));
  const entitiesById = new Map<string, HaCatalogEntity>();

  if (snapshot) {
    const devicesById = new Map(snapshot.devices.map((device) => [device.id, device]));
    const areasById = new Map(snapshot.areas.map((area) => [area.areaId, area]));

    for (const registryEntity of snapshot.entities) {
      const device = registryEntity.deviceId
        ? devicesById.get(registryEntity.deviceId)
        : undefined;
      const areaId = registryEntity.areaId ?? device?.areaId ?? null;
      const area = areaId ? areasById.get(areaId) : undefined;
      const state = stateById.get(registryEntity.entityId);

      entitiesById.set(registryEntity.entityId, {
        entityId: registryEntity.entityId,
        domain: entityDomain(registryEntity.entityId),
        name: state?.name || registryEntity.name || registryEntity.entityId,
        stateAvailable: Boolean(state),
        directLabelIds: unique(registryEntity.labels),
        effectiveLabelIds: unique([
          ...registryEntity.labels,
          ...(device?.labels ?? []),
          ...(area?.labels ?? [])
        ])
      });
    }
  }

  for (const state of states) {
    if (entitiesById.has(state.entityId)) {
      continue;
    }

    entitiesById.set(state.entityId, {
      entityId: state.entityId,
      domain: state.domain,
      name: state.name,
      stateAvailable: true,
      directLabelIds: [],
      effectiveLabelIds: []
    });
  }

  return {
    entities: Array.from(entitiesById.values()).sort((left, right) =>
      left.entityId.localeCompare(right.entityId)
    ),
    labels: snapshot ? snapshot.labels : [],
    labelsAvailable: Boolean(snapshot)
  };
}

function normalizeLabel(value: unknown): HaLabel | null {
  if (!isRecord(value)) {
    return null;
  }

  const labelId = readString(value, "label_id");
  if (!labelId) {
    return null;
  }

  return {
    labelId,
    name: readString(value, "name") || labelId
  };
}

function normalizeEntity(value: unknown): HaRegistryEntity | null {
  if (!isRecord(value)) {
    return null;
  }

  const entityId = readString(value, "entity_id");
  if (!entityId) {
    return null;
  }

  return {
    entityId,
    name: readString(value, "name") || readString(value, "original_name") || entityId,
    labels: readStringArray(value, "labels"),
    deviceId: readString(value, "device_id"),
    areaId: readString(value, "area_id")
  };
}

function normalizeDevice(value: unknown): HaRegistryDevice | null {
  if (!isRecord(value)) {
    return null;
  }

  const id = readString(value, "id");
  if (!id) {
    return null;
  }

  return {
    id,
    name: readString(value, "name") || id,
    labels: readStringArray(value, "labels"),
    areaId: readString(value, "area_id")
  };
}

function normalizeArea(value: unknown): HaRegistryArea | null {
  if (!isRecord(value)) {
    return null;
  }

  const areaId = readString(value, "area_id");
  if (!areaId) {
    return null;
  }

  return {
    areaId,
    name: readString(value, "name") || areaId,
    labels: readStringArray(value, "labels")
  };
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readString(value: Record<string, unknown>, key: string): string | null {
  const raw = value[key];
  return typeof raw === "string" && raw.length > 0 ? raw : null;
}

function readStringArray(value: Record<string, unknown>, key: string): string[] {
  const raw = value[key];
  if (!Array.isArray(raw)) {
    return [];
  }

  return unique(raw.filter((item): item is string => typeof item === "string" && item.length > 0));
}

function entityDomain(entityId: string): string {
  return entityId.split(".")[0] || "unknown";
}

function unique(values: string[]): string[] {
  return Array.from(new Set(values));
}

async function openHaWebSocket(
  url: string,
  token: string
): Promise<{ request<T>(type: string): Promise<T>; close(): void }> {
  const socket = new WebSocket(url);
  socket.binaryType = "arraybuffer";

  const pending = new Map<number, PendingRequest>();
  let nextId = 1;
  let closed = false;
  let authSettled = false;
  let resolveAuth: () => void = () => undefined;
  let rejectAuth: (error: Error) => void = () => undefined;

  const authPromise = new Promise<void>((resolve, reject) => {
    resolveAuth = resolve;
    rejectAuth = reject;
  });

  const authTimer = setTimeout(() => {
    fail(new Error("ha_ws_auth_timeout"));
  }, WS_AUTH_TIMEOUT_MS);

  function fail(error: Error): void {
    if (!authSettled) {
      authSettled = true;
      clearTimeout(authTimer);
      rejectAuth(error);
    }

    for (const [id, request] of pending) {
      clearTimeout(request.timer);
      request.reject(error);
      pending.delete(id);
    }
  }

  function settleAuth(): void {
    if (authSettled) {
      return;
    }
    authSettled = true;
    clearTimeout(authTimer);
    resolveAuth();
  }

  socket.addEventListener("message", (event) => {
    const message = parseSocketMessage(event.data);
    if (!message) {
      return;
    }

    if (message.type === "auth_required") {
      socket.send(JSON.stringify({ type: "auth", access_token: token }));
      return;
    }

    if (message.type === "auth_ok") {
      settleAuth();
      return;
    }

    if (message.type === "auth_invalid") {
      fail(new Error("ha_ws_auth_invalid"));
      return;
    }

    if (message.type === "result" && typeof message.id === "number") {
      const request = pending.get(message.id);
      if (!request) {
        return;
      }

      pending.delete(message.id);
      clearTimeout(request.timer);

      if (message.success === false) {
        request.reject(new Error("ha_ws_command_failed"));
        return;
      }

      request.resolve(message.result);
    }
  });

  socket.addEventListener("error", () => {
    fail(new Error("ha_ws_error"));
  });

  socket.addEventListener("close", () => {
    closed = true;
    fail(new Error("ha_ws_closed"));
  });

  try {
    await authPromise;
  } catch (error) {
    try {
      socket.close();
    } catch {
      // Ignore close failures while surfacing the original authentication error.
    }
    throw error;
  }

  function request<T>(type: string): Promise<T> {
    if (closed) {
      return Promise.reject(new Error("ha_ws_closed"));
    }

    const id = nextId++;
    return new Promise<T>((resolve, reject) => {
      const timer = setTimeout(() => {
        pending.delete(id);
        reject(new Error(`ha_ws_timeout:${type}`));
      }, WS_REQUEST_TIMEOUT_MS);

      pending.set(id, {
        resolve: (value) => resolve(value as T),
        reject,
        timer
      });

      socket.send(JSON.stringify({ id, type }));
    });
  }

  function close(): void {
    for (const [id, request] of pending) {
      clearTimeout(request.timer);
      request.reject(new Error("ha_ws_closed"));
      pending.delete(id);
    }
    try {
      socket.close();
    } catch {
      // Ignore close failures; the connection is no longer useful either way.
    }
  }

  return { request, close };
}

function parseSocketMessage(data: unknown): Record<string, unknown> | null {
  let text: string | null = null;

  if (typeof data === "string") {
    text = data;
  } else if (data instanceof ArrayBuffer) {
    text = new TextDecoder().decode(new Uint8Array(data));
  } else if (ArrayBuffer.isView(data)) {
    text = new TextDecoder().decode(data);
  }

  if (!text) {
    return null;
  }

  try {
    const parsed: unknown = JSON.parse(text);
    return isRecord(parsed) ? parsed : null;
  } catch {
    return null;
  }
}
