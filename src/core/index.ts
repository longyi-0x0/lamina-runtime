export type LayerId = string;
export type RegionId = string;
export type DefinitionId = string;
export type PlacementId = string;

export type LayerInstances = "single" | "multiple";
export type LayerLifetime = "region" | "independent";

export interface LayerDefinition<Component = unknown> {
  id: DefinitionId;
  name: string;
  component?: Component;
  scope: "local" | "global";
  instances: LayerInstances;
}

export interface DefineLayerOptions<Component = unknown> {
  id?: DefinitionId;
  name: string;
  component?: Component;
  instances?: LayerInstances;
}

export function defineLayer<Component = unknown>(
  options: DefineLayerOptions<Component>,
): LayerDefinition<Component> {
  return {
    id: options.id ?? createId("definition"),
    name: options.name,
    component: options.component,
    scope: "global",
    instances: options.instances ?? "multiple",
  };
}

export interface RegionSnapshot {
  id: RegionId;
  name?: string;
  stack: PlacementId[];
  parentLayerId?: LayerId;
}

export interface LayerSnapshot {
  id: LayerId;
  definitionId: DefinitionId;
  params: unknown;
  status: "attached" | "detached" | "destroyed";
  attachment?: {
    regionId: RegionId;
    placementId: PlacementId;
    lifetime: LayerLifetime;
  };
  parentLayerId?: LayerId;
}

export interface PlacementSnapshot {
  id: PlacementId;
  layerId: LayerId;
  regionId: RegionId;
  lifetime: LayerLifetime;
}

export interface NavigationSnapshot {
  regions: Record<RegionId, RegionSnapshot>;
  layers: Record<LayerId, LayerSnapshot>;
  placements: Record<PlacementId, PlacementSnapshot>;
}

export interface HistoryAdapterOptions<State> {
  read: () => State;
  write: (state: State) => void;
  serialize: (snapshot: NavigationSnapshot) => State;
  restore: (state: State) => void | Promise<void>;
}

export interface HistoryAdapter {
  restore(): void | Promise<void>;
  sync(): void;
  dispose(): void;
}

export function createHistoryAdapter<State>(
  runtime: NavigationRuntime,
  options: HistoryAdapterOptions<State>,
): HistoryAdapter {
  let restoring = false;
  const sync = () => {
    if (!restoring) options.write(options.serialize(runtime.getSnapshot()));
  };
  const unsubscribe = runtime.subscribe(sync);
  return {
    restore() {
      restoring = true;
      try {
        const result = options.restore(options.read());
        if (result && typeof (result as Promise<void>).then === "function") {
          return (result as Promise<void>).finally(() => {
            restoring = false;
          });
        }
        restoring = false;
        return result;
      } catch (error) {
        restoring = false;
        throw error;
      }
    },
    sync,
    dispose: unsubscribe,
  };
}

export type LayerPosition =
  | "top"
  | "bottom"
  | { before: LayerId }
  | { after: LayerId };

export interface AttachOptions {
  lifetime?: LayerLifetime;
  position?: LayerPosition;
}

export class NavigationError extends Error {
  constructor(
    public readonly code:
      | "REGION_NOT_FOUND"
      | "DEFINITION_NOT_FOUND"
      | "DUPLICATE_DEFINITION"
      | "LAYER_NOT_FOUND"
      | "LAYER_DESTROYED"
      | "LOCAL_LAYER_MOVE"
      | "LAYER_ALREADY_ATTACHED"
      | "INVALID_POSITION"
      | "INVALID_OPERATION",
    message: string,
  ) {
    super(message);
    this.name = "NavigationError";
  }
}

interface InternalRegion extends RegionSnapshot {
  definitions: Map<string, LayerDefinition>;
}

interface InternalLayer extends LayerSnapshot {
  definition: LayerDefinition;
}

interface InternalPlacement extends PlacementSnapshot {}

export interface CreateRegionOptions {
  id?: RegionId;
  name?: string;
  parentLayerId?: LayerId;
}

export class NavigationRuntime {
  private readonly regions = new Map<RegionId, InternalRegion>();
  private readonly definitions = new Map<DefinitionId, LayerDefinition>();
  private readonly layers = new Map<LayerId, InternalLayer>();
  private readonly placements = new Map<PlacementId, InternalPlacement>();
  private readonly listeners = new Set<() => void>();
  private batchDepth = 0;
  private changed = false;
  private snapshotCache?: NavigationSnapshot;

