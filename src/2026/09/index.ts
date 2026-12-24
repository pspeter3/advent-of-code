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
  for (const [d, n] of tile.scale(SCALE).neighbors()) {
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

interface Mainboard {
  readonly bounds: GridBounds2D;
  readonly edges: GridVector2DMap<boolean>;
}

function settle({ bounds, edges }: Mainboard): void {
  for (const v of bounds) {
    const ev = v.scale(SCALE);
    const neighbors = Map.groupBy(
      ev.neighbors().map(([_, n]) => n),
      (n) => (edges.has(n) ? edges.get(n)! : null),
    );
    const toggle =
      neighbors.get(true)?.length === 2 ? false : neighbors.get(false)?.length === 2 ? true : null;
    const unknown = neighbors.get(null);
    if (toggle !== null && unknown !== undefined) {
      for (const n of unknown) {
        edges.set(n, toggle);
      }
    }
  }
}

const toPrintCost = ({ bounds, edges }: Mainboard): number =>
  sum(
    bounds.values().map((v) => {
      const kind = determineTileKind(edges, v);
      if (!isWire(kind)) {
        return 0;
      }
      const cost = COSTS[kind];
      return cost * (1 + v.r + 1000 * v.q);
    }),
  );

const parse = (input: string): Mainboard => {
  const grid = new MatrixGrid<TileKind>(
    input
      .trim()
      .split("\n")
      .map((line) => line.trim().split("") as TileKind[]),
  );
  const { bounds } = grid;
  const edges = new GridVector2DMap<boolean>(
    new GridBounds2D(grid.bounds.min.northWest(), grid.bounds.max.scale(SCALE)),
  );
  for (const [v, k] of grid.entries()) {
    const ev = v.scale(SCALE);
    for (const [d, n] of v.neighbors()) {
      if (!bounds.includes(n)) {
        edges.set(ev.neighbor(d), false);
      }
    }
    if (isKnown(k)) {
      for (const [d, n] of ev.neighbors()) {
        edges.set(n, EDGES[k].has(d));
      }
    }
  }
  const board = { bounds, edges };
  for (let size = 0; size !== edges.size;) {
    size = edges.size;
    settle(board);
  }
  return board;
};

const part1 = (board: Mainboard): number => toPrintCost(board);

const NEIGHBORS = [CardinalDirection.East, CardinalDirection.South] as const;

const part2 = (board: Mainboard): number => {
  const { bounds, edges } = board;
  const total = 2 * bounds.cols * bounds.rows + bounds.rows + bounds.cols;
  while (edges.size < total) {
    const ids = new GridVector2DMap<number>(bounds);
    let id = 0;
    for (const tile of bounds) {
      if (ids.has(tile)) {
        continue;
      }
      const kind = determineTileKind(edges, tile);
      if (!isWire(kind)) {
        continue;
      }
      id++;
      const frontier: GridVector2D[] = [tile];
      for (const v of frontier) {
        ids.set(v, id);
        for (const [d] of v
          .scale(SCALE)
          .neighbors()
          .filter(([d, n]) => edges.get(n) === true && !ids.has(v.neighbor(d)))) {
          frontier.push(v.neighbor(d));
        }
      }
    }
    for (const tile of bounds) {
      const i = ids.get(tile);
      if (i === undefined) {
        continue;
      }
      for (const e of NEIGHBORS.values()
        .filter((d) => {
          const n = tile.neighbor(d);
          return bounds.includes(n) && ids.has(n) && i === ids.get(n);
        })
        .map((d) => tile.scale(SCALE).neighbor(d))
        .filter((e) => !edges.has(e))) {
        edges.set(e, false);
      }
    }
    settle(board);
  }
  return toPrintCost(board);
};

await main(import.meta, parse, part1, part2);
