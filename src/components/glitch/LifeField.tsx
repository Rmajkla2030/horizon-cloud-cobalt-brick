import { useEffect, useRef, type PointerEvent } from "react";
import { useRuntime } from "@/lib/glitch/store";

function paint(canvas: HTMLCanvasElement, life: number[], marks: number[], w: number, h: number, breathe: boolean) {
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
  const pulse = breathe ? 0.55 + 0.45 * Math.sin(performance.now() / 420) : 1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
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
        ctx.globalAlpha = mark === 1 ? 1 : 0.78 + 0.22 * pulse;
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.globalAlpha = 1;
      } else if (mark === 2) {
        ctx.fillStyle = copper;
        ctx.globalAlpha = 0.35;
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
}

export function LifeField() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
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

  useEffect(() => {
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

  function cellFromEvent(e: PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = Math.floor(((e.clientX - rect.left) / rect.width) * lifeW);
    const y = Math.floor(((e.clientY - rect.top) / rect.height) * lifeH);
    placeStamp(Math.max(0, Math.min(lifeW - 1, x)), Math.max(0, Math.min(lifeH - 1, y)));
  }

  function record() {
    const canvas = canvasRef.current;
    if (!canvas || typeof MediaRecorder === "undefined" || !canvas.captureStream) {
      useRuntime.setState({ notice: "This browser cannot record the grid." });
      return;
    }
    const types = ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"];
    const mime = types.find((t) => MediaRecorder.isTypeSupported(t));
    if (!mime) {
      useRuntime.setState({ notice: "This browser cannot record the grid." });
      return;
    }
    const stream = canvas.captureStream(12);
    const rec = new MediaRecorder(stream, { mimeType: mime });
    const chunks: Blob[] = [];
    rec.ondataavailable = (ev) => {
      if (ev.data.size) chunks.push(ev.data);
    };
    rec.onstop = () => {
      const url = URL.createObjectURL(new Blob(chunks, { type: mime }));
      const a = document.createElement("a");
      a.href = url;
      a.download = "carrickfergus-life.webm";
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 5000);
      setRecording(false);
      useRuntime.setState({ notice: "Clip saved." });
    };
    setRecording(true);
    rec.start();
    window.setTimeout(() => {
      if (rec.state !== "inactive") rec.stop();
    }, 4000);
  }

  const stamps = [
    ["glider", "Glider"],
    ["blinker", "Blinker"],
    ["toad", "Toad"],
    ["beacon", "Beacon"],
    ["block", "Block"],
    ["hive", "Hive"],
  ] as const;

  return (
    <section className="panel life-panel" aria-label="Life grid">
      <header className="panel-head">
        <h2>Life</h2>
        <p className="meta tabular">
          {liveCount} live · {lifeW}×{lifeH} · B3/S23
        </p>
      </header>
      <p className="quiet">
        An expanding torus. Birth on three neighbors, survival on two or three. A dead pattern is put back from the last living mirror.
      </p>
      <div className={grew ? "life-frame grew" : "life-frame"}>
        <canvas
          ref={canvasRef}
          className="life-canvas"
          onPointerDown={cellFromEvent}
          role="img"
          aria-label={`Conway life grid, ${liveCount} cells alive${stamp ? `, stamping ${stamp}` : ""}`}
        />
      </div>
      <div className="chip-row">
        {stamps.map(([id, label]) => (
          <button key={id} type="button" className={stamp === id ? "chip on" : "chip"} onClick={() => setStamp(id)}>
            {label}
          </button>
        ))}
        <button type="button" className="chip danger" onClick={wound}>
          Wound
        </button>
        <button type="button" className="chip" onClick={record} disabled={recording}>
          {recording ? "Recording…" : "Save 4s clip"}
        </button>
      </div>
      <p className="quiet">{stamp ? `Tap the grid to stamp a ${stamp}.` : "Tap a cell to toggle it. Stamp a pattern, or wound the grid."}</p>
    </section>
  );
}