  createRegion(options: CreateRegionOptions = {}): RegionController {
    const id = options.id ?? createId("region");
    if (this.regions.has(id)) {
      throw new NavigationError("INVALID_OPERATION", `Region already exists: ${id}`);
    }
    this.regions.set(id, {
      id,
      name: options.name,
      stack: [],
      parentLayerId: options.parentLayerId,
      definitions: new Map(),
    });
    this.markChanged();
    return new RegionController(this, id);
  }

  getRegion(id: RegionId): RegionController {
    this.requireRegion(id);
    return new RegionController(this, id);
  }

  registerDefinition(
    definition: LayerDefinition,
    regionId?: RegionId,
  ): LayerDefinition {
    if (regionId) {
      const region = this.requireRegion(regionId);
      if (definition.scope !== "local") {
        throw new NavigationError(
          "INVALID_OPERATION",
          "A global definition cannot be registered as a local definition.",
        );
      }
      const existing = region.definitions.get(definition.name);
      if (existing) {
        if (existing.id !== definition.id) {
          throw new NavigationError(
            "DUPLICATE_DEFINITION",
            `Definition already exists in Region ${regionId}: ${definition.name}`,
          );
        }
        Object.assign(existing, definition);
        this.markChanged();
        return existing;
      }
      region.definitions.set(definition.name, definition);
      this.markChanged();
      return definition;
    }

    if (definition.scope !== "global") {
      throw new NavigationError(
        "INVALID_OPERATION",
        "A local definition must be registered with a Region.",
      );
    }
    if (this.definitions.has(definition.id)) {
      return this.definitions.get(definition.id)!;
    }
    this.definitions.set(definition.id, definition);
    this.markChanged();
    return definition;
  }

  syncLocalDefinitions(regionId: RegionId, definitions: LayerDefinition[]): void {
    const region = this.requireRegion(regionId);
    this.commit(() => {
      const next = new Map(definitions.map((definition) => [definition.name, definition]));
      const previousDefinitions = new Map(region.definitions);
      for (const [name, existing] of previousDefinitions) {
        if (next.has(name)) continue;
        for (const layer of [...this.layers.values()]) {
          if (layer.definitionId !== existing.id || layer.status === "destroyed") continue;
          this.destroyLayerInternal(layer.id);
        }
      }
      region.definitions.clear();
      for (const definition of definitions) {
        if (definition.scope !== "local") {
          throw new NavigationError(
            "INVALID_OPERATION",
            "A global definition cannot be synchronized as a local definition.",
          );
        }
        const existing = previousDefinitions.get(definition.name);
        if (existing) {
          Object.assign(existing, definition);
          region.definitions.set(definition.name, existing);
        } else {
          region.definitions.set(definition.name, definition);
        }
      }
    });
  }

  createLayer(
    definition: LayerDefinition,
    params: unknown = undefined,
  ): LayerHandle {
    if (definition.scope !== "global") {
      throw new NavigationError(
        "INVALID_OPERATION",
        "Only global definitions can be created directly.",
      );
    }
    this.registerDefinition(definition);
    if (definition.instances === "single") {
      const existing = [...this.layers.values()].find(
        (layer) =>
          layer.definitionId === definition.id && layer.status !== "destroyed",
      );
      if (existing) return new LayerHandle(this, existing.id);
    }

    const id = createId("layer");
    this.layers.set(id, {
      id,
      definitionId: definition.id,
      definition,
      params,
      status: "detached",
    });
    this.markChanged();
    return new LayerHandle(this, id);
  }

