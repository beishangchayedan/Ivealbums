'use strict';
(function(root){
 // Each publication gets one vote, as does the editorial panel.
 function compute(grades,ranks,rows){
  const marks=grades.map(g=>ranks.indexOf(g)).filter(i=>i>=0);
  const site=marks.length?marks.reduce((s,i)=>s+(ranks.length-1-i)*10/(ranks.length-1),0)/marks.length:null;
  const sum=rows.reduce((s,r)=>s+r.score*10/r.max,0);
  const count=rows.length+Number(site!==null);
  return {site,press:rows.length?sum/rows.length:null,total:count?(sum+(site??0))/count:null};
 }
 const fmt=n=>n===null?'—':n.toFixed(2);
 const esc=s=>String(s).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
 function mount(id,entry,folio){
  const rows=root.IV_PRESS.albums[id]||[];
  const score=fmt(compute(entry.grades,folio.ranks,rows).total);
  const label=rows.length?'综合评分':'站内评分';
  return '<button type="button" class="ivComposite" data-personal="rate" data-id="'+esc(id)+'" aria-haspopup="dialog" aria-label="'+label+' '+score+'，给这张专辑打分">'+
   '<span class="ivFigure">'+score+'</span><span class="ivCLabel">'+label+'</span></button>'
 }
 function preview(id){
  const rows=root.IV_PRESS.albums[id];
  if(!rows?.length)return '';
  return '<details class="ivMedia"><summary>媒体评分<svg width="13" height="13" viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="m2 5 5 5 5-5" stroke="currentColor" stroke-width="1.5" /></svg></summary>'+
   '<div class="ivBylines">'+rows.map(r=>'<a target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer" href="'+esc(r.url)+'"><span>'+esc(root.IV_PRESS.sources[r.id])+' ↗</span><b>'+r.score+' / '+r.max+'</b></a>').join('')+'</div></details>'
 }
 const api=Object.freeze({compute,mount,preview});
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.IveSources=api;
})(globalThis);
