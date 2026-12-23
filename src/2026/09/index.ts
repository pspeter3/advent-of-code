import {
  CardinalDirection,
  GridBounds2D,
  GridVector2D,
  GridVector2DMap,
  MatrixGrid,
} from "../../common/grid2d.ts";
import { sum } from "../../common/itertools.ts";
import { main } from "../../utils/host.ts";

const TileKind = {
  Obstruction: "#",
  Damaged: ".",
  Vertical: "|",
  Horizontal: "-",
  NorthWest: "F",
  NorthEast: "7",
  SouthWest: "L",
  SouthEast: "J",
} as const;
type TileKind = (typeof TileKind)[keyof typeof TileKind];

type KnownTileKind = Exclude<TileKind, typeof TileKind.Damaged>;
type WireTileKind = Exclude<KnownTileKind, typeof TileKind.Obstruction>;

function isKnown(kind: TileKind): kind is KnownTileKind {
  return kind !== TileKind.Damaged;
}

function isWire(kind: TileKind): kind is WireTileKind {
  return isKnown(kind) && kind !== TileKind.Obstruction;
}

const SCALE = 2;

const EDGES: Readonly<Record<KnownTileKind, ReadonlySet<CardinalDirection>>> = {
  [TileKind.Obstruction]: new Set(),
  [TileKind.Vertical]: new Set([CardinalDirection.North, CardinalDirection.South]),
  [TileKind.Horizontal]: new Set([CardinalDirection.West, CardinalDirection.East]),
  [TileKind.NorthWest]: new Set([CardinalDirection.South, CardinalDirection.East]),
  [TileKind.NorthEast]: new Set([CardinalDirection.South, CardinalDirection.West]),
  [TileKind.SouthWest]: new Set([CardinalDirection.North, CardinalDirection.East]),
  [TileKind.SouthEast]: new Set([CardinalDirection.North, CardinalDirection.West]),
};

const MASKS: ReadonlyMap<number, KnownTileKind> = new Map([
  [0, TileKind.Obstruction],
  [5, TileKind.Vertical],
  [10, TileKind.Horizontal],
  [6, TileKind.NorthWest],
  [12, TileKind.NorthEast],
  [3, TileKind.SouthWest],
  [9, TileKind.SouthEast],
]);

const COSTS = {
  [TileKind.Vertical]: 2,
  [TileKind.Horizontal]: 3,
  [TileKind.NorthWest]: 5,
  [TileKind.NorthEast]: 7,
  [TileKind.SouthWest]: 11,
  [TileKind.SouthEast]: 13,
} as const;

function determineTileKind(edges: GridVector2DMap<boolean>, tile: GridVector2D): TileKind {
  let value: number = 0;
  for (const [d, n] of tile.neighbors()) {
    const state = edges.get(n);
    if (state === undefined) {
      return TileKind.Damaged;
    }
    if (state) {
      value = value | (1 << d);
    }
  }
  const kind = MASKS.get(value);
  if (kind === undefined) {
    throw new Error("Invalid tile kind");
  }
  return kind;
}

const parse = (input: string): MatrixGrid<TileKind> =>
  new MatrixGrid<TileKind>(
    input
      .trim()
      .split("\n")
      .map((line) => line.trim().split("") as TileKind[]),
  );

const part1 = (grid: MatrixGrid<TileKind>): number => {
  const bounds = new GridBounds2D(grid.bounds.min.northWest(), grid.bounds.max.scale(SCALE));
  const edges = new GridVector2DMap<boolean>(bounds);
  for (const [v, k] of grid.entries()) {
    const ev = v.scale(SCALE);
    for (const [d, n] of v.neighbors()) {
      if (!grid.bounds.includes(n)) {
        edges.set(ev.neighbor(d), false);
      }
    }
    if (isKnown(k)) {
      for (const [d, n] of ev.neighbors()) {
        edges.set(n, EDGES[k].has(d));
      }
    }
  }
  for (let size = 0; size !== edges.size;) {
    size = edges.size;
    for (const v of grid.keys()) {
      const ev = v.scale(SCALE);
      const neighbors = Map.groupBy(
        ev.neighbors().map(([_, n]) => n),
        (n) => (edges.has(n) ? edges.get(n)! : null),
      );
      const toggle =
        neighbors.get(true)?.length === 2
          ? false
          : neighbors.get(false)?.length === 2
            ? true
            : null;
      const unknown = neighbors.get(null);
      if (toggle !== null && unknown !== undefined) {
        for (const n of unknown) {
          edges.set(n, toggle);
        }
      }
    }
  }
  return sum(
    grid.keys().map((v) => {
      const kind = determineTileKind(edges, v.scale(SCALE));
      if (!isWire(kind)) {
        return 0;
      }
      const cost = COSTS[kind];
      return cost * (1 + v.r + 1000 * v.q);
    }),
  );
};

const part2 = (_: unknown): number => 0;

await main(import.meta, parse, part1, part2);
