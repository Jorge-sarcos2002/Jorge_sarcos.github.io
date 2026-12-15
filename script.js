'use strict';
const languageButton=document.getElementById('language');
const translated=[...document.querySelectorAll('[data-es]')];
translated.forEach(el=>{el.dataset.en=el.textContent});
function setLanguage(lang){
  document.documentElement.lang=lang;
  translated.forEach(el=>{el.textContent=el.dataset[lang]});
  languageButton.textContent=lang==='en'?'ES':'EN';
  languageButton.setAttribute('aria-label',lang==='en'?'Cambiar a español':'Switch to English');
  document.title=lang==='en'?'Jorge Sarcos González | Applied Economist & Policy Researcher':'Jorge Sarcos González | Economista aplicado e investigador';
  try{localStorage.setItem('jsg-language',lang)}catch(e){}
}
let saved='en';
try{if(localStorage.getItem('jsg-language')==='es')saved='es'}catch(e){}
setLanguage(saved);
languageButton.addEventListener('click',()=>setLanguage(document.documentElement.lang==='en'?'es':'en'));
const filters=[...document.querySelectorAll('[data-filter]')];
const papers=[...document.querySelectorAll('.paper[data-kind]')];
filters.forEach(button=>button.addEventListener('click',()=>{
  filters.forEach(other=>{const active=other===button;other.classList.toggle('active',active);other.setAttribute('aria-pressed',String(active))});
  papers.forEach(paper=>{paper.hidden=button.dataset.filter!=='all'&&paper.dataset.kind!==button.dataset.filter});
}));