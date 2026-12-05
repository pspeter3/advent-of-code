import z from "zod";
import { main } from "../../utils/host.ts";
import { LinesSchema } from "../../utils/schemas.ts";
import { sum } from "../../common/itertools.ts";

const ColorSchema = z.enum(["r", "o", "y", "g", "b", "v"]);
const UnknownSchema = z.literal("?");
const ColorOrUnknownSchema = z.union([ColorSchema, UnknownSchema]);
const BarcodeSchema = z
  .string()
  .transform((line) => Array.from(line.trim()))
  .pipe(z.array(ColorOrUnknownSchema));
const BarcodeListSchema = LinesSchema(BarcodeSchema);

type Color = z.infer<typeof ColorSchema>;
type Unknown = z.infer<typeof UnknownSchema>;
type Barcode = ReadonlyArray<Color | Unknown>;
type BarcodeList = ReadonlyArray<Barcode>;

function shortest(barcode: Barcode): number {
  for (let k = 1; k <= barcode.length; k++) {
    const colors: ReadonlyArray<Set<Color>> = Array.from({ length: k }, () => new Set());
    for (let i = 0; i < barcode.length; i++) {
      const color = barcode[i];
      if (color !== "?") {
        colors[i % k].add(color);
      }
    }
    if (colors.every((set) => set.size <= 1)) {
      return k;
    }
  }
  console.log(barcode);
  throw new Error("Not found");
}

const parse = (input: string): BarcodeList => BarcodeListSchema.parse(input);

const part1 = (list: BarcodeList): number => sum(list.values().map(shortest));

const part2 = (list: BarcodeList): number => shortest(list.flat());

await main(import.meta, parse, part1, part2);
