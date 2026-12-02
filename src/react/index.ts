import {
  Children,
  createContext,
  createElement,
  Fragment,
  isValidElement,
  useContext,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
  type ReactElement,
  type ComponentType,
  type CSSProperties,
  type RefCallback,
} from "react";
import { createPortal } from "react-dom";
import {
  createNavigation,
  defineLayer,
  LayerHandle,
  NavigationRuntime,
  type LayerDefinition,
  type LayerId,
  type RegionController,
  type RegionId,
} from "../core/index.js";

const NavigationContext = createContext<NavigationRuntime | null>(null);
const RegionContext = createContext<RegionController | null>(null);
const LayerContext = createContext<LayerContextValue | null>(null);
const HostContext = createContext<HostRegistry | null>(null);
const OVERLAY_REGION_ID = "__lamina_overlay__";

interface LayerContextValue {
  id: LayerId;
  handle: LayerHandle;
  params: unknown;
  visible: boolean;
  attached: boolean;
}

interface HostRegistry {
  register(regionId: RegionId, element: HTMLElement | null): void;
  get(regionId: RegionId): HTMLElement | null;
  parking: HTMLElement | null;
  version: number;
}

export interface NavigationProviderProps {
  navigation?: NavigationRuntime;
  children?: ReactNode;
}

export function NavigationProvider({ navigation, children }: NavigationProviderProps) {
  const runtime = useMemo(() => navigation ?? createNavigation(), [navigation]);
  const [hostVersion, setHostVersion] = useState(0);
  const hosts = useRef(new Map<RegionId, HTMLElement>());
  const parkingRef = useRef<HTMLElement | null>(null);
  const hostRegistry = useMemo<HostRegistry>(
    () => ({
      register(regionId, element) {
        if (element) hosts.current.set(regionId, element);
        else hosts.current.delete(regionId);
        setHostVersion((value) => value + 1);
      },
      get(regionId) {
        return hosts.current.get(regionId) ?? null;
      },
      get parking() {
        return parkingRef.current;
      },
      version: hostVersion,
    }),
    [hostVersion],
  );

  useLayoutEffect(() => {
    const parking = document.createElement("div");
    parking.dataset.laminaParking = "true";
    parking.hidden = true;
    parkingRef.current = parking;
    document.body.appendChild(parking);
    setHostVersion((value) => value + 1);
    return () => {
      parking.remove();
      parkingRef.current = null;
    };
  }, []);

  return createElement(
    NavigationContext.Provider,
    { value: runtime },
    createElement(
      HostContext.Provider,
      { value: hostRegistry },
      children,
      createElement(RuntimeLayerRenderer, { runtime }),
    ),
  );
}

export interface RegionProps {
  id?: RegionId;
  name?: string;
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
}

export function Region({ id, name, children, className, style }: RegionProps) {
  const runtime = useNavigationRequired();
  const parentLayer = useContext(LayerContext);
  const reactId = useId();
  const regionId = id ?? name ?? `region_${reactId.replace(/:/g, "")}`;
  const [region] = useState(() => {
    try {
      return runtime.getRegion(regionId);
    } catch {
      return runtime.createRegion({
        id: regionId,
        name,
        parentLayerId: parentLayer?.id,
      });
    }
  });
  const hostRegistry = useContext(HostContext);
  const hostRegistryRef = useRef(hostRegistry);
  hostRegistryRef.current = hostRegistry;
  const layerElements = Children.toArray(children).filter(isLayerElement);
  const defaultLayer = layerElements.find((element) => Boolean(element.props.default));
  const definitions = useMemo(
    () =>
      layerElements.map((element) => ({
        id: `local:${regionId}:${element.props.name}`,
        name: element.props.name,
        component: () => element.props.children,
        scope: "local" as const,
        instances: "multiple" as const,
      }) satisfies LayerDefinition<() => ReactNode>),
    [layerElements, regionId],
  );

  useLayoutEffect(() => {
    runtime.syncLocalDefinitions(regionId, definitions);
  }, [definitions, regionId, runtime]);

  useEffect(() => {
    if (defaultLayer && region.snapshot.stack.length === 0) {
      runtime.registerDefaultLayer(regionId, defaultLayer.props.name);
    }
    return () => {
      try {
        runtime.destroyRegion(regionId);
      } catch {
        // The parent Layer may already have destroyed this child Region.
      }
    };
  }, [defaultLayer?.props.name, region, regionId, runtime]);

  const registerHost: RefCallback<HTMLDivElement> = useCallback(
    (element) => {
      hostRegistryRef.current?.register(regionId, element);
    },
    [regionId],
  );

  return createElement(
    RegionContext.Provider,
    { value: region },
    createElement("div", {
      ref: registerHost,
      className,
      style,
      "data-lamina-region": regionId,
      children: null,
    }),
  );
}

export interface OverlayRegionProps {
  className?: string;
  style?: CSSProperties;
}

export function OverlayRegion(props: OverlayRegionProps) {
  return createElement(Region, {
    ...props,
    id: OVERLAY_REGION_ID,
  });
}

