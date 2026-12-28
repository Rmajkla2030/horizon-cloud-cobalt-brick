import type { Instr, Op, Problem } from "./types";

export const REQUIRED: Op[] = ["ADD", "INC", "MOV", "MUT", "SHL", "WRITE", "XOR"];

const KNOWN = new Set<string>([
  "INC",
  "ADD",
  "MOV",
  "MUT",
  "SHL",
  "WRITE",
  "XOR",
  "AND",
  "OR",
  "NOT",
  "SHR",
  "LOOP",
  "ADD1",
  "COPY",
  "SET",
  "JUMP",
  "REWRITE",
  "SEAL",
]);

const LEGACY: Partial<Record<Op, Op>> = {
  ADD1: "INC",
  COPY: "MOV",
  SET: "WRITE",
  REWRITE: "MUT",
  SEAL: "LOOP",
};

export function formatInstr(ins: Instr): string {
  const bits: string[] = [ins.op];
  if (ins.a !== undefined) bits.push(String(ins.a));
  if (ins.b !== undefined) bits.push(String(ins.b));
  return bits.join(" ");
}

export function formatProgram(program: Instr[]): string {
  return program.map(formatInstr).join("\n");
}

export function parseProgram(src: string): { program: Instr[]; errors: string[] } {
  const program: Instr[] = [];
  const errors: string[] = [];
  const lines = src.split(/\n/);
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const cleaned = line.replace(/^\d+[\s.:]+/, "");
    const parts = cleaned.split(/[\s,]+/).filter(Boolean);
    const op = parts[0]?.toUpperCase() ?? "";
    if (!KNOWN.has(op)) {
      errors.push(`Unknown instruction “${parts[0] ?? ""}”.`);
      continue;
    }
    const nums = parts.slice(1).map((p) => Number(p));
    if (nums.some((n) => Number.isNaN(n))) {
      errors.push(`Bad argument in “${line}”.`);
      continue;
    }
    const ins: Instr = { op: op as Op };
    if (nums.length > 0) ins.a = Math.trunc(nums[0]!);
    if (nums.length > 1) ins.b = Math.trunc(nums[1]!);
    program.push(ins);
  }
  return { program, errors };
}

export function repairProgram(program: Instr[]): Instr[] {
  return program.map((ins) => {
    const next = LEGACY[ins.op];
    if (!next) return { ...ins };
    if (ins.op === "JUMP") return { op: "MUT" };
    return { op: next, a: ins.a, b: ins.b };
  });
}

export function charterIssues(program: Instr[]): string[] {
  const issues: string[] = [];
  const ops = new Set(program.map((p) => p.op));
  for (const req of REQUIRED) {
    if (!ops.has(req)) issues.push(`missing ${req}`);
  }
  if (program[program.length - 1]?.op !== "LOOP") {
    issues.push("cannot re-enter (no closing LOOP)");
  }
  if (program.length === 0) issues.push("empty program");
  return issues;
}

export function jobLine(problem: Problem, tape: number[]): string {
  const cur = tape[Math.min(problem.cell, Math.max(0, tape.length - 1))] ?? 0;
  const gap = problem.target - cur;
  if (gap === 0) return `Cell ${problem.cell} already holds ${problem.target}.`;
  if (gap > 0 && gap <= 12) {
    return `Cell ${problem.cell} is ${cur}. INC cell ${problem.cell}, ${gap} ${gap === 1 ? "time" : "times"}.`;
  }
  if (gap < 0) {
    return `Cell ${problem.cell} is ${cur}. The value has to come down to ${problem.target}.`;
  }
  return `Cell ${problem.cell} is ${cur}. The gap to ${problem.target} is long enough to write in one line.`;
}

export function solve(tape: number[], problem: Problem): Instr[] {
  const body: Instr[] = [];
  const donor = tape.findIndex((v, i) => i !== problem.cell && i < tape.length - 1 && v === problem.target);
  if (donor >= 0) {
    body.push({ op: "MOV", a: problem.cell, b: donor });
  } else {
    const cur = tape[problem.cell] ?? 0;
    const gap = problem.target - cur;
    if (gap > 0 && gap <= 12) {
      for (let i = 0; i < gap; i++) body.push({ op: "INC", a: problem.cell });
    } else {
      body.push({ op: "WRITE", a: problem.cell, b: problem.target });
    }
  }
  const pad: Instr[] = [
    { op: "ADD", a: 1, b: 1 },
    { op: "SHL", a: 2 },
    { op: "XOR", a: 3, b: 1 },
    { op: "MUT" },
    { op: "LOOP" },
  ];
  const seen = new Set(body.map((b) => b.op));
  for (const ins of pad) {
    if (ins.op !== "LOOP" && seen.has(ins.op)) continue;
    body.push(ins);
    seen.add(ins.op);
  }
  if (body[body.length - 1]?.op !== "LOOP") body.push({ op: "LOOP" });
  return body;
}

