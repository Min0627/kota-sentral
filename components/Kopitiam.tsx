"use client";

import { useEffect, useState } from "react";
import { Box, Clock, Cyl, Figure, Label, Plant, Room, RoundTable, Stage, Stool, WallFan, chip, gold, pick, pill, rnd, tex, tiles, useSim } from "./Workplace";
import { useLang } from "./lang";

type End = (score: number) => void;

type Drink = { name: string; base: string; sweet: string; pull?: boolean };
const menu: Drink[] = [
  { name: "Kopi O", base: "kopi", sweet: "gula" }, { name: "Kopi", base: "kopi", sweet: "pekat" }, { name: "Kopi C", base: "kopi", sweet: "cair" },
  { name: "Teh O", base: "teh", sweet: "gula" }, { name: "Teh", base: "teh", sweet: "pekat" }, { name: "Teh C", base: "teh", sweet: "cair" },
  { name: "Milo", base: "milo", sweet: "pekat" }, { name: "Teh tarik", base: "teh", sweet: "pekat", pull: true },
];
export type Order = { drink: Drink; kosong: boolean; ais: boolean };
const makeOrder = (): Order => {
  const drink = pick(menu);
  return { drink, kosong: drink.sweet === "gula" && Math.random() < 0.3, ais: !drink.pull && Math.random() < 0.5 };
};
const orderName = (o: Order) => `${o.drink.name}${o.kosong ? " kosong" : ""}${o.ais ? " ais" : ""}`;

type Cup = { has: boolean; base: string | null; sweet: string | null; temp: string | null; pulled: boolean };
const emptyCup = (): Cup => ({ has: false, base: null, sweet: null, temp: null, pulled: false });
const cupOk = (c: Cup, o: Order) =>
  c.has && c.base === o.drink.base && c.sweet === (o.kosong ? null : o.drink.sweet) && c.temp === (o.ais ? "ais" : "panas") && (!o.drink.pull || c.pulled);

const stations = [
  { id: "cawan", en: "Cup", ms: "Cawan", color: "#e8e4da" }, { id: "kopi", en: "Coffee", ms: "Kopi", color: "#4a2c17" },
  { id: "teh", en: "Tea", ms: "Teh", color: "#b5651d" }, { id: "milo", en: "Milo", ms: "Milo", color: "#2e8b57" },
  { id: "pekat", en: "Condensed milk", ms: "Susu pekat", color: "#f2e6c9" }, { id: "cair", en: "Evaporated milk", ms: "Susu cair", color: "#c9d6e3" },
  { id: "gula", en: "Sugar", ms: "Gula", color: "#fafafa" }, { id: "panas", en: "Hot water", ms: "Air panas", color: "#9aa5ad" },
  { id: "ais", en: "Ice", ms: "Ais", color: "#bfe6f5" },
];
const stationX = (i: number) => -5 + i * 1.15;
const names: Record<string, [string, string]> = {
  kopi: ["Coffee", "Kopi"], teh: ["Tea", "Teh"], milo: ["Milo", "Milo"], gula: ["Sugar", "Gula"], pekat: ["Condensed milk", "Susu pekat"],
  cair: ["Evaporated milk", "Susu cair"], panas: ["Hot", "Panas"], ais: ["Iced", "Ais"],
};
const baseColor: Record<string, string> = { kopi: "#3b2314", teh: "#c58a3a", milo: "#6b4423" };

function Recipe({ close }: { close: () => void }) {
  const { t } = useLang();
  return (
    <div className="u-overlay" onClick={close}>
      <div className="u-card paper">
        <p className="u-h">📋 {t("Drink recipes", "Resepi air")}</p>
        {menu.map((d) => (
          <p key={d.name}><b>{d.name}</b> = {t(...names[d.base])} + {t(...names[d.sweet])}{d.pull ? t(" + pull the cup", " + tarik cawan") : ""}</p>
        ))}
        <p className="u-p">{t("No word = hot water. 'Ais' = ice instead of hot water. 'Kosong' = no sugar. Tap the cup to pull.", "Tiada perkataan = air panas. 'Ais' = guna ais, bukan air panas. 'Kosong' = tiada gula. Ketik cawan untuk tarik.")}</p>
        <p className="u-p u-dim">{t("Tap to close", "Ketik untuk tutup")}</p>
      </div>
    </div>
  );
}

