import { main } from "../../utils/host.ts";

type Waypoint = "r" | "o" | "y" | "g" | "b" | "v";
type WaypointList = ReadonlyArray<Waypoint>;
const WAYPOINTS = ["r", "o", "y", "g", "b", "v"] as const satisfies WaypointList;

const parse = (input: string): WaypointList => input.trim().split("") as WaypointList;

function distance(a: Waypoint, b: Waypoint): number {
  const current = WAYPOINTS.indexOf(a);
  const next = WAYPOINTS.indexOf(b);
  return next === current
    ? WAYPOINTS.length
    : next < current
      ? next + WAYPOINTS.length - current
      : next - current;
}

function walk(iterable: Iterable<Waypoint>): number {
  let total = 0;
  let current: Waypoint = "r";
  for (const waypoint of iterable) {
    total += distance(current, waypoint);
    current = waypoint;
  }
  return total;
}

function farthest(waypoint: Waypoint, waypoints: ReadonlySet<Waypoint>): Waypoint {
  let farthestWaypoint: Waypoint | null = null;
  let maxDistance = -Infinity;
  for (const candidate of waypoints) {
    const dist = distance(waypoint, candidate);
    if (dist > maxDistance) {
      maxDistance = dist;
      farthestWaypoint = candidate;
    }
  }
  if (farthestWaypoint === null) {
    throw new Error("No waypoints provided");
  }
  return farthestWaypoint;
}

const part1 = (input: WaypointList): number => walk(input);

const part2 = (input: WaypointList): number => {
  const waypoints = Map.groupBy(input, (waypoint) => waypoint);
  const keys = new Set(waypoints.keys());
  const list: Waypoint[] = [];
  let current: Waypoint = "r";
  while (keys.size > 0) {
    const next = farthest(current, keys);
    list.push(next);
    keys.delete(next);
    current = next;
  }
  function* generate(): Generator<Waypoint> {
    for (const waypoint of list) {
      const count = waypoints.get(waypoint)?.length ?? 0;
      for (let i = 0; i < count; i++) {
        yield waypoint;
      }
    }
  }
  return walk(generate());
};

await main(import.meta, parse, part1, part2);
