import { main } from "../../utils/host.ts";
import { IntSchema, LinesSchema } from "../../utils/schemas.ts";

const IntListSchema = LinesSchema(IntSchema);
type IntList = ReadonlyArray<number>;

const parse = (input: string): IntList => {
  const list = IntListSchema.parse(input);
  const grouped = Map.groupBy(list, (n) => n);
  const keys = Array.from(grouped.keys()).sort(
    (a, b) => grouped.get(b)!.length - grouped.get(a)!.length,
  );
  return keys;
};

const part1 = (list: IntList): number =>
  list
    .values()
    .take(3)
    .reduce((acc, key) => acc * key, 1);

const part2 = (list: IntList): number => list.slice(-3).reduce((acc, key) => acc * key, 1);

await main(import.meta, parse, part1, part2);
