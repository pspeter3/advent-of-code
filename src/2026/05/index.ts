import { sum } from "../../common/itertools.ts";
import { main } from "../../utils/host.ts";

interface AbstractButton<K extends string> {
  readonly kind: K;
}

interface NumericButton<K extends string> extends AbstractButton<K> {
  readonly value: number;
}

interface ReplaceButton extends AbstractButton<"rep"> {
  readonly source: number;
  readonly target: number;
}

type Button =
  | NumericButton<"add">
  | NumericButton<"mul">
  | NumericButton<"div">
  | AbstractButton<"oct">
  | AbstractButton<"bksp">
  | ReplaceButton;

type ButtonList = ReadonlyArray<Button>;

const OCT_BUTTON = { kind: "oct" } as const;
const BKSP_BUTTON = { kind: "bksp" } as const;

function press(current: number, button: Button): number {
  switch (button.kind) {
    case "add": {
      return current === 0 ? button.value : current * 10 + button.value;
    }
    case "mul": {
      return current * button.value;
    }
    case "div": {
      return Math.floor(current / button.value);
    }
    case "rep": {
      return parseInt(
        current.toString().replaceAll(button.source.toString(), button.target.toString()),
        10,
      );
    }
    case "bksp": {
      return Math.floor(current / 10);
    }
    case "oct": {
      return parseInt(current.toString(8), 10);
    }
  }
}

function safePress(current: number, button: Button): number {
  const next = press(current, button);
  return next > 9999 ? current : next;
}

function* reachable(buttons: ButtonList, maxDepth: number): Generator<number> {
  const seen = new Set<number>();
  let frontier = new Set<number>([0]);
  for (let depth = 0; depth <= maxDepth; depth++) {
    const nextFrontier = new Set<number>();
    for (const current of frontier) {
      yield current;
      for (const button of buttons) {
        const next = press(current, button);
        if (!seen.has(next)) {
          seen.add(next);
          nextFrontier.add(next);
        }
      }
    }
    frontier = nextFrontier;
  }
}

function* safeReachable(buttons: ButtonList): Generator<number> {
  const seen = new Set<number>();
  let frontier = new Set<number>([0]);
  while (frontier.size > 0) {
    const nextFrontier = new Set<number>();
    for (const current of frontier) {
      yield current;
      for (const button of buttons) {
        const next = safePress(current, button);
        if (!seen.has(next)) {
          seen.add(next);
          nextFrontier.add(next);
        }
      }
    }
    frontier = nextFrontier;
  }
}

const parse = (input: string): ButtonList =>
  Array.from(new Set(input.trim().split(/\s+/)), (text) => {
    const inner = text.slice(1, -1);
    if (inner === "oct") {
      return OCT_BUTTON;
    }
    if (inner === "bksp") {
      return BKSP_BUTTON;
    }
    if (inner.match(/^\d+$/) !== null) {
      return { kind: "add", value: parseInt(inner, 10) } as const;
    }
    if (inner.startsWith("*") || inner.startsWith("/")) {
      const value = parseInt(inner.slice(1), 10);
      const kind = inner.startsWith("*") ? "mul" : "div";
      return { kind, value } as const;
    }
    const parts = inner.split("->");
    if (parts.length === 2) {
      const source = parseInt(parts[0], 10);
      const target = parseInt(parts[1], 10);
      return { kind: "rep", source, target } as const;
    }
    throw new Error(`Invalid button: ${text}`);
  });

const part1 = (buttons: ButtonList): number => sum(reachable(buttons, 3));

const part2 = (buttons: ButtonList): number => sum(safeReachable(buttons));

await main(import.meta, parse, part1, part2);
