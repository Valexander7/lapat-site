// Fit the word to the box: stretch the letters first, change their size only when the width runs out.
const frame=document.getElementById('frame'),word=document.getElementById('word'),range=document.getElementById('width');
function fit(){
  const cs=frame.clientWidth*.94,h=frame.clientHeight;
  let size=h*.98;
  const at=(s,w)=>{word.style.fontSize=s+'px';word.style.fontStretch=w+'%';return word.offsetWidth};
  if(at(size,50)>cs){size*=cs/word.offsetWidth;at(size,50);return}
  if(at(size,150)<cs)return;
  let lo=50,hi=150;
  for(let i=0;i<9;i++){const mid=(lo+hi)/2;at(size,mid)>cs?hi=mid:lo=mid}
  at(size,lo);
}
range.addEventListener('input',()=>{frame.style.width=range.value+'%';fit()});
new ResizeObserver(fit).observe(frame);
document.fonts.ready.then(fit);
document.fonts.load('900 40px Anybody').then(fit);

const picked=document.getElementById('picked');
document.querySelectorAll('.board button').forEach(b=>b.addEventListener('click',()=>{
  document.querySelector('.board [aria-pressed=true]')?.setAttribute('aria-pressed','false');
  b.setAttribute('aria-pressed','true');
  picked.querySelector('strong').textContent=b.dataset.t;
  picked.querySelector('p').textContent=b.dataset.m;
  picked.querySelector('a').href=b.dataset.u;
}));

const f=document.getElementById('brief'),status=document.getElementById('status');
f.addEventListener('submit',async e=>{
  e.preventDefault();
  const v=id=>document.getElementById(id).value.trim();
  const text=[`Hi John, I need: ${v('job')}`,'',v('what'),v('link')&&`Link: ${v('link')}`,v('when')&&`Needed by: ${v('when')}`].filter(x=>x!==false&&x!==undefined).filter((x,i)=>x!==''||i===1).join('\n');
  try{await navigator.clipboard.writeText(text);status.textContent='Copied. Paste it into a message on Contra.'}
  catch{status.textContent='Your browser blocked copying. Select this instead: '+text}
});
