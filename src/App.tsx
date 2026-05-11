import { useState, useEffect, useRef, useMemo } from "react";

// ─── DATA ────────────────────────────────────────────────────────────────────

const SESSIONS = [
  {
    id: "A", name: "Session A", focus: "Push",
    subtitle: "Chest · Shoulders · Triceps",
    color: "#FF6B2B",
    why: "Compound chest and shoulder work builds upper-body muscle mass — the #1 driver of a lower metabolic age.",
    circuits: [
      { name: "Circuit 1", exercises: [
        { name: "Seated Bench Press", attach: "Bench press station",       tip: "Lower to mid-chest, press without locking out",            knee: false },
        { name: "Pectoral Fly",       attach: "Fly station",               tip: "Wide open, squeeze chest at close — feel the stretch",     knee: false },
        { name: "Tricep Push-Down",   attach: "Pull handle · High pulley", tip: "Elbows pinned at sides, full extension every rep",          knee: false },
      ]},
      { name: "Circuit 2", exercises: [
        { name: "Upright Row",        attach: "Pull handle · Low pulley",  tip: "Pull to chin level, elbows flare above hands",             knee: false },
        { name: "Front Raise",        attach: "Pull handle · Low pulley",  tip: "Raise to shoulder height only — no momentum",              knee: false },
        { name: "Pulley Ab Crunch",   attach: "Pull handle · High pulley", tip: "Kneel facing machine, crunch elbows to knees, exhale fully",knee: false },
      ]},
    ],
  },
  {
    id: "B", name: "Session B", focus: "Pull + Lower",
    subtitle: "Back · Biceps · Glutes · Quads",
    color: "#2BD4FF",
    why: "Targets your largest muscle groups — maximising calorie burn and hormonal response per session.",
    circuits: [
      { name: "Circuit 1", exercises: [
        { name: "Lat Pull-Down",       attach: "Lat bar · High pulley",     tip: "Pull to upper chest, squeeze shoulder blades down",         knee: false },
        { name: "Seated Bicep Curl",   attach: "Seated bicep station",      tip: "Full range — all the way down, no swinging",                knee: false },
        { name: "Leg Extension",       attach: "Leg extension station",     tip: "Light weight, stop at 90°, no hard lockout",                knee: true  },
      ]},
      { name: "Circuit 2", exercises: [
        { name: "Standing Bicep Curl", attach: "Pull handle · Low pulley",  tip: "Supinate at top — rotate palms up for max contraction",     knee: false },
        { name: "Leg Curl",            attach: "Ankle strap · Low pulley",  tip: "Face machine, curl heel to glute — slow on the way down",   knee: false },
        { name: "Outer Leg Kick",      attach: "Ankle strap · Low pulley",  tip: "Stand side-on, lift leg laterally — outer thigh & glute",   knee: false },
      ]},
    ],
  },
  {
    id: "C", name: "Session C", focus: "Metabolic",
    subtitle: "Full Body · Max Calorie Burn",
    color: "#B2FF2B",
    why: "Alternating upper and lower body back-to-back keeps heart rate elevated — directly attacks metabolic age.",
    circuits: [
      { name: "Circuit 1", exercises: [
        { name: "Seated Bench Press",  attach: "Bench press station",       tip: "Controlled pace — don't rest at the top",                  knee: false },
        { name: "Leg Kick Back",       attach: "Ankle strap · Low pulley",  tip: "Switch sides immediately — squeeze glute at top",           knee: false },
        { name: "Pectoral Fly",        attach: "Fly station",               tip: "Feel the stretch under load — this is where growth happens",knee: false },
      ]},
      { name: "Circuit 2", exercises: [
        { name: "Lat Pull-Down",       attach: "Lat bar · High pulley",     tip: "Explosive pull down, slow 3-second return",                 knee: false },
        { name: "Leg Extension",       attach: "Leg extension station",     tip: "Light weight, controlled range — stop short of full lockout",knee: true  },
        { name: "Oblique Side Bend",   attach: "Pull handle · Low pulley",  tip: "Stand side-on to machine, bend away — feel the oblique",    knee: false },
      ]},
    ],
  },
];

