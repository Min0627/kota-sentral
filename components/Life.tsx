"use client";

import { useEffect, useMemo, useState } from "react";
import { courseData, entrance } from "./University";
import { courseMs, jobMs, topicMs, useLang } from "./lang";

export type Save = {
  money: number; job: string; xp: Record<string, number>; rent: string;
  uni: string; course: string; gpas: number[]; degrees: string[];
  certs: { course: string; uni: string; cgpa: number }[];
  // living in the city
  day: number; min: number; energy: number; hunger: number; rentUntil: number; stars: number; qDay: number; qDone: string[]; sh: number; ea: number;
};
const start: Save = { money: 5000, job: "", xp: {}, rent: "", uni: "", course: "", gpas: [], degrees: [], certs: [], day: 0, min: 18 * 60 + 30, energy: 90, hunger: 70, rentUntil: 6, stars: 0, qDay: -1, qDone: [], sh: 0, ea: 0 };

// Saved in this browser only, until we add the online database
export function useLife() {
  const [save, setSave] = useState<Save>(() => {
    try {
      const saved: Save = { ...start, ...JSON.parse(localStorage.getItem("kota-save") ?? "{}") };
      // Older saves have degrees without certificate details
      const missing = Math.max(0, saved.degrees.length - saved.certs.length);
      const old = saved.degrees.slice(0, missing).map((course) => ({ course, uni: "", cgpa: 0 }));
      return { ...saved, certs: [...old, ...saved.certs] };
    } catch {
      return start;
    }
  });
  useEffect(() => localStorage.setItem("kota-save", JSON.stringify(save)), [save]);
  return [save, setSave] as const;
}

export const jobs = [
  { name: "Restaurant crew", pay: 70, need: "" },
  { name: "Retail assistant", pay: 75, need: "" },
  { name: "Barista", pay: 80, need: "" },
  { name: "Administrative assistant", pay: 100, need: "" },
  { name: "Customer service executive", pay: 110, need: "" },
  { name: "Marketing executive", pay: 140, need: "Business" },
  { name: "Data analyst", pay: 160, need: "Computer Science" },
  { name: "Software developer", pay: 180, need: "Computer Science" },
  { name: "Accountant", pay: 170, need: "Accounting" },
  { name: "Engineer", pay: 180, need: "Engineering" },
  { name: "Teacher", pay: 150, need: "Education" },
  { name: "Healthcare worker", pay: 160, need: "Nursing" },
];
const courses = Object.keys(courseData);
const unis = Object.keys(entrance);

function Quiz({ title, list, onDone }: { title: string; list: string[]; onDone: (score: number) => void }) {
  const { t } = useLang();
  const [i, setI] = useState(0);
  const [score, setScore] = useState(0);
  const [question, right, ...wrong] = list[i].split("|");
  const options = useMemo(() => list[i].split("|").slice(1).sort(() => Math.random() - 0.5), [list, i]);
  const pick = (answer: string) => {
    const total = score + (answer === right && !wrong.includes(answer) ? 1 : 0);
    if (i + 1 === list.length) return onDone(total);
    setScore(total);
    setI(i + 1);
  };
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm">{title}: {t(`${i + 1} of ${list.length}`, `${i + 1} daripada ${list.length}`)}</p>
      <p className="font-bold">{question}</p>
      {options.map((o) => (
        <button key={o} onClick={() => pick(o)} className="rounded-lg bg-white p-3 text-left">{o}</button>
      ))}
    </div>
  );
}

const button = "rounded-lg bg-[#0F9D8A] px-3 py-2 font-bold text-white disabled:opacity-40";
const tabs = [["Jobs", "Jobs", "Kerja"], ["Campus", "Campus", "Kampus"], ["Home", "Home", "Rumah"]];

export const jobLevel = (save: Save, job: string) => 1 + Math.floor((save.xp[job] ?? 0) / 6);

