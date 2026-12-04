#!/usr/bin/env node
/* Affiche, par matière, les cours sans تشجير (à la date du jour). */
const fs = require("fs"), path = require("path");
const h = fs.readFileSync(path.resolve(__dirname, "../../../index.html"), "utf8");
const a = h.indexOf("const WEEK_REF"), b = h.indexOf("const $ = id");
const r = new Function(h.slice(a, b) + `
const t=new Date(),A=Date.UTC(t.getFullYear(),t.getMonth(),t.getDate()),B=Date.UTC(WEEK_REF.y,WEEK_REF.m,WEEK_REF.d);
const cw=Math.min(LAST_WEEK,Math.max(WEEK_REF.week,WEEK_REF.week+Math.floor((A-B)/604800000)));
return {cw, rows:SUBJECTS.map(s=>{const ws=s.weeks.slice();for(let w=WEEK_REF.week+1;w<=cw;w++)ws.push(w);
 return {id:s.id,name:s.name,total:ws.length,missing:ws.map((w,i)=>s.tashjirs[i+1]?null:{no:i+1,week:w}).filter(Boolean)}})};`)();
console.log("Semaine courante: " + r.cw);
let m = 0;
r.rows.forEach(s => { m += s.missing.length; console.log(s.id.padEnd(9) + s.name + ": " + (s.total - s.missing.length) + "/" + s.total + (s.missing.length ? "  manque -> " + s.missing.map(x => "cours " + x.no + " (semaine " + x.week + ")").join(", ") : "")); });
console.log("Total manquant: " + m);