const WEEK_CONFIG = [
  { label: "Wk 1", subtitle: "Base", rounds: 2, rest: 60,  note: "Find your working weight. Controlled tempo — 2s up, 2s down." },
  { label: "Wk 2", subtitle: "Load", rounds: 2, rest: 60,  note: "Add ~10% weight where you hit all reps cleanly. Last 5s should burn." },
  { label: "Wk 3", subtitle: "Push", rounds: 3, rest: 45,  note: "Third round added. Cut rest to 45s — heart rate stays elevated." },
  { label: "Wk 4", subtitle: "Burn", rounds: 3, rest: 30,  note: "30s rest only. Maximum metabolic effect — your peak fat-burn week." },
];

// ─── TIMER SEQUENCE BUILDER ──────────────────────────────────────────────────

function buildSteps(session, rounds, restTime) {
  const steps = [];
  steps.push({
    type: "getready", dur: 5,
    title: "Get Ready!", sub: `${session.name} — ${session.focus}`,
    next: session.circuits[0].exercises[0].name, knee: false,
  });
  session.circuits.forEach((circ, ci) => {
    for (let r = 0; r < rounds; r++) {
      circ.exercises.forEach((ex, ei) => {
        steps.push({
          type: "work", dur: 40,
          title: ex.name, sub: ex.attach, tip: ex.tip, knee: ex.knee,
          meta: `${circ.name} · Round ${r + 1} of ${rounds}`,
        });
        if (ei < circ.exercises.length - 1) {
          steps.push({
            type: "transition", dur: 15,
            title: "Rest", next: circ.exercises[ei + 1].name, sub: "Transition", knee: false,
          });
        }
      });
      const lastRound = r === rounds - 1;
      const lastCircuit = ci === session.circuits.length - 1;
      if (!(lastRound && lastCircuit)) {
        const circBreak = lastRound && !lastCircuit;
        const nextEx = circBreak
          ? session.circuits[ci + 1].exercises[0].name
          : circ.exercises[0].name;
        steps.push({
          type: "rest", dur: restTime,
          title: circBreak ? "Circuit Rest" : "Round Rest",
          sub: circBreak ? `Circuit ${ci + 2} coming up` : `Round ${r + 2} of ${rounds}`,
          next: nextEx, knee: false,
        });
      }
    }
  });
  steps.push({ type: "complete", dur: 0, title: "Done! 💪", sub: "Workout complete", knee: false });
  return steps;
}

// ─── ROOT COMPONENT ──────────────────────────────────────────────────────────

