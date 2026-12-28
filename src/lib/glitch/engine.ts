import { charterIssues, formatInstr, formatProgram, PATTERNS, repairProgram, SEED } from "./program";
import { activeJob, initialJobs, retainMirrors, settleFloor, shouldHoldQuine } from "./jobs";
import type { AudioCue, Decision, Instr, MirrorSnap, Problem, RewriteExplain, Runtime, TraceLine } from "./types";

const MAX_TRACE = 48;
const MAX_MIRRORS = 18;
const MAX_LOG = 14;

export function clamp(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return Math.max(-1_000_000, Math.min(1_000_000, Math.trunc(n)));
}

export function entropyOf(values: number[]): number {
  if (values.length === 0) return 0;
  const counts = new Map<number, number>();
  for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1);
  let h = 0;
  for (const c of counts.values()) {
    const p = c / values.length;
    h -= p * Math.log2(p);
  }
  const max = Math.log2(Math.max(2, counts.size));
  return max === 0 ? 0 : Math.min(1, h / max);
}

export function scoreTape(tape: number[], problem: Problem, program: Instr[]): number {
  const idx = Math.min(Math.max(0, problem.cell), Math.max(0, tape.length - 1));
  const dist = Math.abs((tape[idx] ?? 0) - problem.target);
  const closeness = Math.max(0, 24 - Math.min(24, dist));
  const body = tape.slice(0, -1);
  const ent = entropyOf(body);
  const ops = new Set(program.map((p) => p.op));
  const coverage = ["ADD", "INC", "MOV", "MUT", "SHL", "WRITE", "XOR"].filter((op) => ops.has(op as Instr["op"])).length;
  return Math.round(closeness + ent * 8 + coverage);
}

function hash32(program: Instr[], tape: number[]): number {
  let h = 2166136261;
  const s = formatProgram(program) + "|" + tape.slice(0, -1).join(",");
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function mirrorId(program: Instr[], tape: number[]): string {
  return hash32(program, tape).toString(16).padStart(8, "0").slice(0, 8);
}

function pushTrace(state: Runtime, text: string): TraceLine[] {
  const line: TraceLine = { id: state.traceSeq + 1, generation: state.generation, text };
  return [...state.trace, line].slice(-MAX_TRACE);
}

function pushLog(log: string[], text: string): string[] {
  return [...log, text].slice(-MAX_LOG);
}

function touch(tape: number[], index: number | undefined): { tape: number[]; i: number } {
  const i = Math.max(0, Math.trunc(index ?? 0));
  if (i < tape.length) return { tape, i };
  const next = tape.slice();
  while (next.length <= i) next.push(0);
  return { tape: next, i };
}

function read(tape: number[], index: number | undefined): number {
  const i = Math.trunc(index ?? 0);
  if (i < 0 || i >= tape.length) return 0;
  return tape[i] ?? 0;
}

export function gliderLife(w = 8, h = 8): number[] {
  const life = Array.from({ length: w * h }, () => 0);
  const pat = [
    [0, 1],
    [1, 2],
    [2, 0],
    [2, 1],
    [2, 2],
  ];
  for (const [y, x] of pat) {
    if (y < h && x < w) life[y * w + x] = 1;
  }
  return life;
}

export function countLive(life: number[]): number {
  let n = 0;
  for (const c of life) if (c) n++;
  return n;
}

export function stampPattern(life: number[], w: number, h: number, pattern: number[][], ox: number, oy: number): number[] {
  const next = life.slice();
  for (let y = 0; y < pattern.length; y++) {
    const row = pattern[y] ?? [];
    for (let x = 0; x < row.length; x++) {
      if (!row[x]) continue;
      const gx = (ox + x + w) % w;
      const gy = (oy + y + h) % h;
      next[gy * w + gx] = 1;
    }
  }
  return next;
}

function neighbors(life: number[], w: number, h: number, x: number, y: number): number {
  let n = 0;
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const nx = (x + dx + w) % w;
      const ny = (y + dy + h) % h;
      n += life[ny * w + nx] ? 1 : 0;
    }
  }
  return n;
}

