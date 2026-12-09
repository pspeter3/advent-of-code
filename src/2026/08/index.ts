import z from "zod";
import { main } from "../../utils/host.ts";
import { IntSchema } from "../../utils/schemas.ts";

interface PasswordParams {
  readonly seed: string;
  readonly start: number;
  readonly length: number;
}

const PasswordParamsSchema = z.object({
  seed: z.string(),
  start: IntSchema,
  length: IntSchema,
});

const parse = (input: string): PasswordParams =>
  PasswordParamsSchema.parse(
    Object.fromEntries(
      input
        .trim()
        .split("\n")
        .values()
        .map((line) => {
          const parts = line.trim().split(": ");
          const key = parts[0].split(" ").at(-1)?.toLowerCase();
          const value = parts[1];
          return [key, value];
        }),
    ),
  );

const part1 = ({ seed, start, length }: PasswordParams): string => {
  let curr = seed;
  const total = start + length;
  let i = 0;
  while (curr.length < total) {
    const prefix = curr.slice(i, i + i + 1);
    curr += Array.from(prefix).reverse().join("");
    i++;
  }
  return curr.slice(start - 1, total - 1);
};

const part2 = (input: unknown): number => 0;

await main(import.meta, parse, part1, part2);
