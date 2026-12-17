"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Canvas } from "@react-three/fiber";
import City, { places } from "./City";
import Markers, { icons } from "./Markers";
import Player, { type Input } from "./Player";
import Phone, { jobLevel, jobs, useLife } from "./Life";
import { PauseMenu } from "./Screens";
import Work, { workplaces } from "./Work";
import { useLang } from "./lang";

const pill = "rounded-full border-2 border-white/30 bg-[#14455c] font-bold text-white shadow-lg";

export default function Game({ onExit }: { onExit: () => void }) {
  const input = useRef<Input>({ x: 0, y: 0, yaw: Math.PI / 5, zoom: 26, keys: new Set() });
  const { t, lang } = useLang();
  const [near, setNear] = useState("");
  const [save, setSave] = useLife();
  const [phone, setPhone] = useState(false);
  const [job, setJob] = useState("");
  const money = save.money;
  const [note, setNote] = useState<[string, string] | null>(["Welcome to Kota Sentral!", "Selamat datang ke Kota Sentral!"]);
  const [time, setTime] = useState("");
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);
  const [screen, setScreen] = useState("");
  const jobInfo = jobs.find((j) => j.name === job);
  const shiftPay = jobInfo ? Math.round(jobInfo.pay * (1 + (jobLevel(save, job) - 1) * 0.1)) : 0;
  const place = places.find((p) => p.name === near);

  useEffect(() => {
    const tick = () =>
      setTime(new Date().toLocaleString(lang === "ms" ? "ms-MY" : "en-MY", { timeZone: "Asia/Kuala_Lumpur", weekday: "short", hour: "numeric", minute: "2-digit" }));
    tick();
    const timer = setInterval(tick, 10000);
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
  }, [lang]);

  const act = () => {
    if (!place || money < place.cost) return;
    setSave({ ...save, money: money - place.cost });
    setNote([place.message, place.messageMs]);
    if (place.name === "Mamak Maju") setDone(true);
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
        <ambientLight intensity={1.5} color="#fff1d6" />
        <directionalLight position={[30, 50, 20]} intensity={1.9} color="#ffe2b0" />
        <City />
        <Markers />
        <Player input={input} onNear={(name) => { setNear(name); setNote(null); }} />
      </Canvas>

      {/* Top bar */}
      <div className="absolute left-3 top-3 flex flex-col items-start gap-2">
        <div className={`${pill} flex items-center gap-3 px-3 py-2`}>
          <button onClick={onExit} aria-label="Main menu">🏙️</button>
          <span>{time}</span>
          <span className="text-[#ffc933]">RM{money.toFixed(2)}</span>
        </div>
        <div className="rounded-xl border-l-4 border-[#ffc933] bg-[#14455c] px-3 py-2 text-sm text-white">
          {done ? t("✅ Task done: teh tarik", "✅ Tugasan siap: teh tarik") : t("Task: order teh tarik at Mamak Maju", "Tugasan: pesan teh tarik di Mamak Maju")}
        </div>
      </div>

      <button onClick={() => setScreen("menu")} aria-label="Menu" className={`${pill} absolute right-3 top-3 h-14 w-14 text-2xl`}>
        ☰
      </button>

      {/* Zoom and travel */}
      <div className="absolute bottom-6 right-4 flex flex-col items-end gap-2">
        {open &&
          places.map((p) => (
            <button key={p.name} onClick={() => go(p.x, p.z)} className={`${pill} px-4 py-2`}>
              {icons[p.name]} {p.name}
            </button>
          ))}
        <button onClick={() => zoom(-6)} aria-label={t("Zoom in", "Zum masuk")} className={`${pill} h-12 w-12 text-2xl`}>+</button>
        <button onClick={() => zoom(6)} aria-label="Zoom out" className={`${pill} h-12 w-12 text-2xl`}>−</button>
        <button onClick={() => setOpen(!open)} className="h-20 w-20 rounded-full border-4 border-white bg-[#2bc4b0] font-bold text-[#08323a]">
          🧭 {t("Go", "Pergi")}
        </button>
      </div>

      <div className="absolute inset-x-0 bottom-40 mx-auto flex w-fit max-w-[70%] flex-col items-center gap-2">
        {note && <p className="rounded-xl bg-[#faf7f0] px-4 py-2 text-[#14213D]">{t(note[0], note[1])}</p>}
        {near && save.job && workplaces[save.job]?.place === near && (
          <button onClick={() => setJob(save.job)} className={`${pill} px-6 py-3`}>🚪 {t("Start shift", "Mula syif")}</button>
        )}
        {place && (
          <button onClick={act} className="rounded-full bg-[#ffc933] px-6 py-3 font-bold text-[#4a2c00] shadow-lg">
            {icons[place.name]} {t(place.action, place.actionMs)}
          </button>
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
        className="absolute bottom-6 left-6 grid h-28 w-28 place-items-center rounded-full border-2 border-white bg-black/30"
      >
        <div className="h-10 w-10 rounded-full bg-white/80" />
      </div>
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
        if (p) { input.current.goto = { x: p.x, z: p.z }; setNote([`Go to ${p.name} and tap Start shift.`, `Pergi ke ${p.name} dan tekan Mula syif.`]); } else setJob(name);
      }} />}
      {jobInfo && (
        <Work
          key={job}
          job={job}
          pay={shiftPay}
          close={() => setJob("")}
          finish={(score) => {
            const earned = Math.round(shiftPay * score);
            setSave({ ...save, money: save.money + earned, xp: { ...save.xp, [job]: (save.xp[job] ?? 0) + Math.round(score * 3) } });
            setNote([`You earned RM${earned}.`, `Anda dapat RM${earned}.`]);
          }}
        />
      )}
    </div>
  );
}