function stepGrid(life: number[], w: number, h: number): { life: number[]; births: number; deaths: number } {
  const next = Array.from({ length: w * h }, () => 0);
  let births = 0;
  let deaths = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const alive = life[i] ? 1 : 0;
      const n = neighbors(life, w, h, x, y);
      const stay = alive && (n === 2 || n === 3);
      const born = !alive && n === 3;
      if (stay || born) next[i] = 1;
      if (born) births++;
      if (alive && !stay) deaths++;
    }
  }
  return { life: next, births, deaths };
}

function onEdge(life: number[], w: number, h: number): boolean {
  for (let x = 0; x < w; x++) {
    if (life[x] || life[(h - 1) * w + x]) return true;
  }
  for (let y = 0; y < h; y++) {
    if (life[y * w] || life[y * w + (w - 1)]) return true;
  }
  return false;
}

function expand(life: number[], w: number, h: number): { life: number[]; w: number; h: number } | null {
  if (w >= 32 || h >= 32) return null;
  if (!onEdge(life, w, h)) return null;
  const nw = Math.min(32, w + 2);
  const nh = Math.min(32, h + 2);
  const ox = Math.floor((nw - w) / 2);
  const oy = Math.floor((nh - h) / 2);
  const next = Array.from({ length: nw * nh }, () => 0);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      next[(y + oy) * nw + (x + ox)] = life[y * w + x] ?? 0;
    }
  }
  return { life: next, w: nw, h: nh };
}

function rule90(tape: number[]): number[] {
  const next = tape.slice();
  const n = Math.min(7, Math.max(0, tape.length - 1));
  if (n < 3) return next;
  for (let i = 0; i < n; i++) {
    const left = tape[(i - 1 + n) % n] ?? 0;
    const right = tape[(i + 1) % n] ?? 0;
    next[i] = clamp((left | 0) ^ (right | 0));
  }
  return next;
}

function isWriter(ins: Instr): boolean {
  return ins.op === "INC" || ins.op === "ADD" || ins.op === "SHL" || ins.op === "SHR" || ins.op === "XOR" || ins.op === "AND" || ins.op === "OR" || ins.op === "NOT" || ins.op === "MOV";
}

function propose(program: Instr[], generation: number, improvements: number, passMut: boolean): Instr[] {
  const loops = program.filter((p) => p.op === "LOOP");
  let body = program.filter((p) => p.op !== "LOOP").map((p) => ({ ...p }));
  if (body.length >= 2 && improvements >= 2) {
    const writes = body.filter((p) => p.op === "WRITE");
    const writers = body.filter((p) => p.op !== "WRITE" && isWriter(p));
    const rest = body.filter((p) => p.op !== "WRITE" && !isWriter(p));
    body = [...writers, ...writes, ...rest];
  } else if (body.length >= 2) {
    const shift = (generation % (body.length - 1)) + 1;
    body = [...body.slice(shift), ...body.slice(0, shift)];
  }
  if (passMut && body.length > 2) {
    const i = generation % body.length;
    const j = (i + 1 + (generation % 3)) % body.length;
    const tmp = body[i]!;
    body[i] = body[j]!;
    body[j] = tmp;
  }
  const seal = loops.length ? loops.map((p) => ({ ...p })) : [{ op: "LOOP" as const }];
  return [...body, ...seal];
}

function applyWriteBack(program: Instr[], tape: number[], movSrc: number | null): { program: Instr[]; note: string } {
  const notes: string[] = [];
  const next = program.map((ins) => {
    if (ins.op !== "WRITE" || ins.a === undefined) return { ...ins };
    const from = movSrc !== null ? movSrc : ins.a;
    const src = Math.max(0, Math.min(from, tape.length - 1));
    const value = tape[src] ?? 0;
    if (value !== ins.b) {
      notes.push(`WRITE ${ins.a} ${ins.b ?? 0} → ${value} from cell ${src}`);
    }
    return { ...ins, b: value };
  });
  return { program: next, note: notes.join("; ") };
}

