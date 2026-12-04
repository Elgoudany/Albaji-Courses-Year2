#!/usr/bin/env node
/* Affiche, par matière, les cours sans تشجير parmi les cours déjà débloqués, puis les cours pas encore débloqués.
   Utilise la logique de l'application elle-même (lessonsOf / unlockedWeek). Option: --date YYYY-MM-DD pour simuler un jour. */
const fs = require("fs"), path = require("path");
const h = fs.readFileSync(path.resolve(__dirname, "../../../index.html"), "utf8");
const di = process.argv.indexOf("--date");
const fake = di > 0 ? process.argv[di + 1] : null;
const a = h.indexOf("const WEEK_REF"), b = h.indexOf("const $ = id");
const c = h.indexOf("function currentWeek"), d = h.indexOf("function stats");
const code = (fake ? `const RealDate=Date;Date=class extends RealDate{constructor(...x){x.length?super(...x):super("${fake}T12:00:00")}};` : "") +
  h.slice(a, b) + h.slice(c, d) + `
const days=["lundi","mardi","mercredi","jeudi","vendredi","samedi","dimanche"];
const cw=currentWeek();
const mon=new Date(Date.UTC(WEEK_REF.y,WEEK_REF.m,WEEK_REF.d+7*(cw-WEEK_REF.week)));
return {cw, today:new Date().toDateString(), rows:SUBJECTS.map(s=>{const L=lessonsOf(s);
 const locked=unlockedWeek(s)<cw?{no:L.length+1,week:cw,day:days[SCHEDULE_DAY[s.id]],date:new Date(mon.getTime()+86400000*SCHEDULE_DAY[s.id]).toISOString().slice(0,10)}:null;
 return {id:s.id,name:s.name,total:L.length,missing:L.filter(x=>!x.t),locked}})};`;
const r = new Function(code)();
console.log("Semaine courante: " + r.cw + " (" + r.today + ")");
let m = 0;
r.rows.forEach(s => { m += s.missing.length; console.log(s.id.padEnd(9) + s.name + ": " + (s.total - s.missing.length) + "/" + s.total + (s.missing.length ? "  manque -> " + s.missing.map(x => "cours " + x.no + " (semaine " + x.week + ")").join(", ") : "") + (s.locked ? "   [cours " + s.locked.no + " pas encore débloqué: " + s.locked.day + " " + s.locked.date + "]" : "")); });
console.log("Total manquant (cours débloqués): " + m);
