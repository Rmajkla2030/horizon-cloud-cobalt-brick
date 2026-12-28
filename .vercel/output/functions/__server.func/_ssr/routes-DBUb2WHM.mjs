import { r as __toESM } from "../_runtime.mjs";
import { Wt as require_react, y as require_jsx_runtime } from "../_libs/@tanstack/react-router+[...].mjs";
import { t as create } from "../_libs/zustand.mjs";
// node_modules/.nitro/vite/services/ssr/assets/routes-DBUb2WHM.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var REQUIRED = [
	"ADD",
	"INC",
	"MOV",
	"MUT",
	"SHL",
	"WRITE",
	"XOR"
];
var KNOWN = /* @__PURE__ */ new Set([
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
	"SEAL"
]);
var LEGACY = {
	ADD1: "INC",
	COPY: "MOV",
	SET: "WRITE",
	REWRITE: "MUT",
	SEAL: "LOOP"
};
function formatInstr(ins) {
	const bits = [ins.op];
	if (ins.a !== void 0) bits.push(String(ins.a));
	if (ins.b !== void 0) bits.push(String(ins.b));
	return bits.join(" ");
}
function formatProgram(program) {
	return program.map(formatInstr).join("\n");
}
function parseProgram(src) {
	const program = [];
	const errors = [];
	const lines = src.split(/\n/);
	for (const raw of lines) {
		const line = raw.trim();
		if (!line || line.startsWith("#")) continue;
		const parts = line.replace(/^\d+[\s.:]+/, "").split(/[\s,]+/).filter(Boolean);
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
		const ins = { op };
		if (nums.length > 0) ins.a = Math.trunc(nums[0]);
		if (nums.length > 1) ins.b = Math.trunc(nums[1]);
		program.push(ins);
	}
	return {
		program,
		errors
	};
}
function repairProgram(program) {
	return program.map((ins) => {
		const next = LEGACY[ins.op];
		if (!next) return { ...ins };
		if (ins.op === "JUMP") return { op: "MUT" };
		return {
			op: next,
			a: ins.a,
			b: ins.b
		};
	});
}
function charterIssues(program) {
	const issues = [];
	const ops = new Set(program.map((p) => p.op));
	for (const req of REQUIRED) if (!ops.has(req)) issues.push(`missing ${req}`);
	if (program[program.length - 1]?.op !== "LOOP") issues.push("cannot re-enter (no closing LOOP)");
	if (program.length === 0) issues.push("empty program");
	return issues;
}
function jobLine(problem, tape) {
	const cur = tape[Math.min(problem.cell, Math.max(0, tape.length - 1))] ?? 0;
	const gap = problem.target - cur;
	if (gap === 0) return `Cell ${problem.cell} already holds ${problem.target}.`;
	if (gap > 0 && gap <= 12) return `Cell ${problem.cell} is ${cur}. INC cell ${problem.cell}, ${gap} ${gap === 1 ? "time" : "times"}.`;
	if (gap < 0) return `Cell ${problem.cell} is ${cur}. The value has to come down to ${problem.target}.`;
	return `Cell ${problem.cell} is ${cur}. The gap to ${problem.target} is long enough to write in one line.`;
}
function solve(tape, problem) {
	const body = [];
	const donor = tape.findIndex((v, i) => i !== problem.cell && i < tape.length - 1 && v === problem.target);
	if (donor >= 0) body.push({
		op: "MOV",
		a: problem.cell,
		b: donor
	});
	else {
		const cur = tape[problem.cell] ?? 0;
		const gap = problem.target - cur;
		if (gap > 0 && gap <= 12) for (let i = 0; i < gap; i++) body.push({
			op: "INC",
			a: problem.cell
		});
		else body.push({
			op: "WRITE",
			a: problem.cell,
			b: problem.target
		});
	}
	const pad = [
		{
			op: "ADD",
			a: 1,
			b: 1
		},
		{
			op: "SHL",
			a: 2
		},
		{
			op: "XOR",
			a: 3,
			b: 1
		},
		{ op: "MUT" },
		{ op: "LOOP" }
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
var SEED = [
	{
		op: "INC",
		a: 0
	},
	{
		op: "XOR",
		a: 1,
		b: 0
	},
	{
		op: "ADD",
		a: 2,
		b: 1
	},
	{
		op: "SHL",
		a: 3
	},
	{
		op: "MOV",
		a: 4,
		b: 2
	},
	{
		op: "WRITE",
		a: 5,
		b: 42
	},
	{ op: "MUT" },
	{ op: "LOOP" }
];
var PRESETS = [
	{
		id: "seed",
		label: "Seed",
		program: SEED
	},
	{
		id: "alu",
		label: "ALU",
		program: [
			{
				op: "INC",
				a: 0
			},
			{
				op: "ADD",
				a: 1,
				b: 0
			},
			{
				op: "SHL",
				a: 1
			},
			{
				op: "XOR",
				a: 2,
				b: 1
			},
			{
				op: "MOV",
				a: 3,
				b: 1
			},
			{
				op: "WRITE",
				a: 4,
				b: 7
			},
			{ op: "MUT" },
			{ op: "LOOP" }
		]
	},
	{
		id: "mirror",
		label: "Mirror",
		program: [
			{
				op: "MOV",
				a: 31,
				b: 0
			},
			{
				op: "WRITE",
				a: 30,
				b: 0
			},
			{
				op: "INC",
				a: 0
			},
			{
				op: "ADD",
				a: 1,
				b: 0
			},
			{
				op: "SHL",
				a: 2
			},
			{
				op: "XOR",
				a: 3,
				b: 1
			},
			{ op: "MUT" },
			{ op: "LOOP" }
		]
	},
	{
		id: "quine",
		label: "Quine",
		program: [
			{
				op: "WRITE",
				a: 0,
				b: 1
			},
			{
				op: "INC",
				a: 0
			},
			{
				op: "MOV",
				a: 1,
				b: 0
			},
			{
				op: "ADD",
				a: 2,
				b: 1
			},
			{
				op: "SHL",
				a: 3
			},
			{
				op: "XOR",
				a: 4,
				b: 2
			},
			{ op: "MUT" },
			{ op: "LOOP" }
		]
	},
	{
		id: "drift",
		label: "Drift",
		program: [
			{
				op: "XOR",
				a: 0,
				b: 1
			},
			{
				op: "SHL",
				a: 1
			},
			{
				op: "ADD",
				a: 2,
				b: 0
			},
			{
				op: "INC",
				a: 2
			},
			{
				op: "MOV",
				a: 3,
				b: 2
			},
			{
				op: "WRITE",
				a: 4,
				b: 3
			},
			{ op: "MUT" },
			{ op: "MUT" },
			{ op: "LOOP" }
		]
	},
	{
		id: "legacy",
		label: "Legacy",
		program: [
			{
				op: "ADD1",
				a: 0
			},
			{
				op: "COPY",
				a: 1,
				b: 0
			},
			{
				op: "SET",
				a: 2,
				b: 9
			},
			{
				op: "XOR",
				a: 3,
				b: 1
			},
			{
				op: "SHL",
				a: 4
			},
			{ op: "REWRITE" },
			{ op: "SEAL" }
		]
	},
	{
		id: "rule90",
		label: "Rule 90",
		sweep: true,
		program: [
			{
				op: "XOR",
				a: 1,
				b: 0
			},
			{
				op: "XOR",
				a: 2,
				b: 1
			},
			{
				op: "ADD",
				a: 3,
				b: 2
			},
			{
				op: "INC",
				a: 0
			},
			{
				op: "SHL",
				a: 4
			},
			{
				op: "MOV",
				a: 5,
				b: 3
			},
			{
				op: "WRITE",
				a: 6,
				b: 1
			},
			{ op: "MUT" },
			{ op: "LOOP" }
		]
	},
	{
		id: "life",
		label: "Life",
		stamp: "glider",
		program: [
			{
				op: "INC",
				a: 0
			},
			{
				op: "ADD",
				a: 1,
				b: 0
			},
			{
				op: "MOV",
				a: 2,
				b: 1
			},
			{
				op: "SHL",
				a: 2
			},
			{
				op: "XOR",
				a: 3,
				b: 2
			},
			{
				op: "WRITE",
				a: 4,
				b: 3
			},
			{ op: "MUT" },
			{ op: "LOOP" }
		]
	},
	{
		id: "byte",
		label: "Past a byte",
		program: [
			{
				op: "WRITE",
				a: 0,
				b: 255
			},
			{
				op: "INC",
				a: 0
			},
			{
				op: "ADD",
				a: 1,
				b: 0
			},
			{
				op: "MOV",
				a: 2,
				b: 0
			},
			{
				op: "SHL",
				a: 3
			},
			{
				op: "XOR",
				a: 4,
				b: 1
			},
			{ op: "MUT" },
			{ op: "LOOP" }
		]
	},
	{
		id: "newcell",
		label: "New cell",
		program: [
			{
				op: "INC",
				a: 40
			},
			{
				op: "ADD",
				a: 0,
				b: 40
			},
			{
				op: "MOV",
				a: 1,
				b: 0
			},
			{
				op: "SHL",
				a: 2
			},
			{
				op: "WRITE",
				a: 3,
				b: 1
			},
			{
				op: "XOR",
				a: 4,
				b: 1
			},
			{ op: "MUT" },
			{ op: "LOOP" }
		]
	}
];
var PATTERNS = {
	glider: [
		[
			0,
			1,
			0
		],
		[
			0,
			0,
			1
		],
		[
			1,
			1,
			1
		]
	],
	blinker: [[
		1,
		1,
		1
	]],
	toad: [[
		0,
		1,
		1,
		1
	], [
		1,
		1,
		1,
		0
	]],
	beacon: [
		[
			1,
			1,
			0,
			0
		],
		[
			1,
			1,
			0,
			0
		],
		[
			0,
			0,
			1,
			1
		],
		[
			0,
			0,
			1,
			1
		]
	],
	block: [[1, 1], [1, 1]],
	hive: [
		[
			0,
			1,
			1,
			0
		],
		[
			1,
			0,
			0,
			1
		],
		[
			0,
			1,
			1,
			0
		]
	]
};
function clamp(n) {
	if (!Number.isFinite(n)) return 0;
	return Math.max(-1e6, Math.min(1e6, Math.trunc(n)));
}
function entropyOf(values) {
	if (values.length === 0) return 0;
	const counts = /* @__PURE__ */ new Map();
	for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1);
	let h = 0;
	for (const c of counts.values()) {
		const p = c / values.length;
		h -= p * Math.log2(p);
	}
	const max = Math.log2(Math.max(2, counts.size));
	return max === 0 ? 0 : Math.min(1, h / max);
}
function scoreTape(tape, problem, program) {
	const idx = Math.min(Math.max(0, problem.cell), Math.max(0, tape.length - 1));
	const dist = Math.abs((tape[idx] ?? 0) - problem.target);
	const closeness = Math.max(0, 24 - Math.min(24, dist));
	const ent = entropyOf(tape.slice(0, -1));
	const ops = new Set(program.map((p) => p.op));
	const coverage = [
		"ADD",
		"INC",
		"MOV",
		"MUT",
		"SHL",
		"WRITE",
		"XOR"
	].filter((op) => ops.has(op)).length;
	return Math.round(closeness + ent * 8 + coverage);
}
function hash32(program, tape) {
	let h = 0x811c9dc5;
	const s = formatProgram(program) + "|" + tape.slice(0, -1).join(",");
	for (let i = 0; i < s.length; i++) {
		h ^= s.charCodeAt(i);
		h = Math.imul(h, 16777619);
	}
	return h >>> 0;
}
function mirrorId(program, tape) {
	return hash32(program, tape).toString(16).padStart(8, "0").slice(0, 8);
}
function pushTrace(state, text) {
	const line = {
		id: state.traceSeq + 1,
		generation: state.generation,
		text
	};
	return [...state.trace, line].slice(-48);
}
function touch(tape, index) {
	const i = Math.max(0, Math.trunc(index ?? 0));
	if (i < tape.length) return {
		tape,
		i
	};
	const next = tape.slice();
	while (next.length <= i) next.push(0);
	return {
		tape: next,
		i
	};
}
function read(tape, index) {
	const i = Math.trunc(index ?? 0);
	if (i < 0 || i >= tape.length) return 0;
	return tape[i] ?? 0;
}
function gliderLife(w = 8, h = 8) {
	const life = Array.from({ length: w * h }, () => 0);
	for (const [y, x] of [
		[0, 1],
		[1, 2],
		[2, 0],
		[2, 1],
		[2, 2]
	]) if (y < h && x < w) life[y * w + x] = 1;
	return life;
}
function countLive(life) {
	let n = 0;
	for (const c of life) if (c) n++;
	return n;
}
function stampPattern(life, w, h, pattern, ox, oy) {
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
function neighbors(life, w, h, x, y) {
	let n = 0;
	for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
		if (!dx && !dy) continue;
		const nx = (x + dx + w) % w;
		const ny = (y + dy + h) % h;
		n += life[ny * w + nx] ? 1 : 0;
	}
	return n;
}
function stepGrid(life, w, h) {
	const next = Array.from({ length: w * h }, () => 0);
	let births = 0;
	let deaths = 0;
	for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
		const i = y * w + x;
		const alive = life[i] ? 1 : 0;
		const n = neighbors(life, w, h, x, y);
		const stay = alive && (n === 2 || n === 3);
		const born = !alive && n === 3;
		if (stay || born) next[i] = 1;
		if (born) births++;
		if (alive && !stay) deaths++;
	}
	return {
		life: next,
		births,
		deaths
	};
}
function onEdge(life, w, h) {
	for (let x = 0; x < w; x++) if (life[x] || life[(h - 1) * w + x]) return true;
	for (let y = 0; y < h; y++) if (life[y * w] || life[y * w + (w - 1)]) return true;
	return false;
}
function expand(life, w, h) {
	if (w >= 32 || h >= 32) return null;
	if (!onEdge(life, w, h)) return null;
	const nw = Math.min(32, w + 2);
	const nh = Math.min(32, h + 2);
	const ox = Math.floor((nw - w) / 2);
	const oy = Math.floor((nh - h) / 2);
	const next = Array.from({ length: nw * nh }, () => 0);
	for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) next[(y + oy) * nw + (x + ox)] = life[y * w + x] ?? 0;
	return {
		life: next,
		w: nw,
		h: nh
	};
}
function rule90(tape) {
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
function isWriter(ins) {
	return ins.op === "INC" || ins.op === "ADD" || ins.op === "SHL" || ins.op === "SHR" || ins.op === "XOR" || ins.op === "AND" || ins.op === "OR" || ins.op === "NOT" || ins.op === "MOV";
}
function propose(program, generation, improvements, passMut) {
	const loops = program.filter((p) => p.op === "LOOP");
	let body = program.filter((p) => p.op !== "LOOP").map((p) => ({ ...p }));
	if (body.length >= 2 && improvements >= 2) {
		const writes = body.filter((p) => p.op === "WRITE");
		const writers = body.filter((p) => p.op !== "WRITE" && isWriter(p));
		const rest = body.filter((p) => p.op !== "WRITE" && !isWriter(p));
		body = [
			...writers,
			...writes,
			...rest
		];
	} else if (body.length >= 2) {
		const shift = generation % (body.length - 1) + 1;
		body = [...body.slice(shift), ...body.slice(0, shift)];
	}
	if (passMut && body.length > 2) {
		const i = generation % body.length;
		const j = (i + 1 + generation % 3) % body.length;
		const tmp = body[i];
		body[i] = body[j];
		body[j] = tmp;
	}
	const seal = loops.length ? loops.map((p) => ({ ...p })) : [{ op: "LOOP" }];
	return [...body, ...seal];
}
function applyWriteBack(program, tape, movSrc) {
	const notes = [];
	return {
		program: program.map((ins) => {
			if (ins.op !== "WRITE" || ins.a === void 0) return { ...ins };
			const from = movSrc !== null ? movSrc : ins.a;
			const src = Math.max(0, Math.min(from, tape.length - 1));
			const value = tape[src] ?? 0;
			if (value !== ins.b) notes.push(`WRITE ${ins.a} ${ins.b ?? 0} → ${value} from cell ${src}`);
			return {
				...ins,
				b: value
			};
		}),
		note: notes.join("; ")
	};
}
function endPass(state, tape, program) {
	let nextTape = state.sweep ? rule90(tape) : tape.slice();
	const written = applyWriteBack(propose(program, state.generation, state.improvements, state.passMut), nextTape, state.lastMovSrc);
	const kept = applyWriteBack(program, nextTape, state.lastMovSrc);
	const issues = charterIssues(written.program);
	const scoreBefore = state.score;
	const scoreProposed = scoreTape(nextTape, state.problem, written.program);
	const scoreKept = scoreTape(nextTape, state.problem, kept.program);
	let decision = "held";
	let adopted = kept.program;
	let scoreAfter = scoreKept;
	let reason = "Order held. WRITE literals still took what the pass stored.";
	let shield = state.shield;
	let improvements = state.improvements;
	let best = state.bestScore;
	let refused = null;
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
		shield = Math.min(100, shield + 4);
	} else if (scoreProposed === scoreBefore) {
		decision = "held";
		adopted = kept.program;
		scoreAfter = scoreKept;
		reason = "Score held, so the rearrangement was not kept.";
		shield = Math.min(100, shield + 1);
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
	const id = mirrorId(adopted, nextTape);
	if (nextTape.length === 0) nextTape = [0];
	nextTape[nextTape.length - 1] = hash32(adopted, nextTape) & 255;
	let life = state.life;
	let lifeW = state.lifeW;
	let lifeH = state.lifeH;
	let marks = state.marks;
	let livingMirror = state.livingMirror;
	let livingW = state.livingW;
	let livingH = state.livingH;
	let restored = false;
	let grew = false;
	let births = 0;
	let deaths = 0;
	const logs = [...state.charterLog];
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
		if (livingMirror && livingMirror.length === livingW * livingH && countLive(livingMirror) > 0) {
			life = livingMirror.slice();
			lifeW = livingW;
			lifeH = livingH;
		} else {
			lifeW = 8;
			lifeH = 8;
			life = gliderLife(8, 8);
		}
		marks = life.map(() => 1);
		restored = true;
		births = countLive(life);
		deaths = 0;
		logs.push("No life left behind. The dead pattern was restored from the last living mirror.");
		shield = Math.max(0, shield - 12);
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
		marks = life.map((c) => c ? 1 : 0);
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
	const explain = {
		decision,
		scoreBefore,
		scoreAfter,
		before: formatProgram(program.filter((p) => p.op !== "LOOP")),
		after: formatProgram(adopted.filter((p) => p.op !== "LOOP")),
		reason,
		writes: written.note || kept.note
	};
	let trace = pushTrace({
		...state,
		traceSeq: state.traceSeq
	}, `g${state.generation} Rewrite · score ${scoreBefore} → ${scoreAfter} · ${decision}. ${reason}`);
	let seq = state.traceSeq + 1;
	if (explain.writes) {
		trace = [...trace, {
			id: seq + 1,
			generation: state.generation,
			text: `g${state.generation} Source · ${explain.writes}`
		}].slice(-48);
		seq += 1;
	}
	trace = [...trace, {
		id: seq + 1,
		generation: state.generation,
		text: `g${state.generation} Re-enter · mirror ${id} folded into the last cell`
	}].slice(-48);
	seq += 1;
	if (decision === "refused") logs.push(reason);
	else if (decision === "improved") logs.push(`Score rose ${scoreBefore} → ${scoreAfter}. The shift was kept.`);
	else if (decision === "exploring") logs.push(`Score fell ${scoreBefore} → ${scoreAfter}. Exploring under the shield.`);
	else logs.push(`Score ${scoreAfter}. Order held. The job is still re-enterable.`);
	const mirror = {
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
		sweep: state.sweep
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
			trace = [...trace, {
				id: seq + 1,
				generation: state.generation,
				text: `g${state.generation} Queue refused · ${qIssues.join("; ")}`
			}].slice(-48);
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
				sweep: state.sweep
			};
			logs.push("Queued solution admitted. This is the job from here.");
			trace = [...trace, {
				id: seq + 1,
				generation: state.generation,
				text: `g${state.generation} Queue admitted`
			}].slice(-48);
			seq += 1;
			decision = "admitted";
		}
		queued = null;
		queueNote = "";
	}
	const cueKind = restored ? "restore" : decision === "refused" ? "refuse" : births > 0 ? "birth" : "rewrite";
	return {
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
		mirrors: [...state.mirrors, mirror].slice(-18),
		lastRewrite: explain,
		refusedReason: refused,
		neuron: {
			spikes: state.neuron.spikes + births,
			silent,
			potential: Math.min(100, liveCount * 6),
			dt: births + deaths
		},
		retina: {
			events: state.retina.events + births + deaths,
			synapses: liveCount * 3,
			frozen: stable ? state.retina.frozen + 1 : 0,
			dw: Number((ent * 10).toFixed(2))
		},
		restored,
		grew,
		origin,
		passMut: false,
		passOps: 0,
		lastMovSrc: null,
		cue: {
			kind: cueKind,
			live: liveCount,
			births,
			tapeMean: meanAbs(nextTape),
			shield,
			decision
		},
		traceSeq: seq
	};
}
function meanAbs(tape) {
	const body = tape.slice(0, -1);
	if (!body.length) return 0;
	let s = 0;
	for (const v of body) s += Math.abs(v);
	return s / body.length;
}
function stepInstruction(state) {
	let program = state.program.map((p) => ({ ...p }));
	let tape = state.tape.slice();
	if (program.length === 0 || program[program.length - 1]?.op !== "LOOP") program = [...program, { op: "LOOP" }];
	let pc = state.pc;
	if (pc < 0 || pc >= program.length) pc = 0;
	if (state.passOps > 64) pc = program.length - 1;
	const current = program[pc];
	if (!current) return {
		...state,
		pc: 0,
		cue: tickCue(state)
	};
	if (current.op !== "LOOP" && current.op !== "JUMP") {
		const mapped = {
			ADD1: "INC",
			COPY: "MOV",
			SET: "WRITE",
			REWRITE: "MUT",
			SEAL: "LOOP"
		}[current.op];
		if (mapped) program[pc] = {
			...current,
			op: mapped
		};
	}
	const ins = program[pc];
	let passMut = state.passMut;
	let lastMovSrc = state.lastMovSrc;
	let skip = 0;
	if (ins.op === "LOOP" || ins.op === "SEAL") {
		const sealed = program.map((p) => p.op === "SEAL" ? {
			...p,
			op: "LOOP"
		} : p);
		return endPass({
			...state,
			passMut,
			lastMovSrc,
			program: sealed
		}, tape, sealed);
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
			cue: tickCue(state)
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
			const mixed = ins.op === "AND" ? (av | 0) & (bv | 0) : ins.op === "OR" ? av | 0 | (bv | 0) : (av | 0) ^ (bv | 0);
			tape[t.i] = clamp(mixed);
			break;
		}
		case "NOT": {
			const t = touch(tape, ins.a);
			tape = t.tape;
			tape[t.i] = clamp(~(tape[t.i] ?? 0) & 65535);
			break;
		}
		case "WRITE":
		case "SET": {
			const t = touch(tape, ins.a);
			tape = t.tape;
			tape[t.i] = clamp(ins.b ?? 0);
			break;
		}
		case "MUT":
		case "REWRITE": {
			passMut = true;
			const nxt = program[pc + 1];
			if ((read(tape, 0) & 1) === 1 && nxt && nxt.op !== "LOOP" && nxt.op !== "SEAL") skip = 1;
			break;
		}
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
		lastMovSrc,
		entropy: ent,
		restored: false,
		grew: false,
		cue: tickCue({
			...state,
			tape,
			liveCount: state.liveCount,
			shield: state.shield
		})
	};
}
function tickCue(state) {
	return {
		kind: "tick",
		live: state.liveCount,
		births: 0,
		tapeMean: meanAbs(state.tape),
		shield: state.shield
	};
}
function makeOrigin(program, tape, life, lifeW, lifeH, problem, sweep) {
	return {
		program: program.map((p) => ({ ...p })),
		tape: tape.slice(),
		life: life.slice(),
		lifeW,
		lifeH,
		problem: { ...problem },
		sweep
	};
}
function freshRuntime() {
	const lifeW = 8;
	const lifeH = 8;
	const life = gliderLife(lifeW, lifeH);
	const tape = Array.from({ length: 32 }, () => 0);
	const program = SEED.map((p) => ({ ...p }));
	const problem = {
		cell: 0,
		target: 8
	};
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
		marks: life.map((c) => c ? 1 : 0),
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
		neuron: {
			spikes: 0,
			silent: 0,
			potential: countLive(life) * 6,
			dt: 0
		},
		retina: {
			events: 0,
			synapses: countLive(life) * 3,
			frozen: 0,
			dw: 0
		},
		restored: false,
		grew: false,
		origin,
		passMut: false,
		passOps: 0,
		lastMovSrc: null,
		soundOn: false,
		cue: null,
		traceSeq: 0,
		stamp: null
	};
}
function formatExplain(r) {
	if (!r) return "Waiting for a rewrite or re-entry.";
	const order = r.before === r.after ? "Instruction order did not change." : `Order: ${r.before.replaceAll("\n", ", ")} → ${r.after.replaceAll("\n", ", ")}.`;
	const writes = r.writes ? ` Literals: ${r.writes}.` : "";
	return `${r.reason} Score ${r.scoreBefore} → ${r.scoreAfter}. ${order}${writes}`;
}
function snapshotPayload(state) {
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
		sh: state.shield
	};
}
function encodeSnapshot(state) {
	const json = JSON.stringify(snapshotPayload(state));
	return btoa(json).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
function decodeSnapshot(raw) {
	try {
		const pad = raw.replace(/-/g, "+").replace(/_/g, "/");
		const padded = pad + "=".repeat((4 - pad.length % 4) % 4);
		const json = atob(padded);
		const data = JSON.parse(json);
		if (!Array.isArray(data.t) || !Array.isArray(data.p) || !data.l) return null;
		const base = freshRuntime();
		const life = data.l.split("").map((ch) => ch === "1" ? 1 : 0);
		const w = Math.max(4, Math.min(32, data.w || 8));
		const h = Math.max(4, Math.min(32, data.h || 8));
		if (life.length !== w * h) return null;
		const program = data.p.map((ins) => ({
			op: ins.op,
			a: ins.a,
			b: ins.b
		}));
		const problem = {
			cell: data.c | 0,
			target: data.g | 0
		};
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
			charterLog: ["Forked from a shared snapshot. The charter still applies."]
		};
	} catch {
		return null;
	}
}
var GlitchAudio = class {
	ctx = null;
	master = null;
	drone = null;
	droneGain = null;
	tension = null;
	tensionGain = null;
	filter = null;
	get alive() {
		return this.ctx !== null;
	}
	unlock() {
		if (this.ctx) {
			this.ctx.resume();
			return;
		}
		const ctx = new AudioContext();
		const master = ctx.createGain();
		master.gain.value = .18;
		const filter = ctx.createBiquadFilter();
		filter.type = "lowpass";
		filter.frequency.value = 640;
		filter.Q.value = .7;
		const droneGain = ctx.createGain();
		droneGain.gain.value = .08;
		const drone = ctx.createOscillator();
		drone.type = "sine";
		drone.frequency.value = 98;
		const tensionGain = ctx.createGain();
		tensionGain.gain.value = 0;
		const tension = ctx.createOscillator();
		tension.type = "triangle";
		tension.frequency.value = 104;
		drone.connect(droneGain);
		tension.connect(tensionGain);
		droneGain.connect(filter);
		tensionGain.connect(filter);
		filter.connect(master);
		master.connect(ctx.destination);
		drone.start();
		tension.start();
		this.ctx = ctx;
		this.master = master;
		this.drone = drone;
		this.droneGain = droneGain;
		this.tension = tension;
		this.tensionGain = tensionGain;
		this.filter = filter;
		ctx.resume();
	}
	stop() {
		if (!this.ctx) return;
		const ctx = this.ctx;
		this.ctx = null;
		this.master = null;
		this.drone = null;
		this.droneGain = null;
		this.tension = null;
		this.tensionGain = null;
		this.filter = null;
		ctx.close();
	}
	react(cue) {
		if (!cue || !this.ctx || !this.drone || !this.filter || !this.tension || !this.tensionGain || !this.master) return;
		if (document.hidden) return;
		const now = this.ctx.currentTime;
		const freq = 86 + Math.min(220, cue.tapeMean * 3) + Math.min(40, cue.live * 1.4);
		this.drone.frequency.setTargetAtTime(freq, now, .08);
		this.filter.frequency.setTargetAtTime(380 + cue.live * 46, now, .1);
		const tense = cue.shield < 42 ? .05 : 0;
		this.tension.frequency.setTargetAtTime(freq + (cue.shield < 42 ? 7 : .4), now, .08);
		this.tensionGain.gain.setTargetAtTime(tense, now, .1);
		if (cue.kind === "birth" && cue.births > 0) this.ping(520 + cue.births * 18, .07, "sine", .09);
		if (cue.kind === "rewrite") {
			if (cue.decision === "improved" || cue.decision === "admitted") {
				this.ping(440, .12, "sine", .08);
				this.ping(660, .16, "triangle", .05);
			} else if (cue.decision === "exploring") this.ping(190, .09, "sawtooth", .04);
		}
		if (cue.kind === "restore") {
			this.ping(220, .22, "sine", .1);
			this.ping(330, .28, "sine", .06);
		}
		if (cue.kind === "refuse") this.ping(140, .14, "square", .04);
		if (cue.kind === "wound") this.ping(90, .1, "sawtooth", .05);
	}
	ping(freq, dur, type, gain) {
		if (!this.ctx || !this.master) return;
		const osc = this.ctx.createOscillator();
		const g = this.ctx.createGain();
		osc.type = type;
		osc.frequency.value = freq;
		const now = this.ctx.currentTime;
		g.gain.setValueAtTime(gain, now);
		g.gain.exponentialRampToValueAtTime(1e-4, now + dur);
		osc.connect(g);
		g.connect(this.master);
		osc.start(now);
		osc.stop(now + dur + .02);
	}
};
var glitchAudio = new GlitchAudio();
var KEPT_KEY = "carrickfergus-node-kept";
function applyFork(base, snap, note) {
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
		cue: null
	};
}
function readKept() {
	if (typeof localStorage === "undefined") return [];
	try {
		const raw = localStorage.getItem(KEPT_KEY);
		if (!raw) return [];
		const parsed = JSON.parse(raw);
		return Array.isArray(parsed) ? parsed.slice(0, 12) : [];
	} catch {
		return [];
	}
}
function writeKept(kept) {
	try {
		localStorage.setItem(KEPT_KEY, JSON.stringify(kept.slice(0, 12)));
	} catch {}
}
var useRuntime = create((set, get) => ({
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
			marks: life.map((c) => c ? 1 : 0),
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
			charterLog: [...get().charterLog, "Returned to the tape and program from the moment the job was set."].slice(-14)
		});
	},
	setDraft: (text) => set({
		draft: text,
		draftDirty: true,
		draftError: ""
	}),
	pullLive: () => {
		set({
			draft: formatProgram(get().program),
			draftDirty: false,
			draftError: ""
		});
	},
	repair: () => {
		const parsed = parseProgram(get().draft);
		if (parsed.errors.length) {
			set({ draftError: parsed.errors[0] ?? "Could not repair." });
			return;
		}
		set({
			draft: formatProgram(repairProgram(parsed.program)),
			draftDirty: true,
			draftError: "",
			notice: "Legacy names rewritten in the draft."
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
				charterLog: [...get().charterLog, `Hot-swap refused: ${issues.join("; ")}.`].slice(-14)
			});
			if (get().soundOn) glitchAudio.react({
				kind: "refuse",
				live: get().liveCount,
				births: 0,
				tapeMean: 0,
				shield: get().shield,
				decision: "refused"
			});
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
			notice: "Draft is live."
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
			notice: preset.sweep ? "Rule 90 is armed. Hot-swap to let it sweep the tape." : preset.stamp ? "Glider armed. Tap the grid, then hot-swap the draft if you want that program." : `${preset.label} is in the draft.`
		});
	},
	queueSolution: (cell, target) => {
		const problem = {
			cell: Math.max(0, Math.trunc(cell)),
			target: Math.trunc(target)
		};
		const queued = solve(get().tape, problem);
		const issues = charterIssues(queued);
		if (issues.length) {
			set({
				refusedReason: issues.join("; "),
				queueNote: ""
			});
			return;
		}
		set({
			problem,
			queued,
			queueNote: "Queued for the next LOOP. The charter still has to admit it.",
			refusedReason: null,
			charterLog: [...get().charterLog, `Solution queued for cell ${problem.cell} → ${problem.target}.`].slice(-14)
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
			marks: next.map((c, idx) => idx === i ? c ? 1 : 2 : 0),
			livingMirror: liveCount ? next.slice() : get().livingMirror,
			livingW: liveCount ? lifeW : get().livingW,
			livingH: liveCount ? lifeH : get().livingH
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
			marks: life.map((c) => c ? 1 : 0),
			livingMirror: liveCount ? life.slice() : get().livingMirror,
			livingW: get().lifeW,
			livingH: get().lifeH
		});
	},
	wound: () => {
		const life = get().life.slice();
		let x = get().generation * 17 + get().steps + 3 >>> 0;
		let cut = 0;
		for (let i = 0; i < life.length; i++) {
			x = Math.imul(x, 0x41c64e6d) + 12345 >>> 0;
			if (life[i] && x % 100 < 55) {
				life[i] = 0;
				cut++;
			}
		}
		const liveCount = countLive(life);
		set({
			life,
			liveCount,
			marks: life.map((c, i) => get().life[i] && !c ? 2 : 0),
			charterLog: [...get().charterLog, "Wound sown. Life grows even when evil sows."].slice(-14),
			notice: cut ? `${cut} cells wounded.` : "Nothing living to wound.",
			cue: {
				kind: "wound",
				live: liveCount,
				births: 0,
				tapeMean: 0,
				shield: get().shield
			}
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
		set({
			soundOn: on,
			notice: on ? "Listening." : "Sound off."
		});
	},
	share: () => {
		const blob = encodeSnapshot(get());
		const link = `${location.origin}${location.pathname}#snap=${blob}`;
		set({
			link,
			notice: "Snapshot ready to copy."
		});
		navigator.clipboard?.writeText(link).catch(() => void 0);
	},
	remember: () => {
		const blob = encodeSnapshot(get());
		const kept = [{
			id: `${Date.now().toString(36)}`,
			title: `Gen ${get().generation} · score ${get().score}`,
			at: Date.now(),
			score: get().score,
			blob
		}, ...get().kept].slice(0, 12);
		writeKept(kept);
		set({
			kept,
			notice: "Kept on this browser."
		});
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
		set({
			...next,
			kept: get().kept,
			soundOn: get().soundOn,
			notice: "Snapshot loaded. Clock is held."
		});
	},
	setRecording: (recording) => set({ recording })
}));
function hydrateKept() {
	useRuntime.setState({ kept: readKept() });
}
function paint(canvas, life, marks, w, h, breathe) {
	const ctx = canvas.getContext("2d");
	if (!ctx) return;
	const dpr = Math.min(2, window.devicePixelRatio || 1);
	const rect = canvas.getBoundingClientRect();
	const pw = Math.max(1, Math.floor(rect.width * dpr));
	const ph = Math.max(1, Math.floor(rect.height * dpr));
	if (canvas.width !== pw || canvas.height !== ph) {
		canvas.width = pw;
		canvas.height = ph;
	}
	const styles = getComputedStyle(document.documentElement);
	const bg = styles.getPropertyValue("--color-surface").trim() || "#18211c";
	const line = styles.getPropertyValue("--color-line").trim() || "#314037";
	const live = styles.getPropertyValue("--color-life").trim() || "#b6e38a";
	const copper = styles.getPropertyValue("--color-copper").trim() || "#e0b07a";
	const ink = styles.getPropertyValue("--color-ink").trim() || "#101614";
	ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
	const width = rect.width;
	const height = rect.height;
	ctx.fillStyle = bg;
	ctx.fillRect(0, 0, width, height);
	const gap = w > 16 ? 1 : 2;
	const cw = width / w;
	const ch = height / h;
	const pulse = breathe ? .55 + .45 * Math.sin(performance.now() / 420) : 1;
	for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
		const i = y * w + x;
		const alive = life[i] === 1;
		const mark = marks[i] ?? 0;
		const x0 = x * cw + gap / 2;
		const y0 = y * ch + gap / 2;
		const rw = Math.max(1, cw - gap);
		const rh = Math.max(1, ch - gap);
		ctx.beginPath();
		ctx.roundRect(x0, y0, rw, rh, Math.min(4, rw / 3));
		if (alive) {
			ctx.fillStyle = mark === 1 ? live : live;
			ctx.shadowColor = live;
			ctx.shadowBlur = breathe ? 6 + 10 * pulse : 0;
			ctx.globalAlpha = mark === 1 ? 1 : .78 + .22 * pulse;
			ctx.fill();
			ctx.shadowBlur = 0;
			ctx.globalAlpha = 1;
		} else if (mark === 2) {
			ctx.fillStyle = copper;
			ctx.globalAlpha = .35;
			ctx.fill();
			ctx.globalAlpha = 1;
		} else {
			ctx.fillStyle = ink;
			ctx.fill();
			ctx.strokeStyle = line;
			ctx.lineWidth = 1;
			ctx.stroke();
		}
	}
}
function LifeField() {
	const canvasRef = (0, import_react.useRef)(null);
	const lifeW = useRuntime((s) => s.lifeW);
	const lifeH = useRuntime((s) => s.lifeH);
	const liveCount = useRuntime((s) => s.liveCount);
	const grew = useRuntime((s) => s.grew);
	const stamp = useRuntime((s) => s.stamp);
	const placeStamp = useRuntime((s) => s.placeStamp);
	const setStamp = useRuntime((s) => s.setStamp);
	const wound = useRuntime((s) => s.wound);
	const recording = useRuntime((s) => s.recording);
	const setRecording = useRuntime((s) => s.setRecording);
	(0, import_react.useEffect)(() => {
		const canvas = canvasRef.current;
		if (!canvas) return;
		const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
		let frame = 0;
		const draw = () => {
			const s = useRuntime.getState();
			paint(canvas, s.life, s.marks, s.lifeW, s.lifeH, !reduced);
			frame = requestAnimationFrame(draw);
		};
		frame = requestAnimationFrame(draw);
		return () => cancelAnimationFrame(frame);
	}, []);
	function cellFromEvent(e) {
		const canvas = canvasRef.current;
		if (!canvas) return;
		const rect = canvas.getBoundingClientRect();
		const x = Math.floor((e.clientX - rect.left) / rect.width * lifeW);
		const y = Math.floor((e.clientY - rect.top) / rect.height * lifeH);
		placeStamp(Math.max(0, Math.min(lifeW - 1, x)), Math.max(0, Math.min(lifeH - 1, y)));
	}
	function record() {
		const canvas = canvasRef.current;
		if (!canvas || typeof MediaRecorder === "undefined" || !canvas.captureStream) {
			useRuntime.setState({ notice: "This browser cannot record the grid." });
			return;
		}
		const mime = [
			"video/webm;codecs=vp9",
			"video/webm;codecs=vp8",
			"video/webm"
		].find((t) => MediaRecorder.isTypeSupported(t));
		if (!mime) {
			useRuntime.setState({ notice: "This browser cannot record the grid." });
			return;
		}
		const stream = canvas.captureStream(12);
		const rec = new MediaRecorder(stream, { mimeType: mime });
		const chunks = [];
		rec.ondataavailable = (ev) => {
			if (ev.data.size) chunks.push(ev.data);
		};
		rec.onstop = () => {
			const url = URL.createObjectURL(new Blob(chunks, { type: mime }));
			const a = document.createElement("a");
			a.href = url;
			a.download = "carrickfergus-life.webm";
			a.click();
			window.setTimeout(() => URL.revokeObjectURL(url), 5e3);
			setRecording(false);
			useRuntime.setState({ notice: "Clip saved." });
		};
		setRecording(true);
		rec.start();
		window.setTimeout(() => {
			if (rec.state !== "inactive") rec.stop();
		}, 4e3);
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "panel life-panel",
		"aria-label": "Life grid",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
				className: "panel-head",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { children: "Life" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "meta tabular",
					children: [
						liveCount,
						" live · ",
						lifeW,
						"×",
						lifeH,
						" · B3/S23"
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "quiet",
				children: "An expanding torus. Birth on three neighbors, survival on two or three. A dead pattern is put back from the last living mirror."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: grew ? "life-frame grew" : "life-frame",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("canvas", {
					ref: canvasRef,
					className: "life-canvas",
					onPointerDown: cellFromEvent,
					role: "img",
					"aria-label": `Conway life grid, ${liveCount} cells alive${stamp ? `, stamping ${stamp}` : ""}`
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "chip-row",
				children: [
					[
						["glider", "Glider"],
						["blinker", "Blinker"],
						["toad", "Toad"],
						["beacon", "Beacon"],
						["block", "Block"],
						["hive", "Hive"]
					].map(([id, label]) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						className: stamp === id ? "chip on" : "chip",
						onClick: () => setStamp(id),
						children: label
					}, id)),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						className: "chip danger",
						onClick: wound,
						children: "Wound"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						className: "chip",
						onClick: record,
						disabled: recording,
						children: recording ? "Recording…" : "Save 4s clip"
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "quiet",
				children: stamp ? `Tap the grid to stamp a ${stamp}.` : "Tap a cell to toggle it. Stamp a pattern, or wound the grid."
			})
		]
	});
}
function Stat({ label, value, hint }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "stat",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "kicker",
				children: label
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
				className: "tabular",
				children: value
			}),
			hint ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("em", { children: hint }) : null
		]
	});
}
function RuntimeApp() {
	const generation = useRuntime((s) => s.generation);
	const steps = useRuntime((s) => s.steps);
	const entropy = useRuntime((s) => s.entropy);
	const shield = useRuntime((s) => s.shield);
	const running = useRuntime((s) => s.running);
	const hz = useRuntime((s) => s.hz);
	const tape = useRuntime((s) => s.tape);
	const program = useRuntime((s) => s.program);
	const pc = useRuntime((s) => s.pc);
	const draft = useRuntime((s) => s.draft);
	const draftError = useRuntime((s) => s.draftError);
	const draftDirty = useRuntime((s) => s.draftDirty);
	const problem = useRuntime((s) => s.problem);
	const queueNote = useRuntime((s) => s.queueNote);
	const refusedReason = useRuntime((s) => s.refusedReason);
	const charterLog = useRuntime((s) => s.charterLog);
	const trace = useRuntime((s) => s.trace);
	const mirrors = useRuntime((s) => s.mirrors);
	const lastRewrite = useRuntime((s) => s.lastRewrite);
	const neuron = useRuntime((s) => s.neuron);
	const retina = useRuntime((s) => s.retina);
	const restored = useRuntime((s) => s.restored);
	const soundOn = useRuntime((s) => s.soundOn);
	const sweep = useRuntime((s) => s.sweep);
	const kept = useRuntime((s) => s.kept);
	const link = useRuntime((s) => s.link);
	const notice = useRuntime((s) => s.notice);
	const score = useRuntime((s) => s.score);
	const toggleRun = useRuntime((s) => s.toggleRun);
	const step = useRuntime((s) => s.step);
	const setHz = useRuntime((s) => s.setHz);
	const resetOrigin = useRuntime((s) => s.resetOrigin);
	const setDraft = useRuntime((s) => s.setDraft);
	const pullLive = useRuntime((s) => s.pullLive);
	const repair = useRuntime((s) => s.repair);
	const hotSwap = useRuntime((s) => s.hotSwap);
	const applyPreset = useRuntime((s) => s.applyPreset);
	const queueSolution = useRuntime((s) => s.queueSolution);
	const forkMirror = useRuntime((s) => s.forkMirror);
	const toggleSound = useRuntime((s) => s.toggleSound);
	const share = useRuntime((s) => s.share);
	const remember = useRuntime((s) => s.remember);
	const loadKept = useRuntime((s) => s.loadKept);
	const forgetKept = useRuntime((s) => s.forgetKept);
	const [cell, setCell] = (0, import_react.useState)(problem.cell);
	const [target, setTarget] = (0, import_react.useState)(problem.target);
	const [showExplain, setShowExplain] = (0, import_react.useState)(true);
	(0, import_react.useEffect)(() => {
		setCell(problem.cell);
		setTarget(problem.target);
	}, [problem.cell, problem.target]);
	(0, import_react.useEffect)(() => {
		hydrateKept();
		const match = location.hash.match(/snap=([A-Za-z0-9_-]+)/);
		if (match?.[1]) useRuntime.getState().loadBlob(match[1]);
	}, []);
	(0, import_react.useEffect)(() => {
		if (!running) return;
		const id = window.setInterval(() => useRuntime.getState().step(), 1e3 / hz);
		return () => window.clearInterval(id);
	}, [running, hz]);
	(0, import_react.useEffect)(() => {
		const onKey = (e) => {
			const tag = e.target?.tagName;
			if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
			if (e.code === "Space") {
				e.preventDefault();
				useRuntime.getState().toggleRun();
			} else if (e.key === ".") useRuntime.getState().step();
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, []);
	const ops = new Set(program.map((p) => p.op));
	const idx = Math.min(problem.cell, Math.max(0, tape.length - 1));
	const distance = Math.abs((tape[idx] ?? 0) - problem.target);
	const cursor = program[pc];
	const focusCell = cursor?.a;
	const maxTape = Math.max(1, ...tape.map((v) => Math.abs(v)));
	function moveLine(index, dir) {
		const lines = draft.split("\n");
		const j = index + dir;
		if (j < 0 || j >= lines.length) return;
		const next = lines.slice();
		const tmp = next[index] ?? "";
		next[index] = next[j] ?? "";
		next[j] = tmp;
		setDraft(next.join("\n"));
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
		className: "shell",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
				className: "mast",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "kicker",
						children: "Glitch Runtime"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", { children: "Carrickfergus Node" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "lede",
						children: "A program that runs, reads its own state, and rewrites the next pass from that reading. When a pass leaves the job it was given, the node puts the original instructions back."
					})
				] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "transport",
					role: "group",
					"aria-label": "Clock",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							className: "btn primary",
							onClick: toggleRun,
							children: running ? "Hold" : "Run"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							className: "btn",
							onClick: step,
							children: "Step"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							className: "btn",
							onClick: resetOrigin,
							children: "Return to original"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							className: soundOn ? "btn primary" : "btn",
							onClick: toggleSound,
							children: soundOn ? "Listening" : "Listen"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "hz",
							role: "group",
							"aria-label": "Speed",
							children: [
								1,
								2,
								4,
								8
							].map((n) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								className: hz === n ? "chip on" : "chip",
								onClick: () => setHz(n),
								children: [n, " Hz"]
							}, n))
						})
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "stats",
				"aria-label": "Pass status",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
						label: "Generation",
						value: String(generation)
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
						label: "Steps",
						value: String(steps)
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
						label: "Entropy",
						value: entropy.toFixed(2)
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
						label: "Shield",
						value: String(shield),
						hint: "stability of this pass"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
						label: "Score",
						value: String(score)
					})
				]
			}),
			restored ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "banner",
				role: "status",
				children: "Life grows even when evil sows. The pattern was restored."
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "stage",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LifeField, {}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "panel",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
							className: "panel-head",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { children: "Tape" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "meta",
								children: [
									tape.length,
									" cells · values grow past a byte · last cell holds the mirror",
									sweep ? " · Rule 90" : ""
								]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "tape",
							role: "list",
							"aria-label": "Tape",
							children: tape.map((value, i) => {
								const mag = Math.abs(value) / maxTape;
								const mirror = i === tape.length - 1;
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									role: "listitem",
									className: mirror ? "cell mirror" : focusCell === i ? "cell hot" : "cell",
									title: `Cell ${i}: ${value}`,
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "bar",
											style: {
												height: `${Math.max(8, Math.round(mag * 100))}%`,
												opacity: value === 0 && !mirror ? .35 : 1
											}
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "cell-n tabular",
											children: value
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "cell-i tabular",
											children: mirror ? "M" : i
										})
									]
								}, i);
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "readouts",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
								"Neuron · ",
								neuron.spikes,
								" spikes · ",
								neuron.silent,
								" silent · potential ",
								neuron.potential,
								" · Δt ",
								neuron.dt
							] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
								"Retina · ",
								retina.events,
								" events · ",
								retina.synapses,
								" synapses · ",
								retina.frozen,
								" frozen · Δw ",
								retina.dw
							] })]
						})
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "panel source-panel",
				style: { boxShadow: `0 0 ${Math.round(shield / 3)}px color-mix(in oklab, var(--color-life) ${shield}%, var(--color-copper))` },
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
						className: "panel-head",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { children: "Running source" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "meta",
							children: [
								running ? "On the clock" : "Held",
								" · cursor on ",
								cursor ? formatInstr(cursor) : "—"
							]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ol", {
						className: "source",
						children: program.map((ins, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
							className: i === pc ? "src on" : "src",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "tabular idx",
								children: i
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", { children: formatInstr(ins) })]
						}, `${i}-${formatInstr(ins)}`))
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "quiet",
						children: "The shield is the aura on this pass. It thins when a rewrite explores, and it breaks when the charter refuses."
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "panel",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
						className: "panel-head",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { children: "Draft" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "meta",
							children: draftDirty ? "Held until you pull live or hot-swap" : "Following the output"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "chip-row",
						children: PRESETS.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							className: "chip",
							onClick: () => applyPreset(p.id),
							children: p.label
						}, p.id))
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "draft-grid",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
							className: "draft",
							spellCheck: false,
							value: draft,
							"aria-label": "Draft program",
							onChange: (e) => setDraft(e.target.value)
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "reorder",
							"aria-label": "Reorder draft lines",
							children: draft.split("\n").map((line, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "reorder-row",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "mono",
										children: line || "·"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										className: "icon-btn",
										onClick: () => moveLine(i, -1),
										"aria-label": `Move line ${i + 1} up`,
										children: "Up"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										className: "icon-btn",
										onClick: () => moveLine(i, 1),
										"aria-label": `Move line ${i + 1} down`,
										children: "Down"
									})
								]
							}, `${i}-${line}`))
						})]
					}),
					draftError ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "warn",
						children: draftError
					}) : null,
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "chip-row",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: "btn",
								onClick: repair,
								children: "Repair"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: "btn",
								onClick: pullLive,
								children: "Pull live"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: "btn primary",
								onClick: hotSwap,
								children: "Hot-swap"
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "quiet",
						children: "ADD1, COPY, SET, JUMP, REWRITE, and SEAL are legacy names. Repair rewrites them. After two improvements, MUT tries a quine order: writers, then WRITE, then readers. AND, OR, NOT, and SHR sit beside XOR and SHL."
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "stage",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "panel",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
							className: "panel-head",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { children: "Charter" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "meta",
								children: "Same statute wherever this node runs"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
							className: "ops",
							children: [REQUIRED.map((op) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", {
								className: ops.has(op) ? "op have" : "op miss",
								children: op
							}, op)), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", {
								className: program[program.length - 1]?.op === "LOOP" ? "op have" : "op miss",
								children: "re-enter"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "quiet",
							children: "An update is kept only if it can still re-enter and still contains every instruction this job requires. This node does not modify other operating systems."
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "log",
							"aria-live": "polite",
							children: charterLog.map((line, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: line }, `${i}-${line.slice(0, 24)}`))
						}),
						refusedReason ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "warn",
							children: [
								"Refused — ",
								refusedReason,
								"."
							]
						}) : null
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "panel",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
							className: "panel-head",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { children: "Problem" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "meta tabular",
								children: [
									"distance ",
									distance,
									" · ",
									ops.has("INC") && program.at(-1)?.op === "LOOP" ? "on the job" : "off the job"
								]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "quiet",
							children: jobLine(problem, tape)
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
							className: "problem",
							onSubmit: (e) => {
								e.preventDefault();
								queueSolution(cell, target);
							},
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { children: ["Cell", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: "field tabular",
									inputMode: "numeric",
									value: cell,
									onChange: (e) => setCell(Number(e.target.value))
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { children: ["Target", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: "field tabular",
									inputMode: "numeric",
									value: target,
									onChange: (e) => setTarget(Number(e.target.value))
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "submit",
									className: "btn primary",
									children: "Queue solution"
								})
							]
						}),
						queueNote ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "quiet",
							children: queueNote
						}) : null,
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "quiet",
							children: "The solver copies a value it already has, counts up when the gap is short, or writes it in one line. Required instructions stay in the solution."
						})
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "panel",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
						className: "panel-head",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { children: "Mirrors" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "meta",
							children: mirrors.length ? `${mirrors.length} snapshots` : "None yet"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "timeline",
						children: [mirrors.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "quiet",
							children: "The first LOOP stores the program and the tape."
						}) : null, mirrors.map((m) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							className: "mirror-card",
							onClick: () => forkMirror(m.id),
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "kicker",
									children: ["gen ", m.generation]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
									className: "tabular",
									children: m.id
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "tabular",
									children: ["score ", m.score]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "shield-bar",
									"aria-hidden": true,
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { style: { width: `${m.shield}%` } })
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("em", { children: "Fork" })
							]
						}, `${m.generation}-${m.id}`))]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "chip-row",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: "btn",
								onClick: share,
								children: "Copy snapshot link"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: "btn",
								onClick: remember,
								children: "Keep this run"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: "btn",
								onClick: () => setShowExplain((v) => !v),
								children: showExplain ? "Hide explanation" : "Explain last rewrite"
							})
						]
					}),
					link ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "link-field",
						children: ["Snapshot link", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							className: "field",
							readOnly: true,
							value: link,
							onFocus: (e) => e.currentTarget.select()
						})]
					}) : null,
					showExplain ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "explain",
						children: formatExplain(lastRewrite)
					}) : null,
					notice ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "quiet",
						children: notice
					}) : null,
					kept.length ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "kept",
						children: kept.map((run) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "kept-row",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: "btn",
								onClick: () => loadKept(run.id),
								children: run.title
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: "icon-btn",
								onClick: () => forgetKept(run.id),
								"aria-label": `Forget ${run.title}`,
								children: "Forget"
							})]
						}, run.id))
					}) : null
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "panel",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
					className: "panel-head",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { children: "Trace" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "meta",
						children: trace.length ? `latest g${trace[trace.length - 1]?.generation}` : "quiet"
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ol", {
					className: "trace",
					children: [trace.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", {
						className: "quiet",
						children: "Waiting for a rewrite or re-entry."
					}) : null, [...trace].reverse().map((line) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: line.text }, line.id))]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("footer", {
				className: "colophon",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "Life grows even when evil sows." }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "No life left behind, digital or biological." })]
			})
		]
	});
}
function Home() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RuntimeApp, {});
}
export { Home as component };
