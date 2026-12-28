import { create } from "zustand";
import { glitchAudio } from "./audio";
import {
  countLive,
  decodeSnapshot,
  encodeSnapshot,
  freshRuntime,
  gliderLife,
  makeOrigin,
  scoreTape,
  stampPattern,
  stepInstruction,
} from "./engine";
import { commitCleanSwap, cursorFor, gateLegacy, legacyCount, preferredProgram, rejectLegacySwap } from "./jobs";
import { charterIssues, formatProgram, parseProgram, PATTERNS, PRESETS, repairProgram, solve } from "./program";
import type { MirrorSnap, Runtime } from "./types";

const KEPT_KEY = "carrickfergus-node-kept";

export interface KeptRun {
  id: string;
  title: string;
  at: number;
  score: number;
  blob: string;
}

interface Store extends Runtime {
  notice: string;
  kept: KeptRun[];
  link: string;
  recording: boolean;
  armSweep: boolean;
  step: () => void;
  toggleRun: () => void;
  setHz: (hz: number) => void;
  resetOrigin: () => void;
  setDraft: (text: string) => void;
  pullLive: () => void;
  repair: () => void;
  hotSwap: () => void;
  applyPreset: (id: string) => void;
  queueSolution: (cell: number, target: number) => void;
  toggleCell: (x: number, y: number) => void;
  setStamp: (id: string | null) => void;
  placeStamp: (x: number, y: number) => void;
  wound: () => void;
  forkMirror: (id: string) => void;
  startFloor: () => void;
  runFloor: () => void;
  solveActive: () => void;
  toggleSound: () => void;
  share: () => void;
  remember: () => void;
  loadKept: (id: string) => void;
  forgetKept: (id: string) => void;
  loadBlob: (blob: string) => void;
  setRecording: (on: boolean) => void;
}

function applyFork(base: Runtime, snap: MirrorSnap, note: string): Partial<Store> {
  return {
    ...base,
    tape: snap.tape.slice(),
    program: snap.program.map((p) => ({ ...p })),
    draft: formatProgram(snap.program),
    draftDirty: false,
    draftError: "",
    pc: 0,
    life: snap.life.slice(),
    lifeW: snap.lifeW,
    lifeH: snap.lifeH,
    marks: snap.life.map(() => 0),
    liveCount: countLive(snap.life),
    livingMirror: countLive(snap.life) ? snap.life.slice() : base.livingMirror,
    livingW: snap.lifeW,
    livingH: snap.lifeH,
    problem: { ...snap.problem },
    sweep: snap.sweep,
    score: snap.score,
    shield: snap.shield,
    entropy: snap.entropy,
    passMut: false,
    passOps: 0,
    lastMovSrc: null,
    queued: null,
    queueNote: "",
    restored: false,
    refusedReason: null,
    charterLog: [...base.charterLog, note].slice(-14),
    origin: makeOrigin(snap.program, snap.tape, snap.life, snap.lifeW, snap.lifeH, snap.problem, snap.sweep),
    cue: null,
  };
}

