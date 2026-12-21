import { Heap } from "heap-js";
import {
  cardinalDirections,
  GridVector2D,
  GridVector2DMap,
  GridVector2DSet,
  MatrixGrid,
  type GridBounds2D,
} from "../../common/grid2d.ts";
import { max, product, sum } from "../../common/itertools.ts";
import { main } from "../../utils/host.ts";

class Maze {
  readonly bounds: GridBounds2D;
  readonly robots: GridVector2DSet;
  readonly shelters: GridVector2DSet;
  readonly paths: GridVector2DSet;
  readonly dist: GridVector2DMap<GridVector2DMap<number>>;

  constructor(chunk: string) {
    const matrix = new MatrixGrid(
      chunk
        .trim()
        .split("\n")
        .map((line) => line.split("")),
    );
    const { bounds } = matrix;
    const robots = new GridVector2DSet(bounds);
    const shelters = new GridVector2DSet(bounds);
    const paths = new GridVector2DSet(bounds);
    for (const [vector, char] of matrix) {
      switch (char) {
        case "@": {
          robots.add(vector);
          break;
        }
        case "S": {
          shelters.add(vector);
          break;
        }
        case ".": {
          paths.add(vector);
          break;
        }
        case "#": {
          break;
        }
        default: {
          throw new Error("Unknown symbol");
        }
      }
    }
    this.bounds = bounds;
    this.robots = robots;
    this.shelters = shelters;
    this.paths = paths;
    const dist = new GridVector2DMap<GridVector2DMap<number>>(bounds);
    for (const shelter of shelters) {
      const frontier = new GridVector2DMap(bounds, [[shelter, 0]]);
      for (const [curr, dist] of frontier) {
        for (const n of curr
          .neighbors()
          .map(([_, n]) => n)
          .filter((n) => this.includes(n) && !frontier.has(n))) {
          frontier.set(n, dist + 1);
        }
      }
      dist.set(shelter, frontier);
    }
    this.dist = dist;
  }

  includes(vector: GridVector2D): boolean {
    return (
      this.bounds.includes(vector) &&
      (this.robots.has(vector) || this.shelters.has(vector) || this.paths.has(vector))
    );
  }
}

type MazeList = ReadonlyArray<Maze>;

interface State {
  readonly key: string;
  readonly robots: GridVector2DSet;
  readonly total: number;
}

function solve(maze: Maze): number {
  const toKey = (curr: GridVector2DSet): string =>
    JSON.stringify(
      curr
        .values()
        .map((v) => maze.bounds.toId(v))
        .toArray(),
    );
  const offset = (robots: GridVector2DSet): number =>
    max(
      maze.shelters.values().map((shelter) => {
        const dist = maze.dist.get(shelter)!;
        const robot = robots.values().find((robot) => dist.has(robot));
        if (robot === undefined) {
          throw new Error("Could not find robot");
        }
        return dist.get(robot)!;
      }),
    );
  const source = toKey(maze.robots);
  const target = toKey(maze.shelters);
  const frontier = new Map<string, number>([[source, 0]]);
  const queue = new Heap<State>((a, b) => a.total - b.total);
  queue.init([{ key: source, robots: maze.robots, total: offset(maze.robots) }]);
  for (const { key, robots } of queue) {
    const cost = frontier.get(key)!;
    if (key === target) {
      return cost;
    }
    for (const d of cardinalDirections()) {
      const next = new GridVector2DSet(maze.bounds);
      for (const r of robots) {
        const n = r.neighbor(d);
        next.add(maze.includes(n) ? n : r);
      }
      const k = toKey(next);
      const base = cost + 1;
      if (!frontier.has(k) || base < frontier.get(k)!) {
        const total = cost + 1 + offset(next);
        const c = cost + 1;
        frontier.set(k, c);
        queue.push({ key: k, robots: next, total });
      }
    }
  }
  throw new Error("Invalid");
}

const parse = (input: string): MazeList =>
  input
    .trim()
    .split("\n\n")
    .map((chunk) => new Maze(chunk));

const part1 = (mazes: MazeList): number =>
  product(
    mazes.values().map((maze) =>
      sum(
        maze.shelters.values().map((shelter) => {
          const dist = maze.dist.get(shelter)!;
          const robot = maze.robots.values().find((robot) => dist.has(robot));
          if (robot === undefined) {
            throw new Error("Could not find robot");
          }
          return dist.get(robot)!;
        }),
      ),
    ),
  );

const part2 = (mazes: MazeList): number => product(mazes.values().map(solve));

await main(import.meta, parse, part1, part2);
