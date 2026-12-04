#!/usr/bin/env node
/* fit.js [subject-id lesson-no]  : taille du texte (en % de l'écran) si l'arbre COMPLET ou le RÉSUMÉ tient sur une page A4.
   >= 62% : lisible sur une page. Sans argument: tous les cours. Sert à décider si un résumé écrit à la main est nécessaire. */
const {chromium}=require('playwright');
const path=require('path');
const [sid,no]=process.argv.slice(2);
(async()=>{
  const b=await chromium.launch();const p=await b.newPage();
  await p.goto('file://'+path.resolve(__dirname,'../../../index.html'));await p.waitForTimeout(1200);
  const out=await p.evaluate(async([sid,no])=>{
    const res=[];
    for(const s of SUBJECTS){ if(sid&&s.id!==sid)continue;
      for(const l of lessonsOf(s)){ if(!l.t||(no&&l.no!==+no))continue;
        for(const [lab,tree] of [["complet",l.t.tree]].concat(l.t.summary?[["résumé",l.t.summary]]:[])){
          const r=await renderPaper(s,l,null,null,tree,true);
          const th=r.hc.height+r.bc.height,cw=r.bc.width;
          const best=[planFor(true,cw,th),planFor(false,cw,th)].sort((a,b)=>b.k1-a.k1)[0];
          const {KN}=kfor(r.sc);
          const pct=Math.round(100*Math.min(best.k1,1.1*KN)/KN);
          res.push(s.id+" "+l.no+" "+lab+": "+pct+"% "+(pct>=62?"OK une page":"TROP PETIT"));
        }}}
    return res;},[sid,no]);
  console.log(out.join("\n"));await b.close();
})();
