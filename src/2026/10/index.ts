import {
  GridVector2D,
  GridVector2DMap,
  GridVector2DSet,
  MatrixGrid,
  type GridBounds2D,
} from "../../common/grid2d.ts";
import { sum } from "../../common/itertools.ts";
import { main } from "../../utils/host.ts";

interface Maze {
  readonly bounds: GridBounds2D;
  readonly robots: GridVector2DSet;
  readonly shelters: GridVector2DSet;
  readonly paths: GridVector2DSet;
}

type MazeList = ReadonlyArray<Maze>;

function parseMaze(chunk: string): Maze {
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
  return { bounds, robots, shelters, paths };
}

function walkMaze({ bounds, shelters, paths }: Maze, robot: GridVector2D): GridVector2DMap<number> {
  const frontier = new GridVector2DMap(bounds, [[robot, 0]]);
  for (const [curr, dist] of frontier) {
    for (const n of curr
      .neighbors()
      .map(([_, n]) => n)
      .filter((n) => bounds.includes(n) && (paths.has(n) || shelters.has(n)) && !frontier.has(n))) {
      frontier.set(n, dist + 1);
    }
  }
  const result = new GridVector2DMap(
    bounds,
    shelters
      .values()
      .filter((v) => frontier.has(v))
      .map((v) => [v, frontier.get(v)!]),
  );
  return result;
}

const parse = (input: string): MazeList => input.trim().split("\n\n").map(parseMaze);

const part1 = (mazes: MazeList): number =>
  mazes.values().reduce(
    (total, maze) =>
      total *
      sum(
        maze.robots.values().map((robot) => {
          const result = walkMaze(maze, robot);
          if (result.size !== 1) {
            throw new Error("Invalid robot");
          }
          return result.values().toArray()[0];
        }),
      ),
    1,
  );

const part2 = (_: unknown): number => 0;

await main(import.meta, parse, part1, part2);