  attach(layerId: LayerId, regionId: RegionId, options: AttachOptions = {}): void {
    const layer = this.requireLayer(layerId);
    const region = this.requireRegion(regionId);
    if (layer.status === "destroyed") {
      throw new NavigationError("LAYER_DESTROYED", `Layer is destroyed: ${layerId}`);
    }
    if (layer.definition.scope === "local") {
      throw new NavigationError(
        "INVALID_OPERATION",
        "Local Layers are attached by push and cannot be attached directly.",
      );
    }
    if (layer.attachment) {
      if (layer.attachment.regionId === regionId) {
        throw new NavigationError(
          "LAYER_ALREADY_ATTACHED",
          `Layer is already attached to Region ${regionId}.`,
        );
      }
      if (layer.definition.instances === "single") {
        this.moveLayer(layerId, regionId, options);
        return;
      }
      throw new NavigationError(
        "LAYER_ALREADY_ATTACHED",
        `Layer is already attached to Region ${layer.attachment.regionId}.`,
      );
    }

    const lifetime = options.lifetime ?? "region";
    this.commit(() => {
      const placement = this.addPlacement(layer, region, lifetime, options.position);
      layer.attachment = {
        regionId,
        placementId: placement.id,
        lifetime,
      };
      layer.status = "attached";
    });
  }

  moveLayer(layerId: LayerId, targetRegionId: RegionId, options: AttachOptions = {}): void {
    const layer = this.requireLayer(layerId);
    const target = this.requireRegion(targetRegionId);
    if (layer.status === "destroyed") {
      throw new NavigationError("LAYER_DESTROYED", `Layer is destroyed: ${layerId}`);
    }
    if (layer.definition.scope === "local") {
      throw new NavigationError("LOCAL_LAYER_MOVE", "Local Layers cannot move between Regions.");
    }
    if (!layer.attachment) {
      this.attach(layerId, targetRegionId, options);
      return;
    }
    if (layer.attachment.regionId === targetRegionId) return;

    this.commit(() => {
      const oldPlacement = this.requirePlacement(layer.attachment!.placementId);
      const oldRegion = this.requireRegion(oldPlacement.regionId);
      oldRegion.stack = oldRegion.stack.filter((id) => id !== oldPlacement.id);
      this.placements.delete(oldPlacement.id);
      const placement = this.addPlacement(
        layer,
        target,
        layer.attachment!.lifetime,
        options.position ?? "top",
      );
      layer.attachment = {
        regionId: targetRegionId,
        placementId: placement.id,
        lifetime: layer.attachment!.lifetime,
      };
    });
  }

  destroyLayer(layerId: LayerId): void {
    const layer = this.requireLayer(layerId);
    if (layer.status === "destroyed") return;
    this.commit(() => {
      if (layer.attachment) this.removePlacement(layer.attachment.placementId);
      this.destroyDescendantRegions(layerId);
      layer.status = "destroyed";
      layer.attachment = undefined;
    });
  }

  destroyRegion(regionId: RegionId): void {
    const region = this.requireRegion(regionId);
    this.commit(() => {
      for (const placementId of [...region.stack]) {
        const placement = this.requirePlacement(placementId);
        const layer = this.requireLayer(placement.layerId);
        this.removePlacement(placementId);
        if (placement.lifetime === "independent") {
          layer.status = "detached";
        } else {
          this.destroyLayerInternal(layer.id);
        }
      }
      this.regions.delete(regionId);
    });
  }

  pop(regionId: RegionId): LayerHandle | undefined {
    const region = this.requireRegion(regionId);
    const placementId = region.stack.at(-1);
    if (!placementId) return undefined;
    const placement = this.requirePlacement(placementId);
    const layer = this.requireLayer(placement.layerId);
    this.commit(() => {
      this.removePlacement(placementId);
      if (placement.lifetime === "independent") {
        layer.status = "detached";
        layer.attachment = undefined;
      } else {
        this.destroyLayerInternal(layer.id);
      }
    });
    return new LayerHandle(this, layer.id);
  }

  remove(regionId: RegionId, layerId: LayerId): void {
    const region = this.requireRegion(regionId);
    const layer = this.requireLayer(layerId);
    if (!layer.attachment || layer.attachment.regionId !== region.id) return;
    const placement = this.requirePlacement(layer.attachment.placementId);
    this.commit(() => {
      this.removePlacement(placement.id);
      if (placement.lifetime === "independent") {
        layer.status = "detached";
        layer.attachment = undefined;
      } else {
        this.destroyLayerInternal(layer.id);
      }
    });
  }

  bringToFront(regionId: RegionId, layerId: LayerId): void {
    this.reorder(regionId, layerId, "top");
  }

  sendToBack(regionId: RegionId, layerId: LayerId): void {
    this.reorder(regionId, layerId, "bottom");
  }