function Hud({ left, quit, children, recipe }: { left: string; quit: () => void; children?: React.ReactNode; recipe?: () => void }) {
  const { t } = useLang();
  return (
    <>
      <div className="u-top">
        <div className="u-pill">{left}</div>
        <button onClick={quit} className="u-pill u-quit">✕ {t("Quit (no pay)", "Berhenti (tiada gaji)")}</button>
      </div>
      <div className="u-bottom">
        {children}
        {recipe && <button onClick={recipe} className="u-pill">📋 {t("Recipes", "Resepi")}</button>}
      </div>
    </>
  );
}

/* ---- the shop itself ---- */
function Kopitiam({ children }: { children?: React.ReactNode }) {
  const top = tex("marble", tiles("#f1eee8", "#e6e2da", "#d2cec6"), 5, 1);
  return (
    <Room w={16} d={10} kind="kopitiam">
      {/* the drinks counter */}
      <Box at={[-0.4, 0.55, -3.6]} size={[10.6, 1.1, 1.4]} color="#7a4a24" />
      <Box at={[-0.4, 0.55, -2.88]} size={[10.4, 0.9, 0.04]} color="#2f7d6a" />
      <Box at={[-0.4, 1.13, -3.6]} size={[10.8, 0.08, 1.5]} color="#ffffff" map={top} rough={0.25} />
      <Box at={[-0.4, 3.35, -4.8]} size={[11.2, 0.12, 0.45]} color="#7a4a24" />
      {[-5, -3.6, -2.2, -0.8, 0.6, 2, 3.4, 4.8].map((x) => <Cyl key={x} at={[x, 3.5, -4.8]} r={0.17} r2={0.13} h={0.22} color="#faf7f0" />)}
      <Box at={[-0.4, 4.15, -4.82]} size={[7, 0.9, 0.08]} color="#8f1d2c" />
      <Label text="KOPITIAM SENTRAL" at={[-0.4, 4.15, -4.7]} scale={2.6} color="#8f1d2c" />
      {/* menu board */}
      <Box at={[6.1, 2.6, -4.86]} size={[3.2, 2.2, 0.08]} color="#1f3a33" />
      <Box at={[6.1, 2.6, -4.8]} size={[3.3, 2.3, 0.04]} color="#8a5a2b" />
      {[["Kopi O  RM2.20", 3.3], ["Teh O  RM2.00", 2.85], ["Milo  RM3.00", 2.4], ["Teh tarik  RM2.50", 1.95]].map(([tx, y]) => <Label key={tx as string} text={tx as string} at={[6.1, y as number, -4.7]} scale={0.75} color="#1f3a33" />)}
      <WallFan at={[-6, 3.4, -4.8]} />
      <WallFan at={[-3, 3.4, -4.8]} />
      <Clock at={[2.2, 4.2, -4.8]} />
      <Plant at={[-7.2, 0, -4]} />
      <Plant at={[-7.2, 0, 4.4]} s={0.9} />
      {/* tables and stools */}
      {[[4.8, 1.4], [6.4, 3.6], [-5, 3], [1.2, 3.6]].map(([x, z], i) => (
        <group key={i}>
          <RoundTable at={[x, 0, z]} />
          <Stool at={[x - 0.6, 0, z - 0.9]} />
          <Stool at={[x + 0.9, 0, z + 0.2]} />
          <Cyl at={[x + 0.25, 0.93, z + 0.1]} r={0.1} r2={0.08} h={0.18} color="#faf7f0" />
        </group>
      ))}
      <Figure at={[5.7, 0, 1.6]} rot={-1.57} sit shirt="#6b4c9a" />
      <Figure at={[7.3, 0, 3.8]} rot={-1.57} sit shirt="#c0485a" skin="#e0b48a" hijab="#7a3f7a" />
      {children}
    </Room>
  );
}

/* ---------- Barista: make the drinks at the counter ---------- */
const BARISTA_TOTAL = 8;
type Cust = { id: number; order: Order; patience: number; slot: number };
const slotX = [-3.4, -0.4, 2.6];

