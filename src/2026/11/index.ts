import z from "zod";
import { main } from "../../utils/host.ts";
import { IntSchema } from "../../utils/schemas.ts";
import { NumberRange } from "../../common/number-range.ts";
import { sum, zip } from "../../common/itertools.ts";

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

interface ExpressionRoot {
  readonly sign: 1 | -1;
  readonly base: number;
}

interface Expression extends ExpressionRoot {
  readonly cond: ExpressionCondition | null;
}

type ExpressionList = ReadonlyArray<Expression>;

const ExpressionInputSchema = z.union([z.literal(ACC), IntSchema]);
const ExpressionOpSchema = z.enum(ExpressionOp);
const ExpressionConditionOpSchema = z.enum(ExpressionConditionOp);

const parseExpressionRoot = (
  lhs: ExpressionInput,
  op: ExpressionOp,
  rhs: ExpressionInput,
): ExpressionRoot => {
  if (lhs === ACC) {
    if (rhs === ACC) {
      throw new Error("Invalid expression: 2 ACC");
    }
    return { sign: 1, base: op === ExpressionOp.Add ? rhs : -rhs };
  }
  if (rhs === ACC) {
    return { sign: op === ExpressionOp.Add ? 1 : -1, base: lhs };
  }
  throw new Error("Invalid expression: 0 ACC");
};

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
      if ((lhs === ACC && rhs === ACC) || (lhs !== ACC && rhs !== ACC)) {
        throw new Error("Invalid expression");
      }
      const root = parseExpressionRoot(lhs, op, rhs);
      return { ...root, cond };
    });

const part1 = (expressions: ExpressionList): number =>
  expressions.reduce((curr, { sign, base, cond }) => {
    if (cond !== null) {
      const { op, value } = cond;
      const isValid = op === ExpressionConditionOp.Gt ? curr > value : curr < value;
      if (!isValid) {
        return curr;
      }
    }
    return sign * curr + base;
  }, 2026);

const part2 = (expressions: ExpressionList): number => {
  let live: ReadonlyArray<NumberRange> = [new NumberRange(2026, 2027)];
  for (const { sign, base, cond } of expressions.toReversed()) {
    const condRanges: readonly [whenTrue: NumberRange, whenFalse: NumberRange] | null =
      cond === null
        ? null
        : cond.op === ExpressionConditionOp.Gt
          ? [new NumberRange(cond.value + 1, Infinity), new NumberRange(-Infinity, cond.value + 1)]
          : [new NumberRange(-Infinity, cond.value), new NumberRange(cond.value, Infinity)];
    let next: NumberRange[] = [];
    for (const range of live) {
      const inverted =
        sign === 1
          ? new NumberRange(range.min - base, range.max - base)
          : new NumberRange(base - range.min + 1, base - range.max + 1);
      if (condRanges === null) {
        next.push(inverted);
        continue;
      }
      for (const [a, b] of zip([inverted, range], condRanges)) {
        const result = a.intersection(b);
        if (result !== null) {
          next.push(result);
        }
      }
    }
    live = NumberRange.merge(next);
  }
  return sum(live.values().map((range) => range.length));
};

await main(import.meta, parse, part1, part2);