  getLayer(layerId: LayerId): LayerSnapshot {
    return cloneLayer(this.requireLayer(layerId));
  }

  getLayerDefinition(layerId: LayerId): LayerDefinition {
    return this.requireLayer(layerId).definition;
  }

  getSnapshot(): NavigationSnapshot {
    if (this.snapshotCache) return this.snapshotCache;
    const regions: Record<string, RegionSnapshot> = {};
    const layers: Record<string, LayerSnapshot> = {};
    const placements: Record<string, PlacementSnapshot> = {};
    for (const region of this.regions.values()) regions[region.id] = cloneRegion(region);
    for (const layer of this.layers.values()) layers[layer.id] = cloneLayer(layer);
    for (const placement of this.placements.values()) placements[placement.id] = { ...placement };
    this.snapshotCache = { regions, layers, placements };
    return this.snapshotCache;
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  getRegionSnapshot(regionId: RegionId): RegionSnapshot {
    return cloneRegion(this.requireRegion(regionId));
  }

  getLocalDefinition(regionId: RegionId, name: string): LayerDefinition | undefined {
    return this.requireRegion(regionId).definitions.get(name);
  }

  registerDefaultLayer(regionId: RegionId, name: string, params?: unknown): void {
    const region = this.requireRegion(regionId);
    if (region.stack.length > 0) return;
    this.push(regionId, name, params);
  }

  push(regionId: RegionId, name: string, params?: unknown): LayerHandle {
    const region = this.requireRegion(regionId);
    const definition = region.definitions.get(name);
    if (!definition) {
      throw new NavigationError(
        "DEFINITION_NOT_FOUND",
        `Definition not found in Region ${regionId}: ${name}`,
      );
    }
    const layer: InternalLayer = {
      id: createId("layer"),
      definitionId: definition.id,
      definition,
      params,
      status: "detached",
    };
    this.layers.set(layer.id, layer);
    this.commit(() => {
      const placement = this.addPlacement(layer, region, "region", "top");
      layer.attachment = {
        regionId,
        placementId: placement.id,
        lifetime: "region",
      };
      layer.status = "attached";
    });
    return new LayerHandle(this, layer.id);
  }

  private reorder(regionId: RegionId, layerId: LayerId, position: "top" | "bottom"): void {
    const region = this.requireRegion(regionId);
    const layer = this.requireLayer(layerId);
    if (!layer.attachment || layer.attachment.regionId !== regionId) return;
    const placementId = layer.attachment.placementId;
    region.stack = region.stack.filter((id) => id !== placementId);
    position === "top" ? region.stack.push(placementId) : region.stack.unshift(placementId);
    this.markChanged();
  }

  private addPlacement(
    layer: InternalLayer,
    region: InternalRegion,
    lifetime: LayerLifetime,
    position: LayerPosition = "top",
  ): InternalPlacement {
    const placement: InternalPlacement = {
      id: createId("placement"),
      layerId: layer.id,
      regionId: region.id,
      lifetime,
    };
    const index = getInsertionIndex(region.stack, position, this.placements);
    this.placements.set(placement.id, placement);
    region.stack.splice(index, 0, placement.id);
    return placement;
  }

  private removePlacement(placementId: PlacementId): void {
    const placement = this.requirePlacement(placementId);
    const region = this.requireRegion(placement.regionId);
    region.stack = region.stack.filter((id) => id !== placementId);
    this.placements.delete(placementId);
    const layer = this.requireLayer(placement.layerId);
    layer.attachment = undefined;
  }

  private destroyLayerInternal(layerId: LayerId): void {
    const layer = this.requireLayer(layerId);
    if (layer.attachment) this.removePlacement(layer.attachment.placementId);
    this.destroyDescendantRegions(layerId);
    layer.status = "destroyed";
    layer.attachment = undefined;
  }

  private destroyDescendantRegions(parentLayerId: LayerId): void {
    const children = [...this.regions.values()].filter((region) => region.parentLayerId === parentLayerId);
    for (const child of children) {
      for (const placementId of [...child.stack]) {
        const placement = this.requirePlacement(placementId);
        const layer = this.requireLayer(placement.layerId);
        this.removePlacement(placementId);
        if (placement.lifetime === "independent") {
          layer.status = "detached";
        } else {
          this.destroyLayerInternal(layer.id);
        }
      }
      this.regions.delete(child.id);
    }
  }

  private requireRegion(id: RegionId): InternalRegion {
    const region = this.regions.get(id);
    if (!region) throw new NavigationError("REGION_NOT_FOUND", `Region not found: ${id}`);
    return region;
  }

  private requireLayer(id: LayerId): InternalLayer {
    const layer = this.layers.get(id);
    if (!layer) throw new NavigationError("LAYER_NOT_FOUND", `Layer not found: ${id}`);
    return layer;
  }

  private requirePlacement(id: PlacementId): InternalPlacement {
    const placement = this.placements.get(id);
    if (!placement) throw new NavigationError("INVALID_OPERATION", `Placement not found: ${id}`);
    return placement;
  }

  private commit(operation: () => void): void {
    this.batchDepth += 1;
    try {
      operation();
      this.markChanged();
    } finally {
      this.batchDepth -= 1;
      if (this.batchDepth === 0) this.flush();
    }
  }

  private markChanged(): void {
    this.changed = true;
    this.snapshotCache = undefined;
    if (this.batchDepth === 0) this.flush();
  }

  private flush(): void {
    if (!this.changed) return;
    this.changed = false;
    for (const listener of [...this.listeners]) listener();
  }
}

export class RegionController {
  constructor(private readonly runtime: NavigationRuntime, public readonly id: RegionId) {}

