import { haversineDistance } from "@/hooks/useGeolocation";
import { ALL_DIRECTORY_STATIONS } from "@/lib/demo-data";

/**
 * Offline road routing over India's motorways, national and state highways.
 * Data: public/roads/, built from OpenStreetMap by scripts/build-road-network.py (ODbL 1.0).
 * Runs in the browser, so trips need no routing service or API key.
 */

export type LatLng = [number, number];

export interface Place {
  name: string;
  state: string;
  lat: number;
  lng: number;
  isCity: boolean;
  aliases: string[];
}

export interface RoadRoute {
  line: LatLng[];
  distanceKm: number;
  driveHours: number;
  /** Main highway numbers in the order they are driven, longest ones only. */
  highways: string[];
}

export interface RoadNetwork {
  from: Uint32Array;
  to: Uint32Array;
  km: Float32Array;
  hours: Float32Array;
  ref: Uint16Array;
  oneWay: Uint8Array;
  refs: string[];
  /** Points of edge e are ptLat/ptLng[ptStart[e] .. ptStart[e + 1]), both ends included. */
  ptStart: Uint32Array;
  ptLat: Float32Array;
  ptLng: Float32Array;
  /** Edges touching node n are nodeEdges[nodeStart[n] .. nodeStart[n + 1]). */
  nodeStart: Uint32Array;
  nodeEdges: Uint32Array;
}

const COORD_SCALE = 1e4;
/** Town centres further than this from a mapped highway (e.g. islands) cannot be routed. */
const MAX_ACCESS_KM = 40;
/** Local streets are slower and more winding than the straight line to the highway. */
const ACCESS_WINDING = 1.3;
const ACCESS_KMH = 25;

export function parseRoadNetwork(buffer: ArrayBuffer): RoadNetwork {
  const view = new DataView(buffer);
  if (view.getUint32(0) !== 0x434d5244) throw new Error("Not a road network file");
  const headerLength = view.getUint32(4, true);
  const header = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 8, headerLength))) as {
    nodes: number;
    edges: number;
    geomBytes: number;
    refs: string[];
  };
  const { nodes, edges, refs } = header;

  let at = 8 + headerLength;
  const take = (bytes: number) => {
    const part = buffer.slice(at, at + bytes);
    at += bytes;
    return part;
  };
  const nodeXY = new Int32Array(take(nodes * 8)); // lng, lat pairs
  const from = new Uint32Array(take(edges * 4));
  const to = new Uint32Array(take(edges * 4));
  const km = Float32Array.from(new Uint16Array(take(edges * 2)), (v) => v / 100);
  const hours = Float32Array.from(new Uint16Array(take(edges * 2)), (v) => (v * 2) / 3600);
  const geomLength = new Uint16Array(take(edges * 2));
  const ref = new Uint16Array(take(edges * 2));
  const oneWay = new Uint8Array(take(edges));
  const geom = new Uint8Array(take(header.geomBytes));

  const ptStart = new Uint32Array(edges + 1);
  const lat: number[] = [];
  const lng: number[] = [];
  let g = 0;
  const readDelta = () => {
    let value = 0;
    let shift = 0;
    let byte: number;
    do {
      byte = geom[g++]!;
      value |= (byte & 127) << shift;
      shift += 7;
    } while (byte & 128);
    return value & 1 ? -((value + 1) >> 1) : value >> 1;
  };
  const push = (x: number, y: number) => {
    lng.push(x / COORD_SCALE);
    lat.push(y / COORD_SCALE);
  };
  for (let e = 0; e < edges; e++) {
    ptStart[e] = lat.length;
    let x = nodeXY[from[e]! * 2]!;
    let y = nodeXY[from[e]! * 2 + 1]!;
    push(x, y);
    const end = g + geomLength[e]!;
    while (g < end) {
      x += readDelta();
      y += readDelta();
      push(x, y);
    }
    push(nodeXY[to[e]! * 2]!, nodeXY[to[e]! * 2 + 1]!);
  }
  ptStart[edges] = lat.length;

  const nodeStart = new Uint32Array(nodes + 1);
  for (let e = 0; e < edges; e++) {
    nodeStart[from[e]! + 1]!++;
    nodeStart[to[e]! + 1]!++;
  }
  for (let n = 0; n < nodes; n++) nodeStart[n + 1]! += nodeStart[n]!;
  const fill = nodeStart.slice();
  const nodeEdges = new Uint32Array(edges * 2);
  for (let e = 0; e < edges; e++) {
    nodeEdges[fill[from[e]!]!++] = e;
    nodeEdges[fill[to[e]!]!++] = e;
  }

  return {
    from,
    to,
    km,
    hours,
    ref,
    oneWay,
    refs,
    ptStart,
    ptLat: Float32Array.from(lat),
    ptLng: Float32Array.from(lng),
    nodeStart,
    nodeEdges,
  };
}

