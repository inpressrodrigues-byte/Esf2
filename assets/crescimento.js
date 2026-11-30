(()=>{
'use strict';
// WHO Child Growth Standards, anthro b776d8a12b1c97369c748b561159fd2ec4f4db58.
// Daily LMS by sex and age (days 0–1826), from data-raw/growthstandards.
const byId=id=>document.getElementById(id),value=id=>byId(id)?.value||'';
let tables,linearTables,loading,loadingWeight;
function reference([l,m,s],z){return l===0?m*Math.exp(s*z):m*(1+l*s*z)**(1/l);}
function score(row,x,restricted){
 if(!row||!(x>0))return null;
 const [l,m,s]=row;
 const z=l===0?Math.log(x/m)/s:Math.expm1(l*Math.log(x/m))/(l*s);
 if(!restricted||Math.abs(z)<=3)return z;
 const sign=Math.sign(z),third=reference(row,sign*3),second=reference(row,sign*2);
 return sign*(3+(x-third)/(third-second));
}
function age(birth,date){
 const parse=value=>{
   if(!/^\d{4}-\d{2}-\d{2}$/.test(value||''))return NaN;
   const timestamp=Date.parse(value);
   return Number.isFinite(timestamp)&&new Date(timestamp).toISOString().slice(0,10)===value?timestamp:NaN;
 };
 return (parse(date)-parse(birth))/86400000;
}
function ageForReference(birth,date,weeks,extraDays){
 const chronological=age(birth,date);
 if(!Number.isInteger(chronological)||chronological<0)return {day:NaN,corrected:null,pretermCurve:false};
 const w=Number(weeks),extra=Number(extraDays||0);
 if(!weeks)return {day:chronological,corrected:null,pretermCurve:false,unknown:true};
 if(!Number.isInteger(w)||w<22||w>44||!Number.isInteger(extra)||extra<0||extra>6)return {day:NaN,corrected:null,pretermCurve:false,invalid:true};
 if(w>=37)return {day:chronological,corrected:null,pretermCurve:false};
 const sinceConception=w*7+extra+chronological;
 const years=w<28?3:2;
 const until=new Date(birth+'T00:00:00Z');until.setUTCFullYear(until.getUTCFullYear()+years);
 const corrected=date<until.toISOString().slice(0,10)?sinceConception-40*7:null;
 return {day:corrected??chronological,corrected,pretermCurve:sinceConception<64*7,approximate:extraDays===''};
}
function weightReference(table,cm){
 if(!table||!Number.isFinite(cm)||cm<table.min/10||cm>table.max/10)return null;
 return table.lms[Math.round(cm*10)-table.min]||null;
}
function roundedZ(z){
 const shown=Math.round(z*100)/100;
 return shown.toFixed(2).replace('.',',');
}
function classifyWeight(z){
 if(!Number.isFinite(z))return '';
 const normalized=Math.round(z*1e9)/1e9;
 if(normalized < -3)return 'Magreza acentuada';
 if(normalized < -2)return 'Magreza';
 if(normalized <= 1)return 'Eutrofia';
 if(normalized <= 2)return 'Risco de sobrepeso';
 if(normalized <= 3)return 'Sobrepeso';
 return 'Obesidade';
}
function chart(series,rows,unit){
 const canvas=byId('growthChart');if(!canvas)return;
 const width=canvas.width=720,height=canvas.height=280,ctx=canvas.getContext('2d');
 canvas.style.width='100%';canvas.style.height='100%';ctx.clearRect(0,0,width,height);
 if(!series)return;
 const curves=[-2,0,2].map(z=>series.flatMap((r,d)=>d%15===0||d===1826?[{day:d,v:reference(r,z)}]:[]));
 const values=[...curves.flat(),...rows].map(p=>p.v);
 const min=Math.floor(Math.min(...values)),max=Math.ceil(Math.max(...values))+1;
 const X=d=>48+d/1826*648,Y=v=>235-(v-min)/(max-min)*200;
 function line(points,color,dots=false){ctx.strokeStyle=color;ctx.fillStyle=color;ctx.lineWidth=2;ctx.beginPath();points.forEach(({day,v},i)=>i?ctx.lineTo(X(day),Y(v)):ctx.moveTo(X(day),Y(v)));ctx.stroke();if(dots)for(const {day,v} of points){ctx.beginPath();ctx.arc(X(day),Y(v),4,0,2*Math.PI);ctx.fill();}}
 curves.forEach((curve,i)=>line(curve,['#966420','#287254','#966420'][i]));line(rows,'#234da4',true);
 ctx.fillStyle='#283c35';ctx.font='13px sans-serif';ctx.fillText(unit+' · OMS −2, mediana e +2 Z   |   Azul: medidas registradas',8,15);
 for(let m=0;m<=60;m+=12)ctx.fillText(m+' m',X(m*30.4375)-8,260);
 for(let i=0;i<=4;i++){const v=min+(max-min)*i/4;ctx.fillText(v.toFixed(1),5,Y(v));}
}
function render(){
 if(!byId('pu-peso'))return;
 const p=Number(value('pu-peso')),h=Number(value('pu-alt')),pc=Number(value('pu-pc'));
 const birth=value('pu-nasc'),date=value('pu-data'),weeks=value('pu-ig'),extra=value('pu-ig-dias');
 const ref=ageForReference(birth,date,weeks,extra),day=ref.day,sex=['Menino','Menina'].indexOf(value('pu-sexo')),pos=value('pu-posicao-medida');
 const eligible=Number.isInteger(day)&&day>=0&&day<=1826&&sex>=0&&!ref.pretermCurve;
 const length=h>10&&pos&&eligible?h+(day<731&&pos==='H'?0.7:day>=731&&pos==='L'?-0.7:0):null;
 const rawBmi=p>0&&h>10?p/(h/100)**2:null;
 const vals={peso:p,alt:length,pc,imc:length&&p>0?p/(length/100)**2:null};
 byId('pu-imc').value=rawBmi?rawBmi.toFixed(1)+' kg/m²':'';
 for(const [key,v] of Object.entries(vals)){
   const out=byId('st-pu-'+key);if(!out)continue;
   const z=eligible&&tables&&score(tables[key][sex][day],v,['peso','imc'].includes(key));
   out.textContent=typeof z==='number'&&Number.isFinite(z)?'OMS Z '+roundedZ(z):!p&&!h&&!pc?'':ref.pretermCurve?'Use a curva de prematuros da Caderneta até 64 semanas pós-concepcionais.':!eligible?'Conferir sexo, datas, IG ao nascer e faixa da curva.':!pos&&h>10&&['alt','imc'].includes(key)?'Informe a posição da medida.':'';
 }
 const policy=byId('pu-curva-metodo');
 const details=ref.pretermCurve?'Curva de prematuros da Caderneta indicada nesta fase.':
   ref.corrected!==null?'Referência OMS pela idade corrigida'+(ref.approximate?' com IG registrada em semanas completas.':'.'):
   ref.unknown&&p?'Curva pela idade cronológica. Informe a IG ao nascer para identificar necessidade de correção.':'';
 if(policy)policy.textContent=details;
 const outPeso=byId('st-pu-peso-comprimento');
 if(p>0&&length!==null&&eligible){
   const table=linearTables?.[day<731?'comprimento':'altura']?.[sex];
   const z=score(weightReference(table,length),p,true);
   if(outPeso)outPeso.textContent=Number.isFinite(z)
     ?(day<731?'Peso por comprimento':'Peso por altura')+' · OMS Z '+roundedZ(z)+(day<1826?' · '+classifyWeight(z):'')
     :table?'Comprimento ou altura fora da tabela de referência.':'Carregando referência de peso por comprimento/altura…';
   if(!linearTables&&!loadingWeight){
     loadingWeight=fetch('assets/oms-peso-comprimento.json').then(response=>{
       if(!response.ok)throw Error('Referência indisponível');
       return response.json();
     }).then(data=>{linearTables=data;render();})
       .catch(()=>{if(outPeso)outPeso.textContent='Referência de peso por comprimento/altura indisponível.';})
       .finally(()=>loadingWeight=null);
   }
 }else if(outPeso)outPeso.textContent='';
 if(!tables&&eligible&&!loading){loading=fetch('assets/oms-lms.json').then(r=>{if(!r.ok)throw Error();return r.json();}).then(data=>{tables=data;render();}).catch(()=>{byId('st-pu-peso').textContent='Referência da OMS indisponível.';}).finally(()=>loading=null);}
 const metric=value('pu-chart-type')||'peso',points=[];
 if(eligible&&tables){
  for(const a of window.FluxoAPS?.registros('pu')||[]){const d=a.dados;if(a.tipo!=='Puericultura'||d['pu-nasc']!==value('pu-nasc')||d['pu-sexo']!==value('pu-sexo')||a.id===ATENDIMENTO_EM_EDICAO)continue;
   const earlier=ageForReference(d['pu-nasc'],d['pu-data'],weeks,extra);
   const n=earlier.day;
   if(earlier.pretermCurve||!Number.isInteger(n)||n<0||n>day)continue;
   const previousHeight=Number(d['pu-alt']),previousPosition=d['pu-posicao-medida'];
   let v=Number(d['pu-'+metric]);
   if(['alt','imc'].includes(metric)){
     if(!previousPosition||!previousHeight)continue;
     const adjusted=previousHeight+(n<731&&previousPosition==='H'?0.7:n>=731&&previousPosition==='L'?-0.7:0);
     v=metric==='alt'?adjusted:Number(d['pu-peso'])/(adjusted/100)**2;
   }
   if(v>0)points.push({day:n,v});
  }
  if(vals[metric]>0)points.push({day,v:vals[metric]});
 }
 const units={peso:'Peso (kg)',alt:'Comprimento/altura (cm)',pc:'Perímetro cefálico (cm)',imc:'IMC (kg/m²)'};
 chart(eligible&&tables?tables[metric]?.[sex]:null,points.sort((a,b)=>a.day-b.day),units[metric]);
}
window.CrescimentoOMS={render,score,ageForReference,weightReference,classifyWeight};
document.addEventListener('change',e=>{if(['pu-posicao-medida','pu-data','pu-ig','pu-ig-dias','pu-sexo','pu-nasc','pu-cpf'].includes(e.target.id))render();});
})();