function endPass(state: Runtime, tape: number[], program: Instr[]): Runtime {
  let nextTape = state.sweep ? rule90(tape) : tape.slice();
  const proposed = propose(program, state.generation, state.improvements, state.passMut);
  const written = applyWriteBack(proposed, nextTape, state.lastMovSrc);
  const kept = applyWriteBack(program, nextTape, state.lastMovSrc);
  const issues = charterIssues(written.program);
  const scoreBefore = state.score;
  const scoreProposed = scoreTape(nextTape, state.problem, written.program);
  const scoreKept = scoreTape(nextTape, state.problem, kept.program);

  let decision: Decision = "held";
  let adopted = kept.program;
  let scoreAfter = scoreKept;
  let reason = "Order held. WRITE literals still took what the pass stored.";
  let shield = state.shield;
  let improvements = state.improvements;
  let best = state.bestScore;
  let refused: string | null = null;

  if (issues.length) {
    decision = "refused";
    adopted = kept.program;
    scoreAfter = scoreKept;
    reason = `Refused: ${issues.join("; ")}. Required instructions put back.`;
    refused = issues.join("; ");
    shield = Math.max(0, shield - 6);
  } else if (scoreProposed > scoreBefore) {
    decision = "improved";
    adopted = written.program;
    scoreAfter = scoreProposed;
    reason = "A higher score kept the shift.";
    improvements += 1;
    best = Math.max(best, scoreProposed);
    shield = Math.min(state.floorLocked ? 120 : 100, shield + 4);
  } else if (scoreProposed === scoreBefore) {
    decision = "held";
    adopted = kept.program;
    scoreAfter = scoreKept;
    reason = "Score held, so the rearrangement was not kept.";
    shield = Math.min(state.floorLocked ? 120 : 100, shield + 1);
  } else if (scoreProposed >= scoreBefore - 6 && shield > 22) {
    decision = "exploring";
    adopted = written.program;
    scoreAfter = scoreProposed;
    reason = "Score slipped. Shield loosened and the node explored.";
    shield = Math.max(0, shield - 8);
  } else {
    decision = "held";
    adopted = kept.program;
    scoreAfter = scoreKept;
    reason = "The drop was too steep. The previous order stayed.";
    shield = Math.max(0, shield - 2);
  }

  if (charterIssues(adopted).length) {
    adopted = repairProgram(adopted);
    if (adopted[adopted.length - 1]?.op !== "LOOP") adopted = [...adopted, { op: "LOOP" }];
  }

  if (shouldHoldQuine(state, program)) {
    adopted = applyWriteBack(program, nextTape, state.lastMovSrc).program;
    if (decision !== "refused") {
      decision = "held";
      reason = "Quine order is held. The floor will not scramble a stable rewrite.";
    }
  }

  const id = mirrorId(adopted, nextTape);
  if (nextTape.length === 0) nextTape = [0];
  nextTape[nextTape.length - 1] = hash32(adopted, nextTape) & 0xff;

  let life = state.life;
  let lifeW = state.lifeW;
  let lifeH = state.lifeH;
  let marks = state.marks;
  let livingMirror = state.livingMirror;
  let livingW = state.livingW;
  let livingH = state.livingH;
  let restored = false;
  let grew = false;
  let healedFromVerified = false;
  let refusedRecovery = false;
  let pendingWound = state.pendingWound;
  let woundTicks = state.woundTicks;
  let births = 0;
  let deaths = 0;
  const logs = [...state.charterLog];
  const onRecovery = activeJob(state)?.id === "j5_torus_recovery";

  if (onRecovery && countLive(life) < 5) {
    life = stampPattern(life, lifeW, lifeH, PATTERNS.glider ?? [[0, 1, 0]], 0, 0);
    logs.push("Glider stamped so the wound has a living pattern to cut.");
  }

  if (pendingWound && onRecovery) {
    let x = (state.generation * 17 + 9) >>> 0;
    let cut = 0;
    const wounded = life.slice();
    for (let i = 0; i < wounded.length; i++) {
      x = (Math.imul(x, 1103515245) + 12345) >>> 0;
      if (wounded[i] && x % 100 < 85) {
        wounded[i] = 0;
        cut++;
      }
    }
    life = wounded;
    pendingWound = false;
    woundTicks = 4;
    logs.push(cut ? `Wound event. ${cut} cells cut.` : "Wound event. The pattern was already quiet.");
  }

  const stepped = stepGrid(life, lifeW, lifeH);
  life = stepped.life;
  births = stepped.births;
  deaths = stepped.deaths;
  marks = life.map((c, i) => {
    const was = state.life[i] ? 1 : 0;
    if (!was && c) return 1;
    if (was && !c) return 2;
    return 0;
  });

  if (countLive(life) === 0) {
    const verified = onRecovery ? state.mirrors.find((m) => m.id === "M4:quine_stable" && charterIssues(m.program).length === 0) : undefined;
    if (onRecovery && verified && countLive(verified.life) > 0) {
      life = verified.life.slice();
      lifeW = verified.lifeW;
      lifeH = verified.lifeH;
      nextTape = verified.tape.slice();
      adopted = verified.program.map((ins) => ({ ...ins }));
      healedFromVerified = true;
      restored = true;
      births = countLive(life);
      deaths = 0;
      marks = life.map(() => 1);
      logs.push("Self-heal. The dead pattern was restored from M4:quine_stable, not from an unverified mirror.");
    } else if (onRecovery) {
      refusedRecovery = true;
      restored = false;
      logs.push("ROLLBACK. A dead pattern had no verified mirror to heal from.");
    } else if (livingMirror && livingMirror.length === livingW * livingH && countLive(livingMirror) > 0) {
      life = livingMirror.slice();
      lifeW = livingW;
      lifeH = livingH;
      marks = life.map(() => 1);
      restored = true;
      births = countLive(life);
      deaths = 0;
      logs.push("No life left behind. The dead pattern was restored from the last living mirror.");
      shield = Math.max(0, shield - 12);
    } else if (!onRecovery) {
      lifeW = 8;
      lifeH = 8;
      life = gliderLife(8, 8);
      marks = life.map(() => 1);
      restored = true;
      births = countLive(life);
      deaths = 0;
      logs.push("No life left behind. The dead pattern was restored from the original glider.");
      shield = Math.max(0, shield - 12);
    }
  } else {
    livingMirror = life.slice();
    livingW = lifeW;
    livingH = lifeH;
  }

  const grown = expand(life, lifeW, lifeH);
  if (grown) {
    life = grown.life;
    lifeW = grown.w;
    lifeH = grown.h;
    marks = life.map((c) => (c ? 1 : 0));
    grew = true;
    logs.push(`A live cell on the edge added a margin. The grid is now ${lifeW}×${lifeH}.`);
    if (countLive(life) > 0) {
      livingMirror = life.slice();
      livingW = lifeW;
      livingH = lifeH;
    }
  }

  const liveCount = countLive(life);
  const ent = entropyOf(nextTape.slice(0, -1));
  const silent = liveCount === 0 ? state.neuron.silent + 1 : 0;
  const stable = births + deaths === 0;

  const explain: RewriteExplain = {
    decision,
    scoreBefore,
    scoreAfter,
    before: formatProgram(program.filter((p) => p.op !== "LOOP")),
    after: formatProgram(adopted.filter((p) => p.op !== "LOOP")),
    reason,
    writes: written.note || kept.note,
  };

  let trace = pushTrace({ ...state, traceSeq: state.traceSeq }, `g${state.generation} Rewrite · score ${scoreBefore} → ${scoreAfter} · ${decision}. ${reason}`);
  let seq = state.traceSeq + 1;
  if (explain.writes) {
    trace = [...trace, { id: seq + 1, generation: state.generation, text: `g${state.generation} Source · ${explain.writes}` }].slice(-MAX_TRACE);
    seq += 1;
  }
  trace = [...trace, { id: seq + 1, generation: state.generation, text: `g${state.generation} Re-enter · mirror ${id} folded into the last cell` }].slice(-MAX_TRACE);
  seq += 1;

  if (decision === "refused") logs.push(reason);
  else if (decision === "improved") logs.push(`Score rose ${scoreBefore} → ${scoreAfter}. The shift was kept.`);
  else if (decision === "exploring") logs.push(`Score fell ${scoreBefore} → ${scoreAfter}. Exploring under the shield.`);
  else logs.push(`Score ${scoreAfter}. Order held. The job is still re-enterable.`);

  const mirror: MirrorSnap = {
    id,
    generation: state.generation,
    score: scoreAfter,
    entropy: ent,
    shield,
    program: adopted.map((p) => ({ ...p })),
    tape: nextTape.slice(),
    life: life.slice(),
    lifeW,
    lifeH,
    problem: { ...state.problem },
    sweep: state.sweep,
  };

  let queued = state.queued;
  let queueNote = state.queueNote;
  let origin = state.origin;
  let finalProgram = adopted;
  if (queued) {
    const qIssues = charterIssues(queued);
    if (qIssues.length) {
      refused = qIssues.join("; ");
      logs.push(`Queued update refused: ${qIssues.join("; ")}.`);
      trace = [...trace, { id: seq + 1, generation: state.generation, text: `g${state.generation} Queue refused · ${qIssues.join("; ")}` }].slice(-MAX_TRACE);
      seq += 1;
    } else {
      finalProgram = queued.map((p) => ({ ...p }));
      origin = {
        program: finalProgram.map((p) => ({ ...p })),
        tape: nextTape.slice(),
        life: life.slice(),
        lifeW,
        lifeH,
        problem: { ...state.problem },
        sweep: state.sweep,
      };
      logs.push("Queued solution admitted. This is the job from here.");
      trace = [...trace, { id: seq + 1, generation: state.generation, text: `g${state.generation} Queue admitted` }].slice(-MAX_TRACE);
      seq += 1;
      decision = "admitted";
    }
    queued = null;
    queueNote = "";
  }

  const cueKind: AudioCue["kind"] = restored ? "restore" : decision === "refused" ? "refuse" : births > 0 ? "birth" : "rewrite";

  const built: Runtime = {
    ...state,
    tape: nextTape,
    program: finalProgram,
    draft: state.draftDirty ? state.draft : formatProgram(finalProgram),
    pc: 0,
    generation: state.generation + 1,
    score: scoreAfter,
    bestScore: Math.max(best, scoreAfter),
    improvements,
    entropy: ent,
    shield,
    life,
    lifeW,
    lifeH,
    marks,
    liveCount,
    livingMirror,
    livingW,
    livingH,
    queued,
    queueNote,
    trace,
    charterLog: logs.slice(-14),
    mirrors: retainMirrors([...state.mirrors, mirror]),
    lastRewrite: explain,
    refusedReason: refused,
    neuron: {
      spikes: state.neuron.spikes + births,
      silent,
      potential: Math.min(100, liveCount * 6),
      dt: births + deaths,
    },
    retina: {
      events: state.retina.events + births + deaths,
      synapses: liveCount * 3,
      frozen: stable ? state.retina.frozen + 1 : 0,
      dw: Number((ent * 10).toFixed(2)),
    },
    restored,
    grew,
    origin,
    passMut: false,
    passOps: 0,
    passWrites: state.passWrites,
    lastMovSrc: null,
    cue: {
      kind: cueKind,
      live: liveCount,
      births,
      tapeMean: meanAbs(nextTape),
      shield,
      decision,
    },
    traceSeq: seq,
    pendingWound,
    woundTicks,
  };

  return settleFloor(built, { decision, healedFromVerified, refusedRecovery });
}

