import { charterIssues, formatProgram, repairProgram } from "./program";
import type { Decision, Instr, JobId, MirrorSnap, QueueJob, Runtime } from "./types";

const LEGACY = new Set(["ADD1", "COPY", "SET", "JUMP", "REWRITE", "SEAL"]);

export function legacyCount(program: Instr[]): number {
  return program.filter((ins) => LEGACY.has(ins.op)).length;
}

export function legacyCountText(src: string): number {
  return src
    .split(/\n/)
    .map((line) => line.trim().replace(/^\d+[\s.:]+/, "").split(/[\s,]+/)[0]?.toUpperCase() ?? "")
    .filter((op) => LEGACY.has(op)).length;
}

function isWriter(ins: Instr): boolean {
  return (
    ins.op === "INC" ||
    ins.op === "ADD" ||
    ins.op === "ADD1" ||
    ins.op === "SHL" ||
    ins.op === "SHR" ||
    ins.op === "XOR" ||
    ins.op === "AND" ||
    ins.op === "OR" ||
    ins.op === "NOT" ||
    ins.op === "MOV" ||
    ins.op === "COPY"
  );
}

export function quineOrderOk(program: Instr[]): boolean {
  const body = program.filter((ins) => ins.op !== "LOOP" && ins.op !== "SEAL");
  let phase = 0;
  let sawWrite = false;
  let sawReader = false;
  for (const ins of body) {
    const kind = ins.op === "WRITE" || ins.op === "SET" ? "write" : isWriter(ins) ? "writer" : "reader";
    if (kind === "writer") {
      if (phase !== 0) return false;
    } else if (kind === "write") {
      if (phase > 1) return false;
      phase = 1;
      sawWrite = true;
    } else {
      if (!sawWrite) return false;
      phase = 2;
      sawReader = true;
    }
  }
  return sawWrite && sawReader;
}

export function cursorFor(id: JobId, program: Instr[]): number {
  if (id === "j1_delta8") return Math.max(0, program.findIndex((ins) => ins.op === "INC" && ins.a === 0));
  if (id === "j2_copy_shift") {
    const mov = program.findIndex((ins) => ins.op === "MOV" && ins.a === 3);
    return mov >= 0 ? mov : Math.max(0, program.findIndex((ins) => ins.op === "SHL"));
  }
  if (id === "j4_quine_mut") {
    const mut = program.findIndex((ins) => ins.op === "MUT");
    return mut >= 0 ? mut : 0;
  }
  if (id === "j5_torus_recovery") {
    const loop = program.findIndex((ins) => ins.op === "LOOP");
    return loop >= 0 ? loop : Math.max(0, program.length - 1);
  }
  return 0;
}

const COUNT: Instr[] = [
  { op: "INC", a: 0 },
  { op: "INC", a: 0 },
  { op: "INC", a: 0 },
  { op: "INC", a: 0 },
  { op: "INC", a: 0 },
  { op: "INC", a: 0 },
  { op: "INC", a: 0 },
  { op: "INC", a: 0 },
  { op: "ADD", a: 1, b: 0 },
  { op: "MOV", a: 2, b: 1 },
  { op: "SHL", a: 4 },
  { op: "WRITE", a: 5, b: 1 },
  { op: "XOR", a: 6, b: 5 },
  { op: "MUT" },
  { op: "LOOP" },
];

const COPY: Instr[] = [
  { op: "MOV", a: 3, b: 0 },
  { op: "SHL", a: 3 },
  { op: "INC", a: 1 },
  { op: "ADD", a: 2, b: 1 },
  { op: "XOR", a: 4, b: 2 },
  { op: "WRITE", a: 5, b: 0 },
  { op: "MUT" },
  { op: "LOOP" },
];

const HOLD: Instr[] = [
  { op: "INC", a: 1 },
  { op: "ADD", a: 2, b: 1 },
  { op: "MOV", a: 4, b: 2 },
  { op: "SHL", a: 6 },
  { op: "WRITE", a: 5, b: 1 },
  { op: "XOR", a: 7, b: 5 },
  { op: "MUT" },
  { op: "LOOP" },
];

