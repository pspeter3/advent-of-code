import {
  diagonalDirections,
  GridVector2D,
  GridVector2DMap,
  InfiniteGrid2DCodec,
} from "../../common/grid2d.ts";
import { main } from "../../utils/host.ts";

interface AbstractInstruction<K extends string> {
  readonly kind: K;
}

interface LiteralInstruction extends AbstractInstruction<"lit"> {
  readonly vector: GridVector2D;
}

interface OffsetIntruction extends AbstractInstruction<"off"> {
  readonly id: string;
  readonly delta: GridVector2D;
}

interface MidpointInstruction extends AbstractInstruction<"mid"> {
  readonly a: string;
  readonly b: string;
}

type LocationInstruction = LiteralInstruction | OffsetIntruction | MidpointInstruction;
type LocationInstructionMap = ReadonlyMap<string, LocationInstruction>;
type LocationMap = ReadonlyMap<string, GridVector2D>;

function parseLine(line: string): readonly [string, LocationInstruction] {
  let match = line.match(/^(\w+) is at (\d+),(\d+)$/);
  if (match !== null) {
    const id = match[1];
    const instruction: LiteralInstruction = {
      kind: "lit",
      vector: new GridVector2D(parseInt(match[2], 10), parseInt(match[3], 10)),
    };
    return [id, instruction];
  }
  match = line.match(/^(\w+) is ([-+]\d+),([-+]\d+) from (\w+)$/);
  if (match !== null) {
    const id = match[1];
    const instruction: OffsetIntruction = {
      kind: "off",
      id: match[4],
      delta: new GridVector2D(parseInt(match[2], 10), parseInt(match[3], 10)),
    };
    return [id, instruction];
  }
  match = line.match(/^(\w+) is between (\w+) and (\w+)$/);
  if (match !== null) {
    const id = match[1];
    const instruction: MidpointInstruction = {
      kind: "mid",
      a: match[2],
      b: match[3],
    };
    return [id, instruction];
  }
  throw new Error(`Invalid line: ${line}`);
}

function evaluate(
  map: LocationInstructionMap,
  curr: Map<string, GridVector2D | null>,
  id: string,
): GridVector2D | null {
  if (curr.has(id)) {
    return curr.get(id)!;
  }
  const instruction = map.get(id);
  if (instruction === undefined) {
    return null;
  }
  let result: GridVector2D | null = null;
  switch (instruction.kind) {
    case "lit": {
      result = instruction.vector;
      break;
    }
    case "off": {
      result = evaluate(map, curr, instruction.id)?.add(instruction.delta) ?? null;
      break;
    }
    case "mid": {
      const a = evaluate(map, curr, instruction.a);
      const b = evaluate(map, curr, instruction.b);
      result =
        a !== null && b !== null
          ? new GridVector2D(Math.floor((a.q + b.q) / 2), Math.floor((a.r + b.r) / 2))
          : null;
      break;
    }
  }
  curr.set(id, result);
  return result;
}

const parse = (input: string): LocationMap => {
  const map: ReadonlyMap<string, LocationInstruction> = new Map(
    input.trim().split("\n").values().map(parseLine),
  );
  const curr = new Map<string, GridVector2D | null>();
  for (const id of map.keys()) {
    try {
      evaluate(map, curr, id);
    } catch (err) {
      console.error(err);
    }
  }
  return new Map(
    curr.entries().filter(([_, vector]) => vector !== null) as Iterable<[string, GridVector2D]>,
  );
};

const part1 = (map: LocationMap): string => map.get("SHOVEL")!.toString();

const part2 = (map: LocationMap): string => {
  let qMin = Infinity,
    qMax = -Infinity,
    rMin = Infinity,
    rMax = -Infinity;
  for (const { q, r } of map.values()) {
    qMin = Math.min(qMin, q);
    qMax = Math.max(qMax, q);
    rMin = Math.min(rMin, r);
    rMax = Math.max(rMax, r);
  }
  console.log(qMin, qMax, rMin, rMax);
  return "";
};

await main(import.meta, parse, part1, part2);
