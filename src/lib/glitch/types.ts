export type Op =
  | "INC"
  | "ADD"
  | "MOV"
  | "MUT"
  | "SHL"
  | "WRITE"
  | "XOR"
  | "AND"
  | "OR"
  | "NOT"
  | "SHR"
  | "LOOP"
  | "ADD1"
  | "COPY"
  | "SET"
  | "JUMP"
  | "REWRITE"
  | "SEAL";

export interface Instr {
  op: Op;
  a?: number;
  b?: number;
}

export interface Problem {
  cell: number;
  target: number;
}

export type Decision = "improved" | "held" | "exploring" | "refused" | "admitted";

export interface RewriteExplain {
  decision: Decision;
  scoreBefore: number;
  scoreAfter: number;
  before: string;
  after: string;
  reason: string;
  writes: string;
}

export interface MirrorSnap {
  id: string;
  generation: number;
  score: number;
  entropy: number;
  shield: number;
  program: Instr[];
  tape: number[];
  life: number[];
  lifeW: number;
  lifeH: number;
  problem: Problem;
  sweep: boolean;
}

export interface TraceLine {
  id: number;
  generation: number;
  text: string;
}

export interface AudioCue {
  kind: "tick" | "birth" | "rewrite" | "restore" | "refuse" | "wound";
  live: number;
  births: number;
  tapeMean: number;
  shield: number;
  decision?: Decision;
}

export interface Runtime {
  tape: number[];
  program: Instr[];
  draft: string;
  draftDirty: boolean;
  draftError: string;
  pc: number;
  generation: number;
  steps: number;
  score: number;
  bestScore: number;
  improvements: number;
  entropy: number;
  shield: number;
  running: boolean;
  hz: number;
  life: number[];
  lifeW: number;
  lifeH: number;
  marks: number[];
  liveCount: number;
  livingMirror: number[] | null;
  livingW: number;
  livingH: number;
  problem: Problem;
  queued: Instr[] | null;
  queueNote: string;
  sweep: boolean;
  trace: TraceLine[];
  charterLog: string[];
  mirrors: MirrorSnap[];
  lastRewrite: RewriteExplain | null;
  refusedReason: string | null;
  neuron: { spikes: number; silent: number; potential: number; dt: number };
  retina: { events: number; synapses: number; frozen: number; dw: number };
  restored: boolean;
  grew: boolean;
  origin: {
    program: Instr[];
    tape: number[];
    life: number[];
    lifeW: number;
    lifeH: number;
    problem: Problem;
    sweep: boolean;
  };
  passMut: boolean;
  passOps: number;
  lastMovSrc: number | null;
  soundOn: boolean;
  cue: AudioCue | null;
  traceSeq: number;
  stamp: string | null;
}