  get snapshot(): RegionSnapshot {
    return this.runtime.getRegionSnapshot(this.id);
  }

  register(definition: LayerDefinition): LayerDefinition {
    return this.runtime.registerDefinition({ ...definition, scope: "local" }, this.id);
  }

  push(name: string, params?: unknown): LayerHandle {
    return this.runtime.push(this.id, name, params);
  }

  pop(): LayerHandle | undefined {
    return this.runtime.pop(this.id);
  }

  remove(layerId: LayerId): void {
    this.runtime.remove(this.id, layerId);
  }

  attach(layer: LayerHandle | LayerId, options?: AttachOptions): void {
    this.runtime.attach(toLayerId(layer), this.id, options);
  }

  bringToFront(layerId: LayerId): void {
    this.runtime.bringToFront(this.id, layerId);
  }

  sendToBack(layerId: LayerId): void {
    this.runtime.sendToBack(this.id, layerId);
  }
}

export class LayerHandle {
  constructor(private readonly runtime: NavigationRuntime, public readonly id: LayerId) {}

  get snapshot(): LayerSnapshot {
    return this.runtime.getLayer(this.id);
  }

  attach(region: RegionController, options?: AttachOptions): void {
    region.attach(this, options);
  }

  destroy(): void {
    this.runtime.destroyLayer(this.id);
  }
}

export function createNavigation(): NavigationRuntime {
  return new NavigationRuntime();
}

function getInsertionIndex(
  stack: PlacementId[],
  position: LayerPosition,
  placements: Map<PlacementId, InternalPlacement>,
): number {
  if (position === "top") return stack.length;
  if (position === "bottom") return 0;
  const targetLayerId = "before" in position ? position.before : position.after;
  const targetIndex = stack.findIndex((id) => placements.get(id)?.layerId === targetLayerId);
  if (targetIndex < 0) {
    throw new NavigationError("INVALID_POSITION", `Target Layer not found in Region: ${targetLayerId}`);
  }
  return "before" in position ? targetIndex : targetIndex + 1;
}

function toLayerId(layer: LayerHandle | LayerId): LayerId {
  return typeof layer === "string" ? layer : layer.id;
}

function cloneRegion(region: InternalRegion): RegionSnapshot {
  return {
    id: region.id,
    name: region.name,
    stack: [...region.stack],
    parentLayerId: region.parentLayerId,
  };
}

function cloneLayer(layer: InternalLayer): LayerSnapshot {
  return {
    id: layer.id,
    definitionId: layer.definitionId,
    params: layer.params,
    status: layer.status,
    attachment: layer.attachment ? { ...layer.attachment } : undefined,
    parentLayerId: layer.parentLayerId,
  };
}

let nextId = 0;
function createId(prefix: string): string {
  nextId += 1;
  return `${prefix}_${nextId.toString(36)}`;
}
