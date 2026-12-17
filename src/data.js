/* Dati interamente sintetici. Le righe di gruppo sono create solo per la demo. */
(function(S){
const D=[
{id:'assemblaggio',name:'Assemblaggio',n:32,respondents:26,code:'ASM-01',task:'Assemblaggio guidato',rsme:78,stress:32,recovery:64,sustainable:62,phys:10,ops:1.12,factor:'Istruzioni complesse',intervention:'Semplificare le istruzioni e verificarle con il gruppo.'},
{id:'cobot',name:'Supervisione cobot',n:24,respondents:19,code:'COB-02',task:'Supervisione di celle collaborative',rsme:102,stress:56,recovery:46,sustainable:44,phys:24,ops:1.8,factor:'Interruzioni frequenti',intervention:'Riorganizzare le richieste operative e rendere praticabili le finestre di recupero.'},
{id:'qualita',name:'Controllo qualità',n:21,respondents:17,code:'QLT-03',task:'Verifica visiva assistita',rsme:48,stress:14,recovery:85,sustainable:86,phys:3,ops:1.02,factor:'Passaggi di consegna',intervention:'Consolidare i passaggi di consegna e conservare i margini di autonomia.'},
{id:'logistica',name:'Logistica',n:26,respondents:21,code:'LOG-04',task:'Preparazione dei materiali',rsme:79,stress:34,recovery:63,sustainable:60,phys:10,ops:1.16,factor:'Ritmo poco prevedibile',intervention:'Ribilanciare i picchi di richiesta e condividere le priorità del turno.'},
{id:'manutenzione',name:'Manutenzione',n:18,respondents:14,code:'MAN-05',task:'Supporto tecnico al compito',rsme:93,stress:43,recovery:51,sustainable:54,phys:20,ops:1.26,factor:'Recupero insufficiente',intervention:'Riorganizzare le finestre di recupero e la copertura delle richieste.'},
{id:'imballaggio',name:'Imballaggio',n:28,respondents:23,code:'IMB-06',task:'Confezionamento e controllo',rsme:53,stress:15,recovery:82,sustainable:84,phys:4,ops:1.04,factor:'Ripetitività delle attività',intervention:'Concordare l’alternanza delle attività e verificare la chiarezza delle consegne.'}
];
const FACTORS=['Ritmo eccessivo','Recupero insufficiente','Istruzioni complesse','Interruzioni frequenti','Scarsa autonomia'];
const periods=[];for(let year=2025;year<=2026;year++)for(let m=1;m<=12;m++)periods.push(`${year}-${String(m).padStart(2,'0')}`);
const periodLabel=p=>new Date(p+'-15T12:00:00Z').toLocaleDateString('it-IT',{month:'long',year:'numeric',timeZone:'UTC'});
const prevPeriod=p=>{const d=new Date(p+'-01T12:00:00Z');d.setUTCMonth(d.getUTCMonth()-1);return d.toISOString().slice(0,7)};
function cohort(dept,period,finalized=false){
 const [year,m]=period.split('-').map(Number),past=year<2026?8:m===11?12:m===12?0:(m%4-1)*3;
 const n=period==='2026-12'&&dept.id==='imballaggio'&&!finalized?8:Math.min(dept.n,dept.respondents+(finalized?3:0));
 const rows=[],people=[];
 for(let i=0;i<n;i++){
  const recovery=((i+3)%n)<Math.round(n*Math.max(10,dept.recovery-past)/100);
  const sustainable=((i+7)%n)<Math.round(n*Math.max(10,dept.sustainable-past)/100);
  const factors=FACTORS.filter((f,j)=>((i*3+j*5)%n)<Math.round(n*(j===FACTORS.indexOf(dept.factor)?65:Math.max(10,55-dept.recovery/2+j*4))/100));
  people.push({id:i});
  for(let week=0;week<4;week++){
   const wave=(i*7+week*11+m)%29-14,rank=(i*13+week*7)%100;
   const stress=rank<dept.stress+past/2?(rank%3?4:5):rank%3+1;
   const ref={hr:70+i%5*2,hrv:46+i%5*2,eda:1.6+i%4*.12};
   const physical=dept.phys+past/3+(i%5-2),q=(i+week*3)%17===0?54:91+(i+week)%8;
   const feedback=(i+week)%5===0?[]:FACTORS.filter((f,j)=>((i*7+week*13+j*11)%100)<(j===0?100-dept.sustainable+past:j===1?100-dept.recovery+past:j===FACTORS.indexOf(dept.factor)?66:22+j*3));
   rows.push({person:i,week,factors:feedback,rsme:Math.max(0,Math.min(150,dept.rsme+past+wave)),stress,quality:q,movement:(i+week)%19===0?1.12:.13+i%4*.04,hr:ref.hr*(1+physical/160),hrv:ref.hrv*(1-physical/100),eda:ref.eda*(1+physical/65),ref,errorRate:2.6*(dept.ops+past/70)+(i%5-2)*.15,duration:10*(1+(dept.ops-1)*.35+past/200)+(week-1.5)*.2,interruptions:3.4*(dept.ops+past/100)+(i%5-2)*.2});
  }
 }
 return {rows,people};
}
function aggregate(dept,period,raw,previous){
 const rows=raw.rows.filter(r=>Number.isFinite(r.rsme)&&Number.isFinite(r.stress));
 const valid=rows.filter(r=>r.quality>=70&&r.movement<=.9&&Number.isFinite(r.hrv)&&Number.isFinite(r.eda));
 const subN=new Set(rows.map(r=>r.person)).size,physN=new Set(valid.map(r=>r.person)).size;
 const ns=rows.length,rsmes=rows.map(r=>r.rsme),stresses=rows.map(r=>r.stress),people=raw.people;
 const subject={nSessions:ns,nPeople:subN,stressMean:S.mean(stresses),stressSD:S.sd(stresses),highCount:stresses.filter(x=>x>=4).length,highPct:S.pct(stresses.filter(x=>x>=4).length,ns),rsmeMean:S.mean(rsmes),rsmeSD:S.sd(rsmes)};
 const phys={valid:valid.length,nPeople:physN,quality:S.mean(raw.rows.map(r=>r.quality)),coverage:S.pct(valid.length,raw.rows.length),hr:S.mean(valid.map(r=>r.hr)),hrv:S.mean(valid.map(r=>r.hrv)),eda:S.mean(valid.map(r=>r.eda)),hrDelta:S.median(valid.map(r=>(r.hr-r.ref.hr)/r.ref.hr*100)),hrvDelta:S.median(valid.map(r=>(r.hrv-r.ref.hrv)/r.ref.hrv*100)),edaDelta:S.median(valid.map(r=>(r.eda-r.ref.eda)/r.ref.eda*100))};
 const ops={};for(const k of ['errorRate','duration','interruptions'])ops[k]={mean:S.mean(rows.map(r=>r[k])),sd:S.sd(rows.map(r=>r[k])),previous:S.mean(previous.rows.map(r=>r[k])),previousSD:S.sd(previous.rows.map(r=>r[k]))};
 const feedback=rows.filter(r=>Array.isArray(r.factors)&&r.factors.some(f=>FACTORS.includes(f)));
 const feedbackPeople=new Set(feedback.map(r=>r.person)).size;
 const org={n:feedback.length,nPeople:feedbackPeople,totalSessions:rows.length,recoveryCount:feedback.filter(r=>r.factors.includes('Recupero insufficiente')).length,paceCount:feedback.filter(r=>r.factors.includes('Ritmo eccessivo')).length};
 org.recoveryPct=S.pct(org.recoveryCount,org.n);org.pacePct=S.pct(org.paceCount,org.n);org.coverage=S.pct(org.n,rows.length);
 org.factors=FACTORS.map(f=>({name:f,count:feedback.filter(r=>r.factors.includes(f)).length,pct:S.pct(feedback.filter(r=>r.factors.includes(f)).length,org.n)}));
 const weeks=Array.from({length:4},(_,i)=>{const r=rows.filter(x=>x.week===i);return {label:period===S.CURRENT?['1–3 dic','4–6 dic','7–9 dic','10–14 dic'][i]:['1–7','8–14','15–21','22–fine'][i],stress:S.mean(r.map(x=>x.stress)),rsme:S.mean(r.map(x=>x.rsme)),highPct:S.pct(r.filter(x=>x.stress>=4).length,r.length)}});
 const result={dept:dept.id,period,publishable:subN>=10&&physN>=10,subject,phys,ops,org,weeks};result.priority=priority(result);return result;
}
function priority(a){if(!a.publishable)return {key:'gray',label:'Non valutabile',reason:'Copertura collettiva insufficiente per la regola dimostrativa.'};
 const subject=a.subject.highPct>=45||a.subject.rsmeMean>=90,phys=a.phys.hrvDelta<=-15||a.phys.edaDelta>=25,ops=a.ops.interruptions.mean>a.ops.interruptions.previous*1.12;
 // Storico operativo di riferimento: media del periodo precedente, non efficienza individuale.
 const operational=a.ops.interruptions.mean>5||a.ops.duration.mean>11.8||ops;
 const count=Number(subject)+Number(phys)+Number(operational),persistent=a.weeks.filter(w=>w.highPct>=40||w.rsme>=90).length>=2;
 if(count===3&&persistent)return {key:'red',label:'Intervento prioritario',reason:'Tre flussi concordanti e richieste elevate ricorrenti nel periodo sintetico.'};
 if(count>=2)return {key:'orange',label:'Criticità da affrontare',reason:'Più dimensioni suggeriscono di rivedere recupero e organizzazione del compito.'};
 if(count||a.subject.highPct>=25||a.subject.rsmeMean>=70||(a.org.recoveryPct!==null&&a.org.recoveryPct>=35))return {key:'yellow',label:'Attenzione',reason:'Alcune richieste del lavoro meritano un confronto con il reparto.'};
 return {key:'green',label:'Ordinario',reason:'Nello scenario non emergono priorità concordanti. Mantenere ascolto e recupero.'};
}
function periodSnapshot(period,{finalized=false,contributions=[]}={}){return D.map(d=>{
 const raw=cohort(d,period,finalized),prior=cohort(d,S.prevPeriod(period),true);
 contributions.filter(c=>c.dept===d.id&&c.period===period).forEach(c=>raw.rows.push({...c,factors:Array.isArray(c.factors)?c.factors:[],person:0,week:3,ref:c.ref||{hr:74,hrv:48,eda:1.8}}));
 return aggregate(d,period,raw,prior);
})}
function synthSamples(profile='intense'){
 const high=profile==='intense',none=profile==='no-sensor';return Array.from({length:8},(_,i)=>({minute:i*12+6,hr:none?null:(high?88:75)+[0,2,4,1,-1,3,0,-2][i],hrv:none||profile==='poor'?null:(high?35:48)+[2,0,-2,1,3,-1,2,1][i],eda:none||profile==='poor'?null:(high?3.2:1.8)+[.1,0,.4,.2,.1,.3,0,.1][i],movement:profile==='motion'?1.1:.16+(i%3)*.03,quality:none?0:profile==='poor'?48:94+i%4}));
}
function seedPersonal(){const dates=['2026-12-01','2026-12-02','2026-12-04','2026-12-07','2026-12-09','2026-12-11'];return dates.map((date,i)=>({id:'seed-'+i,date,dept:'cobot',code:'COB-02',task:D[1].task,duration:90,profile:i<3?'intense':'ordinary',reference:{hr:74,hrv:48,eda:1.8},samples:synthSamples(i<3?'intense':'ordinary'),rsme:[108,102,96,81,75,71][i],stress:[4,4,3,3,2,2][i],factors:i<3?['Interruzioni frequenti']:[],interruptions:i<3?8:4,source:'Sintetico'}))}

const INTERVENTIONS=[
{id:'INT-COB-1201',dept:'cobot',title:'Richieste operative raggruppate e finestre di recupero protette',introduced:'2026-12-01',before:'2026-11',after:'2026-12',problem:'Interruzioni frequenti e recupero insufficiente',description:'Nel caso studio sono state raggruppate le richieste non urgenti e definite finestre di recupero con copertura condivisa.',groupFeedback:'Nel confronto sintetico il gruppo riferisce meno frammentazione, ma chiede di verificare la continuità del recupero.'},
{id:'INT-ASM-1001',dept:'assemblaggio',title:'Istruzioni visuali riviste con gli operatori',introduced:'2026-10-01',before:'2026-09',after:'2026-10',problem:'Istruzioni complesse durante il compito',description:'Introdotte istruzioni visuali più brevi e verificata la comprensibilità con il gruppo di assemblaggio.',groupFeedback:'Il riscontro sintetico segnala consegne più chiare; resta da monitorare il ritmo nei picchi di attività.'},
{id:'INT-MAN-1101',dept:'manutenzione',title:'Copertura condivisa dei momenti di pausa',introduced:'2026-11-01',before:'2026-10',after:'2026-11',problem:'Recupero insufficiente',description:'Introdotta una copertura concordata delle richieste durante le finestre di pausa del reparto.',groupFeedback:'Il gruppo sintetico segnala che le urgenze continuano a interrompere alcune pause: il cambiamento richiede una nuova verifica.'}
];
function topFactors(a){if(!a?.org?.n)return [];const count=Math.max(...a.org.factors.map(f=>f.count));return count>0?a.org.factors.filter(f=>f.count===count):[]}
function collectiveReading(a){if(!a?.publishable)return {title:'Informazioni collettive insufficienti',summary:'Non ci sono elementi sufficienti per una lettura congiunta.',top:[],streams:[]};
 const flags={subject:a.subject.highPct>=45||a.subject.rsmeMean>=90,phys:a.phys.hrvDelta<=-15||a.phys.edaDelta>=25,ops:a.ops.interruptions.mean>5||a.ops.duration.mean>11.8||a.ops.interruptions.mean>a.ops.interruptions.previous*1.12};
 const count=Object.values(flags).filter(Boolean).length,top=topFactors(a);
 const streams=[{name:'Esperienza riferita',icon:'chat',strong:flags.subject,text:flags.subject?'Stress o sforzo mentale riferiti elevati nel periodo.':'Le risposte non indicano richieste elevate concordanti nello scenario.'},{name:'Segnali fisiologici',icon:'pulse',strong:flags.phys,text:flags.phys?'Le finestre utilizzabili mostrano variazioni rispetto ai riferimenti personali sintetici.':'Le variazioni non convergono su una richiesta elevata; la percezione personale resta rilevante.'},{name:'Contesto del compito',icon:'logs',strong:flags.ops,text:flags.ops?'Interruzioni o tempi del compito meritano un approfondimento organizzativo.':'Il contesto operativo non aggiunge una criticità concordante nel periodo.'}];
 const recurrent=a.org.factors.filter(f=>f.pct>=40).sort((a,b)=>b.count-a.count),feedbackIssue=recurrent.length>0;
 const summary=count===3?'Stress e sforzo riferiti, variazioni fisiologiche e difficoltà operative concordano: la priorità è rivedere le richieste del compito insieme al reparto.':count===0?(feedbackIssue?'I feedback riportano soprattutto '+recurrent.map(f=>f.name.toLowerCase()).join(' e ')+'. Questa difficoltà va approfondita anche se gli altri segnali non mostrano richieste elevate concordanti.':'Le tre fonti non mostrano richieste elevate concordanti. Restano da seguire le difficoltà segnalate nei feedback disponibili.'):'Le componenti più critiche sono: '+[flags.subject?'stress e sforzo percepiti':null,flags.phys?'variazioni fisiologiche':null,flags.ops?'interruzioni o tempi del compito':null].filter(Boolean).join(', ')+'. Le altre fonti non convergono completamente; il feedback del reparto aiuta a orientare l’approfondimento.';
 return {flags,top,streams,title:count===3?'Tre fonti concordano su richieste elevate':count===0?(feedbackIssue?'Una difficoltà emerge soprattutto dai feedback':'Non emergono richieste elevate concordanti'):'Le fonti raccontano aspetti diversi',summary,focus:top.length?top.map(f=>f.name.toLowerCase()).join(' e '):'Qualità delle informazioni e possibilità di confronto'};
}
function socialMetrics(a){const ready=a?.publishable;return [
 {id:'stress',label:'Stress elevato riferito',value:ready?a.subject.highPct:null,total:ready?a.subject.nSessions:null,count:ready?a.subject.highCount:null,unit:'%',source:'check-in validi'},
 {id:'rsme',label:'Sforzo mentale medio',value:ready?a.subject.rsmeMean:null,total:ready?a.subject.nSessions:null,unit:'/150',source:'risposte RSME'},
 {id:'recovery',label:'Recupero insufficiente segnalato',value:ready?a.org.recoveryPct:null,total:ready?a.org.n:null,count:ready?a.org.recoveryCount:null,unit:'%',source:'feedback organizzativi forniti'},
 {id:'pace',label:'Ritmo eccessivo segnalato',value:ready?a.org.pacePct:null,total:ready?a.org.n:null,count:ready?a.org.paceCount:null,unit:'%',source:'feedback organizzativi forniti'}
]}
function selectedIntervention(){const list=INTERVENTIONS.filter(i=>!S.ui?.impactFilter||S.ui.impactFilter==='all'||i.dept===S.ui.impactFilter);return list.find(i=>i.id===S.ui.interventionId)||list[0]||null}
function interventionComparison(record){const a=S.store.company.snapshots[record.before]?.find(x=>x.dept===record.dept),b=S.store.company.snapshots[record.after]?.find(x=>x.dept===record.dept);return {before:a,after:b,metrics:socialMetrics(a).map((m,i)=>({...m,before:m.value,after:socialMetrics(b)[i].value,delta:m.value!==null&&socialMetrics(b)[i].value!==null?socialMetrics(b)[i].value-m.value:null}))}}
function globalSummary(aggs){const rows=aggs.filter(a=>a.publishable),n=rows.reduce((s,a)=>s+a.subject.nSessions,0),physN=rows.reduce((s,a)=>s+a.phys.valid,0);return {departments:rows.length,sessions:n,stress:n?rows.reduce((s,a)=>s+a.subject.stressMean*a.subject.nSessions,0)/n:null,rsme:n?rows.reduce((s,a)=>s+a.subject.rsmeMean*a.subject.nSessions,0)/n:null,hr:physN?rows.reduce((s,a)=>s+a.phys.hr*a.phys.valid,0)/physN:null}}

// Confronto di anni sugli stessi mesi completi e sugli stessi reparti restituibili.
// Si sommano i conteggi; RSME è ponderata per i check-in, mai per le % mensili.
function poolSocial(rows){const usable=rows.filter(a=>a?.publishable),n=usable.reduce((s,a)=>s+a.subject.nSessions,0),feedback=usable.reduce((s,a)=>s+a.org.n,0);return {publishable:n>0,subject:{nSessions:n,highCount:usable.reduce((s,a)=>s+a.subject.highCount,0),highPct:S.pct(usable.reduce((s,a)=>s+a.subject.highCount,0),n),rsmeMean:n?usable.reduce((s,a)=>s+a.subject.rsmeMean*a.subject.nSessions,0)/n:null},org:{n:feedback,recoveryCount:usable.reduce((s,a)=>s+a.org.recoveryCount,0),paceCount:usable.reduce((s,a)=>s+a.org.paceCount,0),recoveryPct:S.pct(usable.reduce((s,a)=>s+a.org.recoveryCount,0),feedback),pacePct:S.pct(usable.reduce((s,a)=>s+a.org.paceCount,0),feedback)}}}
function annualSocial(filter='all'){const years=['2025','2026'],months=Array.from({length:11},(_,i)=>String(i+1).padStart(2,'0')),snapshots=S.store.company.snapshots,monthly=years.map(()=>[]),paired=[];
 for(const month of months){const pairs=S.DEPTS.filter(d=>filter==='all'||d.id===filter).map(d=>years.map(y=>snapshots[y+'-'+month]?.find(a=>a.dept===d.id))).filter(pair=>pair.every(a=>a?.publishable));paired.push(pairs.length);years.forEach((y,i)=>monthly[i].push(poolSocial(pairs.map(pair=>pair[i]))))}
 return {years,months,paired,monthly,annual:years.map((_,i)=>poolSocial(monthly[i])),filter};
}
function kpiStatus(m){if(m.value===null)return {high:false,label:'Non disponibile'};const high=m.value>=({stress:45,rsme:90,recovery:40,pace:40}[m.id]);return {high,label:high?'Livello da approfondire':'Livello sotto il riferimento demo'}}

Object.assign(S,{poolSocial,annualSocial,kpiStatus,INTERVENTIONS,topFactors,collectiveReading,socialMetrics,selectedIntervention,interventionComparison,globalSummary,DEPTS:D,FACTORS,PERIODS:periods,periodLabel,prevPeriod,cohort,aggregate,priority,periodSnapshot,synthSamples,seedPersonal});
})(window.Sumi);