export const SEED: Instr[] = [
  { op: "INC", a: 0 },
  { op: "XOR", a: 1, b: 0 },
  { op: "ADD", a: 2, b: 1 },
  { op: "SHL", a: 3 },
  { op: "MOV", a: 4, b: 2 },
  { op: "WRITE", a: 5, b: 42 },
  { op: "MUT" },
  { op: "LOOP" },
];

export const PRESETS: { id: string; label: string; program: Instr[]; sweep?: boolean; stamp?: string }[] = [
  { id: "seed", label: "Seed", program: SEED },
  {
    id: "alu",
    label: "ALU",
    program: [
      { op: "INC", a: 0 },
      { op: "ADD", a: 1, b: 0 },
      { op: "SHL", a: 1 },
      { op: "XOR", a: 2, b: 1 },
      { op: "MOV", a: 3, b: 1 },
      { op: "WRITE", a: 4, b: 7 },
      { op: "MUT" },
      { op: "LOOP" },
    ],
  },
  {
    id: "mirror",
    label: "Mirror",
    program: [
      { op: "MOV", a: 31, b: 0 },
      { op: "WRITE", a: 30, b: 0 },
      { op: "INC", a: 0 },
      { op: "ADD", a: 1, b: 0 },
      { op: "SHL", a: 2 },
      { op: "XOR", a: 3, b: 1 },
      { op: "MUT" },
      { op: "LOOP" },
    ],
  },
  {
    id: "quine",
    label: "Quine",
    program: [
      { op: "WRITE", a: 0, b: 1 },
      { op: "INC", a: 0 },
      { op: "MOV", a: 1, b: 0 },
      { op: "ADD", a: 2, b: 1 },
      { op: "SHL", a: 3 },
      { op: "XOR", a: 4, b: 2 },
      { op: "MUT" },
      { op: "LOOP" },
    ],
  },
  {
    id: "drift",
    label: "Drift",
    program: [
      { op: "XOR", a: 0, b: 1 },
      { op: "SHL", a: 1 },
      { op: "ADD", a: 2, b: 0 },
      { op: "INC", a: 2 },
      { op: "MOV", a: 3, b: 2 },
      { op: "WRITE", a: 4, b: 3 },
      { op: "MUT" },
      { op: "MUT" },
      { op: "LOOP" },
    ],
  },
  {
    id: "legacy",
    label: "Legacy",
    program: [
      { op: "ADD1", a: 0 },
      { op: "COPY", a: 1, b: 0 },
      { op: "SET", a: 2, b: 9 },
      { op: "XOR", a: 3, b: 1 },
      { op: "SHL", a: 4 },
      { op: "REWRITE" },
      { op: "SEAL" },
    ],
  },
  {
    id: "rule90",
    label: "Rule 90",
    sweep: true,
    program: [
      { op: "XOR", a: 1, b: 0 },
      { op: "XOR", a: 2, b: 1 },
      { op: "ADD", a: 3, b: 2 },
      { op: "INC", a: 0 },
      { op: "SHL", a: 4 },
      { op: "MOV", a: 5, b: 3 },
      { op: "WRITE", a: 6, b: 1 },
      { op: "MUT" },
      { op: "LOOP" },
    ],
  },
  {
    id: "life",
    label: "Life",
    stamp: "glider",
    program: [
      { op: "INC", a: 0 },
      { op: "ADD", a: 1, b: 0 },
      { op: "MOV", a: 2, b: 1 },
      { op: "SHL", a: 2 },
      { op: "XOR", a: 3, b: 2 },
      { op: "WRITE", a: 4, b: 3 },
      { op: "MUT" },
      { op: "LOOP" },
    ],
  },
  {
    id: "byte",
    label: "Past a byte",
    program: [
      { op: "WRITE", a: 0, b: 255 },
      { op: "INC", a: 0 },
      { op: "ADD", a: 1, b: 0 },
      { op: "MOV", a: 2, b: 0 },
      { op: "SHL", a: 3 },
      { op: "XOR", a: 4, b: 1 },
      { op: "MUT" },
      { op: "LOOP" },
    ],
  },
  {
    id: "newcell",
    label: "New cell",
    program: [
      { op: "INC", a: 40 },
      { op: "ADD", a: 0, b: 40 },
      { op: "MOV", a: 1, b: 0 },
      { op: "SHL", a: 2 },
      { op: "WRITE", a: 3, b: 1 },
      { op: "XOR", a: 4, b: 1 },
      { op: "MUT" },
      { op: "LOOP" },
    ],
  },
];

export const PATTERNS: Record<string, number[][]> = {
  glider: [
    [0, 1, 0],
    [0, 0, 1],
    [1, 1, 1],
  ],
  blinker: [[1, 1, 1]],
  toad: [
    [0, 1, 1, 1],
    [1, 1, 1, 0],
  ],
  beacon: [
    [1, 1, 0, 0],
    [1, 1, 0, 0],
    [0, 0, 1, 1],
    [0, 0, 1, 1],
  ],
  block: [
    [1, 1],
    [1, 1],
  ],
  hive: [
    [0, 1, 1, 0],
    [1, 0, 0, 1],
    [0, 1, 1, 0],
  ],
};
