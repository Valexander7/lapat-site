const $=id=>document.getElementById(id),KEY='lapat-quote',IDS=['from','to','no','date','until','vat','cur','notes'];
const iso=d=>new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10);
const blank=()=>{const t=new Date(),u=new Date();u.setDate(u.getDate()+30);return{from:'',to:'',no:'',date:iso(t),until:iso(u),vat:'none',cur:'PHP',notes:'',items:[{d:'',q:'1',p:''}]}};
let s;try{s={...blank(),...JSON.parse(localStorage.getItem(KEY)||'{}')};if(!Array.isArray(s.items)||!s.items.length)s.items=blank().items}catch{s=blank()}
const num=x=>{const n=Number(String(x).replace(/,/g,''));return Number.isFinite(n)&&n>0?n:0};
// Money is kept in whole centavos so every line and total adds up exactly.
const line=i=>Math.round(num(i.q)*Math.round(num(i.p)*100)+1e-7);
function totals(){const sum=s.items.reduce((a,i)=>a+line(i),0);
  if(s.vat==='add'){const v=Math.round(sum*.12);return{net:sum,vat:v,total:sum+v}}
  if(s.vat==='inc'){const net=Math.round(sum/1.12);return{net,vat:sum-net,total:sum}}
  return{net:sum,vat:0,total:sum}}
const money=c=>new Intl.NumberFormat('en-PH',{style:'currency',currency:s.cur}).format(c/100);
const nice=d=>d?new Date(d+'T00:00').toLocaleDateString('en-PH',{year:'numeric',month:'long',day:'numeric'}):'';
const el=(t,x,c)=>{const n=document.createElement(t);if(x!=null)n.textContent=x;if(c)n.className=c;return n};
function sheet(){
  const o=$('sheet'),t=totals();o.replaceChildren(el('h2','Quotation'));
  const info=[s.no&&`No. ${s.no}`,nice(s.date),s.until&&`Valid until ${nice(s.until)}`].filter(Boolean);info.forEach(x=>o.append(el('div',x)));
  const who=el('div',null,'who');for(const[k,l]of[['from','From'],['to','For']]){const d=el('div');d.append(el('b',l),s[k]||'');who.append(d)}o.append(who);
  const tb=el('table'),h=tb.createTHead().insertRow();['Item','Qty','Price','Amount'].forEach(x=>{const c=el('th',x);c.scope='col';h.append(c)});
  const b=tb.createTBody();s.items.filter(i=>i.d||num(i.p)).forEach(i=>{const r=b.insertRow();[i.d,num(i.q).toLocaleString('en-PH'),money(Math.round(num(i.p)*100)),money(line(i))].forEach(x=>r.insertCell().textContent=x)});
  const f=tb.createTFoot(),row=(l,v)=>{const r=f.insertRow(),c=r.insertCell();c.colSpan=2;c.textContent=l;const d=r.insertCell();d.colSpan=2;d.textContent=money(v)};
  if(s.vat!=='none'){row('Before VAT',t.net);row('VAT, 12%',t.vat)}row('Total',t.total);o.append(tb);
  if(s.notes)o.append(el('div',s.notes,'notes'));
}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(s))}catch{}sheet()};
function items(){const o=$('items');o.replaceChildren();s.items.forEach((it,n)=>{const r=el('div',null,'item');
  [['d','Description','text'],['q','Qty','decimal'],['p','Price each','decimal']].forEach(([k,l,m])=>{const d=el('div'),lb=el('label',l),i=el('input');i.type='text';i.inputMode=m;i.id=`${k}${n}`;lb.htmlFor=i.id;i.value=it[k];i.autocomplete='off';i.oninput=()=>{it[k]=i.value;save()};d.append(lb,i);r.append(d)});
  const x=el('button','×');x.type='button';x.setAttribute('aria-label',`Remove item ${n+1}`);x.onclick=()=>{s.items.splice(n,1);if(!s.items.length)s.items=blank().items;items();save();$('add').focus()};r.append(x);o.append(r)})}
function load(){IDS.forEach(k=>{$(k).value=s[k]});items();sheet()}
IDS.forEach(k=>$(k).addEventListener('input',()=>{s[k]=$(k).value;save()}));
$('add').onclick=()=>{s.items.push({d:'',q:'1',p:''});items();save();$(`d${s.items.length-1}`).focus()};
$('clear').onclick=()=>{if(confirm('Clear this quote? You can’t undo this.')){s=blank();save();load()}};
$('q').onsubmit=e=>{e.preventDefault();window.print()};
load();