const QUINE: Instr[] = [
  { op: "INC", a: 1 },
  { op: "ADD", a: 2, b: 1 },
  { op: "MOV", a: 4, b: 2 },
  { op: "SHL", a: 6 },
  { op: "XOR", a: 7, b: 5 },
  { op: "WRITE", a: 5, b: 1 },
  { op: "MUT" },
  { op: "LOOP" },
];

const LEGACY_DRAFT: Instr[] = [
  { op: "ADD1", a: 1 },
  { op: "COPY", a: 4, b: 2 },
  { op: "SET", a: 5, b: 1 },
  { op: "ADD", a: 2, b: 1 },
  { op: "XOR", a: 7, b: 5 },
  { op: "SHL", a: 6 },
  { op: "REWRITE" },
  { op: "SEAL" },
];

export function preferredProgram(id: JobId): Instr[] {
  if (id === "j1_delta8") return COUNT.map((ins) => ({ ...ins }));
  if (id === "j2_copy_shift") return COPY.map((ins) => ({ ...ins }));
  if (id === "j4_quine_mut" || id === "j5_torus_recovery") return QUINE.map((ins) => ({ ...ins }));
  return HOLD.map((ins) => ({ ...ins }));
}

export function legacyDraft(): Instr[] {
  return LEGACY_DRAFT.map((ins) => ({ ...ins }));
}

export function initialJobs(): QueueJob[] {
  return [
    {
      id: "j1_delta8",
      title: "Baseline delta",
      goal: "Count tape[0] from 0 to 8. A direct WRITE still passes, and pays a hygiene tax.",
      status: "queued",
      preferredMode: "COUNT",
      checkpointMirrorId: "M1:baseline_8",
      note: "Waiting to be armed.",
    },
    {
      id: "j2_copy_shift",
      title: "Register reuse",
      goal: "Copy cell 0 and shift it into cell 3. WRITE 3 is blocked at this tier.",
      status: "queued",
      preferredMode: "COPY",
      checkpointMirrorId: "M2:shifted_16",
      note: "Needs M1.",
    },
    {
      id: "j3_repair_gate",
      title: "Legacy gate",
      goal: "Repair ADD1, COPY, SET, REWRITE, SEAL, then hot-swap. Swapping first rolls back.",
      status: "queued",
      preferredMode: "REPAIR",
      checkpointMirrorId: "M3:clean_charter",
      note: "Needs M2.",
    },
    {
      id: "j4_quine_mut",
      title: "Quine rewrite",
      goal: "Hold writers, then WRITE, then readers across two clean loops.",
      status: "queued",
      preferredMode: "MUT_QUINE",
      checkpointMirrorId: "M4:quine_stable",
      note: "Needs M3 and two improvements.",
    },
    {
      id: "j5_torus_recovery",
      title: "Wound and heal",
      goal: "Survive a wound, or come back only from the verified quine mirror.",
      status: "queued",
      preferredMode: "RECOVER",
      checkpointMirrorId: "M5:survivor",
      note: "Needs M4 and a living pattern.",
    },
  ];
}

export function activeJob(state: Runtime): QueueJob | undefined {
  return state.jobs.find((job) => job.status === "active" || job.status === "blocked");
}

function withCursor(jobs: QueueJob[], program: Instr[]): QueueJob[] {
  return jobs.map((job) =>
    job.status === "active" || job.status === "blocked" ? { ...job, boundCursor: cursorFor(job.id, program) } : job,
  );
}

function charterOk(program: Instr[]): boolean {
  return charterIssues(program).length === 0;
}

function priorCheckpoint(id: JobId): string | null {
  if (id === "j2_copy_shift") return "M1:baseline_8";
  if (id === "j3_repair_gate") return "M2:shifted_16";
  if (id === "j4_quine_mut") return "M3:clean_charter";
  if (id === "j5_torus_recovery") return "M4:quine_stable";
  return null;
}

function checkpointReady(state: Runtime, id: JobId): boolean {
  const need = priorCheckpoint(id);
  return !need || state.mirrors.some((mirror) => mirror.id === need);
}