interface Snap {
  edge: number;
  /** Position along the edge, 0 at `from` and 1 at `to`. */
  t: number;
  /** Index of the edge point just before the snapped position. */
  pt: number;
  point: LatLng;
  offKm: number;
}

/** Nearest position on any road to a coordinate. */
function snap(net: RoadNetwork, lat: number, lng: number): Snap | null {
  const kx = Math.cos((lat * Math.PI) / 180);
  let best = Infinity;
  let edge = -1;
  let pt = 0;
  let point: LatLng = [lat, lng];
  for (let e = 0; e < net.from.length; e++) {
    for (let i = net.ptStart[e]!; i < net.ptStart[e + 1]! - 1; i++) {
      const ax = (net.ptLng[i]! - lng) * kx;
      const ay = net.ptLat[i]! - lat;
      const dx = (net.ptLng[i + 1]! - net.ptLng[i]!) * kx;
      const dy = net.ptLat[i + 1]! - net.ptLat[i]!;
      const len = dx * dx + dy * dy;
      const f = len ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len)) : 0;
      const x = ax + f * dx;
      const y = ay + f * dy;
      const d = x * x + y * y;
      if (d < best) {
        best = d;
        edge = e;
        pt = i;
        point = [lat + y, lng + x / kx];
      }
    }
  }
  if (edge < 0) return null;
  let before = 0;
  let total = 0;
  for (let i = net.ptStart[edge]!; i < net.ptStart[edge + 1]! - 1; i++) {
    const d = haversineDistance(net.ptLat[i]!, net.ptLng[i]!, net.ptLat[i + 1]!, net.ptLng[i + 1]!);
    if (i < pt) before += d;
    else if (i === pt) before += haversineDistance(net.ptLat[i]!, net.ptLng[i]!, ...point);
    total += d;
  }
  return {
    edge,
    pt,
    point,
    t: total ? Math.min(1, before / total) : 0,
    offKm: haversineDistance(lat, lng, ...point),
  };
}

/** Minimal binary heap of (cost, node) pairs. */
class Queue {
  private items: [number, number][] = [];
  get size() {
    return this.items.length;
  }
  push(cost: number, node: number) {
    const a = this.items;
    let i = a.push([cost, node]) - 1;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (a[parent]![0] <= a[i]![0]) break;
      [a[parent], a[i]] = [a[i]!, a[parent]!];
      i = parent;
    }
  }
  pop(): [number, number] {
    const a = this.items;
    const top = a[0]!;
    const last = a.pop()!;
    if (a.length) {
      a[0] = last;
      let i = 0;
      for (;;) {
        let next = i * 2 + 1;
        if (next >= a.length) break;
        if (next + 1 < a.length && a[next + 1]![0] < a[next]![0]) next++;
        if (a[i]![0] <= a[next]![0]) break;
        [a[next], a[i]] = [a[i]!, a[next]!];
        i = next;
      }
    }
    return top;
  }
}