export default function App() {
  const [weekIdx,    setWeekIdx]    = useState(0);
  const [sessionIdx, setSessionIdx] = useState(0);
  const [view,       setView]       = useState("program"); // "program" | "timer"
  const [expanded,   setExpanded]   = useState({ 0: true, 1: true });

  // timer state
  const [stepIdx,    setStepIdx]    = useState(0);
  const [timeLeft,   setTimeLeft]   = useState(5);
  const [isRunning,  setIsRunning]  = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const [voiceOn,    setVoiceOn]    = useState(true);

  const intervalRef  = useRef(null);
  const voiceRef     = useRef(true);
  const announcedRef = useRef(new Set());
  const stepRef      = useRef(null);
  const speakRef     = useRef(null);

  const wc      = WEEK_CONFIG[weekIdx];
  const session = SESSIONS[sessionIdx];
  const rounds  = wc.rounds;

  const steps = useMemo(() => buildSteps(session, wc.rounds, wc.rest), [sessionIdx, weekIdx]);
  const step  = steps[Math.min(stepIdx, steps.length - 1)];
  stepRef.current = step;

  useEffect(() => { voiceRef.current = voiceOn; }, [voiceOn]);

  const speak = (text) => {
    if (!voiceRef.current || !window.speechSynthesis) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.rate = 0.92; u.volume = 1;
      window.speechSynthesis.speak(u);
    } catch (_) {}
  };
  speakRef.current = speak;

  // Reset timer when session or week changes
  useEffect(() => {
    setIsRunning(false); setHasStarted(false);
    setStepIdx(0); setTimeLeft(steps[0].dur);
    announcedRef.current = new Set();
    window.speechSynthesis?.cancel();
  }, [sessionIdx, weekIdx]);

  // Reset timeLeft on step change
  useEffect(() => {
    const s = steps[stepIdx];
    if (s) setTimeLeft(s.dur);
    announcedRef.current = new Set();
  }, [stepIdx]);

  // Voice on step entry
  useEffect(() => {
    if (!hasStarted) return;
    const s = steps[stepIdx];
    if (!s) return;
    const sp = speakRef.current;
    if      (s.type === "work")       sp(s.knee ? `Careful with your knee. ${s.title}` : s.title);
    else if (s.type === "transition") sp(`Rest. Next: ${s.next}`);
    else if (s.type === "rest")       sp(`Rest. ${s.sub}. Next up: ${s.next}`);
    else if (s.type === "complete")   sp("Workout complete! Excellent work today!");
  }, [stepIdx, hasStarted]);

  // Countdown tick
  useEffect(() => {
    if (!isRunning) { clearInterval(intervalRef.current); return; }
    intervalRef.current = setInterval(() => {
      setTimeLeft(prev => {
        const next = prev - 1;
        const s = stepRef.current;
        if (next === 10 && s?.type === "work" && !announcedRef.current.has("10")) {
          announcedRef.current.add("10");
          speakRef.current("Ten seconds");
        }
        if (next === 3 && (s?.type === "rest" || s?.type === "transition" || s?.type === "getready") && !announcedRef.current.has("3")) {
          announcedRef.current.add("3");
          speakRef.current("Three. Two. One. Go!");
        }
        return next < 0 ? 0 : next;
      });
    }, 1000);
    return () => clearInterval(intervalRef.current);
  }, [isRunning]);

  // Advance step when timeLeft hits 0
  useEffect(() => {
    if (timeLeft === 0 && isRunning && step?.type !== "complete") {
      const next = stepIdx + 1;
      if (next < steps.length) setStepIdx(next);
      else setIsRunning(false);
    }
  }, [timeLeft]);

  const handlePlayPause = () => {
    if (step?.type === "complete") return;
    if (!hasStarted) {
      setHasStarted(true);
      const firstWork = steps.find(s => s.type === "work");
      speak(`Starting ${session.name}. Get ready for ${firstWork?.title}`);
    }
    setIsRunning(r => !r);
  };
  const handleReset = () => {
    setIsRunning(false); setHasStarted(false);
    setStepIdx(0); setTimeLeft(steps[0].dur);
    announcedRef.current = new Set();
    window.speechSynthesis?.cancel();
  };
  const handleSkip = () => {
    if (stepIdx < steps.length - 1) setStepIdx(s => s + 1);
  };

  // Ring math
  const R      = 85;
  const CIRC   = 2 * Math.PI * R;
  const frac   = step.dur > 0 ? timeLeft / step.dur : 1;
  const offset = CIRC * (1 - frac);

  const STEP_COLORS = { work: session.color, transition: "#666", rest: "#4A9EFF", getready: "#AAFFAA", complete: "#B2FF2B" };
  const STEP_LABELS = { work: "WORK", transition: "TRANSITION", rest: "REST", getready: "GET READY", complete: "COMPLETE" };
  const stepColor   = STEP_COLORS[step?.type] || session.color;

  const workDone  = steps.slice(0, stepIdx + (step?.type === "work" ? 1 : 0)).filter(s => s.type === "work").length;
  const workTotal = steps.filter(s => s.type === "work").length;
  const nextStep  = steps[stepIdx + 1];
  const isComplete = step?.type === "complete";

  const mins = Math.floor(timeLeft / 60);
  const secs = String(timeLeft % 60).padStart(2, "0");
  const totalMin = Math.round(steps.reduce((a, s) => a + s.dur, 0) / 60);

  return (
    <div style={{ minHeight: "100vh", background: "#0D0D0D", fontFamily: "'DM Sans', sans-serif", color: "#EEE9E2", userSelect: "none" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600;700&family=Bebas+Neue&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        .btn { cursor: pointer; border: none; transition: all .15s; -webkit-tap-highlight-color: transparent; background: none; }
        .btn:active { transform: scale(.94); }
        .exrow:hover { background: rgba(255,255,255,.03) !important; }
      `}</style>

      {/* ── HEADER ── */}
      <div style={{ padding: "20px 18px 14px", borderBottom: "1px solid #1C1C1C" }}>
        <div style={{ fontSize: 9, letterSpacing: 4, color: "#555", textTransform: "uppercase", marginBottom: 6 }}>
          Home Gym · Full Program
        </div>
        <div style={{ fontFamily: "'Bebas Neue'", fontSize: 40, lineHeight: .9, letterSpacing: 1 }}>
          4-WEEK<br /><span style={{ color: session.color }}>METABOLIC</span><br />STRENGTH
        </div>
        <div style={{ marginTop: 12, display: "flex", flexWrap: "wrap", gap: 6 }}>
          {["Intermediate", "3×/week", "40s Work / " + wc.rest + "s Rest", "Knee-Safe"].map(t => (
            <span key={t} style={{ fontSize: 10, fontWeight: 500, letterSpacing: 1, textTransform: "uppercase", background: "#1A1A1A", border: "1px solid #2A2A2A", color: "#666", padding: "4px 9px", borderRadius: 4 }}>{t}</span>
          ))}
        </div>
      </div>

      {/* ── WEEK SELECTOR ── */}
      <div style={{ padding: "14px 18px 0", display: "flex", gap: 7 }}>
        {WEEK_CONFIG.map((w, i) => (
          <button key={i} className="btn" onClick={() => setWeekIdx(i)} style={{
            flex: 1, padding: "9px 4px", borderRadius: 7,
            background: weekIdx === i ? "#EEE9E2" : "#171717",
            color: weekIdx === i ? "#0D0D0D" : "#555",
            fontWeight: 700, fontSize: 11, letterSpacing: .5, textTransform: "uppercase", textAlign: "center"
          }}>
            <div>{w.label}</div>
            <div style={{ fontSize: 9, fontWeight: 400, opacity: .5, marginTop: 1 }}>{w.subtitle}</div>
          </button>
        ))}
      </div>

      {/* Week note */}
      <div style={{ margin: "10px 18px 0", padding: "10px 13px", background: "#131313", borderRadius: 8, borderLeft: `3px solid ${session.color}` }}>
        <div style={{ fontSize: 11, color: "#666", lineHeight: 1.6 }}>{wc.note}</div>
      </div>

      {/* ── SESSION TABS ── */}
      <div style={{ padding: "12px 18px 0", display: "flex", gap: 7 }}>
        {SESSIONS.map((s, i) => (
          <button key={s.id} className="btn" onClick={() => setSessionIdx(i)} style={{
            flex: 1, padding: "12px 4px", borderRadius: 8, textAlign: "center",
            background: sessionIdx === i ? s.color : "#171717",
            color: sessionIdx === i ? "#0D0D0D" : "#555",
            fontWeight: 700, fontSize: 13,
            border: sessionIdx === i ? "none" : "1px solid #222"
          }}>
            <div>{s.name}</div>
            <div style={{ fontSize: 9, fontWeight: 600, marginTop: 2, opacity: sessionIdx === i ? .7 : .5, textTransform: "uppercase", letterSpacing: .5 }}>{s.focus}</div>
          </button>
        ))}
      </div>

      {/* ── VIEW TOGGLE ── */}
      <div style={{ margin: "12px 18px 0", display: "flex", background: "#141414", borderRadius: 10, padding: 4, border: "1px solid #222" }}>
        {["program", "timer"].map(v => (
          <button key={v} className="btn" onClick={() => setView(v)} style={{
            flex: 1, padding: "9px", borderRadius: 7,
            background: view === v ? "#272727" : "transparent",
            color: view === v ? "#EEE9E2" : "#555",
            fontWeight: 700, fontSize: 12, letterSpacing: 1, textTransform: "uppercase",
            border: view === v ? "1px solid #333" : "1px solid transparent",
            display: "flex", alignItems: "center", justifyContent: "center", gap: 6
          }}>
            {v === "program" ? "📋 Program" : `⏱ Timer${isRunning ? " ●" : hasStarted && !isComplete ? " ⏸" : ""}`}
          </button>
        ))}
      </div>

      {/* ══════════════════════════════════════════
           PROGRAM VIEW
      ══════════════════════════════════════════ */}
      {view === "program" && (
        <div style={{ padding: "14px 18px 0" }}>

          {/* Session why */}
          <div style={{ padding: "10px 13px", background: "#141414", borderRadius: 8, border: "1px solid #1E1E1E", marginBottom: 12 }}>
            <div style={{ fontSize: 11, color: "#555", fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, marginBottom: 4 }}>{session.subtitle}</div>
            <div style={{ fontSize: 12, color: "#666", lineHeight: 1.6 }}>
              <span style={{ color: session.color, fontWeight: 600 }}>Goal: </span>{session.why}
            </div>
          </div>

          {/* Circuits */}
          {session.circuits.map((circ, ci) => {
            const isOpen = expanded[ci] !== false;
            return (
              <div key={ci} style={{ marginBottom: 10 }}>
                <div className="btn" onClick={() => setExpanded(p => ({ ...p, [ci]: !isOpen }))} style={{
                  width: "100%", padding: "13px 15px",
                  background: "#161616", border: "1px solid #252525",
                  borderRadius: isOpen ? "8px 8px 0 0" : "8px",
                  display: "flex", justifyContent: "space-between", alignItems: "center", textAlign: "left"
                }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 15 }}>{circ.name}</div>
                    <div style={{ fontSize: 11, color: session.color, fontWeight: 600, marginTop: 3, letterSpacing: .5 }}>
                      × {rounds} rounds · 40s per exercise · {wc.rest}s rest
                    </div>
                  </div>
                  <div style={{ color: "#444", fontSize: 22, fontWeight: 200 }}>{isOpen ? "−" : "+"}</div>
                </div>

                {isOpen && (
                  <div style={{ border: "1px solid #252525", borderTop: "none", borderRadius: "0 0 8px 8px", overflow: "hidden" }}>
                    {circ.exercises.map((ex, ei) => (
                      <div key={ei} className="exrow" style={{
                        padding: "13px 15px",
                        borderBottom: ei < circ.exercises.length - 1 ? "1px solid #1A1A1A" : "none",
                        display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12,
                        background: ex.knee ? "#120E09" : "transparent"
                      }}>
                        <div style={{ flex: 1 }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                            <div style={{
                              width: 22, height: 22, borderRadius: "50%",
                              background: ex.knee ? "#E09050" : session.color,
                              color: "#0D0D0D", fontSize: 10, fontWeight: 800,
                              display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0
                            }}>{ei + 1}</div>
                            <div style={{ fontWeight: 700, fontSize: 14 }}>{ex.name}</div>
                            {ex.knee && (
                              <span style={{ fontSize: 9, background: "#3D2200", color: "#E09050", padding: "2px 6px", borderRadius: 3, fontWeight: 700, letterSpacing: .5 }}>KNEE CARE</span>
                            )}
                          </div>
                          <div style={{ fontSize: 11, color: "#505050", paddingLeft: 30 }}>🔗 {ex.attach}</div>
                          <div style={{ fontSize: 11, color: ex.knee ? "#9A6030" : "#444", paddingLeft: 30, marginTop: 3, fontStyle: "italic" }}>💡 {ex.tip}</div>
                        </div>
                        <div style={{
                          background: "#1A1A1A", border: `1px solid ${ex.knee ? "#FF903044" : session.color + "44"}`,
                          borderRadius: 6, padding: "5px 10px",
                          fontSize: 11, fontWeight: 700, color: ex.knee ? "#E09050" : session.color,
                          whiteSpace: "nowrap", textAlign: "center", flexShrink: 0
                        }}>40s</div>
                      </div>
                    ))}
                    <div style={{ padding: "9px 15px", background: "#111", borderTop: "1px solid #1A1A1A", fontSize: 11, color: "#444" }}>
                      ⏱ Rest <span style={{ color: "#666", fontWeight: 600 }}>{wc.rest}s</span> after completing all 3 exercises, then repeat
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {/* 4-week table */}
          <div style={{ padding: "14px", background: "#131313", borderRadius: 8, border: "1px solid #1E1E1E", marginBottom: 10 }}>
            <div style={{ fontSize: 10, fontWeight: 700, color: "#555", letterSpacing: 2, textTransform: "uppercase", marginBottom: 10 }}>4-Week Progression</div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 1, borderRadius: 6, overflow: "hidden" }}>
              {[["Week","Rounds","Work","Rest"],["Wk 1","2","40s","60s"],["Wk 2","2","40s","60s"],["Wk 3","3","40s","45s"],["Wk 4","3","40s","30s"]].map((row, ri) =>
                row.map((cell, ci) => (
                  <div key={`${ri}-${ci}`} style={{
                    padding: "8px 6px", textAlign: "center",
                    background: ri === 0 ? "#1C1C1C" : ri === weekIdx + 1 ? session.color + "22" : "#141414",
                    fontSize: ri === 0 ? 9 : 12,
                    fontWeight: ri === 0 ? 600 : ri === weekIdx + 1 ? 700 : 400,
                    color: ri === 0 ? "#555" : ri === weekIdx + 1 ? session.color : "#555",
                    letterSpacing: ri === 0 ? 1 : 0, textTransform: ri === 0 ? "uppercase" : "none"
                  }}>{cell}</div>
                ))
              )}
            </div>
          </div>

          {/* Schedule */}
          <div style={{ padding: "14px", background: "#131313", borderRadius: 8, border: "1px solid #1E1E1E", marginBottom: 28 }}>
            <div style={{ fontSize: 10, fontWeight: 700, color: "#555", letterSpacing: 2, textTransform: "uppercase", marginBottom: 10 }}>Weekly Schedule</div>
            <div style={{ display: "flex", gap: 5 }}>
              {["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map((day, di) => {
                const map = { 0: "A", 2: "B", 4: "C" };
                const isOn = di in map;
                return (
                  <div key={day} style={{
                    flex: 1, padding: "8px 2px", borderRadius: 6, textAlign: "center",
                    background: isOn ? session.color + "18" : "#161616",
                    border: isOn ? `1px solid ${session.color}44` : "1px solid #1E1E1E"
                  }}>
                    <div style={{ fontSize: 8, color: isOn ? session.color : "#333", fontWeight: 700, letterSpacing: .5, textTransform: "uppercase" }}>{day}</div>
                    <div style={{ fontSize: 14, fontWeight: 800, color: isOn ? session.color : "#2A2A2A", marginTop: 3 }}>{isOn ? map[di] : "—"}</div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════
           TIMER VIEW
      ══════════════════════════════════════════ */}
      {view === "timer" && (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", padding: "22px 18px 0" }}>

          {/* Voice + duration */}
          <div style={{ width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
            <button className="btn" onClick={() => setVoiceOn(v => !v)} style={{
              padding: "7px 13px", borderRadius: 8,
              border: `1px solid ${voiceOn ? "#2E2E2E" : "#4A1A0A"}`,
              background: voiceOn ? "#181818" : "#1E0E08",
              fontSize: 12, color: voiceOn ? "#888" : "#E07040", fontWeight: 600
            }}>
              {voiceOn ? "🔊 Voice On" : "🔇 Voice Off"}
            </button>
            <div style={{ fontSize: 11, color: "#444", background: "#141414", border: "1px solid #222", borderRadius: 6, padding: "5px 10px" }}>
              ~{totalMin} min total
            </div>
          </div>

          {/* Ring */}
          <div style={{ position: "relative", width: 214, height: 214 }}>
            <svg width="214" height="214" style={{ transform: "rotate(-90deg)" }}>
              <circle cx="107" cy="107" r={R} fill="none" stroke="#1C1C1C" strokeWidth="12" />
              <circle cx="107" cy="107" r={R} fill="none"
                stroke={stepColor} strokeWidth="12" strokeLinecap="round"
                strokeDasharray={CIRC} strokeDashoffset={offset}
                style={{ transition: step.type === "work" ? "stroke-dashoffset 0.95s linear" : "stroke-dashoffset 0.5s ease, stroke 0.3s" }}
              />
            </svg>
            <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
              <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: 3, textTransform: "uppercase", color: stepColor, marginBottom: 4 }}>
                {STEP_LABELS[step?.type] || ""}
              </div>
              {isComplete
                ? <div style={{ fontFamily: "'Bebas Neue'", fontSize: 44, color: stepColor, letterSpacing: 2 }}>DONE!</div>
                : <div style={{ fontFamily: "'Bebas Neue'", fontSize: mins > 0 ? 52 : 66, lineHeight: 1, color: "#EEE9E2", letterSpacing: 2 }}>
                    {mins > 0 ? `${mins}:${secs}` : timeLeft}
                  </div>
              }
              <div style={{ fontSize: 9, color: "#444", marginTop: 4, letterSpacing: 1 }}>
                {!isComplete && `${workDone} / ${workTotal} sets`}
              </div>
            </div>
          </div>

          {/* Exercise info */}
          <div style={{ textAlign: "center", marginTop: 10, maxWidth: 300 }}>
            <div style={{ fontSize: 20, fontWeight: 700, lineHeight: 1.25, color: step.knee ? "#E09050" : "#EEE9E2" }}>
              {step.title}
              {step.knee && (
                <span style={{ fontSize: 9, background: "#3D2200", color: "#E09050", padding: "2px 6px", borderRadius: 3, marginLeft: 8, verticalAlign: "middle", fontWeight: 700, letterSpacing: 1 }}>KNEE CARE</span>
              )}
            </div>
            {step.sub && !isComplete && <div style={{ fontSize: 11, color: "#505050", marginTop: 5 }}>🔗 {step.sub}</div>}
            {step.tip && <div style={{ fontSize: 11, color: "#484848", marginTop: 5, fontStyle: "italic", lineHeight: 1.5 }}>💡 {step.tip}</div>}
            {step.meta && <div style={{ fontSize: 11, color: stepColor + "BB", marginTop: 6, fontWeight: 600, letterSpacing: .5 }}>{step.meta}</div>}
            {(step.type === "rest" || step.type === "transition") && step.next && (
              <div style={{ marginTop: 12, padding: "8px 18px", background: "#141414", borderRadius: 8, border: `1px solid ${stepColor}33`, display: "inline-block" }}>
                <div style={{ fontSize: 9, color: "#444", letterSpacing: 2, textTransform: "uppercase", marginBottom: 3 }}>Next Up</div>
                <div style={{ fontSize: 14, fontWeight: 700, color: stepColor }}>{step.next}</div>
              </div>
            )}
            {step.type === "work" && nextStep && (
              <div style={{ marginTop: 10, padding: "7px 14px", background: "#141414", borderRadius: 8, border: "1px solid #1E1E1E", display: "inline-block" }}>
                <div style={{ fontSize: 9, color: "#3A3A3A", letterSpacing: 2, textTransform: "uppercase", marginBottom: 2 }}>After this</div>
                <div style={{ fontSize: 12, color: "#555" }}>
                  {nextStep.type === "rest"       ? `🛑 Rest ${nextStep.dur}s` :
                   nextStep.type === "transition" ? `⏱ 15s → ${nextStep.next}` :
                   nextStep.type === "work"       ? `▶ ${nextStep.title}` : nextStep.title}
                </div>
              </div>
            )}
          </div>

          {/* Controls */}
          <div style={{ display: "flex", gap: 18, marginTop: 22, alignItems: "center" }}>
            <button className="btn" onClick={handleReset} style={{
              width: 50, height: 50, borderRadius: "50%",
              background: "#181818", border: "1px solid #2E2E2E",
              fontSize: 22, color: "#555",
              display: "flex", alignItems: "center", justifyContent: "center"
            }}>↺</button>
            <button className="btn" onClick={handlePlayPause} style={{
              width: 76, height: 76, borderRadius: "50%",
              background: isComplete ? "#1A1A1A" : stepColor,
              color: "#0D0D0D", fontSize: 30,
              display: "flex", alignItems: "center", justifyContent: "center",
              boxShadow: !isComplete ? `0 0 28px ${stepColor}55` : "none",
              opacity: isComplete ? .3 : 1
            }}>{isRunning ? "⏸" : "▶"}</button>
            <button className="btn" onClick={handleSkip} style={{
              width: 50, height: 50, borderRadius: "50%",
              background: "#181818", border: "1px solid #2E2E2E",
              fontSize: 20, color: "#555",
              display: "flex", alignItems: "center", justifyContent: "center"
            }}>⏭</button>
          </div>
          <div style={{ fontSize: 10, color: "#2E2E2E", marginTop: 8, letterSpacing: .5 }}>↺ Reset &nbsp; ▶ Play/Pause &nbsp; ⏭ Skip</div>

          {/* Progress bar */}
          <div style={{ width: "100%", marginTop: 20, paddingBottom: 28 }}>
            <div style={{ height: 5, background: "#181818", borderRadius: 3, overflow: "hidden" }}>
              <div style={{
                height: "100%", borderRadius: 3,
                background: `linear-gradient(90deg, ${session.color}88, ${session.color})`,
                width: `${workTotal > 0 ? (workDone / workTotal) * 100 : 0}%`,
                transition: "width .5s ease"
              }} />
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", marginTop: 6 }}>
              <div style={{ fontSize: 10, color: "#3A3A3A" }}>{workDone} sets done</div>
              <div style={{ fontSize: 10, color: "#3A3A3A" }}>{workTotal - workDone} remaining</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}