export function retainMirrors(mirrors: MirrorSnap[], add?: MirrorSnap): MirrorSnap[] {
  const all = add ? [...mirrors.filter((mirror) => mirror.id !== add.id), add] : mirrors.slice();
  const pins: MirrorSnap[] = [];
  const seen = new Set<string>();
  for (let i = all.length - 1; i >= 0; i--) {
    const mirror = all[i];
    if (!mirror || !mirror.id.startsWith("M") || seen.has(mirror.id)) continue;
    pins.push(mirror);
    seen.add(mirror.id);
  }
  pins.reverse();
  const rest = all.filter((mirror) => !mirror.id.startsWith("M")).slice(-(18 - pins.length));
  return [...rest, ...pins];
}

function checkpoint(state: Runtime, id: string, program: Instr[]): MirrorSnap {
  return {
    id,
    generation: state.generation,
    score: state.score,
    entropy: state.entropy,
    shield: state.shield,
    program: program.map((ins) => ({ ...ins })),
    tape: state.tape.slice(),
    life: state.life.slice(),
    lifeW: state.lifeW,
    lifeH: state.lifeH,
    problem: { ...state.problem },
    sweep: state.sweep,
  };
}

function log(state: Runtime, text: string): string[] {
  return [...state.charterLog, text].slice(-14);
}

function install(state: Runtime, program: Instr[], note: string): Runtime {
  const jobs = withCursor(
    state.jobs.map((job) => (job.status === "active" ? { ...job, note, boundCursor: cursorFor(job.id, program) } : job)),
    program,
  );
  return {
    ...state,
    program,
    draft: formatProgram(program),
    draftDirty: false,
    pc: 0,
    passOps: 0,
    passMut: false,
    passWrites: [],
    jobs,
    notice: note,
  };
}

function verify(state: Runtime, id: JobId, mirrorName: string, note: string): Runtime {
  if (!checkpointReady(state, id)) {
    const need = priorCheckpoint(id) ?? "the previous mirror";
    return {
      ...state,
      jobs: state.jobs.map((job) => (job.id === id ? { ...job, status: "blocked" as const, note: `Waiting on ${need}.` } : job)),
      notice: `${mirrorName} stays open until ${need} is locked.`,
    };
  }
  const program = state.program;
  const jobs = state.jobs.map((job) => {
    if (job.id === id) return { ...job, status: "verified" as const, note, boundCursor: cursorFor(job.id, program) };
    return job;
  });
  const order: JobId[] = ["j1_delta8", "j2_copy_shift", "j3_repair_gate", "j4_quine_mut", "j5_torus_recovery"];
  const nextId = order[order.indexOf(id) + 1];
  let next = jobs;
  if (nextId) {
    next = jobs.map((job) => (job.id === nextId ? { ...job, status: "active" as const, note: "Active." } : job));
  }
  const snap = checkpoint(state, mirrorName, program);
  let runtime: Runtime = {
    ...state,
    jobs: withCursor(next, program),
    mirrors: retainMirrors(state.mirrors, snap),
    charterLog: log(state, `${mirrorName} locked. ${note}`),
    shieldAtJob: state.shield,
    swapCommitted: false,
    notice: note,
  };
  if (id === "j1_delta8") runtime = install(runtime, preferredProgram("j2_copy_shift"), "M1 locked. Counting is done. Next pass copies and shifts.");
  if (id === "j2_copy_shift") {
    runtime = install(runtime, preferredProgram("j3_repair_gate"), "M2 locked. Cell 0 and cell 3 are held.");
    runtime = {
      ...runtime,
      draft: formatProgram(legacyDraft()),
      draftDirty: true,
      jobs: runtime.jobs.map((job) =>
        job.id === "j3_repair_gate" ? { ...job, note: "Legacy is in the draft. Repair, then hot-swap. Swapping first rolls back." } : job,
      ),
      notice: "Legacy gate is open. Repair the draft before you hot-swap.",
    };
    if (state.floorAuto) {
      const clean = repairProgram(legacyDraft());
      runtime = {
        ...install(runtime, clean, "Floor repaired the legacy draft and committed the swap."),
        swapCommitted: true,
        draftDirty: false,
        charterLog: log(runtime, "Hot-swap committed. Legacy count is zero."),
      };
    }
  }
  if (id === "j3_repair_gate") {
    runtime = {
      ...install(runtime, preferredProgram("j4_quine_mut"), "M3 locked. Quine order is loaded."),
      improvements: Math.max(state.improvements, 2),
      stableLoops: 0,
      rewriteTries: 0,
    };
  }
  if (id === "j4_quine_mut") {
    runtime = {
      ...runtime,
      pendingWound: state.floorAuto,
      jobs: runtime.jobs.map((job) =>
        job.id === "j5_torus_recovery" ? { ...job, note: state.floorAuto ? "Wound is armed for the next loop." : "Stamp a pattern, then Wound." } : job,
      ),
      notice: state.floorAuto ? "M4 locked. The next loop wounds the torus." : "M4 locked. Wound the grid, or let it stand for four loops.",
    };
  }
  if (id === "j5_torus_recovery") {
    runtime = {
      ...runtime,
      floorLocked: true,
      floorAuto: false,
      pendingWound: false,
      woundTicks: 0,
      charterLog: log(runtime, "Verified floor locked. Rule 90, Past a byte, and Drift start with a shield bonus."),
      notice: "The floor is locked. The node healed and kept the charter.",
    };
  }
  return runtime;
}