/** Fastest drive between two coordinates, or null when no mapped road joins them. */
export function findRoute(
  net: RoadNetwork,
  origin: { lat: number; lng: number },
  dest: { lat: number; lng: number },
): RoadRoute | null {
  const a = snap(net, origin.lat, origin.lng);
  const b = snap(net, dest.lat, dest.lng);
  if (!a || !b || a.offKm > MAX_ACCESS_KM || b.offKm > MAX_ACCESS_KM) return null;

  const points = (e: number): LatLng[] => {
    const out: LatLng[] = [];
    for (let i = net.ptStart[e]!; i < net.ptStart[e + 1]!; i++) {
      out.push([net.ptLat[i]!, net.ptLng[i]!]);
    }
    return out;
  };

  const pieces: LatLng[][] = [];
  const refKm = new Map<string, number>();
  let km = 0;
  let hours = 0;
  const addEdge = (e: number, share: number) => {
    km += net.km[e]! * share;
    hours += net.hours[e]! * share;
    const name = net.refs[net.ref[e]!]!;
    if (name) refKm.set(name, (refKm.get(name) ?? 0) + net.km[e]! * share);
  };
  const partial = (s: Snap, forward: boolean, leaving: boolean): LatLng[] => {
    const all = points(s.edge);
    const cut = s.pt - net.ptStart[s.edge]! + 1;
    const head: LatLng[] = [...all.slice(0, cut), s.point];
    const tail: LatLng[] = [s.point, ...all.slice(cut)];
    if (leaving) return forward ? tail : head.reverse();
    return forward ? head : tail.reverse();
  };

  const sameEdge = a.edge === b.edge && (!net.oneWay[a.edge] || b.t >= a.t);
  if (sameEdge) {
    const [lo, hi] = a.t <= b.t ? [a, b] : [b, a];
    const start = net.ptStart[a.edge]!;
    const between = points(a.edge).slice(lo.pt - start + 1, hi.pt - start + 1);
    const line = [lo.point, ...between, hi.point];
    pieces.push(a.t <= b.t ? line : line.reverse());
    addEdge(a.edge, hi.t - lo.t);
  } else {
    const nodes = net.nodeStart.length - 1;
    const cost = new Float64Array(nodes).fill(Infinity);
    const via = new Int32Array(nodes).fill(-1);
    const queue = new Queue();
    const relax = (node: number, c: number, e: number) => {
      if (c < cost[node]!) {
        cost[node] = c;
        via[node] = e;
        queue.push(c, node);
      }
    };
    relax(net.to[a.edge]!, (1 - a.t) * net.hours[a.edge]!, -1);
    if (!net.oneWay[a.edge]) relax(net.from[a.edge]!, a.t * net.hours[a.edge]!, -1);

    let bestEnd = Infinity;
    let endNode = -1;
    let endForward = true;
    while (queue.size) {
      const [c, n] = queue.pop();
      if (c >= bestEnd) break;
      if (c > cost[n]!) continue;
      const finish = (extra: number, forward: boolean) => {
        if (c + extra < bestEnd) {
          bestEnd = c + extra;
          endNode = n;
          endForward = forward;
        }
      };
      if (n === net.from[b.edge]) finish(b.t * net.hours[b.edge]!, true);
      if (n === net.to[b.edge] && !net.oneWay[b.edge]) {
        finish((1 - b.t) * net.hours[b.edge]!, false);
      }
      for (let i = net.nodeStart[n]!; i < net.nodeStart[n + 1]!; i++) {
        const e = net.nodeEdges[i]!;
        if (net.from[e] === n) relax(net.to[e]!, c + net.hours[e]!, e);
        else if (!net.oneWay[e]) relax(net.from[e]!, c + net.hours[e]!, e);
      }
    }
    if (endNode < 0) return null;

    const path: { e: number; forward: boolean }[] = [];
    let n = endNode;
    while (via[n]! >= 0) {
      const e = via[n]!;
      const forward = net.to[e] === n;
      path.push({ e, forward });
      n = forward ? net.from[e]! : net.to[e]!;
    }
    path.reverse();
    const startForward = n === net.to[a.edge];
    pieces.push(partial(a, startForward, true));
    addEdge(a.edge, startForward ? 1 - a.t : a.t);
    for (const { e, forward } of path) {
      pieces.push(forward ? points(e) : points(e).reverse());
      addEdge(e, 1);
    }
    pieces.push(partial(b, endForward, false));
    addEdge(b.edge, endForward ? b.t : 1 - b.t);
  }

  const accessKm = (a.offKm + b.offKm) * ACCESS_WINDING;
  km += accessKm;
  hours += accessKm / ACCESS_KMH;

  const line: LatLng[] = [];
  for (const p of [
    [origin.lat, origin.lng] as LatLng,
    ...pieces.flat(),
    [dest.lat, dest.lng] as LatLng,
  ]) {
    const last = line.at(-1);
    if (!last || last[0] !== p[0] || last[1] !== p[1]) line.push(p);
  }
  const main = [...refKm.entries()].filter(([, d]) => d >= Math.max(5, km * 0.08));
  return { line, distanceKm: km, driveHours: hours, highways: main.map(([name]) => name) };
}

