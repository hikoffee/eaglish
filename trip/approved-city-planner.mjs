import {matchingApprovedRoutes,assessApprovedCityRoute,feasibleApprovedDates,approvedPlanParameters,approvedPlanShareUrl} from './approved-plan-model.mjs';
import {mountPlanExport,placeForExport,dayRouteLink,allDaysButton,timeZoneFor} from './approved-plan-export.mjs';
import {renderDayLine} from './approved-day-line.mjs';
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const link=(url,label)=>url?`<a href="${esc(url)}" target="_blank" rel="${/^https:\/\/www\.(klook|kkday|agoda)\.com\/.*[?&](aid|cid)=/.test(url)?'sponsored nofollow noopener':'noopener noreferrer'}">${esc(label)}</a>`:'';
export const renderPlanIssues=items=>items.length?`<ul class="approved-plan-warnings">${items.map(i=>`<li>${esc(i.message)} ${link(i.url,i.linkLabel||'查官方日期與條件')}</li>`).join('')}</ul>`:'';
export const renderPlanShareLink=url=>`<label>行程連結<input readonly value="${esc(url)}"></label>`;
export function renderApprovedPlanDay(city,day,assessment,{page='' }={}){
 if(city.planner.executionProfile?.kind==='malaysia-constraints/v1')assessment={...assessment,...Object.fromEntries(['blocked','unknown','reminders'].map(key=>[key,assessment[key].filter(i=>i.kind!=='date-required').map(i=>({...i,linkLabel:'查看相關資料'}))]))};
 const places=new Map(city.places.map(p=>[p.id,p]));
 return `<article class="approved-plan-day"><h3>${esc(day.title)}</h3><p>${esc(day.description)}</p>${renderPlanIssues(assessment.blocked)}${renderPlanIssues(assessment.unknown)}${renderDayLine(day,places)}${day.blocks?.length?`<ol class="approved-plan-timeline">${day.blocks.map(b=>`<li><strong>${esc(b.start)}–${esc(b.end)}</strong><div><p>${esc(b.description)}</p>${b.placeIds.map(id=>`<a href="${esc(page)}#${esc(id)}">${esc(places.get(id).title)}</a>`).join(' · ')}</div></li>`).join('')}</ol>`:day.stops.length?`<p>${day.stops.map(id=>`<a href="${esc(page)}#${esc(id)}">${esc(places.get(id).title)}</a>`).join(' → ')}</p>`:''}${renderPlanIssues(assessment.reminders)}</article>`;
}

