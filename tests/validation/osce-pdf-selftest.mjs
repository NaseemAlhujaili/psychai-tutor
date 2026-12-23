import assert from "node:assert/strict";
import {makeOSCEPdf} from "../../src/oscePdf.js";
import {snapshotOSCE} from "../../src/osceExport.js";
import {execFileSync} from "node:child_process";
import {mkdtempSync, writeFileSync, rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";

const dir=mkdtempSync(join(tmpdir(),"osce-pdf-"));
try {
  const snapshot=snapshotOSCE({attemptId:"paired-123", station:"Depression", trainingLevel:"trainee", language:"ar", messages:[
    {role:"system",content:"PRIVATE SYSTEM INSTRUCTIONS"},
    {role:"user",content:"كيف نومك؟"},
    ...Array.from({length:80}, (_,i)=>({role:"assistant",content:"Patient message "+i+" — أشعر بالقلق والتعب منذ أسبوعين."})),
    {role:"assistant",content:"END OF TRANSCRIPT"},
  ]});
  const feedback={semanticScoring:true, scoring:{score:75,results:[{question:"Sleep",weight:2,awardedScore:1}]},summaryComment:"Practice feedback", strengths:["Good introduction"],debugMeta:{private:"PRIVATE EVALUATOR"}};
  const extract = (doc, file) => {
    const pdf=Buffer.from(doc.output("arraybuffer"));
    assert.equal(pdf.subarray(0,5).toString(),"%PDF-");
    const path=join(dir,file);writeFileSync(path,pdf);
    return execFileSync("pdftotext",["-layout",path,"-"],{encoding:"utf8"}).normalize("NFKC").replace(/[\u202a-\u202e\u2066-\u2069]/g,"");
  };
  const transcript=makeOSCEPdf(snapshot,"transcript");
  assert.ok(transcript.getNumberOfPages()>1);
  const text=extract(transcript,"transcript.pdf");
  assert.match(text,/Attempt ID: paired-123/);
  assert.match(text,/كيف نومك؟/);
  for(let i=0;i<80;i++) assert.match(text,new RegExp("Patient message "+i+"\\b"));
  assert.match(text,/END OF TRANSCRIPT/);
  assert.ok(!text.includes("PRIVATE SYSTEM INSTRUCTIONS")&&!text.includes("Checklist score"));
  const results=extract(makeOSCEPdf(snapshot,"results",feedback),"results.pdf");
  assert.match(results,/Attempt ID: paired-123/); assert.match(results,/Checklist score: 75%/);
  assert.match(results,/Sleep: 1 \/ 2/); assert.match(results,/Practice feedback/);
  assert.ok(!results.includes("PRIVATE EVALUATOR")&&!results.includes("كيف نومك؟"));
  assert.equal(makeOSCEPdf(snapshot,"results",{...feedback,scoringPending:true}),null);
  console.log("PDF test passed: valid PDF, multipage dialogue, Arabic/English, matched attempt IDs, separate results, privacy and error guard.");
} finally {rmSync(dir,{recursive:true,force:true});}
