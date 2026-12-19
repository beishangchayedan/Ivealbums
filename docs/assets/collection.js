'use strict';
// Complete listens, personal ratings and favourite tracks are independent actions.
// Dates are epoch milliseconds. An unknown date on a legacy replay stays unknown.
(function (root) {
 const object = o => !!o && typeof o==='object' && !Array.isArray(o);
 const time = t => Number.isSafeInteger(t) && t>0 && t<8640000000000000;
 const valid = s => typeof s==='number' && s>=0 && s<=10 && Number.isInteger(s*10);
 function check(ok){ if(!ok) throw new TypeError('唱片记录格式错误') }
 // Each rating and each play owns its own snapshot. Null means ungraded, not zero.
 function withParts(row,parts){
  if(parts==null)return row;
  check(Array.isArray(parts) && (parts.length===0 || parts.length===6));
  for(const v of parts)check(v===null || valid(v));
  if(parts.some(v=>v!==null)){
   check(valid(row.score));
   row.parts=parts.slice();
  }
  return row;
 }
 const last = h => h.events[h.events.length-1]?.at || h.date;
 const track = (x,s) => x.id+':'+s.disc+':'+s.no;
 function finish(state,id,now) {
  check(time(now));
  const existing = state.heard[id];
  const h = existing || {date:now,plays:0,events:[]};
  const prior=existing ? null : state.ratings[id];
  h.events.push(withParts({at:now,play:++h.plays,score:prior?.score??null},prior?.parts));
  state.heard[id]=h;
  delete state.wish[id];
 }
 function rate(state,id,score,at,parts) {
  check((score===null || valid(score)) && time(at));
  if(score===null) delete state.ratings[id];
  else state.ratings[id]=withParts({score,at},parts);
  const h=state.heard[id];
  if(!h)return;
  const prev=h.events[h.events.length-1], missing=prev.play<h.plays;
  const event=withParts({at:missing?null:prev.at,play:h.plays,score},state.ratings[id]?.parts);
  if(missing)h.events.push(event);
  else h.events[h.events.length-1]=event;
 }
 function read(v,db,songs) {
  check(object(v) && [1,2].includes(v.v) && object(v.heard) && object(v.wish));
  const out={v:2,heard:{},archivedHeard:{},wish:{},ratings:{},likes:{},panels:{},weights:{}};
  const archive=v.v===2&&v.archivedHeard!==undefined?v.archivedHeard:{};
  check(object(archive));
  for(const [id,h] of [...Object.entries(v.heard),...Object.entries(archive)]){
   check(db.has(id) && object(h) && time(h.date) && Number.isSafeInteger(h.plays) && h.plays>0 && h.plays<1e7);
   const {date,plays}=h;
   const rows=v.v===1 ? [{at:date,play:1,score:null}] : h.events;
   check(Array.isArray(rows) && rows.length && rows[0].play===1 && rows[0].at===date);
   let n=0;
   const events=rows.map(({at,play,score,parts})=>{
    check(Number.isSafeInteger(play) && play>n && play<=plays && (time(at)||at===null) && (score===null||valid(score)));
    n=play;return withParts({at,play,score},parts);
   });
   check(!(Object.prototype.hasOwnProperty.call(archive,id)&&Object.prototype.hasOwnProperty.call(v.heard,id)));
   (Object.prototype.hasOwnProperty.call(archive,id)?out.archivedHeard:out.heard)[id]={date,plays,events};
  }
  for(const [id,t] of Object.entries(v.wish)){
   check(db.has(id) && time(t));
   if(!out.heard[id])out.wish[id]=t;
  }
  if(v.v===2) {
   check(object(v.ratings) && object(v.likes));
   for(const field of ['panels','weights'])check(v[field]===undefined||object(v[field]));
   for(const [id,p] of Object.entries(v.panels||{})){
    check(db.has(id)&&object(p)&&time(p.at)&&Array.isArray(p.grades)&&p.grades.length===16);
    check(p.grades.every(g=>typeof g==='string'&&/^(?:[SABCDEF][+-]?|[.?])$/.test(g)));
    out.panels[id]={grades:p.grades.slice(),at:p.at};
   }
   for(const [id,p] of Object.entries(v.weights||{})){
    check(db.has(id)&&object(p)&&time(p.at)&&object(p.levels)&&Object.keys(p.levels).length<=56);
    const levels={};
    for(const [k,w] of Object.entries(p.levels)){
     check(/^[a-z][a-z0-9]{0,15}$/.test(k)&&Number.isInteger(w)&&w>=0&&w<=100);
     levels[k]=w;
    }
    out.weights[id]={levels,at:p.at};
   }
   for(const [id,r] of Object.entries(v.ratings)){
    check(db.has(id) && object(r) && time(r.at) && valid(r.score));
    out.ratings[id]=withParts({score:r.score,at:r.at},r.parts);
   }
   for(const [key,t] of Object.entries(v.likes)){
    const [id,d,n,...rest]=key.split(':');
    check(!rest.length && db.has(id) && /^\d+$/.test(d) && /^\d+$/.test(n) && time(t) && (!songs||songs.has(key)));
    out.likes[key]=t;
   }
  }
  return out;
 }
 function merge(local,incoming){
  // rate replaces rows and finish appends to the array. Keep source timelines untouched.
  const timeline=h=>({...h,events:h.events.slice()});
  const out={...local,heard:{},archivedHeard:{},wish:{...local.wish},ratings:{...local.ratings},likes:{...local.likes},
   panels:{...local.panels},weights:{...local.weights}};
  for(const field of ['heard','archivedHeard']){
   for(const [id,h] of Object.entries(local[field]||{}))out[field][id]=timeline(h);
  }
  for(const field of ['panels','weights']){
   for(const [id,record] of Object.entries(incoming[field]||{}))if(!out[field][id])out[field][id]=record;
  }
  // A backup may add plays but should not unset the local shelf choice.
  for(const [id,h] of Object.entries({...incoming.archivedHeard,...incoming.heard})){
   const store=out.archivedHeard[id]||(!out.heard[id]&&incoming.archivedHeard?.[id])?out.archivedHeard:out.heard;
   const before=store[id];
   if(!before)store[id]=timeline(h);
   else {
    // A v1 copy can have the same play count as a richer timeline. Match
    // ordinals only within that timeline, preserving local marks (even 0).
    const rows=new Map(before.events.map(e=>[e.play,e]));
    for(const e of h.events){
     if(e.play<=before.plays && h.date!==before.date)continue;
     const here=rows.get(e.play);
     if(!here)rows.set(e.play,e);
     else if(!here.at||!e.at||here.at===e.at){
      const score=here.score??e.score;
      const parts=here.parts??(score===e.score?e.parts:undefined);
      rows.set(e.play,withParts({at:here.at??e.at,play:e.play,score},parts));
     }
    }
    store[id]={...before,plays:Math.max(h.plays,before.plays),events:Array.from(rows.values()).sort((a,b)=>a.play-b.play)};
   }
   if(store===out.heard)delete out.wish[id];
  }
  for(const [id,t] of Object.entries(incoming.wish))if(!out.heard[id]&&!out.wish[id])out.wish[id]=t;
  for(const [id,r] of Object.entries(incoming.ratings)){
   const here=out.ratings[id];
   // A backup made by a previous client may omit six marks for the very same rating.
   if(!here || (!here.parts && r.parts && here.score===r.score && here.at===r.at))
    out.ratings[id]=withParts({score:r.score,at:r.at},r.parts);
  }
  for(const [id,t] of Object.entries(incoming.likes))if(!out.likes[id])out.likes[id]=t;
  return out;
 }
 const api=Object.freeze({read,merge,finish,rate,last,track,valid});
 if(typeof module==='object' && module.exports)module.exports=api;
 else root.IveCollection=api;
})(typeof window==='object'?window:globalThis);