export function bindApprovedCityPlanner(doc=document,location=window.location){
 const host=doc.querySelector('[data-approved-city-planner]'),config=doc.querySelector('#approved-city-plan-data');if(!host||!config)return;
 const city=JSON.parse(config.textContent),form=host.querySelector('form'),fields=form.elements,params=approvedPlanParameters(location.href);
 let activeDay=0,invalidShare='',showAll=false,lastModel=null,exporter=null;
 const places=new Map(city.places.map(p=>[p.id,p])),exportPlace=id=>placeForExport(places.get(id),city.name);
 const exportNotes=a=>[...a.blocked,...a.unknown].filter(i=>!['no-rule','date-required'].includes(i.kind)).map(i=>i.message);
 const exportModel=(chosen,state,days)=>({timeZone:timeZoneFor(city.id),title:`${city.name}親子行程`,subtitle:[chosen.label,state.startDate?`${state.startDate} 出發`:'' ].filter(Boolean).join('・'),url:approvedPlanShareUrl(location.href,{...current(),day:activeDay}),days:days.map(d=>({heading:`第 ${d.index+1} 天`,date:d.date,title:d.title,description:d.description,items:(d.blocks||[]).map(b=>({start:b.start,end:b.end,text:b.description,places:b.placeIds.map(exportPlace).filter(Boolean)})),stops:d.blocks?.length?[]:d.stops.map(exportPlace).filter(Boolean),notes:exportNotes(d.assessment)}))});
 // 使用者改選項後，網址跟著記住目前的選擇（重新整理或傳連結都還在）；初次載入不改網址。
 const syncUrl=()=>{try{history.replaceState(history.state,'',approvedPlanShareUrl(location.href,{...current(),day:activeDay}));}catch{}};
 for(const[key,value]of Object.entries(params)){
  if(key==='day'){if(/^\d+$/.test(value))activeDay=Number(value);else invalidShare='連結的日期頁碼不支援，請重新選擇。';continue;}
  if(!fields.namedItem(key))continue;
  fields.namedItem(key).value=value;
  if(fields.namedItem(key).value!==value)invalidShare='連結包含不支援的選項，請重新選擇天數與步調。';
 }
 const current=()=>Object.fromEntries(['days','pace','routeId','startDate','youngestAge','rain','indoorChoice'].filter(k=>fields.namedItem(k)).map(k=>[k,fields.namedItem(k).value]));
 function render(){
  const rainField=fields.namedItem('rain');
  if(rainField){
   for(const option of rainField.options)option.disabled=/^\d+$/.test(option.value)&&Number(option.value)>Number(fields.namedItem('days').value);
   if(rainField.selectedOptions[0]?.disabled){rainField.value='none';invalidShare='所選雨天超過行程天數，請重新選擇雨天。';}
  }
  const state=current(),matches=matchingApprovedRoutes(city,state),select=fields.namedItem('routeId');
  if(city.planner.executionProfile?.kind==='malaysia-constraints/v1'){
   select.closest('label').hidden=matches.length===1;
   host.querySelector('.approved-plan-note').textContent='選擇第一個遊玩日，查看休館與雨天調整。完整遊玩日以外，另留抵達、離境與跨城移動時間。交通時間按住宿位置與路況調整。';
  }
  if(!matches.length){lastModel=null;exporter?.refresh();host.querySelector('[data-plan-error]').textContent='請改選天數或步調，查看其他路線。';host.querySelector('[data-plan-day]').innerHTML='';host.querySelector('[data-plan-days]').innerHTML='';return;}
  const chosen=matches.find(r=>r.id===state.routeId)||matches[0];
  let blockedRoutes;try{blockedRoutes=new Set(matches.filter(r=>assessApprovedCityRoute(city,r,state).some(d=>d.assessment.blocked.length)).map(r=>r.id));}catch{host.querySelector('[data-plan-error]').textContent='日期或年齡格式不正確，請重新選擇。';return;}
  // Keep the selected conflict inspectable; prevent choosing other known
  // contradictory alternatives as though they were valid replacements.
  select.innerHTML=matches.map(r=>`<option value="${esc(r.id)}"${blockedRoutes.has(r.id)&&r.id!==chosen.id?' disabled':''}>${esc(r.label)}${blockedRoutes.has(r.id)?'（條件衝突）':''}</option>`).join('');select.value=chosen.id;
  activeDay=Math.min(activeDay,chosen.days.length-1);
  try{
   const days=assessApprovedCityRoute(city,chosen,state),conflicts=days.filter(d=>d.assessment.blocked.length),unknown=days.filter(d=>d.assessment.unknown.length),tab=days[activeDay];
   host.querySelector('[data-plan-error]').textContent=invalidShare;invalidShare='';
   host.querySelector('[data-plan-summary]').textContent=`${chosen.sightseeingDays} 個完整遊玩日${state.startDate?'，從 '+state.startDate+' 開始':''}。${conflicts.length?'有 '+conflicts.length+' 天不符合公告條件，請改日或換路線。':unknown.length?'還有日期、年齡或場次需要確認。':'請依行程確認票券、天氣與場次。'}`;
   if(city.planner.executionProfile?.kind==='malaysia-constraints/v1'){
    const shortened=days.filter(d=>d.shortened).length;
    host.querySelector('[data-plan-summary]').textContent=`預留 ${chosen.sightseeingDays} 個遊玩日${state.startDate?'，從 '+state.startDate+' 開始':''}。${shortened?shortened+' 天改成半日或住宿休息。':''}`;
   }
   host.querySelector('[data-plan-days]').innerHTML=days.map(d=>`<button type="button" data-plan-day-index="${d.index}" aria-pressed="${!showAll&&d.index===activeDay}">第 ${d.index+1} 天${d.date?' · '+d.date.slice(5):''}${d.assessment.blocked.length?'（需改排）':''}</button>`).join('')+(days.length>1?allDaysButton(showAll):'');
   lastModel=exportModel(chosen,state,days);
   host.querySelector('[data-plan-day]').innerHTML=showAll?days.map((d,i)=>`<h3 class="approved-plan-all-heading">第 ${d.index+1} 天${d.date?' · '+d.date.slice(5):''}</h3>${renderApprovedPlanDay(city,d,d.assessment)}${dayRouteLink(lastModel.days[i],`在 Google 地圖開第 ${d.index+1} 天的路線`)}`).join(''):renderApprovedPlanDay(city,tab,tab.assessment)+dayRouteLink(lastModel.days[days.indexOf(tab)]);
   exporter?.refresh();
   const dates=conflicts.length?feasibleApprovedDates(city,chosen,state):[];
   const other=matches.filter(r=>r.id!==chosen.id&&assessApprovedCityRoute(city,r,state).every(d=>d.assessment.status==='within-reviewed-rules'));
   host.querySelector('[data-plan-alternatives]').innerHTML=conflicts.length?`<h3>重新選擇</h3>${dates.length?'<p>可符合目前日期與年齡規則的改日：</p>'+dates.map(date=>`<button type="button" data-plan-date="${date}">${date}</button>`).join(''):''}${other.map(r=>`<button type="button" data-plan-route="${esc(r.id)}">改用 ${esc(r.label)}</button>`).join('')}<p>請改選日期、調整活動，並向官方確認場次。</p>`:'';
  }catch{lastModel=null;exporter?.refresh();host.querySelector('[data-plan-error]').textContent='日期或年齡格式不正確，請重新選擇。';host.querySelector('[data-plan-day]').innerHTML='';host.querySelector('[data-plan-summary]').textContent='';}
 }
 form.addEventListener('submit',e=>e.preventDefault());form.addEventListener('change',()=>{activeDay=0;render();syncUrl();});
 host.addEventListener('click',async event=>{
  const target=event.target.closest('button');if(!target)return;
  if(target.hasAttribute('data-plan-all')){showAll=!showAll;render();host.querySelector('[data-plan-all]')?.focus({preventScroll:true});}
  if(target.dataset.planDayIndex!==undefined){activeDay=Number(target.dataset.planDayIndex);showAll=false;render();syncUrl();host.querySelector(`[data-plan-day-index="${activeDay}"]`)?.focus({preventScroll:true});}
  if(target.dataset.planDate){fields.namedItem('startDate').value=target.dataset.planDate;activeDay=0;render();syncUrl();}
  if(target.dataset.planRoute){fields.namedItem('routeId').value=target.dataset.planRoute;activeDay=0;render();syncUrl();}
  if(target.hasAttribute('data-plan-share')){
   const url=approvedPlanShareUrl(location.href,{...current(),day:activeDay}),status=host.querySelector('[data-plan-share-status]');
   try{await navigator.clipboard.writeText(url);if(city.planner.executionProfile?.kind==='malaysia-constraints/v1')status.innerHTML='已複製，開啟連結可保留這份選擇。'+renderPlanShareLink(url);else status.textContent='已複製，開啟連結可保留這份選擇。';}catch{status.innerHTML=city.planner.executionProfile?.kind==='malaysia-constraints/v1'?renderPlanShareLink(url):`<label>複製這個連結<input readonly value="${esc(url)}"></label>`;status.querySelector('input').select();}
  }
 });
 host.hidden=false;doc.querySelector('[data-plan-fallback]')?.setAttribute('hidden','');
  // Hiram 12/3：輸入完先看到時間軸，「帶走這份行程」放在時間軸與改排建議之後。
 exporter=mountPlanExport(host,host.querySelector('[data-plan-alternatives]'),{getModel:()=>lastModel,fileName:`${city.id}-trip`});
 render();
}
if(typeof document!=='undefined')bindApprovedCityPlanner();