function meanAbs(tape: number[]): number {
  const body = tape.slice(0, -1);
  if (!body.length) return 0;
  let s = 0;
  for (const v of body) s += Math.abs(v);
  return s / body.length;
}

export function stepInstruction(state: Runtime): Runtime {
  let program = state.program.map((p) => ({ ...p }));
  let tape = state.tape.slice();
  if (program.length === 0 || program[program.length - 1]?.op !== "LOOP") {
    program = [...program, { op: "LOOP" }];
  }
  let pc = state.pc;
  if (pc < 0 || pc >= program.length) pc = 0;
  if (state.passOps > 64) {
    pc = program.length - 1;
  }

  const current = program[pc];
  if (!current) return { ...state, pc: 0, cue: tickCue(state) };

  if (current.op !== "LOOP" && current.op !== "JUMP") {
    const mapped = ({ ADD1: "INC", COPY: "MOV", SET: "WRITE", REWRITE: "MUT", SEAL: "LOOP" } as Partial<Record<Instr["op"], Instr["op"]>>)[current.op];
    if (mapped) {
      program[pc] = { ...current, op: mapped };
    }
  }

  const ins = program[pc]!;
  let passMut = state.passMut;
  let lastMovSrc = state.lastMovSrc;
  let passWrites = state.passWrites ?? [];
  let skip = 0;

  if (ins.op === "LOOP" || ins.op === "SEAL") {
    const sealed = program.map((p) => (p.op === "SEAL" ? { ...p, op: "LOOP" as const } : p));
    return endPass({ ...state, passMut, lastMovSrc, program: sealed }, tape, sealed);
  }

  if (ins.op === "JUMP") {
    const dest = Math.trunc(ins.a ?? 0);
    program[pc] = { op: "MUT" };
    const nextPc = dest >= 0 && dest < program.length ? dest : pc + 1;
    return {
      ...state,
      program,
      tape,
      pc: nextPc,
      steps: state.steps + 1,
      passOps: state.passOps + 1,
      passMut: true,
      draft: state.draftDirty ? state.draft : formatProgram(program),
      cue: tickCue(state),
    };
  }

  switch (ins.op) {
    case "INC":
    case "ADD1": {
      const t = touch(tape, ins.a);
      tape = t.tape;
      tape[t.i] = clamp((tape[t.i] ?? 0) + 1);
      break;
    }
    case "ADD": {
      const t = touch(tape, ins.a);
      tape = t.tape;
      tape[t.i] = clamp((tape[t.i] ?? 0) + read(tape, ins.b ?? ins.a));
      break;
    }
    case "MOV":
    case "COPY": {
      const t = touch(tape, ins.a);
      tape = t.tape;
      tape[t.i] = clamp(read(tape, ins.b ?? 0));
      lastMovSrc = Math.trunc(ins.b ?? 0);
      break;
    }
    case "SHL": {
      const t = touch(tape, ins.a);
      tape = t.tape;
      tape[t.i] = clamp((tape[t.i] ?? 0) << 1);
      break;
    }
    case "SHR": {
      const t = touch(tape, ins.a);
      tape = t.tape;
      tape[t.i] = clamp((tape[t.i] ?? 0) >> 1);
      break;
    }
    case "XOR":
    case "AND":
    case "OR": {
      const t = touch(tape, ins.a);
      tape = t.tape;
      const av = tape[t.i] ?? 0;
      const bv = read(tape, ins.b ?? 0);
      const mixed = ins.op === "AND" ? (av | 0) & (bv | 0) : ins.op === "OR" ? (av | 0) | (bv | 0) : (av | 0) ^ (bv | 0);
      tape[t.i] = clamp(mixed);
      break;
    }
    case "NOT": {
      const t = touch(tape, ins.a);
      tape = t.tape;
      tape[t.i] = clamp(~(tape[t.i] ?? 0) & 0xffff);
      break;
    }
    case "WRITE":
    case "SET": {
      const t = touch(tape, ins.a);
      tape = t.tape;
      tape[t.i] = clamp(ins.b ?? 0);
      passWrites = [...passWrites, t.i];
      break;
    }
    case "MUT":
    case "REWRITE": {
      passMut = true;
      const nxt = program[pc + 1];
      if ((read(tape, 0) & 1) === 1 && nxt && nxt.op !== "LOOP" && nxt.op !== "SEAL") skip = 1;
      break;
    }
    default:
      break;
  }

  let nextPc = pc + 1 + skip;
  if (nextPc >= program.length) nextPc = 0;
  const ent = entropyOf(tape.slice(0, -1));

  return {
    ...state,
    tape,
    program,
    draft: state.draftDirty ? state.draft : formatProgram(program),
    pc: nextPc,
    steps: state.steps + 1,
    passOps: state.passOps + 1,
    passMut,
    passWrites,
    lastMovSrc,
    entropy: ent,
    restored: false,
    grew: false,
    cue: tickCue({ ...state, tape, liveCount: state.liveCount, shield: state.shield }),
  };
}