export interface OverlayController {
  open(
    component: ComponentType<any>,
    params?: unknown,
    options?: { lifetime?: "region" | "independent" },
  ): LayerHandle;
  close(layer: LayerHandle | LayerId): void;
}

export function useOverlay(): OverlayController {
  const runtime = useNavigationRequired();
  const nextId = useRef(0);
  return useMemo(
    () => ({
      open(component: ComponentType<any>, params?: unknown, options?: { lifetime?: "region" | "independent" }) {
        nextId.current += 1;
        const definition = defineLayer({
          id: `overlay:${nextId.current}`,
          name: `overlay-${nextId.current}`,
          component,
          instances: "multiple",
        });
        const layer = runtime.createLayer(definition, params);
        const region = runtime.getRegion(OVERLAY_REGION_ID);
        region.attach(layer, { lifetime: options?.lifetime ?? "region", position: "top" });
        return layer;
      },
      close(layer: LayerHandle | LayerId) {
        runtime.destroyLayer(typeof layer === "string" ? layer : layer.id);
      },
    }),
    [runtime],
  );
}

export interface LayerDeclarationProps {
  name: string;
  default?: boolean;
  children?: ReactNode;
}

export function Layer(_props: LayerDeclarationProps): ReactElement | null {
  return null;
}

export function useNavigation(): NavigationRuntime {
  return useNavigationRequired();
}

export function useRegion(): RegionController {
  const region = useContext(RegionContext);
  if (!region) throw new Error("useRegion must be called inside a Lamina Region.");
  return region;
}

export interface LayerHookValue extends LayerContextValue {}

export function useLayer(): LayerHookValue {
  const layer = useContext(LayerContext);
  if (!layer) throw new Error("useLayer must be called inside a Lamina Layer.");
  return layer;
}

function RuntimeLayerRenderer({ runtime }: { runtime: NavigationRuntime }) {
  const hostRegistry = useContext(HostContext);
  const snapshot = useSyncExternalStore(
    (listener) => runtime.subscribe(listener),
    () => runtime.getSnapshot(),
    () => runtime.getSnapshot(),
  );
  const [, forceHosts] = useState(0);
  useEffect(() => {
    const timer = window.setTimeout(() => forceHosts((value) => value + 1), 0);
    return () => window.clearTimeout(timer);
  }, [hostRegistry?.version]);

  const layerEntries = Object.values(snapshot.layers).filter(
    (layer) => layer.status !== "destroyed",
  );
  return createElement(
    Fragment,
    null,
    layerEntries.map((layer) =>
      createElement(LayerMount, {
        key: layer.id,
        runtime,
        layer,
        hostRegistry,
        snapshot,
      }),
    ),
  );
}

function LayerMount({ runtime, layer, hostRegistry, snapshot }: any) {
  const surfaceRef = useRef<HTMLElement | null>(null);
  const host = layer.attachment
    ? hostRegistry?.get(layer.attachment.regionId) ?? null
    : hostRegistry?.parking ?? null;
  const region = layer.attachment
    ? snapshot.regions[layer.attachment.regionId]
    : undefined;
  const visible = Boolean(
    layer.attachment &&
      region &&
      region.stack.at(-1) === layer.attachment.placementId,
  );
  const [surface] = useState(() => {
    if (typeof document === "undefined") return null;
    const element = document.createElement("div");
    element.dataset.laminaLayer = layer.id;
    return element;
  });

  useLayoutEffect(() => {
    if (!surface || !host) return;
    surface.dataset.laminaVisible = String(visible);
    surface.hidden = !visible && Boolean(layer.attachment);
    surface.setAttribute("aria-hidden", String(!visible));
    if (!visible && "inert" in surface) (surface as HTMLElement & { inert: boolean }).inert = true;
    host.appendChild(surface);
    surfaceRef.current = surface;
    return () => {
      if (surface.parentElement === host) host.removeChild(surface);
    };
  }, [host, layer.attachment, surface, visible]);

  useEffect(() => {
    return () => {
      surface?.remove();
    };
  }, [surface]);

  const definition = runtime.getLayerDefinition(layer.id);
  if (!surface || !definition.component) return null;
  const Component = definition.component as ((props: { params: unknown }) => ReactNode);
  const context: LayerContextValue = {
    id: layer.id,
    handle: new LayerHandle(runtime, layer.id),
    params: layer.params,
    visible,
    attached: layer.status === "attached",
  };
  const regionContext = layer.attachment
    ? runtime.getRegion(layer.attachment.regionId)
    : null;
  return createPortal(
    createElement(
      RegionContext.Provider,
      { value: regionContext },
      createElement(
        LayerContext.Provider,
        { value: context },
        createElement(Component, { params: layer.params }),
      ),
    ),
    surface,
  );
}

function useNavigationRequired(): NavigationRuntime {
  const runtime = useContext(NavigationContext);
  if (!runtime) throw new Error("Lamina components must be rendered inside NavigationProvider.");
  return runtime;
}

function isLayerElement(value: ReactNode): value is ReactElement<LayerDeclarationProps> {
  return isValidElement(value) && value.type === Layer;
}

export { defineLayer };
export type { LayerDefinition, LayerId, RegionId };