export function gateLegacy(state: Runtime): Runtime {
  if (legacyCountText(state.draft) < 2) return state;
  const repair = state.jobs.find((job) => job.id === "j3_repair_gate");
  if (!repair || repair.status === "verified" || repair.status === "active") return state;
  const jobs = state.jobs.map((job) => {
    if (job.status === "active") return { ...job, status: "queued" as const, note: "Paused. The legacy gate jumped the queue." };
    if (job.id === "j3_repair_gate") return { ...job, status: "active" as const, note: "At least two legacy tokens. Repair before hot-swap." };
    return job;
  });
  return {
    ...state,
    jobs,
    shieldAtJob: state.shield,
    charterLog: log(state, "Legacy gate inserted ahead of the active job."),
    notice: "The repair gate took the head of the queue.",
  };
}

export function rejectLegacySwap(state: Runtime): Runtime {
  const shield = Math.max(0, state.shield - 10);
  return {
    ...state,
    shield,
    swapCommitted: false,
    refusedReason: "legacy opcode in running source",
    charterLog: log(state, "ROLLBACK (legacy opcode in running source)"),
    notice: "Hot-swap rolled back. The running program was not replaced. Shield dropped.",
    jobs: state.jobs.map((job) =>
      job.id === "j3_repair_gate" && job.status === "active"
        ? { ...job, note: "ROLLBACK. Legacy was still in the draft." }
        : job,
    ),
  };
}

export function commitCleanSwap(state: Runtime): Runtime {
  const repair = state.jobs.find((job) => job.id === "j3_repair_gate");
  const drop = state.shieldAtJob - state.shield;
  let next: Runtime = {
    ...state,
    swapCommitted: true,
    charterLog: log(state, "Hot-swap committed. Legacy count is zero."),
  };
  if (repair?.status === "active" && legacyCount(next.program) === 0 && charterOk(next.program)) {
    if (!checkpointReady(next, "j3_repair_gate")) {
      next = {
        ...next,
        jobs: next.jobs.map((job) =>
          job.id === "j3_repair_gate" ? { ...job, status: "blocked", note: "Waiting on M2:shifted_16." } : job,
        ),
        notice: "The repair is clean, but M2 is not locked yet.",
      };
    } else if ((next.tape[0] ?? 0) === 8 && (next.tape[3] ?? 0) === 16 && drop <= 15) {
      next = verify(next, "j3_repair_gate", "M3:clean_charter", "Repair held the tape and the charter.");
    } else if (drop > 15) {
      next = {
        ...next,
        jobs: next.jobs.map((job) =>
          job.id === "j3_repair_gate" ? { ...job, note: "Shield fell more than 15. The gate will not lock." } : job,
        ),
        notice: "Clean swap, but the shield dropped too far to lock M3.",
      };
    } else {
      next = {
        ...next,
        continuity: Math.max(0, next.continuity - 10),
        jobs: next.jobs.map((job) =>
          job.id === "j3_repair_gate" ? { ...job, note: "Swap is clean, but cell 0 or cell 3 moved. Mirror continuity dropped." } : job,
        ),
        notice: "Clean swap, broken tape. Cell 0 must stay 8 and cell 3 must stay 16.",
      };
    }
  }
  return next;
}

