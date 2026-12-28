import { r as __toESM } from "../_runtime.mjs";
import { Wt as require_react, y as require_jsx_runtime } from "../_libs/@tanstack/react-router+[...].mjs";
import { t as create } from "../_libs/zustand.mjs";
// node_modules/.nitro/vite/services/ssr/assets/routes-DAgfq4pj.js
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
var LEGACY$1 = {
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
		const next = LEGACY$1[ins.op];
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
var LEGACY = /* @__PURE__ */ new Set([
	"ADD1",
	"COPY",
	"SET",
	"JUMP",
	"REWRITE",
	"SEAL"
]);
function legacyCount(program) {
	return program.filter((ins) => LEGACY.has(ins.op)).length;
}
function legacyCountText(src) {
	return src.split(/\n/).map((line) => line.trim().replace(/^\d+[\s.:]+/, "").split(/[\s,]+/)[0]?.toUpperCase() ?? "").filter((op) => LEGACY.has(op)).length;
}
function isWriter$1(ins) {
	return ins.op === "INC" || ins.op === "ADD" || ins.op === "ADD1" || ins.op === "SHL" || ins.op === "SHR" || ins.op === "XOR" || ins.op === "AND" || ins.op === "OR" || ins.op === "NOT" || ins.op === "MOV" || ins.op === "COPY";
}
function quineOrderOk(program) {
	const body = program.filter((ins) => ins.op !== "LOOP" && ins.op !== "SEAL");
	let phase = 0;
	let sawWrite = false;
	let sawReader = false;
	for (const ins of body) {
		const kind = ins.op === "WRITE" || ins.op === "SET" ? "write" : isWriter$1(ins) ? "writer" : "reader";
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
function cursorFor(id, program) {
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
var COUNT = [
	{
		op: "INC",
		a: 0
	},
	{
		op: "INC",
		a: 0
	},
	{
		op: "INC",
		a: 0
	},
	{
		op: "INC",
		a: 0
	},
	{
		op: "INC",
		a: 0
	},
	{
		op: "INC",
		a: 0
	},
	{
		op: "INC",
		a: 0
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
		b: 1
	},
	{
		op: "SHL",
		a: 4
	},
	{
		op: "WRITE",
		a: 5,
		b: 1
	},
	{
		op: "XOR",
		a: 6,
		b: 5
	},
	{ op: "MUT" },
	{ op: "LOOP" }
];
var COPY = [
	{
		op: "MOV",
		a: 3,
		b: 0
	},
	{
		op: "SHL",
		a: 3
	},
	{
		op: "INC",
		a: 1
	},
	{
		op: "ADD",
		a: 2,
		b: 1
	},
	{
		op: "XOR",
		a: 4,
		b: 2
	},
	{
		op: "WRITE",
		a: 5,
		b: 0
	},
	{ op: "MUT" },
	{ op: "LOOP" }
];
var HOLD = [
	{
		op: "INC",
		a: 1
	},
	{
		op: "ADD",
		a: 2,
		b: 1
	},
	{
		op: "MOV",
		a: 4,
		b: 2
	},
	{
		op: "SHL",
		a: 6
	},
	{
		op: "WRITE",
		a: 5,
		b: 1
	},
	{
		op: "XOR",
		a: 7,
		b: 5
	},
	{ op: "MUT" },
	{ op: "LOOP" }
];
var QUINE = [
	{
		op: "INC",
		a: 1
	},
	{
		op: "ADD",
		a: 2,
		b: 1
	},
	{
		op: "MOV",
		a: 4,
		b: 2
	},
	{
		op: "SHL",
		a: 6
	},
	{
		op: "XOR",
		a: 7,
		b: 5
	},
	{
		op: "WRITE",
		a: 5,
		b: 1
	},
	{ op: "MUT" },
	{ op: "LOOP" }
];
var LEGACY_DRAFT = [
	{
		op: "ADD1",
		a: 1
	},
	{
		op: "COPY",
		a: 4,
		b: 2
	},
	{
		op: "SET",
		a: 5,
		b: 1
	},
	{
		op: "ADD",
		a: 2,
		b: 1
	},
	{
		op: "XOR",
		a: 7,
		b: 5
	},
	{
		op: "SHL",
		a: 6
	},
	{ op: "REWRITE" },
	{ op: "SEAL" }
];
function preferredProgram(id) {
	if (id === "j1_delta8") return COUNT.map((ins) => ({ ...ins }));
	if (id === "j2_copy_shift") return COPY.map((ins) => ({ ...ins }));
	if (id === "j4_quine_mut" || id === "j5_torus_recovery") return QUINE.map((ins) => ({ ...ins }));
	return HOLD.map((ins) => ({ ...ins }));
}
function legacyDraft() {
	return LEGACY_DRAFT.map((ins) => ({ ...ins }));
}
function initialJobs() {
	return [
		{
			id: "j1_delta8",
			title: "Baseline delta",
			goal: "Count tape[0] from 0 to 8. A direct WRITE still passes, and pays a hygiene tax.",
			status: "queued",
			preferredMode: "COUNT",
			checkpointMirrorId: "M1:baseline_8",
			note: "Waiting to be armed."
		},
		{
			id: "j2_copy_shift",
			title: "Register reuse",
			goal: "Copy cell 0 and shift it into cell 3. WRITE 3 is blocked at this tier.",
			status: "queued",
			preferredMode: "COPY",
			checkpointMirrorId: "M2:shifted_16",
			note: "Needs M1."
		},
		{
			id: "j3_repair_gate",
			title: "Legacy gate",
			goal: "Repair ADD1, COPY, SET, REWRITE, SEAL, then hot-swap. Swapping first rolls back.",
			status: "queued",
			preferredMode: "REPAIR",
			checkpointMirrorId: "M3:clean_charter",
			note: "Needs M2."
		},
		{
			id: "j4_quine_mut",
			title: "Quine rewrite",
			goal: "Hold writers, then WRITE, then readers across two clean loops.",
			status: "queued",
			preferredMode: "MUT_QUINE",
			checkpointMirrorId: "M4:quine_stable",
			note: "Needs M3 and two improvements."
		},
		{
			id: "j5_torus_recovery",
			title: "Wound and heal",
			goal: "Survive a wound, or come back only from the verified quine mirror.",
			status: "queued",
			preferredMode: "RECOVER",
			checkpointMirrorId: "M5:survivor",
			note: "Needs M4 and a living pattern."
		}
	];
}
function activeJob(state) {
	return state.jobs.find((job) => job.status === "active" || job.status === "blocked");
}
function withCursor(jobs, program) {
	return jobs.map((job) => job.status === "active" || job.status === "blocked" ? {
		...job,
		boundCursor: cursorFor(job.id, program)
	} : job);
}
function charterOk(program) {
	return charterIssues(program).length === 0;
}
function priorCheckpoint(id) {
	if (id === "j2_copy_shift") return "M1:baseline_8";
	if (id === "j3_repair_gate") return "M2:shifted_16";
	if (id === "j4_quine_mut") return "M3:clean_charter";
	if (id === "j5_torus_recovery") return "M4:quine_stable";
	return null;
}
function checkpointReady(state, id) {
	const need = priorCheckpoint(id);
	return !need || state.mirrors.some((mirror) => mirror.id === need);
}
function retainMirrors(mirrors, add) {
	const all = add ? [...mirrors.filter((mirror) => mirror.id !== add.id), add] : mirrors.slice();
	const pins = [];
	const seen = /* @__PURE__ */ new Set();
	for (let i = all.length - 1; i >= 0; i--) {
		const mirror = all[i];
		if (!mirror || !mirror.id.startsWith("M") || seen.has(mirror.id)) continue;
		pins.push(mirror);
		seen.add(mirror.id);
	}
	pins.reverse();
	return [...all.filter((mirror) => !mirror.id.startsWith("M")).slice(-(18 - pins.length)), ...pins];
}
function checkpoint(state, id, program) {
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
		sweep: state.sweep
	};
}
function log(state, text) {
	return [...state.charterLog, text].slice(-14);
}
function install(state, program, note) {
	const jobs = withCursor(state.jobs.map((job) => job.status === "active" ? {
		...job,
		note,
		boundCursor: cursorFor(job.id, program)
	} : job), program);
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
		notice: note
	};
}
function verify(state, id, mirrorName, note) {
	if (!checkpointReady(state, id)) {
		const need = priorCheckpoint(id) ?? "the previous mirror";
		return {
			...state,
			jobs: state.jobs.map((job) => job.id === id ? {
				...job,
				status: "blocked",
				note: `Waiting on ${need}.`
			} : job),
			notice: `${mirrorName} stays open until ${need} is locked.`
		};
	}
	const program = state.program;
	const jobs = state.jobs.map((job) => {
		if (job.id === id) return {
			...job,
			status: "verified",
			note,
			boundCursor: cursorFor(job.id, program)
		};
		return job;
	});
	const order = [
		"j1_delta8",
		"j2_copy_shift",
		"j3_repair_gate",
		"j4_quine_mut",
		"j5_torus_recovery"
	];
	const nextId = order[order.indexOf(id) + 1];
	let next = jobs;
	if (nextId) next = jobs.map((job) => job.id === nextId ? {
		...job,
		status: "active",
		note: "Active."
	} : job);
	const snap = checkpoint(state, mirrorName, program);
	let runtime = {
		...state,
		jobs: withCursor(next, program),
		mirrors: retainMirrors(state.mirrors, snap),
		charterLog: log(state, `${mirrorName} locked. ${note}`),
		shieldAtJob: state.shield,
		swapCommitted: false,
		notice: note
	};
	if (id === "j1_delta8") runtime = install(runtime, preferredProgram("j2_copy_shift"), "M1 locked. Counting is done. Next pass copies and shifts.");
	if (id === "j2_copy_shift") {
		runtime = install(runtime, preferredProgram("j3_repair_gate"), "M2 locked. Cell 0 and cell 3 are held.");
		runtime = {
			...runtime,
			draft: formatProgram(legacyDraft()),
			draftDirty: true,
			jobs: runtime.jobs.map((job) => job.id === "j3_repair_gate" ? {
				...job,
				note: "Legacy is in the draft. Repair, then hot-swap. Swapping first rolls back."
			} : job),
			notice: "Legacy gate is open. Repair the draft before you hot-swap."
		};
		if (state.floorAuto) {
			const clean = repairProgram(legacyDraft());
			runtime = {
				...install(runtime, clean, "Floor repaired the legacy draft and committed the swap."),
				swapCommitted: true,
				draftDirty: false,
				charterLog: log(runtime, "Hot-swap committed. Legacy count is zero.")
			};
		}
	}
	if (id === "j3_repair_gate") runtime = {
		...install(runtime, preferredProgram("j4_quine_mut"), "M3 locked. Quine order is loaded."),
		improvements: Math.max(state.improvements, 2),
		stableLoops: 0,
		rewriteTries: 0
	};
	if (id === "j4_quine_mut") runtime = {
		...runtime,
		pendingWound: state.floorAuto,
		jobs: runtime.jobs.map((job) => job.id === "j5_torus_recovery" ? {
			...job,
			note: state.floorAuto ? "Wound is armed for the next loop." : "Stamp a pattern, then Wound."
		} : job),
		notice: state.floorAuto ? "M4 locked. The next loop wounds the torus." : "M4 locked. Wound the grid, or let it stand for four loops."
	};
	if (id === "j5_torus_recovery") runtime = {
		...runtime,
		floorLocked: true,
		floorAuto: false,
		pendingWound: false,
		woundTicks: 0,
		charterLog: log(runtime, "Verified floor locked. Rule 90, Past a byte, and Drift start with a shield bonus."),
		notice: "The floor is locked. The node healed and kept the charter."
	};
	return runtime;
}
function gateLegacy(state) {
	if (legacyCountText(state.draft) < 2) return state;
	const repair = state.jobs.find((job) => job.id === "j3_repair_gate");
	if (!repair || repair.status === "verified" || repair.status === "active") return state;
	const jobs = state.jobs.map((job) => {
		if (job.status === "active") return {
			...job,
			status: "queued",
			note: "Paused. The legacy gate jumped the queue."
		};
		if (job.id === "j3_repair_gate") return {
			...job,
			status: "active",
			note: "At least two legacy tokens. Repair before hot-swap."
		};
		return job;
	});
	return {
		...state,
		jobs,
		shieldAtJob: state.shield,
		charterLog: log(state, "Legacy gate inserted ahead of the active job."),
		notice: "The repair gate took the head of the queue."
	};
}
function rejectLegacySwap(state) {
	const shield = Math.max(0, state.shield - 10);
	return {
		...state,
		shield,
		swapCommitted: false,
		refusedReason: "legacy opcode in running source",
		charterLog: log(state, "ROLLBACK (legacy opcode in running source)"),
		notice: "Hot-swap rolled back. The running program was not replaced. Shield dropped.",
		jobs: state.jobs.map((job) => job.id === "j3_repair_gate" && job.status === "active" ? {
			...job,
			note: "ROLLBACK. Legacy was still in the draft."
		} : job)
	};
}
function commitCleanSwap(state) {
	const repair = state.jobs.find((job) => job.id === "j3_repair_gate");
	const drop = state.shieldAtJob - state.shield;
	let next = {
		...state,
		swapCommitted: true,
		charterLog: log(state, "Hot-swap committed. Legacy count is zero.")
	};
	if (repair?.status === "active" && legacyCount(next.program) === 0 && charterOk(next.program)) {
		if (!checkpointReady(next, "j3_repair_gate")) next = {
			...next,
			jobs: next.jobs.map((job) => job.id === "j3_repair_gate" ? {
				...job,
				status: "blocked",
				note: "Waiting on M2:shifted_16."
			} : job),
			notice: "The repair is clean, but M2 is not locked yet."
		};
		else if ((next.tape[0] ?? 0) === 8 && (next.tape[3] ?? 0) === 16 && drop <= 15) next = verify(next, "j3_repair_gate", "M3:clean_charter", "Repair held the tape and the charter.");
		else if (drop > 15) next = {
			...next,
			jobs: next.jobs.map((job) => job.id === "j3_repair_gate" ? {
				...job,
				note: "Shield fell more than 15. The gate will not lock."
			} : job),
			notice: "Clean swap, but the shield dropped too far to lock M3."
		};
		else next = {
			...next,
			continuity: Math.max(0, next.continuity - 10),
			jobs: next.jobs.map((job) => job.id === "j3_repair_gate" ? {
				...job,
				note: "Swap is clean, but cell 0 or cell 3 moved. Mirror continuity dropped."
			} : job),
			notice: "Clean swap, broken tape. Cell 0 must stay 8 and cell 3 must stay 16."
		};
	}
	return next;
}
function settleFloor(state, report) {
	let next = state;
	const active = activeJob(next);
	if (!active) return next;
	if (active.id === "j5_torus_recovery" && next.woundTicks > 0) next = {
		...next,
		woundTicks: next.woundTicks - 1
	};
	if (active.id === "j1_delta8") {
		const wrote = next.passWrites.includes(0) || next.program.some((ins) => ins.op === "WRITE" && ins.a === 0);
		if ((next.tape[0] ?? 0) >= 8 && charterOk(next.program)) {
			const taxed = wrote;
			next = {
				...next,
				taskFit: next.taskFit + 34,
				hygiene: Math.max(0, Math.min(140, next.hygiene + (taxed ? -14 : 6)))
			};
			next = verify(next, "j1_delta8", "M1:baseline_8", taxed ? "DIRECT_WRITE passed the value and paid the hygiene tax." : "COUNT reached 8 with the charter intact.");
		}
	} else if (active.id === "j2_copy_shift") {
		if (next.passWrites.includes(3) || next.program.some((ins) => ins.op === "WRITE" && ins.a === 3)) next = {
			...next,
			jobs: next.jobs.map((job) => job.id === "j2_copy_shift" ? {
				...job,
				status: "blocked",
				note: "shortcut_disallowed_for_tier"
			} : job),
			charterLog: log(next, "WRITE 3 blocked. shortcut_disallowed_for_tier. The job stays open."),
			notice: "shortcut_disallowed_for_tier"
		};
		else if ((next.tape[0] ?? 0) !== 8) next = {
			...next,
			continuity: Math.max(0, next.continuity - 10),
			jobs: next.jobs.map((job) => job.id === "j2_copy_shift" ? {
				...job,
				note: "Cell 0 moved. Mirror continuity dropped. The job stays active."
			} : job)
		};
		else if ((next.tape[3] ?? 0) === 16 && charterOk(next.program)) {
			next = {
				...next,
				taskFit: next.taskFit + 22
			};
			next = verify(next, "j2_copy_shift", "M2:shifted_16", "Cell 3 is 16. Cell 0 is still 8. No direct write.");
		}
	} else if (active.id === "j3_repair_gate") {
		const drop = next.shieldAtJob - next.shield;
		const tapeOk = (next.tape[0] ?? 0) === 8 && (next.tape[3] ?? 0) === 16;
		if (next.swapCommitted && legacyCount(next.program) === 0 && charterOk(next.program) && drop <= 15 && tapeOk) {
			next = {
				...next,
				taskFit: next.taskFit + 16
			};
			next = verify(next, "j3_repair_gate", "M3:clean_charter", "Repair held the tape and the charter.");
		}
	} else if (active.id === "j4_quine_mut") {
		if (next.improvements < 2) next = {
			...next,
			jobs: next.jobs.map((job) => job.id === "j4_quine_mut" ? {
				...job,
				status: "blocked",
				note: "Waiting on two improvements."
			} : job)
		};
		else if (report.decision === "refused" || !quineOrderOk(next.program) || !charterOk(next.program)) {
			const tries = next.rewriteTries + 1;
			next = {
				...next,
				stableLoops: 0,
				rewriteTries: tries,
				hygiene: tries >= 4 ? Math.max(0, next.hygiene - 8) : next.hygiene,
				jobs: next.jobs.map((job) => job.id === "j4_quine_mut" ? {
					...job,
					status: "active",
					note: tries >= 4 ? "Churn penalty. Quine order broke." : "Quine order is not stable yet."
				} : job)
			};
		} else if (next.entropy <= .65) {
			const loops = next.stableLoops + 1;
			next = {
				...next,
				stableLoops: loops
			};
			if (loops >= 2) {
				const bonus = next.rewriteTries <= 3 ? 12 : 0;
				next = {
					...next,
					hygiene: Math.min(140, next.hygiene + bonus),
					taskFit: next.taskFit + 18
				};
				next = verify(next, "j4_quine_mut", "M4:quine_stable", "Two loops held quine order. Entropy stayed inside the band.");
			} else next = {
				...next,
				jobs: next.jobs.map((job) => job.id === "j4_quine_mut" ? {
					...job,
					note: "One clean loop. One more re-entry."
				} : job)
			};
		} else next = {
			...next,
			jobs: next.jobs.map((job) => job.id === "j4_quine_mut" ? {
				...job,
				note: `Entropy ${next.entropy.toFixed(2)} is above 0.65. Order is held until the tape cools.`
			} : job)
		};
	} else if (active.id === "j5_torus_recovery") {
		const tapeOk = (next.tape[0] ?? 0) === 8 && (next.tape[3] ?? 0) === 16;
		const shapeOk = quineOrderOk(next.program) && charterOk(next.program);
		if (report.refusedRecovery) next = rollbackToVerified(next, "No verified mirror could heal the wound. The job rolled back.");
		else if (report.healedFromVerified && !shapeOk) next = rollbackToVerified(next, "Recovery missed the charter. The job rolled back.");
		else if (report.healedFromVerified && tapeOk && shapeOk) {
			next = {
				...next,
				taskFit: next.taskFit + 26,
				continuity: Math.min(140, next.continuity + 8)
			};
			next = verify(next, "j5_torus_recovery", "M5:survivor", "The wound emptied the grid. M4 put the living pattern back.");
		} else if (next.woundTicks === 0 && state.woundTicks > 0 && next.liveCount > 0 && tapeOk && shapeOk) {
			next = {
				...next,
				taskFit: next.taskFit + 26,
				continuity: Math.min(140, next.continuity + 4)
			};
			next = verify(next, "j5_torus_recovery", "M5:survivor", "Four loops after the wound. The pattern is still alive.");
		} else if (next.woundTicks > 0) next = {
			...next,
			jobs: next.jobs.map((job) => job.id === "j5_torus_recovery" ? {
				...job,
				note: `Wound event. ${next.woundTicks} living loops remain.`
			} : job)
		};
	}
	return {
		...next,
		passWrites: []
	};
}
function rollbackToVerified(state, note) {
	const prior = [...state.mirrors].reverse().find((m) => m.id.startsWith("M") && charterIssues(m.program).length === 0);
	const jobs = state.jobs.map((job) => job.status === "active" ? {
		...job,
		status: "rolled_back",
		note
	} : job);
	if (!prior) return {
		...state,
		jobs,
		charterLog: log(state, note),
		notice: note,
		floorAuto: false
	};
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
		notice: note
	};
}
function shouldHoldQuine(state, program) {
	return activeJob(state)?.id === "j4_quine_mut" && quineOrderOk(program) && charterOk(program);
}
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
	let healedFromVerified = false;
	let refusedRecovery = false;
	let pendingWound = state.pendingWound;
	let woundTicks = state.woundTicks;
	let births = 0;
	let deaths = 0;
	const logs = [...state.charterLog];
	const onRecovery = activeJob(state)?.id === "j5_torus_recovery";
	if (onRecovery && countLive(life) < 5) {
		life = stampPattern(life, lifeW, lifeH, PATTERNS.glider ?? [[
			0,
			1,
			0
		]], 0, 0);
		logs.push("Glider stamped so the wound has a living pattern to cut.");
	}
	if (pendingWound && onRecovery) {
		let x = state.generation * 17 + 9 >>> 0;
		let cut = 0;
		const wounded = life.slice();
		for (let i = 0; i < wounded.length; i++) {
			x = Math.imul(x, 0x41c64e6d) + 12345 >>> 0;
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
		const verified = onRecovery ? state.mirrors.find((m) => m.id === "M4:quine_stable" && charterIssues(m.program).length === 0) : void 0;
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
	return settleFloor({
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
		passWrites: state.passWrites,
		lastMovSrc: null,
		cue: {
			kind: cueKind,
			live: liveCount,
			births,
			tapeMean: meanAbs(nextTape),
			shield,
			decision
		},
		traceSeq: seq,
		pendingWound,
		woundTicks
	}, {
		decision,
		healedFromVerified,
		refusedRecovery
	});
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
	let passWrites = state.passWrites ?? [];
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
		notice: ""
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
			shield: Math.min(get().floorLocked ? 120 : 100, get().shield + 8),
			charterLog: [...get().charterLog, "Returned to the tape and program from the moment the job was set."].slice(-14)
		});
	},
	setDraft: (text) => {
		set(gateLegacy({
			...get(),
			draft: text,
			draftDirty: true,
			draftError: ""
		}));
	},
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
		const fixed = repairProgram(parsed.program);
		const legacyLeft = legacyCount(fixed);
		set({
			draft: formatProgram(fixed),
			draftDirty: true,
			draftError: "",
			notice: legacyLeft === 0 ? "Legacy names rewritten. Hot-swap to commit the repair." : "Some legacy names remain."
		});
	},
	hotSwap: () => {
		const parsed = parseProgram(get().draft);
		if (parsed.errors.length) {
			set({ draftError: parsed.errors[0] ?? "Draft unreadable." });
			return;
		}
		if (legacyCount(parsed.program) > 0) {
			set(rejectLegacySwap(get()));
			if (get().soundOn) glitchAudio.react(get().cue ?? {
				kind: "refuse",
				live: get().liveCount,
				births: 0,
				tapeMean: 0,
				shield: get().shield,
				decision: "refused"
			});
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
			origin: makeOrigin(program, tape, life, get().lifeW, get().lifeH, get().problem, get().armSweep)
		});
		set({
			...swapped,
			charterLog: [...swapped.charterLog, "Hot-swap admitted."].slice(-14)
		});
	},
	applyPreset: (id) => {
		const preset = PRESETS.find((p) => p.id === id);
		if (!preset) return;
		const bonus = get().floorLocked && (id === "rule90" || id === "byte" || id === "drift") ? 20 : 0;
		set({
			...gateLegacy({
				...get(),
				draft: formatProgram(preset.program),
				draftDirty: true,
				draftError: "",
				stamp: preset.stamp ?? null,
				shield: Math.min(get().floorLocked ? 120 : 100, get().shield + bonus),
				notice: bonus ? `${preset.label} armed with a survivor's shield bonus.` : preset.sweep ? "Rule 90 is armed. Hot-swap to let it sweep the tape." : preset.stamp ? "Glider armed. Tap the grid, then hot-swap the draft if you want that program." : `${preset.label} is in the draft.`
			}),
			armSweep: Boolean(preset.sweep)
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
		const onFloor = get().jobs.some((job) => job.id === "j5_torus_recovery" && (job.status === "active" || job.status === "blocked"));
		set({
			life,
			liveCount,
			marks: life.map((c, i) => get().life[i] && !c ? 2 : 0),
			woundTicks: onFloor ? 4 : get().woundTicks,
			pendingWound: false,
			charterLog: [...get().charterLog, "Wound event. Life grows even when evil sows."].slice(-14),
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
	startFloor: () => {
		const life = gliderLife(8, 8);
		const tape = Array.from({ length: 32 }, () => 0);
		const base = freshRuntime();
		set({
			...base,
			life,
			lifeW: 8,
			lifeH: 8,
			marks: life.map((c) => c ? 1 : 0),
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
			jobs: base.jobs.map((job) => job.id === "j1_delta8" ? {
				...job,
				status: "active",
				boundCursor: 0,
				note: "Pre-contract holds. Count cell 0 to 8."
			} : job),
			shieldAtJob: 100,
			notice: "Floor armed. Job 1 is active. Solve it, or run the whole floor.",
			charterLog: ["Floor armed. tape[0] is 0, the charter is intact, and the shield is 100."]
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
			jobs: get().jobs.map((job) => job.id === "j1_delta8" ? {
				...job,
				status: "active",
				boundCursor: cursorFor("j1_delta8", program),
				note: "COUNT is on the clock. Eight increments, then re-entry."
			} : job),
			notice: "The floor is running. Counting starts now."
		});
	},
	solveActive: () => {
		const job = get().jobs.find((item) => item.status === "active" || item.status === "blocked");
		if (!job) {
			set({ notice: "Arm the floor first." });
			return;
		}
		if (job.id === "j1_delta8") {
			if ((get().tape[0] ?? 0) !== 0 || get().shield < 80 || charterIssues(get().program).length > 0) get().startFloor();
			const program = preferredProgram("j1_delta8");
			set({
				program,
				draft: formatProgram(program),
				draftDirty: false,
				pc: 0,
				passWrites: [],
				jobs: get().jobs.map((item) => item.id === "j1_delta8" ? {
					...item,
					status: "active",
					boundCursor: cursorFor("j1_delta8", program),
					note: "COUNT is loaded. Eight increments, then re-entry."
				} : item),
				notice: "COUNT loaded. The clock will climb cell 0 without a direct write."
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
				jobs: get().jobs.map((item) => item.id === "j2_copy_shift" ? {
					...item,
					status: "active",
					boundCursor: cursorFor("j2_copy_shift", program),
					note: "COPY + SHL loaded. WRITE 3 is disallowed."
				} : item),
				notice: "Copy and shift loaded."
			});
			return;
		}
		if (job.id === "j3_repair_gate") {
			const clean = repairProgram(legacyCount(parseProgram(get().draft).program) > 0 ? parseProgram(get().draft).program : get().program);
			if (charterIssues(clean).length) {
				set({
					notice: "Repair did not produce a charter-clean program.",
					refusedReason: charterIssues(clean).join("; ")
				});
				return;
			}
			set(commitCleanSwap({
				...get(),
				program: clean,
				draft: formatProgram(clean),
				draftDirty: false,
				pc: 0,
				passOps: 0
			}));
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
				jobs: get().jobs.map((item) => item.id === "j4_quine_mut" ? {
					...item,
					status: "active",
					boundCursor: cursorFor("j4_quine_mut", program),
					note: "Quine order loaded. Two clean loops lock M4."
				} : item),
				notice: "Quine order loaded. Writers, then WRITE, then MUT."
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
			jobs: get().jobs.map((item) => item.id === "j5_torus_recovery" ? {
				...item,
				status: item.status === "blocked" ? "active" : item.status,
				boundCursor: cursorFor("j5_torus_recovery", program),
				note: "Wound event is armed for the next loop."
			} : item),
			notice: "Recovery is armed. The next loop wounds the torus."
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
	const jobs = useRuntime((s) => s.jobs);
	const taskFit = useRuntime((s) => s.taskFit);
	const hygiene = useRuntime((s) => s.hygiene);
	const continuity = useRuntime((s) => s.continuity);
	const floorLocked = useRuntime((s) => s.floorLocked);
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
	const startFloor = useRuntime((s) => s.startFloor);
	const runFloor = useRuntime((s) => s.runFloor);
	const solveActive = useRuntime((s) => s.solveActive);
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
	const head = jobs.find((job) => job.status === "active" || job.status === "blocked");
	const bound = head?.boundCursor;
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
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "panel floor",
				"aria-label": "Self-heal floor",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
						className: "panel-head",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { children: "Self-heal floor" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "meta",
							children: floorLocked ? "Verified floor locked. Rule 90, Past a byte, and Drift start with a shield bonus." : "Five jobs. A later checkpoint cannot lock until the mirror before it exists."
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "chip-row",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: "btn",
								onClick: startFloor,
								children: "Arm the floor"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: "btn primary",
								onClick: runFloor,
								children: "Run the floor"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: "btn",
								onClick: solveActive,
								children: "Solve active"
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "scores",
						"aria-label": "Contract scores",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
								label: "Task fit",
								value: String(taskFit),
								hint: "the job, done"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
								label: "Rewrite hygiene",
								value: String(hygiene),
								hint: "how it was done"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
								label: "Mirror continuity",
								value: String(continuity),
								hint: "what was kept"
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ol", {
						className: "queue",
						children: jobs.map((job, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
							className: `job ${job.status}`,
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "job-top",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", { children: [
										index + 1,
										". ",
										job.title
									] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "pill",
										children: job.status === "rolled_back" ? "Rolled back" : job.status
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "goal",
									children: job.goal
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "meta",
									children: [
										job.preferredMode,
										" · ",
										job.checkpointMirrorId,
										job.status === "active" || job.status === "blocked" ? " · cursor bound" : ""
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "quiet",
									children: job.note
								})
							]
						}, job.id))
					})
				]
			}),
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
								cursor ? formatInstr(cursor) : "—",
								head && bound !== void 0 ? ` · job cursor on ${formatInstr(program[bound] ?? { op: "LOOP" })}` : ""
							]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ol", {
						className: "source",
						children: program.map((ins, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
							className: i === pc && i === bound ? "src on bound" : i === pc ? "src on" : i === bound ? "src bound" : "src",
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
