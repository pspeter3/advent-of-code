import z from "zod";
import { main } from "../../utils/host.ts";
import { MatrixSchema } from "../../utils/schemas.ts";
import {
  MatrixGrid,
  type GridBounds2D,
  GridVector2DSet,
  GridVector2D,
} from "../../common/grid2d.ts";

const GridSchema = MatrixSchema(z.enum([".", "#"]));

interface Forest {
  readonly bounds: GridBounds2D;
  readonly trees: GridVector2DSet;
}

const parse = (input: string): Forest => {
  const grid = new MatrixGrid(GridSchema.parse(input));
  const { bounds } = grid;
  const trees = new GridVector2DSet(
    bounds,
    grid
      .entries()
      .filter(([, value]) => value === "#")
      .map(([vector]) => vector),
  );
  return { bounds, trees };
};

const part1 = ({ bounds, trees }: Forest): number => {
  let total = 0;
  for (const tree of trees) {
    const max = Math.min(bounds.cols - tree.q, bounds.rows - tree.r);
    for (let distance = 1; distance < max; distance++) {
      const east = tree.add({ q: distance, r: 0 });
      const south = tree.add({ q: 0, r: distance });
      const southEast = tree.add({ q: distance, r: distance });
      const corners = [east, south, southEast];
      if (corners.every((corner) => trees.has(corner))) {
        total++;
      }
    }
  }
  return total;
};

const part2 = (forest: Forest): number => {
  const squares = new Set<string>();
  const list = Array.from(forest.trees);
  const has = (vector: GridVector2D): boolean =>
    forest.bounds.includes(vector) && forest.trees.has(vector);
  for (const [index, tree] of list.entries()) {
    for (let j = index + 1; j < list.length; j++) {
      const other = list[j];
      const delta = { q: other.q - tree.q, r: other.r - tree.r };
      const a = other.add({ q: delta.r, r: -delta.q });
      const b = a.add({ q: -delta.q, r: -delta.r });
      if (has(a) && has(b)) {
        const corners = [tree, other, a, b].sort((a, b) => {
          if (a.q !== b.q) return a.q - b.q;
          return a.r - b.r;
        });
        const key = corners.map((corner) => `${corner.q},${corner.r}`).join(";");
        squares.add(key);
      }
    }
  }
  return squares.size;
};

await main(import.meta, parse, part1, part2);