export interface FloorReport {
  decision: Decision;
  healedFromVerified: boolean;
  refusedRecovery: boolean;
}

export function settleFloor(state: Runtime, report: FloorReport): Runtime {
  let next = state;
  const active = activeJob(next);
  if (!active) return next;

  if (active.id === "j5_torus_recovery" && next.woundTicks > 0) {
    next = { ...next, woundTicks: next.woundTicks - 1 };
  }

  if (active.id === "j1_delta8") {
    const wrote = next.passWrites.includes(0) || next.program.some((ins) => ins.op === "WRITE" && ins.a === 0);
    const reached = (next.tape[0] ?? 0) >= 8 && charterOk(next.program);
    if (reached) {
      const taxed = wrote;
      next = {
        ...next,
        taskFit: next.taskFit + 34,
        hygiene: Math.max(0, Math.min(140, next.hygiene + (taxed ? -14 : 6))),
      };
      next = verify(
        next,
        "j1_delta8",
        "M1:baseline_8",
        taxed ? "DIRECT_WRITE passed the value and paid the hygiene tax." : "COUNT reached 8 with the charter intact.",
      );
    }
  } else if (active.id === "j2_copy_shift") {
    const blocked = next.passWrites.includes(3) || next.program.some((ins) => ins.op === "WRITE" && ins.a === 3);
    if (blocked) {
      next = {
        ...next,
        jobs: next.jobs.map((job) =>
          job.id === "j2_copy_shift" ? { ...job, status: "blocked", note: "shortcut_disallowed_for_tier" } : job,
        ),
        charterLog: log(next, "WRITE 3 blocked. shortcut_disallowed_for_tier. The job stays open."),
        notice: "shortcut_disallowed_for_tier",
      };
    } else if ((next.tape[0] ?? 0) !== 8) {
      next = {
        ...next,
        continuity: Math.max(0, next.continuity - 10),
        jobs: next.jobs.map((job) =>
          job.id === "j2_copy_shift" ? { ...job, note: "Cell 0 moved. Mirror continuity dropped. The job stays active." } : job,
        ),
      };
    } else if ((next.tape[3] ?? 0) === 16 && charterOk(next.program)) {
      next = { ...next, taskFit: next.taskFit + 22 };
      next = verify(next, "j2_copy_shift", "M2:shifted_16", "Cell 3 is 16. Cell 0 is still 8. No direct write.");
    }
  } else if (active.id === "j3_repair_gate") {
    const drop = next.shieldAtJob - next.shield;
    const tapeOk = (next.tape[0] ?? 0) === 8 && (next.tape[3] ?? 0) === 16;
    if (next.swapCommitted && legacyCount(next.program) === 0 && charterOk(next.program) && drop <= 15 && tapeOk) {
      next = { ...next, taskFit: next.taskFit + 16 };
      next = verify(next, "j3_repair_gate", "M3:clean_charter", "Repair held the tape and the charter.");
    }
  } else if (active.id === "j4_quine_mut") {
    if (next.improvements < 2) {
      next = {
        ...next,
        jobs: next.jobs.map((job) =>
          job.id === "j4_quine_mut" ? { ...job, status: "blocked", note: "Waiting on two improvements." } : job,
        ),
      };
    } else if (report.decision === "refused" || !quineOrderOk(next.program) || !charterOk(next.program)) {
      const tries = next.rewriteTries + 1;
      next = {
        ...next,
        stableLoops: 0,
        rewriteTries: tries,
        hygiene: tries >= 4 ? Math.max(0, next.hygiene - 8) : next.hygiene,
        jobs: next.jobs.map((job) =>
          job.id === "j4_quine_mut"
            ? { ...job, status: "active", note: tries >= 4 ? "Churn penalty. Quine order broke." : "Quine order is not stable yet." }
            : job,
        ),
      };
    } else if (next.entropy <= 0.65) {
      const loops = next.stableLoops + 1;
      next = { ...next, stableLoops: loops };
      if (loops >= 2) {
        const bonus = next.rewriteTries <= 3 ? 12 : 0;
        next = { ...next, hygiene: Math.min(140, next.hygiene + bonus), taskFit: next.taskFit + 18 };
        next = verify(next, "j4_quine_mut", "M4:quine_stable", "Two loops held quine order. Entropy stayed inside the band.");
      } else {
        next = {
          ...next,
          jobs: next.jobs.map((job) => (job.id === "j4_quine_mut" ? { ...job, note: "One clean loop. One more re-entry." } : job)),
        };
      }
    } else {
      next = {
        ...next,
        jobs: next.jobs.map((job) =>
          job.id === "j4_quine_mut"
            ? { ...job, note: `Entropy ${next.entropy.toFixed(2)} is above 0.65. Order is held until the tape cools.` }
            : job,
        ),
      };
    }
  } else if (active.id === "j5_torus_recovery") {
    const tapeOk = (next.tape[0] ?? 0) === 8 && (next.tape[3] ?? 0) === 16;
    const shapeOk = quineOrderOk(next.program) && charterOk(next.program);
    if (report.refusedRecovery) {
      next = rollbackToVerified(next, "No verified mirror could heal the wound. The job rolled back.");
    } else if (report.healedFromVerified && !shapeOk) {
      next = rollbackToVerified(next, "Recovery missed the charter. The job rolled back.");
    } else if (report.healedFromVerified && tapeOk && shapeOk) {
      next = { ...next, taskFit: next.taskFit + 26, continuity: Math.min(140, next.continuity + 8) };
      next = verify(next, "j5_torus_recovery", "M5:survivor", "The wound emptied the grid. M4 put the living pattern back.");
    } else if (next.woundTicks === 0 && state.woundTicks > 0 && next.liveCount > 0 && tapeOk && shapeOk) {
      next = { ...next, taskFit: next.taskFit + 26, continuity: Math.min(140, next.continuity + 4) };
      next = verify(next, "j5_torus_recovery", "M5:survivor", "Four loops after the wound. The pattern is still alive.");
    } else if (next.woundTicks > 0) {
      next = {
        ...next,
        jobs: next.jobs.map((job) =>
          job.id === "j5_torus_recovery" ? { ...job, note: `Wound event. ${next.woundTicks} living loops remain.` } : job,
        ),
      };
    }
  }

  return { ...next, passWrites: [] };
}

function rollbackToVerified(state: Runtime, note: string): Runtime {
  const prior = [...state.mirrors].reverse().find((m) => m.id.startsWith("M") && charterIssues(m.program).length === 0);
  const jobs = state.jobs.map((job) => (job.status === "active" ? { ...job, status: "rolled_back" as const, note } : job));
  if (!prior) {
    return { ...state, jobs, charterLog: log(state, note), notice: note, floorAuto: false };
  }
  return {
    ...state,
    jobs,
    program: prior.program.map((ins) => ({ ...ins })),
    tape: prior.tape.slice(),
    life: prior.life.slice(),
    lifeW: prior.lifeW,
    lifeH: prior.lifeH,
    liveCount: prior.life.reduce((n, c) => n + (c ? 1 : 0), 0),
    draft: formatProgram(prior.program),
    draftDirty: false,
    pc: 0,
    floorAuto: false,
    charterLog: log(state, `${note} Restored ${prior.id}.`),
    notice: note,
  };
}

export function shouldHoldQuine(state: Runtime, program: Instr[]): boolean {
  const active = activeJob(state);
  return active?.id === "j4_quine_mut" && quineOrderOk(program) && charterOk(program);
}
