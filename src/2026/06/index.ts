import { createUndirectedGraph, type Graph, type GraphEdge } from "../../common/graph.ts";
import {
  GridBounds2D,
  GridVector2D,
  GridVector2DMap,
  GridVector2DSet,
  InfiniteGrid2DCodec,
  MatrixGrid,
} from "../../common/grid2d.ts";
import { main } from "../../utils/host.ts";

function* parseEdges(input: string): Generator<GraphEdge<number>> {
  for (const line of input.trim().split("\n")) {
    const [s, pairs] = line.trim().split("-");
    const source = parseInt(s, 10);
    for (const target of pairs.split(",")) {
      yield [source, parseInt(target, 10)];
    }
  }
}

interface Field {
  readonly bounds: GridBounds2D;
  readonly mesh: GridVector2DMap<number>;
}

function placeLights(graph: Graph<number>): Field {
  const size = Math.sqrt(graph.size);
  if (!Number.isInteger(size)) {
    throw new Error("Invlaid airfield size");
  }
  const groups = Map.groupBy(graph.keys(), (node) => graph.get(node)?.size ?? 0);
  const corners: ReadonlySet<number> = new Set(groups.get(2) ?? []);
  if (corners.size !== 4) {
    throw new Error("Invalid airfield corners");
  }
  const sides: ReadonlySet<number> = new Set(groups.get(3) ?? []);
  if (sides.size % 4 !== 0) {
    throw new Error("Invalid airfield edges");
  }
  const bounds = GridBounds2D.fromOrigin({ q: size, r: size });
  const mesh = new GridVector2DMap<number>(bounds);
  // Place the edge
  const frontier = new Set<number>([corners.values().next().value!]);
  let dir = new GridVector2D(0, -1);
  let curr = GridVector2D.ORIGIN;
  for (const id of frontier) {
    mesh.set(curr, id);
    if (corners.has(id)) {
      dir = new GridVector2D(-dir.r, dir.q);
    }
    curr = curr.add(dir);
    const next = graph
      .get(id)!
      .values()
      .filter((id) => !frontier.has(id) && (corners.has(id) || sides.has(id)))
      .next().value;
    if (next !== undefined) {
      frontier.add(next);
    }
  }
  // Place the middle
  for (let q = 1; q < size - 1; q++) {
    for (let r = 1; r < size - 1; r++) {
      const curr = new GridVector2D(q, r);
      const n = mesh.get(curr.north());
      const w = mesh.get(curr.west());
      if (n === undefined || w === undefined) {
        throw new Error("Invalid placement");
      }
      const overlap = graph.get(n)!.intersection(graph.get(w)!).difference(frontier);
      if (overlap.size !== 1) {
        throw new Error("Invalid overlap");
      }
      const id = overlap.values().next().value!;
      mesh.set(curr, id);
      frontier.add(id);
    }
  }
  return { bounds, mesh };
}

const parse = (input: string): Field => placeLights(createUndirectedGraph(parseEdges(input)));

const part1 = ({ bounds, mesh }: Field): number => {
  const mid = new GridVector2D(Math.floor(bounds.cols / 2), Math.floor(bounds.rows / 2));
  const result = mesh.get(mid);
  if (result === undefined) {
    throw new Error("No middle");
  }
  return result;
};

type GridVector2DTransform = (v: GridVector2D) => GridVector2D;

const TRANSFORMS = [
  ({ q, r }) => new GridVector2D(q, r),
  ({ q, r }) => new GridVector2D(-q, r),
  ({ q, r }) => new GridVector2D(q, -r),
  ({ q, r }) => new GridVector2D(-q, -r),
  ({ q, r }) => new GridVector2D(r, q),
  ({ q, r }) => new GridVector2D(-r, q),
  ({ q, r }) => new GridVector2D(r, -q),
  ({ q, r }) => new GridVector2D(-r, -q),
] as const satisfies ReadonlyArray<GridVector2DTransform>;

const part2 = ({ mesh }: Field): string => {
  const nodes: ReadonlyMap<number, GridVector2D> = new Map(
    mesh.entries().map(([vector, id]) => [id, vector]),
  );
  const isExample = mesh.size === 9;
  const check: ReadonlyMap<number, GridVector2D> = isExample
    ? new Map([
        [1, new GridVector2D(11, 20)],
        [2, new GridVector2D(10, 22)],
        [3, new GridVector2D(12, 20)],
      ])
    : new Map([
        [1, new GridVector2D(47, 30)],
        [2, new GridVector2D(29, 59)],
        [3, new GridVector2D(56, 35)],
      ]);
  const id = isExample ? 7 : 2026;
  for (const transform of TRANSFORMS) {
    const translations = new GridVector2DSet(InfiniteGrid2DCodec);
    for (const [n, target] of check) {
      const next = transform(nodes.get(n)!);
      translations.add(new GridVector2D(target.q - next.q, target.r - next.r));
    }
    if (translations.size === 1) {
      const final = transform(nodes.get(id)!).add(translations.values().next().value!);
      return `${final.q},${final.r}`;
    }
  }
  throw new Error("No orientation found");
};

await main(import.meta, parse, part1, part2);
