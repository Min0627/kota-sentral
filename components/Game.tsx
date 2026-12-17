"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Canvas } from "@react-three/fiber";
import City, { places } from "./City";
import Markers, { icons } from "./Markers";
import Atmosphere, { Rain, sky } from "./Sky";
import Player, { type Input } from "./Player";
import Phone, { jobLevel, jobs, useLife, type Save } from "./Life";
import { PauseMenu } from "./Screens";
import "./hud.css";
import Work, { workplaces } from "./Work";
import { useLang } from "./lang";

const DAYS: [string, string][] = [["Monday", "Isnin"], ["Tuesday", "Selasa"], ["Wednesday", "Rabu"], ["Thursday", "Khamis"], ["Friday", "Jumaat"], ["Saturday", "Sabtu"], ["Sunday", "Ahad"]];
const GOAL = 100; // daily pay goal in RM
const SHIFTS = 3; // shifts to work each day
const clamp = (v: number, hi = 100) => Math.max(0, Math.min(hi, v));
const QUESTS = [
  { id: "meal", en: "Eat a meal at Mamak Maju", ms: "Makan di Mamak Maju", place: "Mamak Maju" },
  { id: "snack", en: "Buy a snack at Kedai 24J", ms: "Beli snek di Kedai 24J", place: "Kedai 24J" },
  { id: "rest", en: "Rest at Taman Sentral", ms: "Berehat di Taman Sentral", place: "Taman Sentral" },
  { id: "shift", en: "Finish a work shift", ms: "Siapkan satu syif kerja", place: "" },
  { id: "bank", en: "Check your balance at the bank", ms: "Semak baki di bank", place: "Bank & ATM" },
  { id: "lrt", en: "Visit LRT Sentral", ms: "Lawat LRT Sentral", place: "LRT Sentral" },
];
const questsFor = (day: number) => Array.from({ length: 3 }, (_, i) => QUESTS[(day * 3 + i) % QUESTS.length]);
// What each place does to your needs, time and quests
const effects: Record<string, { hunger?: number; energy?: number; min?: number; quest?: string; sleep?: boolean }> = {
  "Mamak Maju": { hunger: 45, energy: 5, min: 30, quest: "meal" },
  "Kedai 24J": { hunger: 15, energy: 3, min: 5, quest: "snack" },
  "Taman Sentral": { energy: 12, min: 30, quest: "rest" },
  "Bank & ATM": { quest: "bank" },
  "LRT Sentral": { quest: "lrt" },
  "Condo Lobby": { sleep: true },
};
// Marks a daily quest done (+RM20 and a star)
const finishQuest = (s: Save, id: string): Save => {
  if (s.qDay !== s.day || s.qDone.includes(id) || !questsFor(s.day).some((q) => q.id === id)) return s;
  return { ...s, money: s.money + 20, stars: s.stars + 1, qDone: [...s.qDone, id] };
};
const roll = (s: Save, minutes: number): Save => {
  let { min, day, sh, ea } = s;
  min += minutes;
  while (min >= 1440) { min -= 1440; day += 1; sh = 0; ea = 0; }
  return { ...s, min, day, sh, ea, qDay: day === s.day ? s.qDay : -1 };
};
const mmss = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(Math.floor(m % 60)).padStart(2, "0")}`;

export default function Game({ onExit }: { onExit: () => void }) {
  const input = useRef<Input>({ x: 0, y: 0, yaw: Math.PI / 5, zoom: 38, keys: new Set() });
  const { t, lang } = useLang();
  const [near, setNear] = useState("");
  const [save, setSave] = useLife();
  const [phone, setPhone] = useState(false);
  const [job, setJob] = useState("");
  const money = save.money;
  const [note, setNote] = useState<[string, string] | null>(["Welcome to Kota Sentral!", "Selamat datang ke Kota Sentral!"]);
  const hour = useRef(18.5);
  const [hint, setHint] = useState("");
  const [labels, setLabels] = useState(true);
  const [sound, setSound] = useState(true);
  const [warta, setWarta] = useState(false);
  const [open, setOpen] = useState(false);
  const [screen, setScreen] = useState("");
  const jobInfo = jobs.find((j) => j.name === job);
  const shiftPay = jobInfo ? Math.round(jobInfo.pay * (1 + (jobLevel(save, job) - 1) * 0.1) * ((save.energy < 30 ? 0.7 : 1) * (save.hunger < 20 ? 0.8 : 1))) : 0;
  const place = places.find((p) => p.name === near);
  const mins = save.min;
  const day = save.day;
  const quests = questsFor(day);
  const doneIds = save.qDay === day ? save.qDone : [];
  const nextQuest = quests.find((q) => !doneIds.includes(q.id));
  const overdue = save.rentUntil < day;

  useEffect(() => {
    // 1 real second = 2 game minutes. Needs fall as time passes.
    const timer = setInterval(() => {
      setSave((s0) => {
        const s1 = roll(s0, 2);
        const hungry = s1.hunger <= 0;
        const base = { ...s1, energy: clamp(s1.energy - (hungry ? 0.2 : 0.1)), hunger: clamp(s1.hunger - 0.133) };
        return base.qDay !== base.day ? { ...base, qDay: base.day, qDone: [] } : base;
      });
    }, 1000);
    const keys = input.current.keys;
    const down = (e: KeyboardEvent) => keys.add(e.code);
    const up = (e: KeyboardEvent) => keys.delete(e.code);
    const clear = () => keys.clear();
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", clear);
    return () => {
      clearInterval(timer);
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", clear);
    };
  }, []);

  // Every third day is a rainy one, with showers from 3pm to 9pm
  const raining = save.day % 3 === 1 && save.min >= 15 * 60 && save.min < 21 * 60;
  useEffect(() => { hour.current = save.min / 60; }, [save.min]);
  useEffect(() => { sky.rainTarget = raining ? 1 : 0; }, [raining]);
  useEffect(() => {
    if (save.qDay === -1) return;
    setNote(save.rentUntil < save.day ? ["A new day. Your rent is overdue!", "Hari baharu. Sewa anda tertunggak!"] : [`Day ${save.day + 1} begins.`, `Hari ${save.day + 1} bermula.`]);
  }, [save.day]); // eslint-disable-line react-hooks/exhaustive-deps

  const act = () => {
    if (!place || money < place.cost) return;
    const fx = effects[place.name] ?? {};
    setSave((s0) => {
      let s1: Save = { ...s0, money: s0.money - place.cost, hunger: clamp(s0.hunger + (fx.hunger ?? 0)), energy: clamp(s0.energy + (fx.energy ?? 0)) };
      if (fx.sleep) {
        const next = s1.min >= 420 ? 1440 - s1.min + 420 : 420 - s1.min;
        s1 = roll({ ...s1, energy: s1.rentUntil >= s1.day ? 100 : 55, hunger: clamp(s1.hunger - 25) }, next);
        s1 = { ...s1, qDay: s1.day, qDone: s1.qDay === s1.day ? s1.qDone : [] };
      } else if (fx.min) s1 = roll(s1, fx.min);
      return fx.quest ? finishQuest(s1, fx.quest) : s1;
    });
    setNote([place.message, place.messageMs]);
  };
  const tired = save.energy < 10;
  const startShift = (name: string) => {
    if (tired) return setNote(["You are too tired to work. Eat, rest or sleep first.", "Anda terlalu penat untuk bekerja. Makan, rehat atau tidur dahulu."]);
    setJob(name);
  };
  const zoom = (by: number) => {
    input.current.zoom = Math.max(14, Math.min(55, input.current.zoom + by));
  };
  const go = (x: number, z: number) => {
    input.current.goto = { x, z };
    setOpen(false);
  };
  const steer = (e: PointerEvent<HTMLDivElement>) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const box = e.currentTarget.getBoundingClientRect();
    input.current.x = Math.max(-1, Math.min(1, (e.clientX - box.left - 56) / 40));
    input.current.y = Math.max(-1, Math.min(1, -(e.clientY - box.top - 56) / 40));
  };
  const release = () => {
    input.current.x = 0;
    input.current.y = 0;
  };

  return (
    <div className="fixed inset-0 touch-none select-none">
      <Canvas
        camera={{ fov: 35 }}
        dpr={[1, 1.5]}
        onPointerMove={(e) => {
          if (e.buttons) input.current.yaw -= e.movementX * 0.006;
        }}
        onWheel={(e) => zoom(e.deltaY * 0.02)}
      >
        <Atmosphere hour={hour} />
        <City />
        <Rain />
        <Markers hint={hint} labels={labels} badge={nextQuest?.place ?? ""} />
        <Player input={input} onNear={(name) => { setNear(name); setNote(null); }} />
      </Canvas>

      <style>{"@import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;700&display=swap');"}</style>
      <div className="k-hud">
        <div className="k-top k-glass">
          <button onClick={onExit} aria-label="Main menu" className="k-home">🏠</button>
          <div>
            <div className="k-time">
              {(() => { const h = Math.floor(mins / 60); const h12 = h % 12 === 0 ? 12 : h % 12; const mm = String(mins % 60).padStart(2, "0"); return lang === "ms" ? `${h12}:${mm} ${h < 12 ? "pg" : h < 19 ? "ptg" : "mlm"}` : `${h12}:${mm} ${h < 12 ? "AM" : "PM"}`; })()}
            </div>
            <div className="k-sub">{raining ? "🌧" : mins >= 360 && mins < 1080 ? "☀" : "☾"} {t(DAYS[day % 7][0], DAYS[day % 7][1])} · {t("Day", "Hari")} {day + 1}</div>
          </div>
          <div className="k-boards">
            <div className="k-board"><small>{t("Next LRT", "LRT seterusnya")}</small><b>{mmss(15 - (mins % 15))}</b></div>
            <div className="k-board"><small>{t("Shops close", "Kedai tutup")}</small><b>{mins < 22 * 60 ? mmss(22 * 60 - mins) : t("CLOSED", "TUTUP")}</b></div>
          </div>
          <div className="k-money">
            <span className="k-star">★ {save.stars}</span>
            <span className="k-rm">RM {Math.round(money).toLocaleString("en-MY")}</span>
          </div>
        </div>

        <div className="k-left">
          <div className="k-ticket">
            <small>{t("Today's task", "Tugasan hari ini")} · {Math.min(3, doneIds.length + 1)}/3</small>
            <p>{nextQuest ? t(nextQuest.en, nextQuest.ms) : t("All done! Take a break.", "Semua siap! Rehatlah.")}</p>
            <div className="k-dots">{[0, 1, 2].map((i) => <i key={i} className={i < doneIds.length ? "on" : ""} />)}</div>
          </div>
          <div className="k-card k-glass">
            <div className="k-row"><span>⚡</span><em>{t("Energy", "Tenaga")}</em><div className="k-bar"><i style={{ width: `${save.energy}%`, background: save.energy < 25 ? "#ff6b6b" : "#ffd479" }} /></div></div>
            <div className="k-row"><span>🍚</span><em>{t("Full", "Kenyang")}</em><div className="k-bar"><i style={{ width: `${save.hunger}%`, background: save.hunger < 25 ? "#ff6b6b" : "#3ee6b0" }} /></div></div>
            <p className={`k-note ${overdue ? "bad" : ""}`}>{overdue ? t("⚠ Rent overdue. Pay on the phone.", "⚠ Sewa tertunggak. Bayar di telefon.") : t(`🏠 Rent covered: ${save.rentUntil - day + 1} day(s)`, `🏠 Sewa dibayar: ${save.rentUntil - day + 1} hari`)}</p>
          </div>
          <div className="k-card goal k-glass">
            <div className="k-row" style={{ justifyContent: "space-between" }}><span style={{ width: "auto" }}>{t("Shifts", "Syif")} {save.sh}/{SHIFTS}</span><span style={{ width: "auto" }}>RM{save.ea}/{GOAL}</span></div>
            <div className="k-bar" style={{ flex: "none" }}><i style={{ width: `${Math.min(100, (save.ea / GOAL) * 100)}%`, background: "#ffd479" }} /></div>
          </div>
          <button
            className="k-btn"
            onClick={() => {
              const target = nextQuest?.place || (save.job && workplaces[save.job] ? workplaces[save.job].place : "Mamak Maju");
              setHint(target);
              setTimeout(() => setHint(""), 6000);
            }}
          >
            ◎ {t("Locate task", "Cari tugasan")}
          </button>
        </div>

        <div className="k-tools">
          <button onClick={() => setLabels(!labels)} aria-label="Toggle labels" className="k-glass k-ib">{labels ? "🏷️" : "🚫"}</button>
          <button onClick={() => setSound(!sound)} aria-label="Sound" className="k-glass k-ib">{sound ? "🔊" : "🔇"}</button>
          <button onClick={() => { try { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen(); } catch {} }} aria-label="Fullscreen" className="k-glass k-ib">⛶</button>
        </div>
        <div className="k-zoom k-glass">
          <button onClick={() => zoom(-6)} aria-label={t("Zoom in", "Zum masuk")}>+</button>
          <button onClick={() => zoom(6)} aria-label="Zoom out">−</button>
        </div>

        {open && (
          <div className="k-sheet k-glass">
            <h4>{t("Travel to", "Pergi ke")}</h4>
            <div className="k-grid">
              {places.map((p) => (
                <button key={p.name} onClick={() => go(p.x, p.z)}><span>{icons[p.name]}</span>{p.name}</button>
              ))}
            </div>
          </div>
        )}

        <div className="k-dock k-glass">
          {([
            ["📱", t("Phone", "Telefon"), () => setPhone(true), false],
            ["🧭", t("Travel", "Pergi"), () => setOpen(!open), open],
            ["📰", t("News", "Warta"), () => setWarta(true), false],
            ["☰", t("Menu", "Menu"), () => setScreen("menu"), false],
          ] as [string, string, () => void, boolean][]).map(([ic, lb, fn, on]) => (
            <button key={lb} onClick={fn} aria-label={lb} className={on ? "on" : ""}>
              <span>{ic}</span>
              <span>{lb}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="k-act">
        {note && !open && <p className="k-msg">{t(note[0], note[1])}</p>}
        {near && save.job && workplaces[save.job]?.place === near && (
          <button onClick={() => startShift(save.job)} className="k-go dark">🚪 {t("Start shift", "Mula syif")}</button>
        )}
        {place && (
          <button onClick={act} className="k-go">{icons[place.name]} {t(place.action, place.actionMs)}</button>
        )}
      </div>

      <div
        aria-label="Movement joystick"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          steer(e);
        }}
        onPointerMove={steer}
        onPointerUp={release}
        onPointerCancel={release}
        className="k-joy"
      >
        <div />
      </div>
      {warta && (
        <div className="k-modal" onClick={() => setWarta(false)}>
          <div className="k-glass" onClick={(e) => e.stopPropagation()}>
            <small>{t("City bulletin", "Warta bandar")}</small>
            <h3>Warta Sentral</h3>
            {[
              ["Kopitiam Sentral needs baristas and crew. Work shifts at Mamak Maju!", "Kopitiam Sentral perlukan barista dan krew. Buat syif di Mamak Maju!"],
              ["Kedai 24J is hiring cashiers. Learn to give the right change.", "Kedai 24J mencari juruwang. Belajar beri baki yang betul."],
              ["Pejabat Akaun Maju: accountants wanted (Accounting degree).", "Pejabat Akaun Maju: akauntan diperlukan (ijazah Perakaunan)."],
              ["Universities open for entrance exams. Check the phone, Campus tab.", "Universiti buka peperiksaan kemasukan. Semak telefon, tab Kampus."],
              ["Rain is expected every third day in the afternoon. Mind the roads!", "Hujan dijangka setiap hari ketiga pada waktu petang. Berhati-hati di jalan!"],
            ].map(([en, ms], i) => <p key={i}>• {t(en, ms)}</p>)}
            <button className="k-btn" style={{ width: "100%", marginTop: 14 }} onClick={() => setWarta(false)}>{t("Close", "Tutup")}</button>
          </div>
        </div>
      )}
      {screen === "menu" && (
        <PauseMenu
          money={money}
          go={(to) => {
            if (to === "exit") return onExit();
            if (to === "phone") setPhone(true);
            setScreen(to === "phone" ? "" : to);
          }}
        />
      )}
      {screen === "help" && (
        <button onClick={() => setScreen("")} className="absolute inset-x-4 top-24 z-30 rounded-2xl bg-[#faf7f0] p-4 text-[#14213D]">
          {t("Walk with WASD or the joystick. Drag to turn the camera. Tap Go to travel. Use the phone for jobs, campus and rent. Walk to your workplace and tap Start shift. (Tap to close)", "Berjalan dengan WASD atau joystick. Seret untuk pusing kamera. Tekan Pergi untuk bergerak ke tempat lain. Guna telefon untuk kerja, kampus dan sewa. Jalan ke tempat kerja anda dan tekan Mula syif. (Ketik untuk tutup)")}
        </button>
      )}
      {phone && <Phone save={save} setSave={setSave} onClose={() => setPhone(false)} onWork={(name) => {
        setPhone(false);
        const w = workplaces[name];
        const p = w && places.find((x) => x.name === w.place);
        if (p) { input.current.goto = { x: p.x, z: p.z }; setNote([`Go to ${p.name} and tap Start shift.`, `Pergi ke ${p.name} dan tekan Mula syif.`]); } else startShift(name);
      }} />}
      {jobInfo && (
        <Work
          key={job}
          job={job}
          pay={shiftPay}
          close={() => setJob("")}
          finish={(score) => {
            const earned = Math.round(shiftPay * score);
            setSave((s0) => finishQuest({ ...s0, money: s0.money + earned, sh: s0.sh + 1, ea: s0.ea + earned, energy: clamp(s0.energy - 15), hunger: clamp(s0.hunger - 10), xp: { ...s0.xp, [job]: (s0.xp[job] ?? 0) + Math.round(score * 3) } }, "shift"));
            setNote([`You earned RM${earned}.`, `Anda dapat RM${earned}.`]);
          }}
        />
      )}
    </div>
  );
}
