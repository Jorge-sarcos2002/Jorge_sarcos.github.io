'use strict';
const byId=id=>document.getElementById(id);
const en=document.documentElement.lang==='en';
const menu=byId('menu'),nav=byId('nav');
const toggle=visible=>{
  menu.setAttribute('aria-expanded',String(visible));
  nav.classList.toggle('open',visible)
};
document.documentElement.classList.add('js');
menu.onclick=()=>toggle(!nav.classList.contains('open'));
document.addEventListener('click',event=>{if(!menu.contains(event.target))toggle(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){toggle(false);menu.focus()}});
document.addEventListener('focusin',e=>{if(!e.target.closest('header'))toggle(false)});
const printCV=byId('print');
if(printCV){printCV.hidden=false;printCV.onclick=()=>window.print()}
const copy=byId('copy');
if(copy){
  copy.hidden=false;
  const label=copy.textContent;
  copy.setAttribute('aria-live','polite');
  copy.onclick=async()=>{
    const text=byId('citation').textContent;
    try{
      await navigator.clipboard.writeText(text);
      copy.textContent=en?'Copied':'Cita copiada';
      setTimeout(()=>copy.textContent=label,1800)
    }catch{window.prompt(en?'Copy citation':'Copia la cita',text)}
  }
}
const form=byId('filters');
if(form){
  form.hidden=false;
  const normal=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const search=form.querySelector('input'), topic=form.querySelector('select');
  const tabs=Array.from(form.querySelectorAll('button'));
  const records=Array.from(byId('papers').children).map(el=>[el,normal(el.textContent)]);
  let kind='0';
  function filter(){
    const terms=normal(search.value.trim()).split(/\s+/);
    let count=0;
    for (const [el,words] of records){
      el.hidden=(kind!=='0'&&kind!==el.dataset.kind)||(topic.value!=='0'&&topic.value!==el.dataset.topic)||!terms.every(term=>words.includes(term));
      if(!el.hidden)count++
    }
    tabs.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===kind)));
    form.querySelector('output').textContent=count+' / '+records.length;
    byId('empty').hidden=count!==0
  }
  tabs.forEach(b=>b.onclick=()=>{kind=b.dataset.filter;filter()});
  search.oninput=topic.onchange=filter;
  form.onsubmit=e=>e.preventDefault();
  form.onreset=()=>{kind='0';setTimeout(filter,0)};
  filter()
}
if(byId('home')){
  const routes={'#cv':6,'#agenda':2,'#methods':4,'#milestones':3,'#outreach':2,'#open-science':2,'#paper-inactivity':2,'#paper-education':2,'#paper-capital-controls':2};
  function oldLinks(){
    const hash=location.hash;
    if(Object.hasOwn(routes,hash))location.replace(nav.children[routes[hash]].href+(/^(#paper-|#methods|#open-science)/.test(hash)?hash:''))
  }
  oldLinks();window.addEventListener('hashchange',oldLinks)
}
document.querySelectorAll('.portrait img').forEach(el=>{const fallback=()=>{el.parentElement.classList.add('offline');el.hidden=true};if(el.complete&&!el.naturalWidth)fallback();else el.onerror=fallback});