const normalise = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[^a-z0-9, ]/g, "")
    .replace(/\s+/g, " ")
    .trim();

export const placeLabel = (p: Place) => (p.state ? `${p.name}, ${p.state}` : p.name);

/** Finds a town by name or older name ("Trichy"), optionally with its state ("Aurangabad, Bihar"). */
export function findPlace(places: Place[], query: string): Place | null {
  const [name = "", state = ""] = normalise(query)
    .split(",")
    .map((s) => s.trim());
  if (!name) return null;
  let best: Place | null = null;
  let bestScore = 0;
  for (const p of places) {
    if (state && !normalise(p.state).startsWith(state)) continue;
    const n = normalise(p.name);
    const score =
      n === name
        ? 6
        : p.aliases.some((x) => normalise(x) === name)
          ? 4
          : name.length >= 4 && n.startsWith(name)
            ? 1
            : 0;
    const total = score && score + (p.isCity ? 1 : 0);
    if (total > bestScore) {
      best = p;
      bestScore = total;
    }
  }
  if (best) return best;
  // Smaller localities that only appear as a station's town
  const station = ALL_DIRECTORY_STATIONS.find((s) => s.lat && s.lng && normalise(s.town) === name);
  return station
    ? {
        name: station.town,
        state: "",
        lat: station.lat!,
        lng: station.lng!,
        isCity: false,
        aliases: [],
      }
    : null;
}

/** Up to `limit` names that match what has been typed so far. */
export function suggestPlaces(places: Place[], query: string, limit = 12): string[] {
  const q = normalise(query);
  if (q.length < 2) return [];
  const out: string[] = [];
  for (const p of places) {
    if ([p.name, ...p.aliases].some((n) => normalise(n).startsWith(q))) out.push(placeLabel(p));
    if (out.length === limit) break;
  }
  return out;
}

export interface RoadData {
  network: RoadNetwork;
  places: Place[];
}

export const parsePlaces = (
  rows: [string, string, number, number, 0 | 1, ...string[]][],
): Place[] =>
  rows.map(([name, state, lat, lng, kind, ...aliases]) => ({
    name,
    state,
    lat,
    lng,
    isCity: kind === 0,
    aliases,
  }));

let pending: Promise<RoadData> | null = null;

/** Downloads the road network once per visit. A failed download can be retried. */
export function loadRoadData(): Promise<RoadData> {
  const get = async (path: string) => {
    const res = await fetch(path);
    if (!res.ok) throw new Error(`${path} returned ${res.status}`);
    return res;
  };
  pending ??= Promise.all([
    get("/roads/india-roads.bin").then((r) => r.arrayBuffer()),
    get("/roads/india-places.json").then((r) => r.json()),
  ])
    .then(([roads, places]) => ({
      network: parseRoadNetwork(roads),
      places: parsePlaces(places),
    }))
    .catch((error) => {
      pending = null;
      throw error;
    });
  return pending;
}
