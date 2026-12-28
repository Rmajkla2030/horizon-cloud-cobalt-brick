import { create } from "zustand";
import { glitchAudio } from "./audio";
import {
  countLive,
  decodeSnapshot,
  encodeSnapshot,
  freshRuntime,
  makeOrigin,
  scoreTape,
  stampPattern,
  stepInstruction,
} from "./engine";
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
      shield: Math.min(100, get().shield + 8),
      charterLog: [...get().charterLog, "Returned to the tape and program from the moment the job was set."].slice(-14),
    });
  },
  setDraft: (text) => set({ draft: text, draftDirty: true, draftError: "" }),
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
    set({
      draft: formatProgram(fixed),
      draftDirty: true,
      draftError: "",
      notice: "Legacy names rewritten in the draft.",
    });
  },
  hotSwap: () => {
    const parsed = parseProgram(get().draft);
    if (parsed.errors.length) {
      set({ draftError: parsed.errors[0] ?? "Draft unreadable." });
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
    set({
      program,
      pc: 0,
      passOps: 0,
      passMut: false,
      draftDirty: false,
      draftError: "",
      refusedReason: null,
      score: scoreTape(tape, get().problem, program),
      sweep: get().armSweep,
      origin: makeOrigin(program, tape, life, get().lifeW, get().lifeH, get().problem, get().armSweep),
      charterLog: [...get().charterLog, "Hot-swap admitted. The draft is the job now."].slice(-14),
      notice: "Draft is live.",
    });
  },
  applyPreset: (id) => {
    const preset = PRESETS.find((p) => p.id === id);
    if (!preset) return;
    set({
      draft: formatProgram(preset.program),
      draftDirty: true,
      draftError: "",
      stamp: preset.stamp ?? null,
      armSweep: Boolean(preset.sweep),
      notice: preset.sweep
        ? "Rule 90 is armed. Hot-swap to let it sweep the tape."
        : preset.stamp
          ? "Glider armed. Tap the grid, then hot-swap the draft if you want that program."
          : `${preset.label} is in the draft.`,
    });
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
    set({
      life,
      liveCount,
      marks: life.map((c, i) => (get().life[i] && !c ? 2 : 0)),
      charterLog: [...get().charterLog, "Wound sown. Life grows even when evil sows."].slice(-14),
      notice: cut ? `${cut} cells wounded.` : "Nothing living to wound.",
      cue: { kind: "wound", live: liveCount, births: 0, tapeMean: 0, shield: get().shield },
    });
    if (get().soundOn) glitchAudio.react(get().cue);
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
