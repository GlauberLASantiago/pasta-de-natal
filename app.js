'use strict';
const $ = id => document.getElementById(id);
const icons = {
 play:'<path fill="currentColor" stroke="none" d="M6 3 Q6 1 8 2.5 L21 11 Q22 12 21 13 L8 21.5 Q6 23 6 21Z"/>',
 pause:'<path fill="currentColor" stroke="none" d="M5 3h5v18H5zm9 0h5v18h-5z"/>',
 prev:'<path d="M5 4v16"/><path fill="currentColor" d="m19 4-12 8 12 8z"/>',
 next:'<path d="M19 4v16"/><path fill="currentColor" d="M5 4l12 8-12 8z"/>',
 repeat:'<path d="M2 13V9a4 4 0 0 1 4-4h14m-3-3 3 3-3 3m5 3v4a4 4 0 0 1-4 4H4m3-3-3 3 3 3"/>',
 download:'<path d="M12 2v13m-5-5 5 5 5-5M3 15v4a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-4"/>',
 book:'<path d="M12 6Q7 2 2 5v15q5-3 10 1 5-4 10-1V5q-5-3-10 1v15"/>',
 notes:'<path d="M9 18V5l12-3v13M9 8l12-3"/><g fill="currentColor"><ellipse cx="5.8" cy="18.7" rx="3.1" ry="2.5"/><ellipse cx="17.8" cy="15.7" rx="3.1" ry="2.5"/></g>',
 headphones:'<path d="M3 16v-4a9 9 0 1 1 18 0v4"/><path fill="currentColor" d="M3 13h4v8H5a2 2 0 0 1-2-2zm18 0h-4v8h2a2 2 0 0 0 2-2z"/>',
 search:'<circle cx="10" cy="10" r="7.7"/><path d="m16 16 6 6"/>'
};
function icon(k) {return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">'+icons[k]+'</svg>'}
document.querySelectorAll('[data-i]').forEach(el=>el.innerHTML=icon(el.dataset.i));
const {tracks,books}=catalogo, sound=$('sound'), seek=$('seek');
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const time=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
function matches(t,q) {
 const key=norm([t.num,t.name,t.other,t.key].filter(Boolean).join(' '));
 return norm(q).split(' ').every(word=>/^\d{1,2}$/.test(word)&&t.num?Number(t.num)===Number(word):key.includes(word));
}
let index=0,byBook=true;
const songNodes=tracks.map((t,i)=>{
 const btn=document.createElement('button');
 btn.className='track';
 btn.innerHTML='<span class="num">'+t.num+'</span><span class="entry"><b>'+t.name+'</b>'+(t.key?'<small>'+t.key+'</small>':'')+'</span><span class="time">'+time(t.seconds)+'</span><span class="action">'+icon('play')+'</span>';
 btn.onclick=()=>{
  if(i===index)toggle();else select(i,true);
  if(!sound.paused&&$('play').getBoundingClientRect().bottom<0)window.scrollTo(0,0);
 };
 $('tracks').append(btn);return btn;
});
function filter() {
 let count=0;
 songNodes.forEach((el,i)=>{el.hidden=!matches(tracks[i],$('searchSong').value);if(!el.hidden)count++});
 $('count').textContent=count===0?'Nenhuma música encontrada':count+(count===1?' faixa':' faixas');
}
$('searchSong').addEventListener('input',filter);
function reflect(){
 const playing=!sound.paused&&!sound.ended;
 $('play').innerHTML=icon(playing?'pause':'play');
 $('play').ariaLabel=playing?'Pausar':'Reproduzir';
 songNodes.forEach((el,i)=>{
  const selected=i===index,on=selected&&playing;
  if(selected)el.setAttribute('aria-current','true');else el.removeAttribute('aria-current');
  el.querySelector('.action').innerHTML=icon(on?'pause':'play');
  el.ariaLabel=(on?'Pausar ':'Reproduzir ')+tracks[i].num+' '+tracks[i].name+' '+tracks[i].key;
 });
}
function timeline(){
 const length=sound.duration||tracks[index].seconds, current=sound.currentTime||0;
 seek.max=length;seek.value=current;
 seek.style.setProperty('--at',(current/length*100)+'%');
 $('current').textContent=time(current);$('duration').textContent=time(Math.round(length));
 seek.setAttribute('aria-valuetext',time(current)+' de '+time(Math.round(length)));
}
function play(){
 $('notice').textContent='';
 sound.play().catch(e=>{if(e.name!=='AbortError')$('notice').textContent='Não foi possível tocar. Verifique sua conexão e tente novamente.'});
}
function toggle(){if(sound.paused)play();else sound.pause()}
function select(i,start){
 index=(i+tracks.length)%tracks.length;
 const t=tracks[index];
 $('title').textContent=t.name;
 $('detail').textContent=t.num+' · Piano'+(t.key?' · '+t.key:'');
 $('getSong').href=t.audio;$('getSong').download=t.file;
 sound.src=t.audio;
 if('mediaSession' in navigator&&'MediaMetadata' in window)navigator.mediaSession.metadata=new MediaMetadata({title:t.name+(t.key?' · '+t.key:''),album:'Pasta de Natal',artist:'Coral Alvorada',artwork:[{src:new URL('igreja.png',location.href).href,type:'image/png'}]});
 timeline();reflect();
 if(start)play();
}
function step(dir,auto=false){
 let i=index;
 for(let x=0;x<tracks.length;x++){
  i+=dir;
  if(auto&&i>=tracks.length){reflect();return}
  i=(i+tracks.length)%tracks.length;
  if(!songNodes[i].hidden){select(i,true);return}
 }
 if(!auto)select(index+dir,true);
}
$('play').onclick=toggle;$('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1);
$('repeat').onclick=()=>{sound.loop=!sound.loop;$('repeat').setAttribute('aria-pressed',String(sound.loop))};
seek.oninput=()=>{sound.currentTime=Number(seek.value);timeline()};
sound.onloadedmetadata=sound.ontimeupdate=timeline;
sound.onplay=sound.onpause=reflect;sound.onended=()=>step(1,true);
if('mediaSession' in navigator){
 for(const [k,action] of Object.entries({play,pause:()=>sound.pause(),previoustrack:()=>step(-1),nexttrack:()=>step(1)})){
  try{navigator.mediaSession.setActionHandler(k,action)}catch{}
 }
}
function showFiles(automatic=false){
 const q=$('searchPdf').value;
 let selected=(byBook?books:tracks).filter(t=>matches(t,q));
 if(automatic&&norm(q)&&!selected.length){
  const other=(byBook?tracks:books).filter(t=>matches(t,q));
  if(other.length){byBook=!byBook;selected=other}
 }
 $('byBook').setAttribute('aria-pressed',String(byBook));$('bySong').setAttribute('aria-pressed',String(!byBook));
 $('files').replaceChildren();
 if(!selected.length)$('files').innerHTML='<p class="empty">Nenhuma partitura encontrada.</p>';
 for(const t of selected){
  const name=byBook?t.name:t.num+' · '+t.name;
  const subtitle=(t.key?t.key+' · ':'')+'PDF · '+t.pages+(t.pages===1?' página':' páginas');
  const row=document.createElement('div');row.className='file';
  row.innerHTML='<a class="entry" target="_blank" rel="noopener"><img class="thumb" src="igreja.png" alt=""><span><b>'+name+'</b><small>'+subtitle+'</small></span></a><a target="_blank" rel="noopener" class="open">'+icon('book')+'</a><a class="download">'+icon('download')+'</a>';
  for(const link of row.querySelectorAll('a')){
   link.href=t.pdf;
   const dl=link.classList.contains('download');
   if(dl)link.download=byBook?'Pasta de Natal - '+name+'.pdf':t.file.replace(' - Piano.mp3','.pdf');
   link.title=link.ariaLabel=(dl?'Baixar ':'Abrir ')+name+' '+(t.key||'')+' em PDF';
  }
  $('files').append(row);
 }
}
$('byBook').onclick=()=>{byBook=true;$('searchPdf').value='';showFiles()};
$('bySong').onclick=()=>{byBook=false;$('searchPdf').value='';showFiles()};
$('searchPdf').oninput=()=>showFiles(true);
function route(){
 const scores=location.hash==='#partituras';
 $('listen').hidden=scores;$('scores').hidden=!scores;
 $('goAudio').removeAttribute('aria-current');$('goScores').removeAttribute('aria-current');
 $(scores?'goScores':'goAudio').setAttribute('aria-current','page');
 document.title=(scores?'Partituras':'Ouvir')+' · Pasta de Natal · Coral Alvorada';
 window.scrollTo(0,0);
}
window.addEventListener('hashchange',route);filter();select(0,false);showFiles();route();