function tickCue(state: Runtime): AudioCue {
  return {
    kind: "tick",
    live: state.liveCount,
    births: 0,
    tapeMean: meanAbs(state.tape),
    shield: state.shield,
  };
}

export function makeOrigin(program: Instr[], tape: number[], life: number[], lifeW: number, lifeH: number, problem: Problem, sweep: boolean): Runtime["origin"] {
  return {
    program: program.map((p) => ({ ...p })),
    tape: tape.slice(),
    life: life.slice(),
    lifeW,
    lifeH,
    problem: { ...problem },
    sweep,
  };
}

export function freshRuntime(): Runtime {
  const lifeW = 8;
  const lifeH = 8;
  const life = gliderLife(lifeW, lifeH);
  const tape = Array.from({ length: 32 }, () => 0);
  const program = SEED.map((p) => ({ ...p }));
  const problem = { cell: 0, target: 8 };
  const score = scoreTape(tape, problem, program);
  const origin = makeOrigin(program, tape, life, lifeW, lifeH, problem, false);
  return {
    tape,
    program,
    draft: formatProgram(program),
    draftDirty: false,
    draftError: "",
    pc: 0,
    generation: 0,
    steps: 0,
    score,
    bestScore: score,
    improvements: 0,
    entropy: 0,
    shield: 100,
    running: true,
    hz: 4,
    life,
    lifeW,
    lifeH,
    marks: life.map((c) => (c ? 1 : 0)),
    liveCount: countLive(life),
    livingMirror: life.slice(),
    livingW: lifeW,
    livingH: lifeH,
    problem,
    queued: null,
    queueNote: "",
    sweep: false,
    trace: [],
    charterLog: ["On the job. The node may rewrite a pass only if it can still re-enter."],
    mirrors: [],
    lastRewrite: null,
    refusedReason: null,
    neuron: { spikes: 0, silent: 0, potential: countLive(life) * 6, dt: 0 },
    retina: { events: 0, synapses: countLive(life) * 3, frozen: 0, dw: 0 },
    restored: false,
    grew: false,
    origin,
    passMut: false,
    passOps: 0,
    passWrites: [],
    lastMovSrc: null,
    soundOn: false,
    cue: null,
    traceSeq: 0,
    stamp: null,
    jobs: initialJobs(),
    taskFit: 0,
    hygiene: 100,
    continuity: 100,
    shieldAtJob: 100,
    stableLoops: 0,
    rewriteTries: 0,
    woundTicks: 0,
    pendingWound: false,
    swapCommitted: false,
    floorAuto: false,
    floorLocked: false,
    notice: "",
  };
}

