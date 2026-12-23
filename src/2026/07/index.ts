import { GridVector2D } from "../../common/grid2d.ts";
import { main } from "../../utils/host.ts";

type LocationMap = ReadonlyMap<string, GridVector2D>;

interface SolutionRow {
  readonly scalars: Map<string, number>;
  vector: GridVector2D;
}
type SolutionRowMap = ReadonlyMap<string, SolutionRow>;

function parseLine(line: string): SolutionRow {
  let match = line.match(/^(\w+) is at (\d+),(\d+)$/);
  if (match !== null) {
    return {
      scalars: new Map([[match[1], 1]]),
      vector: new GridVector2D(parseInt(match[2], 10), parseInt(match[3], 10)),
    };
  }
  match = line.match(/^(\w+) is ([-+]\d+),([-+]\d+) from (\w+)$/);
  if (match !== null) {
    return {
      scalars: new Map([
        [match[1], 1],
        [match[4], -1],
      ]),
      vector: new GridVector2D(parseInt(match[2], 10), parseInt(match[3], 10)),
    };
  }
  match = line.match(/^(\w+) is between (\w+) and (\w+)$/);
  if (match !== null) {
    return {
      scalars: new Map([
        [match[1], 2],
        [match[2], -1],
        [match[3], -1],
      ]),
      vector: GridVector2D.ORIGIN,
    };
  }
  throw new Error(`Invalid line: ${line}`);
}

interface SolutionRow {
  readonly scalars: Map<string, number>;
  vector: GridVector2D;
}

function solve(rows: Iterable<SolutionRow>): LocationMap {
  const owners = new Map<string, SolutionRow>();
  const removeId = (row: SolutionRow, id: string, ownerRow: SolutionRow): void => {
    const c = row.scalars.get(id)!;
    const p = ownerRow.scalars.get(id)!;
    const ids = new Set(row.scalars.keys()).union(new Set(ownerRow.scalars.keys()));
    for (const i of ids) {
      const a = row.scalars.get(i) ?? 0;
      const b = ownerRow.scalars.get(i) ?? 0;
      const value = a * p - b * c;
      if (value !== 0) {
        row.scalars.set(i, value);
      } else {
        row.scalars.delete(i);
      }
    }
    row.vector = row.vector.scale(p).add(ownerRow.vector.scale(-c));
  };
  for (const row of rows) {
    const ids = new Set(row.scalars.keys());
    for (const id of ids) {
      const ownerRow = owners.get(id);
      if (ownerRow !== undefined) {
        removeId(row, id, ownerRow);
      }
    }
    const pivot = row.scalars.keys().toArray()[0];
    if (pivot === undefined) {
      throw new Error("Could not find pivot");
    }
    for (const r of owners.values()) {
      if (r.scalars.has(pivot)) {
        removeId(r, pivot, row);
      }
    }
    owners.set(pivot, row);
  }
  const result = new Map<string, GridVector2D>();
  for (const [owner, row] of owners) {
    const values = row.scalars.values().toArray();
    if (values.length === 1) {
      const p = values[0];
      result.set(owner, row.vector.scale(1 / p));
    }
  }
  return result;
}

const parse = (input: string): LocationMap =>
  solve(input.trim().split("\n").values().map(parseLine));

const part1 = (map: LocationMap): string => map.get("SHOVEL")!.toString();

const part2 = (map: LocationMap): string | undefined => map.get("X")?.toString();

await main(import.meta, parse, part1, part2);
