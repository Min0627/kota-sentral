"use client";

import { useSyncExternalStore } from "react";

export type Lang = "en" | "ms";
const listeners = new Set<() => void>();
let current: Lang = "en";
if (typeof window !== "undefined") current = localStorage.getItem("kota-lang") === "ms" ? "ms" : "en";

const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};

export function setLang(l: Lang) {
  current = l;
  localStorage.setItem("kota-lang", l);
  listeners.forEach((fn) => fn());
}

// t("English", "Bahasa Melayu") picks the text for the chosen language
export function useLang() {
  const lang = useSyncExternalStore(subscribe, () => current, () => "en" as Lang);
  const t = (en: string, ms: string) => (lang === "ms" ? ms : en);
  const tr = (map: Record<string, string>, key: string) => (lang === "ms" ? map[key] ?? key : key);
  return { lang, t, tr, setLang };
}

export const jobMs: Record<string, string> = {
  "Restaurant crew": "Krew restoran", "Retail assistant": "Pembantu jualan", Barista: "Barista",
  "Administrative assistant": "Pembantu tadbir", "Customer service executive": "Eksekutif perkhidmatan pelanggan",
  "Marketing executive": "Eksekutif pemasaran", "Data analyst": "Penganalisis data",
  "Software developer": "Pembangun perisian", Accountant: "Akauntan", Engineer: "Jurutera",
  Teacher: "Guru", "Healthcare worker": "Pekerja kesihatan",
};

export const courseMs: Record<string, string> = {
  Business: "Perniagaan", Accounting: "Perakaunan", "Computer Science": "Sains Komputer",
  Engineering: "Kejuruteraan", Education: "Pendidikan", Nursing: "Kejururawatan",
  Law: "Undang-undang", "Mass Communication": "Komunikasi Massa",
};

export const topicMs: Record<string, string> = {
  "Principles of Management": "Prinsip Pengurusan", Marketing: "Pemasaran", "Business Finance": "Kewangan Perniagaan",
  "Strategy and Ethics": "Strategi dan Etika", "Accounting Basics": "Asas Perakaunan", "Financial Statements": "Penyata Kewangan",
  "Costing and Tax": "Kos dan Cukai", "Audit and Ethics": "Audit dan Etika", "Programming Basics": "Asas Pengaturcaraan",
  "Data Structures": "Struktur Data", "Databases and Web": "Pangkalan Data dan Web", "Networks and Security": "Rangkaian dan Keselamatan",
  Mechanics: "Mekanik", Electricity: "Elektrik", "Materials and Statics": "Bahan dan Statik", "Safety and Design": "Keselamatan dan Reka Bentuk",
  "Learning Theory": "Teori Pembelajaran", "Classroom Management": "Pengurusan Bilik Darjah", "Curriculum and Assessment": "Kurikulum dan Penilaian",
  "Inclusion and Ethics": "Inklusif dan Etika", "Nursing Fundamentals": "Asas Kejururawatan", "Anatomy and Physiology": "Anatomi dan Fisiologi",
  "Medication and Safety": "Ubat dan Keselamatan", "Patient Care and Ethics": "Penjagaan Pesakit dan Etika", "Legal System": "Sistem Perundangan",
  "Contract Law": "Undang-undang Kontrak", "Criminal Law and Tort": "Undang-undang Jenayah dan Tort", "Procedure and Ethics": "Prosedur dan Etika",
  "Media Basics": "Asas Media", Journalism: "Kewartawanan", "PR and Advertising": "Perhubungan Awam dan Pengiklanan",
  "Digital Media and Ethics": "Media Digital dan Etika",
};

export const lookMs: Record<string, string> = {
  person: "Santai (lelaki)", aina: "Bertudung (wanita)", zara: "Pakaian jalanan (wanita)", ravi: "Sukan (lelaki)", dan: "Hoodie (lelaki)",
};
