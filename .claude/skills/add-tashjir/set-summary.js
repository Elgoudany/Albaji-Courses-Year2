#!/usr/bin/env node
/* Ajoute (ou remplace) le résumé d'une leçon existante, sans toucher à l'arbre complet.
   usage: node set-summary.js <subject-id> <lesson-no> <summary.json>   (summary.json = [ ["نص","h",[...]], ... ]) */
const fs = require("fs"), path = require("path"), cp = require("child_process"), os = require("os");
const [sid, no, file] = process.argv.slice(2);
if (!sid || !no || !file) { console.error("usage: node set-summary.js <subject-id> <lesson-no> <summary.json>"); process.exit(1); }
const h = fs.readFileSync(path.resolve(__dirname, "../../../index.html"), "utf8");
const S = new Function(h.slice(h.indexOf("const WEEK_REF"), h.indexOf("const $ = id")) + ";return SUBJECTS;")();
const t = (S.find(x => x.id === sid) || {tashjirs: {}}).tashjirs[no];
if (!t) { console.error("cours introuvable: " + sid + " " + no); process.exit(1); }
const summary = JSON.parse(fs.readFileSync(file, "utf8"));
const tmp = path.join(os.tmpdir(), "set-summary-" + process.pid + ".json");
fs.writeFileSync(tmp, JSON.stringify({title: t.title, tree: t.tree, summary}));
try { cp.execFileSync("node", [path.join(__dirname, "insert.js"), sid, no, tmp, "--replace"], {stdio: "inherit"}); } finally { fs.unlinkSync(tmp); }
