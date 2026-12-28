import { useEffect, useState } from "react";
import { formatExplain } from "@/lib/glitch/engine";
import { formatInstr, jobLine, PRESETS, REQUIRED } from "@/lib/glitch/program";
import { hydrateKept, useRuntime } from "@/lib/glitch/store";
import { LifeField } from "./LifeField";

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="stat">
      <span className="kicker">{label}</span>
      <strong className="tabular">{value}</strong>
      {hint ? <em>{hint}</em> : null}
    </div>
  );
}

export function RuntimeApp() {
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

  const [cell, setCell] = useState(problem.cell);
  const [target, setTarget] = useState(problem.target);
  const [showExplain, setShowExplain] = useState(true);

  useEffect(() => {
    setCell(problem.cell);
    setTarget(problem.target);
  }, [problem.cell, problem.target]);

  useEffect(() => {
    hydrateKept();
    const match = location.hash.match(/snap=([A-Za-z0-9_-]+)/);
    if (match?.[1]) useRuntime.getState().loadBlob(match[1]);
  }, []);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => useRuntime.getState().step(), 1000 / hz);
    return () => window.clearInterval(id);
  }, [running, hz]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.code === "Space") {
        e.preventDefault();
        useRuntime.getState().toggleRun();
      } else if (e.key === ".") {
        useRuntime.getState().step();
      }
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

  function moveLine(index: number, dir: -1 | 1) {
    const lines = draft.split("\n");
    const j = index + dir;
    if (j < 0 || j >= lines.length) return;
    const next = lines.slice();
    const tmp = next[index] ?? "";
    next[index] = next[j] ?? "";
    next[j] = tmp;
    setDraft(next.join("\n"));
  }

  return (
    <main className="shell">
      <header className="mast">
        <div>
          <p className="kicker">Glitch Runtime</p>
          <h1>Carrickfergus Node</h1>
          <p className="lede">
            A program that runs, reads its own state, and rewrites the next pass from that reading. When a pass leaves the job it was given, the node puts the original instructions back.
          </p>
        </div>
        <div className="transport" role="group" aria-label="Clock">
          <button type="button" className="btn primary" onClick={toggleRun}>
            {running ? "Hold" : "Run"}
          </button>
          <button type="button" className="btn" onClick={step}>
            Step
          </button>
          <button type="button" className="btn" onClick={resetOrigin}>
            Return to original
          </button>
          <button type="button" className={soundOn ? "btn primary" : "btn"} onClick={toggleSound}>
            {soundOn ? "Listening" : "Listen"}
          </button>
          <div className="hz" role="group" aria-label="Speed">
            {[1, 2, 4, 8].map((n) => (
              <button key={n} type="button" className={hz === n ? "chip on" : "chip"} onClick={() => setHz(n)}>
                {n} Hz
              </button>
            ))}
          </div>
        </div>
      </header>

      <section className="stats" aria-label="Pass status">
        <Stat label="Generation" value={String(generation)} />
        <Stat label="Steps" value={String(steps)} />
        <Stat label="Entropy" value={entropy.toFixed(2)} />
        <Stat label="Shield" value={String(shield)} hint="stability of this pass" />
        <Stat label="Score" value={String(score)} />
      </section>

      {restored ? (
        <p className="banner" role="status">
          Life grows even when evil sows. The pattern was restored.
        </p>
      ) : null}

      <section className="panel floor" aria-label="Self-heal floor">
        <header className="panel-head">
          <h2>Self-heal floor</h2>
          <p className="meta">
            {floorLocked
              ? "Verified floor locked. Rule 90, Past a byte, and Drift start with a shield bonus."
              : "Five jobs. A later checkpoint cannot lock until the mirror before it exists."}
          </p>
        </header>
        <div className="chip-row">
          <button type="button" className="btn" onClick={startFloor}>
            Arm the floor
          </button>
          <button type="button" className="btn primary" onClick={runFloor}>
            Run the floor
          </button>
          <button type="button" className="btn" onClick={solveActive}>
            Solve active
          </button>
        </div>
        <div className="scores" aria-label="Contract scores">
          <Stat label="Task fit" value={String(taskFit)} hint="the job, done" />
          <Stat label="Rewrite hygiene" value={String(hygiene)} hint="how it was done" />
          <Stat label="Mirror continuity" value={String(continuity)} hint="what was kept" />
        </div>
        <ol className="queue">
          {jobs.map((job, index) => (
            <li key={job.id} className={`job ${job.status}`}>
              <div className="job-top">
                <strong>
                  {index + 1}. {job.title}
                </strong>
                <span className="pill">{job.status === "rolled_back" ? "Rolled back" : job.status}</span>
              </div>
              <p className="goal">{job.goal}</p>
              <p className="meta">
                {job.preferredMode} · {job.checkpointMirrorId}
                {job.status === "active" || job.status === "blocked" ? " · cursor bound" : ""}
              </p>
              <p className="quiet">{job.note}</p>
            </li>
          ))}
        </ol>
      </section>

      <div className="stage">
        <LifeField />
        <section className="panel">
          <header className="panel-head">
            <h2>Tape</h2>
            <p className="meta">
              {tape.length} cells · values grow past a byte · last cell holds the mirror
              {sweep ? " · Rule 90" : ""}
            </p>
          </header>
          <div className="tape" role="list" aria-label="Tape">
            {tape.map((value, i) => {
              const mag = Math.abs(value) / maxTape;
              const mirror = i === tape.length - 1;
              const hot = focusCell === i;
              return (
                <div
                  key={i}
                  role="listitem"
                  className={mirror ? "cell mirror" : hot ? "cell hot" : "cell"}
                  title={`Cell ${i}: ${value}`}
                >
                  <span
                    className="bar"
                    style={{
                      height: `${Math.max(8, Math.round(mag * 100))}%`,
                      opacity: value === 0 && !mirror ? 0.35 : 1,
                    }}
                  />
                  <span className="cell-n tabular">{value}</span>
                  <span className="cell-i tabular">{mirror ? "M" : i}</span>
                </div>
              );
            })}
          </div>
          <div className="readouts">
            <p>
              Neuron · {neuron.spikes} spikes · {neuron.silent} silent · potential {neuron.potential} · Δt {neuron.dt}
            </p>
            <p>
              Retina · {retina.events} events · {retina.synapses} synapses · {retina.frozen} frozen · Δw {retina.dw}
            </p>
          </div>
        </section>
      </div>

      <section
        className="panel source-panel"
        style={{
          boxShadow: `0 0 ${Math.round(shield / 3)}px color-mix(in oklab, var(--color-life) ${shield}%, var(--color-copper))`,
        }}
      >
        <header className="panel-head">
          <h2>Running source</h2>
          <p className="meta">
            {running ? "On the clock" : "Held"} · cursor on {cursor ? formatInstr(cursor) : "—"}
            {head && bound !== undefined ? ` · job cursor on ${formatInstr(program[bound] ?? { op: "LOOP" })}` : ""}
          </p>
        </header>
        <ol className="source">
          {program.map((ins, i) => (
            <li key={`${i}-${formatInstr(ins)}`} className={i === pc && i === bound ? "src on bound" : i === pc ? "src on" : i === bound ? "src bound" : "src"}>
              <span className="tabular idx">{i}</span>
              <code>{formatInstr(ins)}</code>
            </li>
          ))}
        </ol>
        <p className="quiet">The shield is the aura on this pass. It thins when a rewrite explores, and it breaks when the charter refuses.</p>
      </section>

      <section className="panel">
        <header className="panel-head">
          <h2>Draft</h2>
          <p className="meta">{draftDirty ? "Held until you pull live or hot-swap" : "Following the output"}</p>
        </header>
        <div className="chip-row">
          {PRESETS.map((p) => (
            <button key={p.id} type="button" className="chip" onClick={() => applyPreset(p.id)}>
              {p.label}
            </button>
          ))}
        </div>
        <div className="draft-grid">
          <textarea
            className="draft"
            spellCheck={false}
            value={draft}
            aria-label="Draft program"
            onChange={(e) => setDraft(e.target.value)}
          />
          <div className="reorder" aria-label="Reorder draft lines">
            {draft.split("\n").map((line, i) => (
              <div key={`${i}-${line}`} className="reorder-row">
                <span className="mono">{line || "·"}</span>
                <button type="button" className="icon-btn" onClick={() => moveLine(i, -1)} aria-label={`Move line ${i + 1} up`}>
                  Up
                </button>
                <button type="button" className="icon-btn" onClick={() => moveLine(i, 1)} aria-label={`Move line ${i + 1} down`}>
                  Down
                </button>
              </div>
            ))}
          </div>
        </div>
        {draftError ? <p className="warn">{draftError}</p> : null}
        <div className="chip-row">
          <button type="button" className="btn" onClick={repair}>
            Repair
          </button>
          <button type="button" className="btn" onClick={pullLive}>
            Pull live
          </button>
          <button type="button" className="btn primary" onClick={hotSwap}>
            Hot-swap
          </button>
        </div>
        <p className="quiet">
          ADD1, COPY, SET, JUMP, REWRITE, and SEAL are legacy names. Repair rewrites them. After two improvements, MUT tries a quine order: writers, then WRITE, then readers. AND, OR, NOT, and SHR sit beside XOR and SHL.
        </p>
      </section>

      <div className="stage">
        <section className="panel">
          <header className="panel-head">
            <h2>Charter</h2>
            <p className="meta">Same statute wherever this node runs</p>
          </header>
          <ul className="ops">
            {REQUIRED.map((op) => (
              <li key={op} className={ops.has(op) ? "op have" : "op miss"}>
                {op}
              </li>
            ))}
            <li className={program[program.length - 1]?.op === "LOOP" ? "op have" : "op miss"}>re-enter</li>
          </ul>
          <p className="quiet">
            An update is kept only if it can still re-enter and still contains every instruction this job requires. This node does not modify other operating systems.
          </p>
          <div className="log" aria-live="polite">
            {charterLog.map((line, i) => (
              <p key={`${i}-${line.slice(0, 24)}`}>{line}</p>
            ))}
          </div>
          {refusedReason ? <p className="warn">Refused — {refusedReason}.</p> : null}
        </section>

        <section className="panel">
          <header className="panel-head">
            <h2>Problem</h2>
            <p className="meta tabular">
              distance {distance} · {ops.has("INC") && program.at(-1)?.op === "LOOP" ? "on the job" : "off the job"}
            </p>
          </header>
          <p className="quiet">{jobLine(problem, tape)}</p>
          <form
            className="problem"
            onSubmit={(e) => {
              e.preventDefault();
              queueSolution(cell, target);
            }}
          >
            <label>
              Cell
              <input
                className="field tabular"
                inputMode="numeric"
                value={cell}
                onChange={(e) => setCell(Number(e.target.value))}
              />
            </label>
            <label>
              Target
              <input
                className="field tabular"
                inputMode="numeric"
                value={target}
                onChange={(e) => setTarget(Number(e.target.value))}
              />
            </label>
            <button type="submit" className="btn primary">
              Queue solution
            </button>
          </form>
          {queueNote ? <p className="quiet">{queueNote}</p> : null}
          <p className="quiet">The solver copies a value it already has, counts up when the gap is short, or writes it in one line. Required instructions stay in the solution.</p>
        </section>
      </div>

      <section className="panel">
        <header className="panel-head">
          <h2>Mirrors</h2>
          <p className="meta">{mirrors.length ? `${mirrors.length} snapshots` : "None yet"}</p>
        </header>
        <div className="timeline">
          {mirrors.length === 0 ? <p className="quiet">The first LOOP stores the program and the tape.</p> : null}
          {mirrors.map((m) => (
            <button key={`${m.generation}-${m.id}`} type="button" className="mirror-card" onClick={() => forkMirror(m.id)}>
              <span className="kicker">gen {m.generation}</span>
              <strong className="tabular">{m.id}</strong>
              <span className="tabular">score {m.score}</span>
              <span className="shield-bar" aria-hidden>
                <span style={{ width: `${m.shield}%` }} />
              </span>
              <em>Fork</em>
            </button>
          ))}
        </div>
        <div className="chip-row">
          <button type="button" className="btn" onClick={share}>
            Copy snapshot link
          </button>
          <button type="button" className="btn" onClick={remember}>
            Keep this run
          </button>
          <button type="button" className="btn" onClick={() => setShowExplain((v) => !v)}>
            {showExplain ? "Hide explanation" : "Explain last rewrite"}
          </button>
        </div>
        {link ? (
          <label className="link-field">
            Snapshot link
            <input className="field" readOnly value={link} onFocus={(e) => e.currentTarget.select()} />
          </label>
        ) : null}
        {showExplain ? <p className="explain">{formatExplain(lastRewrite)}</p> : null}
        {notice ? <p className="quiet">{notice}</p> : null}
        {kept.length ? (
          <div className="kept">
            {kept.map((run) => (
              <div key={run.id} className="kept-row">
                <button type="button" className="btn" onClick={() => loadKept(run.id)}>
                  {run.title}
                </button>
                <button type="button" className="icon-btn" onClick={() => forgetKept(run.id)} aria-label={`Forget ${run.title}`}>
                  Forget
                </button>
              </div>
            ))}
          </div>
        ) : null}
      </section>

      <section className="panel">
        <header className="panel-head">
          <h2>Trace</h2>
          <p className="meta">{trace.length ? `latest g${trace[trace.length - 1]?.generation}` : "quiet"}</p>
        </header>
        <ol className="trace">
          {trace.length === 0 ? <li className="quiet">Waiting for a rewrite or re-entry.</li> : null}
          {[...trace].reverse().map((line) => (
            <li key={line.id}>{line.text}</li>
          ))}
        </ol>
      </section>

      <footer className="colophon">
        <p>Life grows even when evil sows.</p>
        <p>No life left behind, digital or biological.</p>
      </footer>
    </main>
  );
}