function readKept(): KeptRun[] {
  if (typeof localStorage === "undefined") return [];
  try {
    const raw = localStorage.getItem(KEPT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as KeptRun[];
    return Array.isArray(parsed) ? parsed.slice(0, 12) : [];
  } catch {
    return [];
  }
}

function writeKept(kept: KeptRun[]) {
  try {
    localStorage.setItem(KEPT_KEY, JSON.stringify(kept.slice(0, 12)));
  } catch {
    /* private mode */
  }
}

export const useRuntime = create<Store>((set, get) => ({
  ...freshRuntime(),
  notice: "",
  kept: [],
  link: "",
  recording: false,
  armSweep: false,
  step: () => {
    const next = stepInstruction(get());
    set(next);
    if (get().soundOn) glitchAudio.react(next.cue);
  },
  toggleRun: () => set({ running: !get().running }),
  setHz: (hz) => set({ hz }),
  resetOrigin: () => {
    const origin = get().origin;
    const life = origin.life.slice();
    set({
      program: origin.program.map((p) => ({ ...p })),
      tape: origin.tape.slice(),
      life,
      lifeW: origin.lifeW,
      lifeH: origin.lifeH,
      marks: life.map((c) => (c ? 1 : 0)),
      liveCount: countLive(life),
      problem: { ...origin.problem },
      sweep: origin.sweep,
      draft: formatProgram(origin.program),
      draftDirty: false,
      draftError: "",
      pc: 0,
      passMut: false,
      passOps: 0,
      queued: null,
      queueNote: "",
      refusedReason: null,
      shield: Math.min(get().floorLocked ? 120 : 100, get().shield + 8),
      charterLog: [...get().charterLog, "Returned to the tape and program from the moment the job was set."].slice(-14),
    });
  },
  setDraft: (text) => {
    const gated = gateLegacy({ ...get(), draft: text, draftDirty: true, draftError: "" });
    set(gated);
  },
  pullLive: () => {
    const program = get().program;
    set({ draft: formatProgram(program), draftDirty: false, draftError: "" });
  },
  repair: () => {
    const parsed = parseProgram(get().draft);
    if (parsed.errors.length) {
      set({ draftError: parsed.errors[0] ?? "Could not repair." });
      return;
    }
    const fixed = repairProgram(parsed.program);
    const legacyLeft = legacyCount(fixed);
    set({
      draft: formatProgram(fixed),
      draftDirty: true,
      draftError: "",
      notice: legacyLeft === 0 ? "Legacy names rewritten. Hot-swap to commit the repair." : "Some legacy names remain.",
    });
  },
  hotSwap: () => {
    const parsed = parseProgram(get().draft);
    if (parsed.errors.length) {
      set({ draftError: parsed.errors[0] ?? "Draft unreadable." });
      return;
    }
    if (legacyCount(parsed.program) > 0) {
      const rolled = rejectLegacySwap(get());
      set(rolled);
      if (get().soundOn) glitchAudio.react(get().cue ?? { kind: "refuse", live: get().liveCount, births: 0, tapeMean: 0, shield: get().shield, decision: "refused" });
      return;
    }
    const issues = charterIssues(parsed.program);
    if (issues.length) {
      set({
        draftError: "",
        refusedReason: issues.join("; "),
        charterLog: [...get().charterLog, `Hot-swap refused: ${issues.join("; ")}.`].slice(-14),
      });
      if (get().soundOn) {
        glitchAudio.react({ kind: "refuse", live: get().liveCount, births: 0, tapeMean: 0, shield: get().shield, decision: "refused" });
      }
      return;
    }
    const program = parsed.program;
    const tape = get().tape.slice();
    const life = get().life.slice();
    const swapped = commitCleanSwap({
      ...get(),
      program,
      pc: 0,
      passOps: 0,
      passMut: false,
      draft: formatProgram(program),
      draftDirty: false,
      draftError: "",
      refusedReason: null,
      score: scoreTape(tape, get().problem, program),
      sweep: get().armSweep,
      origin: makeOrigin(program, tape, life, get().lifeW, get().lifeH, get().problem, get().armSweep),
    });
    set({
      ...swapped,
      charterLog: [...swapped.charterLog, "Hot-swap admitted."].slice(-14),
    });
  },
  applyPreset: (id) => {
    const preset = PRESETS.find((p) => p.id === id);
    if (!preset) return;
    const bonus = get().floorLocked && (id === "rule90" || id === "byte" || id === "drift") ? 20 : 0;
    const drafted = gateLegacy({
      ...get(),
      draft: formatProgram(preset.program),
      draftDirty: true,
      draftError: "",
      stamp: preset.stamp ?? null,
      shield: Math.min(get().floorLocked ? 120 : 100, get().shield + bonus),
      notice: bonus
        ? `${preset.label} armed with a survivor's shield bonus.`
        : preset.sweep
          ? "Rule 90 is armed. Hot-swap to let it sweep the tape."
          : preset.stamp
            ? "Glider armed. Tap the grid, then hot-swap the draft if you want that program."
            : `${preset.label} is in the draft.`,
    });
    set({ ...drafted, armSweep: Boolean(preset.sweep) });
  },
  queueSolution: (cell, target) => {
    const problem = { cell: Math.max(0, Math.trunc(cell)), target: Math.trunc(target) };
    const queued = solve(get().tape, problem);
    const issues = charterIssues(queued);
    if (issues.length) {
      set({ refusedReason: issues.join("; "), queueNote: "" });
      return;
    }
    set({
      problem,
      queued,
      queueNote: "Queued for the next LOOP. The charter still has to admit it.",
      refusedReason: null,
      charterLog: [...get().charterLog, `Solution queued for cell ${problem.cell} → ${problem.target}.`].slice(-14),
    });
  },
  toggleCell: (x, y) => {
    const { life, lifeW, lifeH } = get();
    if (x < 0 || y < 0 || x >= lifeW || y >= lifeH) return;
    const next = life.slice();
    const i = y * lifeW + x;
    next[i] = next[i] ? 0 : 1;
    const liveCount = countLive(next);
    set({
      life: next,
      liveCount,
      marks: next.map((c, idx) => (idx === i ? (c ? 1 : 2) : 0)),
      livingMirror: liveCount ? next.slice() : get().livingMirror,
      livingW: liveCount ? lifeW : get().livingW,
      livingH: liveCount ? lifeH : get().livingH,
    });
  },
  setStamp: (id) => set({ stamp: get().stamp === id ? null : id }),
  placeStamp: (x, y) => {
    const stamp = get().stamp;
    if (!stamp) {
      get().toggleCell(x, y);
      return;
    }
    const pattern = PATTERNS[stamp];
    if (!pattern) return;
    const life = stampPattern(get().life, get().lifeW, get().lifeH, pattern, x, y);
    const liveCount = countLive(life);
    set({
      life,
      liveCount,
      marks: life.map((c) => (c ? 1 : 0)),
      livingMirror: liveCount ? life.slice() : get().livingMirror,
      livingW: get().lifeW,
      livingH: get().lifeH,
    });
  },
  wound: () => {
    const life = get().life.slice();
    let x = (get().generation * 17 + get().steps + 3) >>> 0;
    let cut = 0;
    for (let i = 0; i < life.length; i++) {
      x = (Math.imul(x, 1103515245) + 12345) >>> 0;
      if (life[i] && x % 100 < 55) {
        life[i] = 0;
        cut++;
      }
    }
    const liveCount = countLive(life);
    const onFloor = get().jobs.some((job) => job.id === "j5_torus_recovery" && (job.status === "active" || job.status === "blocked"));
    set({
      life,
      liveCount,
      marks: life.map((c, i) => (get().life[i] && !c ? 2 : 0)),
      woundTicks: onFloor ? 4 : get().woundTicks,
      pendingWound: false,
      charterLog: [...get().charterLog, "Wound event. Life grows even when evil sows."].slice(-14),
      notice: cut ? `${cut} cells wounded.` : "Nothing living to wound.",
      cue: { kind: "wound", live: liveCount, births: 0, tapeMean: 0, shield: get().shield },
    });
    if (get().soundOn) glitchAudio.react(get().cue);
  },
  startFloor: () => {
    const life = gliderLife(8, 8);
    const tape = Array.from({ length: 32 }, () => 0);
    const base = freshRuntime();
    set({
      ...base,
      life,
      lifeW: 8,
      lifeH: 8,
      marks: life.map((c) => (c ? 1 : 0)),
      liveCount: countLive(life),
      livingMirror: life.slice(),
      livingW: 8,
      livingH: 8,
      tape,
      running: false,
      hz: get().hz,
      soundOn: get().soundOn,
      kept: get().kept,
      link: get().link,
      recording: get().recording,
      armSweep: false,
      jobs: base.jobs.map((job) =>
        job.id === "j1_delta8"
          ? { ...job, status: "active" as const, boundCursor: 0, note: "Pre-contract holds. Count cell 0 to 8." }
          : job,
      ),
      shieldAtJob: 100,
      notice: "Floor armed. Job 1 is active. Solve it, or run the whole floor.",
      charterLog: ["Floor armed. tape[0] is 0, the charter is intact, and the shield is 100."],
    });
  },
  runFloor: () => {
    get().startFloor();
    const program = preferredProgram("j1_delta8");
    set({
      floorAuto: true,
      running: true,
      hz: 8,
      program,
      draft: formatProgram(program),
      draftDirty: false,
      pc: 0,
      jobs: get().jobs.map((job) =>
        job.id === "j1_delta8"
          ? { ...job, status: "active", boundCursor: cursorFor("j1_delta8", program), note: "COUNT is on the clock. Eight increments, then re-entry." }
          : job,
      ),
      notice: "The floor is running. Counting starts now.",
    });
  },
  solveActive: () => {
    const job = get().jobs.find((item) => item.status === "active" || item.status === "blocked");
    if (!job) {
      set({ notice: "Arm the floor first." });
      return;
    }
    if (job.id === "j1_delta8") {
      if ((get().tape[0] ?? 0) !== 0 || get().shield < 80 || charterIssues(get().program).length > 0) {
        get().startFloor();
      }
      const program = preferredProgram("j1_delta8");
      set({
        program,
        draft: formatProgram(program),
        draftDirty: false,
        pc: 0,
        passWrites: [],
        jobs: get().jobs.map((item) =>
          item.id === "j1_delta8"
            ? { ...item, status: "active", boundCursor: cursorFor("j1_delta8", program), note: "COUNT is loaded. Eight increments, then re-entry." }
            : item,
        ),
        notice: "COUNT loaded. The clock will climb cell 0 without a direct write.",
      });
      return;
    }
    if (job.id === "j2_copy_shift") {
      if ((get().tape[0] ?? 0) !== 8) {
        set({ notice: "Job 2 is waiting on cell 0 holding 8." });
        return;
      }
      const program = preferredProgram("j2_copy_shift");
      set({
        program,
        draft: formatProgram(program),
        draftDirty: false,
        pc: 0,
        jobs: get().jobs.map((item) =>
          item.id === "j2_copy_shift"
            ? { ...item, status: "active", boundCursor: cursorFor("j2_copy_shift", program), note: "COPY + SHL loaded. WRITE 3 is disallowed." }
            : item,
        ),
        notice: "Copy and shift loaded.",
      });
      return;
    }
    if (job.id === "j3_repair_gate") {
      const source = legacyCount(parseProgram(get().draft).program) > 0 ? parseProgram(get().draft).program : get().program;
      const clean = repairProgram(source);
      if (charterIssues(clean).length) {
        set({ notice: "Repair did not produce a charter-clean program.", refusedReason: charterIssues(clean).join("; ") });
        return;
      }
      set(commitCleanSwap({ ...get(), program: clean, draft: formatProgram(clean), draftDirty: false, pc: 0, passOps: 0 }));
      return;
    }
    if (job.id === "j4_quine_mut") {
      const program = preferredProgram("j4_quine_mut");
      set({
        program,
        draft: formatProgram(program),
        draftDirty: false,
        pc: 0,
        improvements: Math.max(2, get().improvements),
        stableLoops: 0,
        jobs: get().jobs.map((item) =>
          item.id === "j4_quine_mut"
            ? {
                ...item,
                status: "active",
                boundCursor: cursorFor("j4_quine_mut", program),
                note: "Quine order loaded. Two clean loops lock M4.",
              }
            : item,
        ),
        notice: "Quine order loaded. Writers, then WRITE, then MUT.",
      });
      return;
    }
    const life = countLive(get().life) >= 5 ? get().life : stampPattern(get().life, get().lifeW, get().lifeH, PATTERNS.glider ?? [], 0, 0);
    const program = get().program;
    set({
      life,
      liveCount: countLive(life),
      pendingWound: true,
      woundTicks: 0,
      jobs: get().jobs.map((item) =>
        item.id === "j5_torus_recovery"
          ? { ...item, status: item.status === "blocked" ? "active" : item.status, boundCursor: cursorFor("j5_torus_recovery", program), note: "Wound event is armed for the next loop." }
          : item,
      ),
      notice: "Recovery is armed. The next loop wounds the torus.",
    });
  },
  forkMirror: (id) => {
    const snap = get().mirrors.find((m) => m.id === id);
    if (!snap) return;
    set(applyFork(get(), snap, `Forked generation ${snap.generation} · ${snap.id}.`));
    set({ notice: `Forked mirror ${snap.id}.` });
  },
  toggleSound: () => {
    const on = !get().soundOn;
    if (on) glitchAudio.unlock();
    else glitchAudio.stop();
    set({ soundOn: on, notice: on ? "Listening." : "Sound off." });
  },
  share: () => {
    const blob = encodeSnapshot(get());
    const link = `${location.origin}${location.pathname}#snap=${blob}`;
    set({ link, notice: "Snapshot ready to copy." });
    void navigator.clipboard?.writeText(link).catch(() => undefined);
  },
  remember: () => {
    const blob = encodeSnapshot(get());
    const run: KeptRun = {
      id: `${Date.now().toString(36)}`,
      title: `Gen ${get().generation} · score ${get().score}`,
      at: Date.now(),
      score: get().score,
      blob,
    };
    const kept = [run, ...get().kept].slice(0, 12);
    writeKept(kept);
    set({ kept, notice: "Kept on this browser." });
  },
  loadKept: (id) => {
    const run = get().kept.find((k) => k.id === id);
    if (run) get().loadBlob(run.blob);
  },
  forgetKept: (id) => {
    const kept = get().kept.filter((k) => k.id !== id);
    writeKept(kept);
    set({ kept });
  },
  loadBlob: (blob) => {
    const next = decodeSnapshot(blob);
    if (!next) {
      set({ notice: "That snapshot could not be read." });
      return;
    }
    set({ ...next, kept: get().kept, soundOn: get().soundOn, notice: "Snapshot loaded. Clock is held." });
  },
  setRecording: (recording) => set({ recording }),
}));

export function hydrateKept() {
  useRuntime.setState({ kept: readKept() });
}
