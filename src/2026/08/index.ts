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

const letterAt = (seed: string, position: number): string => {
  const len = seed.length;
  let p = position;
  while (p > len) {
    const n = Math.ceil((-1 + Math.sqrt(1 + 8 * (p - len))) / 2);
    const end = len + (n * (n + 1)) / 2;
    p = n + (end - p);
  }
  return seed[p - 1];
};

const solve = ({ seed, start, length }: PasswordParams): string =>
  Array.from({ length }, (_, i) => letterAt(seed, start + i)).join("");

const part1 = (params: PasswordParams): string => solve(params);

const part2 = ({ seed, start, length }: PasswordParams): string =>
  solve({ seed, start: start + 100000000000000, length });

await main(import.meta, parse, part1, part2);