export default function Phone({ save, setSave, onClose, onWork }: { save: Save; setSave: (s: Save) => void; onClose: () => void; onWork: (job: string) => void }) {
  const { t, tr } = useLang();
  const [tab, setTab] = useState("Jobs");
  const [msg, setMsg] = useState("");
  const [quiz, setQuiz] = useState<{ title: string; list: string[]; done: (n: number) => void } | null>(null);
  const [uni, setUni] = useState(unis[0]);
  const [course, setCourse] = useState(courses[0]);
  const cgpa = save.gpas.length ? save.gpas.reduce((a, b) => a + b, 0) / save.gpas.length : 0;
  const level = (job: string) => jobLevel(save, job);
  const ask = (title: string, list: string[], done: (n: number) => void) =>
    setQuiz({ title, list, done: (n) => { setQuiz(null); done(n); } });

  // Each university has its own questions, plus two from the chosen course
  const enrol = () =>
    ask(t("Entrance exam", "Peperiksaan kemasukan"), [...entrance[uni], ...courseData[course].sems[0].slice(0, 2)], (n) => {
      if (n < 4) return setMsg(t(`You scored ${n}/6. You need 4 to get in. Try again.`, `Anda dapat ${n}/6. Anda perlukan 4 untuk diterima. Cuba lagi.`));
      setSave({ ...save, uni, course, gpas: [] });
      setMsg(t("Accepted! Your first semester is ready.", "Diterima! Semester pertama anda sudah sedia."));
    });

  const sem = save.gpas.length;
  const exam = () =>
    ask(t(`Semester ${sem + 1} exam`, `Peperiksaan Semester ${sem + 1}`), courseData[save.course].sems[sem], (n) => {
      const total = courseData[save.course].sems[sem].length;
      const gpa = (n / total) * 4;
      setSave({ ...save, money: save.money - 800, gpas: [...save.gpas, gpa] });
      setMsg(t(`Semester ${sem + 1}: ${n}/${total} correct, GPA ${gpa.toFixed(2)}`, `Semester ${sem + 1}: ${n}/${total} betul, GPA ${gpa.toFixed(2)}`));
    });

  const withdraw = () => {
    if (!window.confirm(t("Withdraw from your course? Your semesters and fees paid are lost.", "Tarik diri dari kursus? Semester dan yuran yang dibayar akan hilang."))) return;
    setSave({ ...save, uni: "", course: "", gpas: [] });
    setMsg(t("You withdrew from the university. No fees are refunded.", "Anda menarik diri dari universiti. Yuran tidak dikembalikan."));
  };

  const graduate = () => {
    if (cgpa >= 2.5) {
      setSave({
        ...save,
        degrees: [...save.degrees, save.course],
        certs: [...save.certs, { course: save.course, uni: save.uni, cgpa }],
        uni: "", course: "", gpas: [],
      });
      setMsg(t("Congratulations, you graduated!", "Tahniah, anda telah bergraduasi!"));
    } else {
      // Drop the weakest semester so it can be retaken
      setSave({ ...save, gpas: [...save.gpas].sort((a, b) => b - a).slice(0, 3) });
      setMsg(t("CGPA below 2.50. Retake your weakest semester.", "CGPA di bawah 2.50. Ulang semester anda yang paling lemah."));
    }
  };

  return (
    <div className="absolute inset-x-0 bottom-0 top-16 z-20 mx-auto flex max-w-sm flex-col rounded-t-3xl border-4 border-[#14213D] bg-[#FAF7F0] text-[#14213D]">
      <div className="flex gap-2 p-3">
        {tabs.map(([key, en, ms]) => (
          <button key={key} disabled={!!quiz} onClick={() => { setTab(key); setMsg(""); }} className={`flex-1 rounded-full py-2 font-bold ${key === tab ? "bg-[#ffc933]" : "bg-white"}`}>{t(en, ms)}</button>
        ))}
        <button onClick={onClose} aria-label={t("Close phone", "Tutup telefon")} className="px-2 font-bold">✕</button>
      </div>
      <div className="flex flex-1 touch-pan-y flex-col gap-2 overflow-y-auto px-3 pb-4">
        {msg && <p role="status" className="rounded-lg bg-[#ffe9ad] p-2">{msg}</p>}
        {quiz ? (
          <Quiz key={quiz.title} title={quiz.title} list={quiz.list} onDone={quiz.done} />
        ) : tab === "Jobs" ? (
          jobs.map((j) => {
            const ok = !j.need || save.degrees.includes(j.need);
            const mine = save.job === j.name;
            return (
              <div key={j.name} className="flex items-center justify-between gap-2 rounded-xl bg-white p-3">
                <div>
                  <p className="font-bold">{tr(jobMs, j.name)}</p>
                  <p className="text-sm">
                    {t(`RM${j.pay} a shift`, `RM${j.pay} syif`)}
                    {j.need
                      ? t(` · Bachelor of ${j.need} needed`, ` · Ijazah ${tr(courseMs, j.need)} diperlukan`)
                      : t(` · Level ${level(j.name)}`, ` · Tahap ${level(j.name)}`)}
                  </p>
                </div>
                <button disabled={!ok} className={button} onClick={() => (mine ? onWork(j.name) : (setSave({ ...save, job: j.name }), setMsg(t(`Hired as ${j.name}!`, `Diterima sebagai ${tr(jobMs, j.name)}!`))))}>
                  {mine ? t("Work", "Kerja") : ok ? t("Apply", "Mohon") : "🔒"}
                </button>
              </div>
            );
          })
        ) : tab === "Campus" ? (
          <>
            <p className="text-sm">
              {t("Degrees: ", "Ijazah: ")}
              {save.degrees.map((d) => tr(courseMs, d)).join(", ") || t("none yet (you hold a Diploma)", "belum ada (anda ada Diploma)")}
            </p>
            {!save.course ? (
              <>
                <select value={uni} onChange={(e) => setUni(e.target.value)} className="rounded-lg bg-white p-2">{unis.map((u) => <option key={u}>{u}</option>)}</select>
                <select value={course} onChange={(e) => setCourse(e.target.value)} className="rounded-lg bg-white p-2">{courses.map((c) => <option key={c} value={c}>{tr(courseMs, c)}</option>)}</select>
                <button className={button} onClick={enrol}>{t("Take entrance quiz", "Ambil peperiksaan kemasukan")}</button>
              </>
            ) : (
              <div className="rounded-xl bg-white p-3">
                <p className="font-bold">{tr(courseMs, save.course)}, {save.uni}</p>
                <p className="text-xs">{t("Simulated in-game transcript. Not a real qualification.", "Transkrip simulasi dalam permainan. Bukan kelayakan sebenar.")}</p>
                {save.gpas.map((g, i) => <p key={i}>Semester {i + 1} ({tr(topicMs, courseData[save.course].topics[i])}): GPA {g.toFixed(2)}</p>)}
                <p className="font-bold">CGPA {cgpa.toFixed(2)}</p>
              </div>
            )}
            {save.course && save.gpas.length < 4 && (
              <>
                <p className="text-sm">
                  {t(
                    `Next: ${courseData[save.course].topics[sem]} (${courseData[save.course].sems[sem].length} questions, fee RM800)`,
                    `Seterusnya: ${tr(topicMs, courseData[save.course].topics[sem])} (${courseData[save.course].sems[sem].length} soalan, yuran RM800)`,
                  )}
                </p>
                <button className={button} disabled={save.money < 800} onClick={exam}>{t(`Sit semester ${sem + 1} exam`, `Duduki peperiksaan Semester ${sem + 1}`)}</button>
              </>
            )}
            {save.course && save.gpas.length === 4 && <button className={button} onClick={graduate}>{t("Apply to graduate", "Mohon untuk bergraduasi")}</button>}
            {save.course && <button onClick={withdraw} className="rounded-lg border-2 border-[#D93A4A] px-3 py-2 font-bold text-[#D93A4A]">{t("Withdraw from university", "Tarik diri dari universiti")}</button>}
            {save.certs.map((c, i) => (
              <div key={i} className="rounded-xl border-4 border-double border-[#c79a2b] bg-white p-3 text-center">
                <p className="font-bold">🎓 {t("Bachelor of ", "Sarjana Muda ")}{t(c.course, tr(courseMs, c.course))}</p>
                {c.uni && <p className="text-sm">{c.uni}</p>}
                {c.uni && <p className="text-sm font-bold">CGPA {c.cgpa.toFixed(2)}</p>}
              </div>
            ))}
          </>
        ) : (
          <div className="rounded-xl bg-white p-3">
            <p className="font-bold">{t("Room at Sentral Condo", "Bilik di Kondo Sentral")}</p>
            <p className="mb-2 text-sm">{t("RM140 for 7 days, utilities included. Sleeping at home restores all your energy.", "RM140 untuk 7 hari, termasuk utiliti. Tidur di rumah memulihkan semua tenaga anda.")}</p>
            <p className={`mb-2 text-sm font-bold ${save.rentUntil < save.day ? "text-[#D93A4A]" : "text-[#2e7d4f]"}`}>
              {save.rentUntil < save.day ? t("Rent overdue! You can only sleep rough (half energy).", "Sewa tertunggak! Anda hanya boleh tidur di luar (separuh tenaga).") : t(`Rent paid for ${save.rentUntil - save.day + 1} more day(s)`, `Sewa dibayar untuk ${save.rentUntil - save.day + 1} hari lagi`)}
            </p>
            <button className={button} disabled={save.rentUntil - save.day >= 14 || save.money < 140} onClick={() => { setSave({ ...save, money: save.money - 140, rentUntil: Math.max(save.day - 1, save.rentUntil) + 7 }); setMsg(t("Rent paid. Welcome home!", "Sewa dibayar. Selamat pulang!")); }}>
              {save.rentUntil - save.day >= 14 ? t("Paid up for two weeks", "Dibayar untuk dua minggu") : t("Pay rent (RM140)", "Bayar sewa (RM140)")}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
