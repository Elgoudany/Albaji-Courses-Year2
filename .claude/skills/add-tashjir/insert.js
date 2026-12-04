#!/usr/bin/env node
/* Insère un تشجير dans index.html.
   usage: node insert.js <subject-id> <lesson-no> <tashjir.json> [--replace] [--dry]
   tashjir.json = {"title":"...", "tree":[ ["نص","h",[ ...فروع ]], ["ورقة"], ["مثال","x"] ]} */
const fs = require("fs"), path = require("path");
const [sid, no, file, ...flags] = process.argv.slice(2);
const FILE = path.resolve(__dirname, "../../../index.html");
const die = m => { console.error("ERREUR: " + m); process.exit(1); };
if (!sid || !no || !file) die("usage: node insert.js <subject-id> <lesson-no> <tashjir.json> [--replace] [--dry]");
const replace = flags.includes("--replace"), dry = flags.includes("--dry");

/* 1) valider le contenu */
let t; try { t = JSON.parse(fs.readFileSync(file, "utf8")); } catch (e) { die("JSON invalide: " + e.message); }
if (typeof t.title !== "string" || !t.title.trim()) die("title manquant");
if (!Array.isArray(t.tree) || !t.tree.length) die("tree vide");
let nodes = 0, depth = 0;
(function chk(list, d, p) {
  depth = Math.max(depth, d);
  list.forEach((n, i) => {
    const w = p + "[" + i + "]";
    if (!Array.isArray(n) || typeof n[0] !== "string" || !n[0].trim()) die("noeud invalide " + w);
    if (n[1] != null && n[1] !== "h" && n[1] !== "x") die("type invalide (h|x) " + w);
    if (n[2] != null) { if (!Array.isArray(n[2])) die("enfants invalides " + w); if (n[1] === "x") die("un exemple (x) ne porte pas d'enfants " + w); chk(n[2], d + 1, w); }
    nodes++;
  });
})(t.tree, 1, "tree");

/* 2) localiser la matière */
let html = fs.readFileSync(FILE, "utf8");
const start = html.indexOf('{id:"' + sid + '"');
if (start < 0) die("matière inconnue: " + sid);
const nextSubj = html.indexOf('\n  {id:"', start + 1);
const end = nextSubj > 0 ? nextSubj : html.indexOf("\n];", start);
let block = html.slice(start, end);
const head = block.match(/^\{id:"[^"]+", name:"([^"]+)", weeks:\[([\d,]*)\], tashjirs:\{/);
if (!head) die("bloc de matière illisible");
const nWeeks = head[2] ? head[2].split(",").length : 0;
{ /* nombre de cours déjà débloqués, avec la logique de l'application */
  const ia = html.indexOf("const WEEK_REF"), ib = html.indexOf("const $ = id"), ic = html.indexOf("function currentWeek"), id = html.indexOf("function stats");
  const total = new Function(html.slice(ia, ib) + html.slice(ic, id) + "return lessonsOf(SUBJECTS.find(x=>x.id===" + JSON.stringify(sid) + ")).length;")();
  if (+no > total) console.warn("Attention: " + head[1] + " n'a que " + total + " cours débloqués à ce jour; le cours " + no + " ne s'affichera dans l'application qu'à son déblocage.");
}

/* 3) construire le texte du cours (une branche par ligne, comme l'existant) */
const q = s => JSON.stringify(s);
const body = t.tree.map(b => "      " + JSON.stringify(b)).join(",\n");
const sumPart = Array.isArray(t.summary) && t.summary.length ? ", summary:[\n" + t.summary.map(b => "      " + JSON.stringify(b)).join(",\n") + "\n    ]" : "";
const lesson = "    " + no + ":{title:" + q(t.title.trim()) + ", tree:[\n" + body + "\n    ]" + sumPart + "}";

const exists = new RegExp("\\n    " + no + ":\\{title:").test(block);
if (exists && !replace) die("le cours " + no + " existe déjà pour " + sid + " (ajouter --replace pour l'écraser)");
if (exists) {
  const re = new RegExp("\\n    " + no + ":\\{title:[\\s\\S]*?\\n    \\]\\}(?=,?\\n    \\d+:\\{title:|,?\\n  \\}\\})");
  block = block.replace(re, () => "\n" + lesson);
} else {
  const tail = block.lastIndexOf("\n  }}");
  if (tail < 0) die("fin de matière introuvable");
  const hasLessons = /\n    \d+:\{title:/.test(block);
  block = block.slice(0, tail) + (hasLessons ? "," : "") + "\n" + lesson + block.slice(tail);
}
const out = html.slice(0, start) + block + html.slice(end);

/* 4) vérifier que le script de la page s'évalue et que le cours est bien là */
const a = out.indexOf("const WEEK_REF"), b = out.indexOf("const $ = id");
let S; try { S = new Function(out.slice(a, b) + "; return SUBJECTS;")(); } catch (e) { die("la page ne s'évalue plus: " + e.message); }
const s = S.find(x => x.id === sid);
if (!s || !s.tashjirs[no] || s.tashjirs[no].tree.length !== t.tree.length) die("vérification échouée");

console.log((exists ? "Remplacé" : "Ajouté") + ": " + head[1] + "، الدرس " + no + " — " + t.title.trim() + " (" + nodes + " noeuds, profondeur " + depth + ")");
if (dry) console.log("(dry-run: rien d'écrit)"); else fs.writeFileSync(FILE, out);
