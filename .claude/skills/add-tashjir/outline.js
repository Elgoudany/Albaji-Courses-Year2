#!/usr/bin/env node
/* Affiche l'arbre d'une leçon sous forme de plan indenté (pour écrire le résumé). usage: node outline.js <subject-id> <lesson-no> */
const fs = require("fs"), path = require("path");
const [sid, no] = process.argv.slice(2);
const h = fs.readFileSync(path.resolve(__dirname, "../../../index.html"), "utf8");
const S = new Function(h.slice(h.indexOf("const WEEK_REF"), h.indexOf("const $ = id")) + ";return SUBJECTS;")();
const t = S.find(x => x.id === sid).tashjirs[no];
console.log("# " + t.title + (t.summary ? "   [a déjà un résumé]" : ""));
(function p(l, d) { l.forEach(n => { console.log("  ".repeat(d) + (n[1] === "x" ? "(x) " : "") + n[0]); if (n[2]) p(n[2], d + 1); }); })(t.tree, 0);
