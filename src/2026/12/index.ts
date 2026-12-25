import z from "zod";
import { main } from "../../utils/host.ts";
import {
  CardinalDirection,
  cardinalDirections,
  GridBounds2D,
  GridVector2D,
  GridVector2DMap,
  MatrixGrid,
} from "../../common/grid2d.ts";
import type { WeightedGraph } from "../../common/graph.ts";
import { Heap } from "heap-js";

const RoomIdSchema = z.string().length(1).brand<"RoomId">();
type RoomId = z.infer<typeof RoomIdSchema>;

const TileKindSchema = z.enum({ Wall: "#", Empty: "." });
type TileKind = z.infer<typeof TileKindSchema>;

interface Room {
  readonly id: RoomId;
  readonly recursive: MatrixGrid<RoomId>;
  readonly mundane: MatrixGrid<TileKind>;
}

type RoomMap = ReadonlyMap<RoomId, Room>;

type RoomCost = WeightedGraph<CardinalDirection>;
type RoomCostMap<T> = ReadonlyMap<T, RoomCost>;

const MUNDANE_ROOM_COSTS: RoomCostMap<TileKind> = new Map([
  [TileKindSchema.enum.Wall, new Map()],
  [
    TileKindSchema.enum.Empty,
    new Map(
      cardinalDirections().map((d) => [
        d,
        new Map(
          cardinalDirections()
            .filter((n) => n !== d)
            .map((n) => [n, 0]),
        ),
      ]),
    ),
  ],
]);

interface EdgeState {
  readonly edge: GridVector2D;
  readonly cost: number;
  readonly step: CardinalDirection;
}

function toOpposite(direction: CardinalDirection): CardinalDirection {
  return ((direction + 2) % 4) as CardinalDirection;
}

function toSide(bounds: GridBounds2D, { q, r }: GridVector2D): CardinalDirection | null {
  if (r === bounds.min.r) {
    return CardinalDirection.North;
  }
  if (q === bounds.max.q - 1) {
    return CardinalDirection.East;
  }
  if (r === bounds.max.r - 1) {
    return CardinalDirection.South;
  }
  if (q === bounds.min.q) {
    return CardinalDirection.West;
  }
  return null;
}

function toRoomCost<T>(grid: MatrixGrid<T>, costs: RoomCostMap<T>): RoomCost {
  const eb = grid.bounds.toEdgeBounds();
  const result = new Map<CardinalDirection, Map<CardinalDirection, number>>();
  for (const d of cardinalDirections()) {
    const weights = new Map<CardinalDirection, number>();
    const best = new GridVector2DMap<number>(eb);
    const queue = new Heap<EdgeState>((a, b) => a.cost - b.cost);
    for (const v of grid.bounds.side(d)) {
      const t = grid.at(v);
      const cost = costs.get(t)?.get(d);
      if (cost === undefined) {
        continue;
      }
      queue.push({
        edge: v.scale(GridBounds2D.EDGE_SCALE).neighbor(d),
        cost: 0,
        step: toOpposite(d),
      });
    }
    for (const { edge, cost, step } of queue) {
      if (best.has(edge)) {
        continue;
      }
      best.set(edge, cost);
      const side = toSide(eb, edge);
      if (side !== null && side !== d) {
        weights.set(side, Math.min(cost - 1, weights.get(side) ?? Infinity));
      }
      const base = edge.neighbor(step);
      const tile = base.scale(GridBounds2D.TILE_SCALE);
      if (!grid.bounds.includes(tile)) {
        continue;
      }
      const t = grid.at(tile);
      const c = costs.get(t)?.get(toOpposite(step));
      if (c === undefined) {
        continue;
      }
      for (const [d, n] of c) {
        queue.push({ edge: base.neighbor(d), cost: cost + n + 1, step: d });
      }
    }
    if (weights.size > 0) {
      result.set(d, weights);
    }
  }
  return result;
}

const parse = (input: string): RoomMap =>
  new Map(
    input
      .trim()
      .split("\n\n\n")
      .values()
      .map((chunk) => {
        const parts = chunk.split("\n\n");
        if (parts.length !== 3) {
          throw new Error("Invalid chunk parts");
        }
        const match = parts[0].match(/^Room "(.)":$/);
        if (match === null) {
          throw new Error("Invalid chunk header");
        }
        const id = RoomIdSchema.parse(match[1]);
        const recursive = new MatrixGrid<RoomId>(
          parts[1]
            .split("\n")
            .map((line) => line.split("").map((char) => RoomIdSchema.parse(char))),
        );
        const mundane = new MatrixGrid<TileKind>(
          parts[2]
            .split("\n")
            .map((line) => line.split("").map((char) => TileKindSchema.parse(char))),
        );
        const room: Room = { id, recursive, mundane };
        return [id, room];
      }),
  );

const part1 = (rooms: RoomMap): number => {
  let costs: RoomCostMap<RoomId> = new Map(
    rooms.entries().map(([id, room]) => [id, toRoomCost(room.mundane, MUNDANE_ROOM_COSTS)]),
  );
  for (let i = 0; i <= 8; i++) {
    costs = new Map(rooms.entries().map(([id, room]) => [id, toRoomCost(room.recursive, costs)]));
  }
  const result = costs
    .get("T" as RoomId)
    ?.get(CardinalDirection.West)
    ?.get(CardinalDirection.East);
  if (result === undefined) {
    throw new Error("No valid path");
  }
  return result;
};

const part2 = (_: unknown): number => 0;

await main(import.meta, parse, part1, part2);
