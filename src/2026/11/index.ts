import z from "zod";
import { main } from "../../utils/host.ts";
import { IntSchema } from "../../utils/schemas.ts";

const PATTERN = /^acc = (-?\d+|acc) ([+-]) (-?\d+|acc)( if acc ([><]) (-?\d+))?$/;

const ACC = "acc" as const;

type ExpressionInput = number | typeof ACC;

const ExpressionOp = {
  Add: "+",
  Sub: "-",
} as const;
type ExpressionOp = (typeof ExpressionOp)[keyof typeof ExpressionOp];

const ExpressionConditionOp = { Gt: ">", Lt: "<" } as const;
type ExpressionConditionOp = (typeof ExpressionConditionOp)[keyof typeof ExpressionConditionOp];

interface ExpressionCondition {
  readonly op: ExpressionConditionOp;
  readonly value: number;
}

interface Expression {
  readonly lhs: ExpressionInput;
  readonly op: ExpressionOp;
  readonly rhs: ExpressionInput;
  readonly cond: ExpressionCondition | null;
}

type ExpressionList = ReadonlyArray<Expression>;

const ExpressionInputSchema = z.union([z.literal(ACC), IntSchema]);
const ExpressionOpSchema = z.enum(ExpressionOp);
const ExpressionConditionOpSchema = z.enum(ExpressionConditionOp);

const parse = (input: string): ExpressionList =>
  input
    .trim()
    .split("\n")
    .map((line) => {
      const match = line.match(PATTERN);
      if (match === null) {
        throw new Error(`Invalid line: ${line}`);
      }
      const lhs = ExpressionInputSchema.parse(match[1]);
      const op = ExpressionOpSchema.parse(match[2]);
      const rhs = ExpressionInputSchema.parse(match[3]);
      let cond: ExpressionCondition | null = null;
      if (match[4]) {
        const op = ExpressionConditionOpSchema.parse(match[5]);
        const value = IntSchema.parse(match[6]);
        cond = { op, value };
      }
      return { lhs, op, rhs, cond };
    });

const part1 = (expressions: ExpressionList): number =>
  expressions.reduce((curr, { lhs, op, rhs, cond }) => {
    if (cond !== null) {
      const { op, value } = cond;
      const isValid = op === ExpressionConditionOp.Gt ? curr > value : curr < value;
      if (!isValid) {
        return curr;
      }
    }
    const l = typeof lhs === "number" ? lhs : curr;
    const r = typeof rhs === "number" ? rhs : curr;
    const result = op === ExpressionOp.Add ? l + r : l - r;
    return result;
  }, 2026);

const part2 = (_: unknown): number => 0;

await main(import.meta, parse, part1, part2);