export function formatExplain(r: RewriteExplain | null): string {
  if (!r) return "Waiting for a rewrite or re-entry.";
  const order = r.before === r.after ? "Instruction order did not change." : `Order: ${r.before.replaceAll("\n", ", ")} → ${r.after.replaceAll("\n", ", ")}.`;
  const writes = r.writes ? ` Literals: ${r.writes}.` : "";
  return `${r.reason} Score ${r.scoreBefore} → ${r.scoreAfter}. ${order}${writes}`;
}

export function snapshotPayload(state: Runtime) {
  return {
    t: state.tape,
    p: state.program,
    w: state.lifeW,
    h: state.lifeH,
    l: state.life.join(""),
    c: state.problem.cell,
    g: state.problem.target,
    s: state.sweep ? 1 : 0,
    n: state.generation,
    sc: state.score,
    sh: state.shield,
  };
}

export function encodeSnapshot(state: Runtime): string {
  const json = JSON.stringify(snapshotPayload(state));
  return btoa(json).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

export function decodeSnapshot(raw: string): Runtime | null {
  try {
    const pad = raw.replace(/-/g, "+").replace(/_/g, "/");
    const padded = pad + "=".repeat((4 - (pad.length % 4)) % 4);
    const json = atob(padded);
    const data = JSON.parse(json) as {
      t: number[];
      p: Instr[];
      w: number;
      h: number;
      l: string;
      c: number;
      g: number;
      s: number;
      n: number;
      sc?: number;
      sh?: number;
    };
    if (!Array.isArray(data.t) || !Array.isArray(data.p) || !data.l) return null;
    const base = freshRuntime();
    const life = data.l.split("").map((ch) => (ch === "1" ? 1 : 0));
    const w = Math.max(4, Math.min(32, data.w || 8));
    const h = Math.max(4, Math.min(32, data.h || 8));
    if (life.length !== w * h) return null;
    const program = data.p.map((ins) => ({ op: ins.op, a: ins.a, b: ins.b }));
    const problem = { cell: data.c | 0, target: data.g | 0 };
    return {
      ...base,
      tape: data.t.map((n) => clamp(n)),
      program,
      draft: formatProgram(program),
      life,
      lifeW: w,
      lifeH: h,
      marks: life.map(() => 0),
      liveCount: countLive(life),
      livingMirror: countLive(life) ? life.slice() : base.livingMirror,
      livingW: w,
      livingH: h,
      problem,
      sweep: data.s === 1,
      generation: data.n | 0,
      score: data.sc ?? scoreTape(data.t, problem, program),
      shield: data.sh ?? 80,
      running: false,
      origin: makeOrigin(program, data.t, life, w, h, problem, data.s === 1),
      charterLog: ["Forked from a shared snapshot. The charter still applies."],
    };
  } catch {
    return null;
  }
}
