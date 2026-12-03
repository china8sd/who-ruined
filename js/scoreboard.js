/* Who Ruined v7.1 — табло в стиле послематчевого экрана Dota 2 + переключение вкладок.
   Подключается последним и расширяет render() так же, как extras.js / builds.js / advanced.js. */
(function(){
'use strict';

function slot(id,cls){
 const img=id?`<img src="${esc(itemImg(id))}" alt="" title="${esc(itemName(id))}" loading="lazy" onerror="this.style.display='none'">`:'';
 return `<span class="sbItem ${cls||''}">${img}</span>`;
}
function row(p,scores,culprit,n){
 const name=p.personaname||`Игрок ${p.idx+1}`;
 const mine=scores.get(p.idx);
 const badge=p.isMvp?rankBadge(0,28,true):(mine!=null?rankBadge(mine,28):'');
 const tags=(p.isMvp?'<span class="tag mvp">MVP</span>':'')+((p.leaver_status||0)>=2?'<span class="tag lv">АФК</span>':'');
 const main=[0,1,2,3,4,5].map(k=>slot(p[`item_${k}`])).join('');
 const back=[0,1,2].map(k=>slot(p[`backpack_${k}`])).join('')+slot(p.item_neutral,'neutral');
 const ruin=!!culprit&&p.idx===culprit.idx;
 const html=`<div class="sbRow ${n%2?'alt':''} ${ruin?'isRuiner':''}">
  <div><div class="sbHero"><img src="${esc(heroImg(p))}" alt="" loading="lazy" onerror="this.style.visibility='hidden'"><span class="sbLvl">${p.level||''}</span></div></div>
  <div class="sbName"><b>${esc(name)}${tags}</b><small>${esc(heroName(p))}</small></div>
  <div class="k">${fmt(p.kills)}</div><div class="d">${fmt(p.deaths)}</div><div class="a">${fmt(p.assists)}</div>
  <div class="gold c">${fmt(p.net_worth)}</div>
  <div class="sbItems">${main}</div><div class="sbBack">${back}</div>
  <div class="c">${fmt(p.last_hits)} / ${fmt(p.denies)}</div>
  <div class="gold c">${fmt(p.gold_per_min)}</div><div class="c">${fmt(p.xp_per_min)}</div>
  <div class="c">${fmt(p.hero_damage)}</div>
  <div class="sbScore">${badge}</div>
 </div>`;
 return ruin?`<div class="sbRuinerWrap"><div class="sbRuinerBar"><span class="sbRuinerWord">РУИНЕР</span><span class="sbRuinerNote">Главный виновник поражения по оценке модели</span></div>${html}</div>`:html;
}
const HEAD=`<div class="sbHead"><span></span><span></span><span class="c">K</span><span class="c">D</span><span class="c">A</span><span class="c gold">Net</span><span>Предметы</span><span>Рюкзак</span><span class="c">LH / DN</span><span class="c gold">GPM</span><span class="c">XPM</span><span class="c">Урон</span><span class="c">Оценка</span></div>`;

function team(m,all,scores,culprit,side){
 const rad=side==='Radiant', win=rad===!!m.radiant_win;
 const name=(rad?m.radiant_name:m.dire_name)||(rad?'Radiant':'Dire');
 const score=rad?m.radiant_score:m.dire_score;
 const ps=all.filter(p=>p.team===side).sort((a,b)=>a.player_slot-b.player_slot);
 return `<div class="sbTeam ${rad?'':'dire'}"><span class="sbSide"></span><span class="sbTeamName">${esc(name)}</span><span class="sbTeamScore">Счёт<b>${fmt(score)}</b></span>${rad?'':'<button type="button" class="moreMini">Подробнее<span aria-hidden="true">→</span></button><span class="moreHint">(кликай для полного разбора игры)</span>'}${win?'<span class="sbWinner">Победитель</span>':''}</div>${HEAD}${ps.map((p,n)=>row(p,scores,culprit,n)).join('')}`;
}
function renderScoreboard(m,all,players,culprit){
 const box=document.getElementById('scoreboard'); if(!box)return;
 const scores=new Map((players||[]).map(p=>[p.idx,p.score]));
 box.innerHTML=`<div class="sb">${team(m,all,scores,culprit,'Radiant')}${team(m,all,scores,culprit,'Dire')}</div>`;
}

const app=document.querySelector('.app'), res=document.getElementById('result');
function setView(v){res.classList.toggle('v-detail',v==='detail');res.classList.toggle('v-board',v!=='detail');window.scrollTo({top:0})}
function boardHead(m){
 const rad=m.radiant_win, wn=(rad?m.radiant_name:m.dire_name)||(rad?'Radiant':'Dire');
 document.getElementById('boardTitle').textContent=`Матч ${m.match_id||document.getElementById('matchId').value}`;
 document.getElementById('boardSub').textContent=`${time(m.duration)} · победили ${wn} · ${fmt(rad?m.radiant_score:m.dire_score)} : ${fmt(rad?m.dire_score:m.radiant_score)}`;
}
const prev=render;
render=function(m,all,players,culprit,closeRuiner){
 const r=prev.apply(this,arguments);
 try{renderScoreboard(m,all,players,culprit);boardHead(m)}catch(e){console.error('Scoreboard failed',e)}
 try{applyLang(res)}catch(e){}
 app.classList.add('is-result');app.classList.remove('is-picking');
 try{show('overview')}catch(e){}
 setView('board');
 return r;
};

/* новый запуск: сначала возвращаем «главную», дальше работает прежний run() */
const prevRun=run;
run=function(id){
 if(/^\d+$/.test(String(id||'').trim()))app.classList.remove('is-result','is-picking');
 return prevRun.apply(this,arguments);
};

/* «Другой матч»: показывается только поле, кнопка «Анализировать» — когда введены цифры (CSS) */
const input=document.getElementById('matchId');
function pick(on){app.classList.toggle('is-picking',on);if(on){input.value='';input.focus()}}
document.getElementById('otherBtn')?.addEventListener('click',()=>pick(true));
document.getElementById('pickCancel')?.addEventListener('click',()=>pick(false));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&app.classList.contains('is-picking'))pick(false)});

function openDetail(){show('overview');setView('detail')}
document.getElementById('moreBtn')?.addEventListener('click',openDetail);
document.getElementById('scoreboard')?.addEventListener('click',e=>{if(e.target.closest('.moreMini'))openDetail()});
document.getElementById('backBoard')?.addEventListener('click',()=>setView('board'));

function show(name){
 document.querySelectorAll('.pgNav button').forEach(b=>{const on=b.dataset.pane===name;b.classList.toggle('on',on);b.setAttribute('aria-selected',on)});
 document.querySelectorAll('.pgPane').forEach(p=>p.classList.toggle('hidden',p.id!=='pane-'+name));
}
document.querySelector('.pgNav')?.addEventListener('click',e=>{const b=e.target.closest('button[data-pane]');if(b)show(b.dataset.pane)});
})();
