(function(S){
const KEYS={worker:'sumi-v2-worker',company:'sumi-v2-company',queue:'sumi-v2-pending'};
let storage=true;const memory=new Map();
function read(k,fallback){try{const item=localStorage.getItem(KEYS[k]);return item?JSON.parse(item):fallback()}catch(e){storage=false;return memory.has(k)?memory.get(k):fallback()}}
function write(k,v){memory.set(k,structuredClone(v));try{localStorage.setItem(KEYS[k],JSON.stringify(v))}catch(e){storage=false}return storage}
function workerDefault(){return {version:2,sessions:S.seedPersonal(),active:null}}
function companyDefault(){const snapshots={};for(const p of S.PERIODS)snapshots[p]=S.periodSnapshot(p,{finalized:p!==S.CURRENT});return {version:2,kpiSchema:3,snapshots,finalized:[],archive:S.PERIODS.map(p=>({period:p,revision:p===S.CURRENT?0:1,status:p===S.CURRENT?'Provvisorio':'Elaborato',source:p===S.CURRENT?'Lotto sintetico parziale':'Lotto sintetico iniziale'})),evaluations:{}}}
let worker=read('worker',workerDefault),company=read('company',companyDefault),queue=read('queue',()=>[]);
if(worker?.version!==2||!Array.isArray(worker.sessions))worker=workerDefault();
if(company?.version!==2||!company.snapshots)company=companyDefault();
if(!Array.isArray(queue))queue=[];
// I vecchi aggregati non contengono la base dei nuovi KPI: non si trasformano
// le risposte mancanti in valutazioni positive. Solo il caso sintetico è ricreato.
if(company.kpiSchema!==3){const previous=company;try{if(!localStorage.getItem('sumi-v2-company-before-v3'))localStorage.setItem('sumi-v2-company-before-v3',JSON.stringify(previous))}catch(e){storage=false}
 company=companyDefault();company.finalized=(previous.finalized||[]).filter(p=>S.PERIODS.includes(p));for(const p of company.finalized)company.snapshots[p]=S.periodSnapshot(p,{finalized:true});company.archive=company.archive.map(a=>({...a,revision:a.period===S.CURRENT&&!company.finalized.includes(a.period)?0:1,status:a.period===S.CURRENT&&!company.finalized.includes(a.period)?'Provvisorio':'Elaborato',source:'Ricalcolo sintetico · KPI da feedback facoltativi'}));write('company',company);
}
function saveWorker(){write('worker',worker)}function saveCompany(){write('company',company)}
function finishSession(answers){const active=worker.active;if(!active||active.stage!=='questionnaire')return null;
 const s={...active,...answers,id:active.id,date:active.date||S.TODAY,source:'Sintetico',duration:active.elapsedSeconds!==undefined?active.elapsedSeconds/60:active.duration||90};delete s.stage;delete s.started;delete s.progress;
 s.factors=Array.isArray(s.factors)?s.factors.filter(f=>S.FACTORS.includes(f)):[];
 worker.sessions.push(s);worker.active=null;
 const valid=s.samples.filter(r=>r.quality>=70&&r.movement<=.9&&r.hrv!==null&&r.eda!==null);queue.push({period:s.date.slice(0,7),dept:s.dept,rsme:s.rsme,stress:s.stress,factors:[...s.factors],quality:valid.length?S.mean(valid.map(r=>r.quality)):0,movement:valid.length?S.mean(valid.map(r=>r.movement)):1.2,hr:S.mean(valid.map(r=>r.hr)),hrv:S.mean(valid.map(r=>r.hrv)),eda:S.mean(valid.map(r=>r.eda)),ref:s.reference,errorRate:s.interruptions>5?4.8:2.8,duration:12,interruptions:s.interruptions});saveWorker();write('queue',queue);return s;
}
function concludeActive(now=Date.now()){const a=worker.active;if(!a||a.stage!=='running')return false;const clock=S.sessionClock(a,now);a.elapsedSeconds=clock.seconds;a.duration=clock.seconds/60;a.samples=clock.seconds?a.samples.map((v,i)=>({...v,minute:Math.round((i+1)/a.samples.length*a.duration*100)/100})):[];a.stage='questionnaire';saveWorker();return true}
function runBatch(period){if(period!==S.CURRENT||company.finalized.includes(period))return false;
 const contributions=queue.filter(c=>c.period===period);company.snapshots[period]=S.periodSnapshot(period,{finalized:true,contributions});company.finalized.push(period);company.archive=company.archive.filter(a=>a.period!==period);company.archive.push({period,revision:1,status:'Elaborato',source:'Lotto sintetico periodico con copertura di gruppo'});queue=queue.filter(c=>c.period!==period);write('queue',queue);saveCompany();return true;
}
function saveEvaluation(id,value,discussed){if(!S.INTERVENTIONS.some(i=>i.id===id)||!['Da valutare','Miglioramento osservato','Nessun miglioramento osservato','Esito misto','Non confrontabile'].includes(value))return false;company.evaluations[id]={value,discussed:!!discussed,date:S.TODAY};saveCompany();return true}
function resetAll(){worker=workerDefault();company=companyDefault();queue=[];saveWorker();saveCompany();write('queue',queue)}
Object.assign(S,{store:{get worker(){return worker},get company(){return company},get storage(){return storage},get pending(){return queue.length},saveWorker,saveCompany,finishSession,concludeActive,runBatch,saveEvaluation,resetAll}});
})(window.Sumi);