export function Barista({ end, quit }: { end: End; quit: () => void }) {
  const { t } = useLang();
  const [s, bump] = useSim(() => ({ cup: emptyCup(), customers: [] as Cust[], spawned: 0, next: 1, time: 0, correct: 0, mistakes: 0, resolved: 0, id: 0, msg: "", done: false }));
  const [recipe, setRecipe] = useState(false);
  const finish = () => {
    if (s.done) return;
    s.done = true;
    end(Math.max(0, (s.correct - 0.25 * s.mistakes) / BARISTA_TOTAL));
  };
  useEffect(() => {
    const id = setInterval(() => {
      s.time += 0.1;
      s.customers.forEach((c) => (c.patience -= 0.25));
      const gone = s.customers.filter((c) => c.patience <= 0);
      if (gone.length) {
        s.customers = s.customers.filter((c) => c.patience > 0);
        s.resolved += gone.length;
        s.msg = "😤";
      }
      if (s.spawned < BARISTA_TOTAL && s.time >= s.next && s.customers.length < 3) {
        const used = s.customers.map((c) => c.slot);
        s.customers.push({ id: s.id++, order: makeOrder(), patience: 100, slot: [0, 1, 2].find((k) => !used.includes(k))! });
        s.spawned += 1;
        s.next = s.time + 7;
      }
      if (s.resolved >= BARISTA_TOTAL) finish();
      bump();
    }, 100);
    return () => clearInterval(id);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const say = (m: string) => { s.msg = m; bump(); };
  const tapStation = (id: string) => {
    const c = s.cup;
    if (id === "cawan") { s.cup = { ...emptyCup(), has: true }; return say(t("Took a cup.", "Ambil cawan.")); }
    if (!c.has) return say(t("Take a cup first.", "Ambil cawan dahulu."));
    if (["kopi", "teh", "milo"].includes(id)) {
      if (c.base) return say(t("The cup already has a drink. Use the bin to start again.", "Cawan sudah ada minuman. Guna tong sampah untuk mula semula."));
      c.base = id;
    } else if (["gula", "pekat", "cair"].includes(id)) {
      if (c.sweet) return say(t("Already sweetened. Use the bin to start again.", "Sudah ada pemanis. Guna tong sampah untuk mula semula."));
      c.sweet = id;
    } else {
      if (c.temp) return say(t("Already has water or ice. Use the bin to start again.", "Sudah ada air atau ais. Guna tong sampah untuk mula semula."));
      c.temp = id;
    }
    say("");
  };
  const serve = (cu: Cust) => {
    if (cupOk(s.cup, cu.order)) {
      s.correct += 1;
      s.resolved += 1;
      s.customers = s.customers.filter((x) => x.id !== cu.id);
      s.cup = emptyCup();
      say(t("Terima kasih! 😊", "Terima kasih! 😊"));
    } else {
      s.mistakes += 1;
      s.cup = emptyCup();
      say(t("Bukan ini yang saya order! Try again.", "Bukan ini yang saya order! Cuba lagi."));
    }
  };
  const c = s.cup;
  const desc = [c.base && t(...names[c.base]), c.sweet && t(...names[c.sweet]), c.temp && t(...names[c.temp]), c.pulled && t("pulled", "ditarik")].filter(Boolean).join(" + ");
  const milk = c.sweet === "pekat" || c.sweet === "cair";
  const layers = [c.base, c.sweet, c.temp].filter(Boolean).length;
  return (
    <div className="u-root">
      <Stage>
        <Kopitiam>
          {stations.map((st, i) => (
            <group key={st.id}>
              <group name={st.id} position={[stationX(i), 1.62, -3.95]} onClick={(e) => { e.stopPropagation(); tapStation(st.id); }}>
                <mesh castShadow><cylinderGeometry args={[0.36, 0.34, 0.8, 20]} /><meshStandardMaterial color={st.color} roughness={0.5} /></mesh>
                <mesh position={[0, 0.46, 0]} castShadow><cylinderGeometry args={[0.38, 0.38, 0.1, 20]} /><meshStandardMaterial color="#d8d8d8" metalness={0.7} roughness={0.3} /></mesh>
              </group>
              <Label text={t(st.en, st.ms)} at={[stationX(i), 2.5, -3.95]} scale={0.8} />
            </group>
          ))}
          <Cyl name="bin" at={[5.5, 0.6, -3.6]} r={0.42} r2={0.36} h={1.2} color="#4a5258" onClick={() => { s.cup = emptyCup(); say(t("Cup thrown away.", "Cawan dibuang.")); }} />
          <Label text={t("Bin", "Tong sampah")} at={[5.5, 1.7, -3.6]} scale={0.8} />
          {c.has && (
            <group position={[-0.4, 1.5, -3.1]}>
              <mesh name="cup" onClick={(e) => { e.stopPropagation(); c.pulled = true; bump(); }}>
                <cylinderGeometry args={[0.34, 0.27, 0.8, 16]} />
                <meshStandardMaterial color="#f4f1e8" transparent opacity={0.85} />
              </mesh>
              {layers > 0 && (
                <mesh position={[0, -0.38 + (0.2 + layers * 0.14) / 2, 0]}>
                  <cylinderGeometry args={[0.3, 0.27, 0.2 + layers * 0.14, 16]} />
                  <meshStandardMaterial color={c.base ? (milk ? "#d9b98a" : baseColor[c.base]) : "#cfe8f2"} />
                </mesh>
              )}
              {c.temp === "ais" && [-0.12, 0.1, 0].map((x, k) => <Box key={k} at={[x, 0.2 + k * 0.07, 0.05]} size={[0.14, 0.14, 0.14]} color="#ffffff" opacity={0.8} />)}
              <Label text={desc || t("Empty cup", "Cawan kosong")} at={[0, 1.1, 0]} scale={1.1} />
            </group>
          )}
          {s.customers.map((cu) => (
            <group key={cu.id}>
              <Figure name={`customer-${cu.id}`} at={[slotX[cu.slot], 0, -1.8]} shirt={["#c0485a", "#3b6ea5", "#6b4c9a"][cu.slot]} onClick={() => serve(cu)} />
              <Label text={orderName(cu.order)} at={[slotX[cu.slot], 3.0, -1.8]} scale={1.1} color="#faf7f0" ink="#14213D" />
              <Box at={[slotX[cu.slot] - (1 - cu.patience / 100) * 0.6, 3.45, -1.8]} size={[1.2 * (cu.patience / 100) + 0.01, 0.12, 0.06]} color={cu.patience > 40 ? "#7ddc6a" : "#ff6b5a"} />
            </group>
          ))}
        </Kopitiam>
      </Stage>
      <Hud left={`☕ ${s.resolved}/${BARISTA_TOTAL} · ✅ ${s.correct}`} quit={quit} recipe={() => setRecipe(true)}>
        <p className="u-pill u-msg">
          {s.msg || t("Tap a customer's drink order, build it from the counter, then tap the customer.", "Lihat order pelanggan, buat air dari kaunter, kemudian ketik pelanggan.")}
        </p>
      </Hud>
      {recipe && <Recipe close={() => setRecipe(false)} />}
    </div>
  );
}

/* ---------- Restaurant crew: take orders, collect, deliver ---------- */
const foods = ["Roti canai", "Nasi lemak", "Mee goreng", "Roti telur"];
const seats: { x: number; z: number }[] = [{ x: 4.8, z: 1.4 }, { x: 6.4, z: 3.6 }, { x: -5, z: 3 }, { x: 1.2, z: 3.6 }];
const CREW_TOTAL = 6;
type CrewCust = { id: number; seat: number; order: Order; food: string; stage: "new" | "ordered" | "done"; patience: number };
type Ticket = { id: number; seat: number; drink: string; food: string; drinkAt: number; foodAt: number; drinkTaken: boolean; foodTaken: boolean; delivered: number };
type Tray = { ticket: number; kind: "drink" | "food"; label: string; seat: number };

export function Crew({ end, quit }: { end: End; quit: () => void }) {
  const { t } = useLang();
  const [s, bump] = useSim(() => ({
    custs: [] as CrewCust[], tickets: [] as Ticket[], tray: [] as Tray[], time: 0, next: 1, spawned: 0, id: 0, tid: 0,
    correct: 0, mistakes: 0, resolved: 0, msg: "", done: false, pad: null as number | null,
    draft: { drink: "Teh O", kosong: false, ais: false, food: foods[0] },
  }));
  const finish = () => {
    if (s.done) return;
    s.done = true;
    end(Math.max(0, (s.correct - 0.25 * s.mistakes) / CREW_TOTAL));
  };
  useEffect(() => {
    const id = setInterval(() => {
      s.time += 0.1;
      s.custs.forEach((c) => c.stage !== "done" && (c.patience -= 0.12));
      s.custs.filter((c) => c.stage !== "done" && c.patience <= 0).forEach((c) => {
        c.stage = "done";
        s.resolved += 1;
        s.msg = "😤";
        if (s.pad === c.id) s.pad = null;
      });
      const busy = s.custs.filter((c) => c.stage !== "done").map((c) => c.seat);
      if (s.spawned < CREW_TOTAL && s.time >= s.next && busy.length < 3) {
        const seat = [0, 1, 2, 3].find((k) => !busy.includes(k))!;
        s.custs.push({ id: s.id++, seat, order: makeOrder(), food: pick(foods), stage: "new", patience: 100 });
        s.spawned += 1;
        s.next = s.time + 12;
      }
      if (s.resolved >= CREW_TOTAL) finish();
      bump();
    }, 100);
    return () => clearInterval(id);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const say = (m: string) => { s.msg = m; bump(); };
  const live = s.custs.filter((c) => c.stage !== "done");
  const padCust = s.custs.find((c) => c.id === s.pad);
  const submit = () => {
    if (!padCust) return;
    const d = s.draft;
    s.tickets.push({
      id: s.tid++, seat: padCust.seat, food: d.food,
      drink: `${d.drink}${d.kosong ? " kosong" : ""}${d.ais ? " ais" : ""}`,
      drinkAt: s.time + 4, foodAt: s.time + 6, drinkTaken: false, foodTaken: false, delivered: 0,
    });
    padCust.stage = "ordered";
    s.pad = null;
    say(t("Order sent to the kitchen.", "Order dihantar ke dapur."));
  };
  const collect = (kind: "drink" | "food") => {
    const ready = s.tickets.filter((k) => (kind === "drink" ? !k.drinkTaken && k.drinkAt <= s.time : !k.foodTaken && k.foodAt <= s.time));
    if (!ready.length) return say(t("Nothing is ready yet.", "Belum siap lagi."));
    for (const k of ready) {
      if (s.tray.length >= 4) return say(t("Your tray is full.", "Dulang penuh."));
      if (kind === "drink") k.drinkTaken = true; else k.foodTaken = true;
      s.tray.push({ ticket: k.id, kind, label: kind === "drink" ? k.drink : k.food, seat: k.seat });
    }
    say("");
  };
  const deliver = (seat: number) => {
    const items = s.tray.filter((x) => x.seat === seat);
    if (!items.length) {
      if (s.tray.length) { s.mistakes += 1; return say(t("That is not the table for these items.", "Ini bukan meja untuk makanan ini.")); }
      return;
    }
    s.tray = s.tray.filter((x) => x.seat !== seat);
    for (const it of items) {
      const k = s.tickets.find((x) => x.id === it.ticket)!;
      k.delivered += 1;
      if (k.delivered === 2) {
        const cu = s.custs.find((c) => c.seat === seat && c.stage === "ordered")!;
        const right = k.drink === orderName(cu.order) && k.food === cu.food;
        cu.stage = "done";
        s.resolved += 1;
        if (right) { s.correct += 1; s.msg = t("Terima kasih! 😊", "Terima kasih! 😊"); } else { s.mistakes += 1; s.msg = t("Salah order! 😠", "Salah order! 😠"); }
      }
    }
    bump();
  };
  const readyCount = (kind: "drink" | "food") => s.tickets.filter((k) => (kind === "drink" ? !k.drinkTaken && k.drinkAt <= s.time : !k.foodTaken && k.foodAt <= s.time)).length;
  const D = s.draft;
  const barX = -3, kitX = 2;
  return (
    <div className="u-root">
      <Stage>
        <Kopitiam>
          <Box name="drinks" at={[barX, 1.5, -3.8]} size={[2, 0.8, 0.9]} color="#9aa5ad" onClick={() => collect("drink")} />
          <Label text={`${t("Drinks", "Air")} (${readyCount("drink")} ${t("ready", "siap")})`} at={[barX, 2.5, -3.8]} scale={1.2} color={readyCount("drink") ? "#2e7d4f" : "#14455c"} />
          <Box name="kitchen" at={[kitX, 1.5, -3.8]} size={[2.4, 0.8, 0.9]} color="#c9a57c" onClick={() => collect("food")} />
          <Label text={`${t("Kitchen", "Dapur")} (${readyCount("food")} ${t("ready", "siap")})`} at={[kitX, 2.5, -3.8]} scale={1.2} color={readyCount("food") ? "#2e7d4f" : "#14455c"} />
          {seats.map((st, i) => (
            <group key={i}>
              <Box name={`table-${i}`} at={[st.x, 0.9, st.z]} size={[1.9, 0.25, 1.5]} color="#faf7f0" opacity={0.01} onClick={() => deliver(i)} />
              <Label text={`${t("Table", "Meja")} ${i + 1}`} at={[st.x, 1.5, st.z + 0.9]} scale={0.7} color="#8f1d2c" />
            </group>
          ))}
          {live.map((cu) => (
            <group key={cu.id}>
              <Figure name={`customer-${cu.id}`} at={[seats[cu.seat].x - 0.6, 0, seats[cu.seat].z - 0.9]} sit shirt={["#c0485a", "#3b6ea5", "#6b4c9a", "#d9902f"][cu.seat]} onClick={() => { if (cu.stage === "new") { s.pad = cu.id; s.draft = { drink: "Teh O", kosong: false, ais: false, food: foods[0] }; bump(); } }} />
              <Label text={cu.stage === "new" ? t("🙋 Ready to order", "🙋 Sedia order") : "⏳"} at={[seats[cu.seat].x - 0.6, 2.7, seats[cu.seat].z - 0.9]} scale={0.9} color="#faf7f0" ink="#14213D" />
            </group>
          ))}
        </Kopitiam>
      </Stage>
      <Hud left={`🍽️ ${s.resolved}/${CREW_TOTAL} · ✅ ${s.correct}`} quit={quit}>
        {s.tray.length > 0 && <p className="u-pill u-msg small">🧺 {s.tray.map((x) => `${t("T", "M")}${x.seat + 1}: ${x.label}`).join(" · ")}</p>}
        <p className="u-pill u-msg">
          {s.msg || t("Tap a customer to take their order. Collect from Drinks and Kitchen, then tap their table.", "Ketik pelanggan untuk ambil order. Ambil dari Air dan Dapur, kemudian ketik meja mereka.")}
        </p>
      </Hud>
      {padCust && (
        <div className="u-sheet over">
          <p className="u-paper">🗣️ {t("Table", "Meja")} {padCust.seat + 1}: “{orderName(padCust.order)}, {padCust.food}”</p>
          <div className="u-g4 m2">
            {menu.map((m) => <button key={m.name} className={`u-chip ${D.drink === m.name ? "on" : ""}`} onClick={() => { D.drink = m.name; bump(); }}>{m.name}</button>)}
          </div>
          <div className="u-flex m1">
            <button className={`u-chip f1 ${D.kosong ? "on" : ""}`} onClick={() => { D.kosong = !D.kosong; bump(); }}>Kosong</button>
            <button className={`u-chip f1 ${D.ais ? "on" : ""}`} onClick={() => { D.ais = !D.ais; bump(); }}>Ais</button>
          </div>
          <div className="u-g4 m1">
            {foods.map((f) => <button key={f} className={`u-chip ${D.food === f ? "on" : ""}`} onClick={() => { D.food = f; bump(); }}>{f}</button>)}
          </div>
          <div className="u-flex m2">
            <button className="u-chip f1" onClick={() => { s.pad = null; bump(); }}>{t("Cancel", "Batal")}</button>
            <button className="u-main f2 sm" onClick={submit}>{t("Send to kitchen", "Hantar ke dapur")}</button>
          </div>
        </div>
      )}
    </div>
  );
}
