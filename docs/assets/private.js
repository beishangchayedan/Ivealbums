// Local-only collection. Never add private IDs to the public catalogue or its v2 backup.
(() => {
  'use strict';
  const slot = 'ivealbums:private:v1', format = 'Ivealbums-private';
  const wc = window.crypto;
  const fields = ['heard','archivedHeard','ratings','wish'];
  const own = (o,k) => Object.prototype.hasOwnProperty.call(o,k);
  // Cover strings are immutable. Do not copy every image through JSON on a shelf refresh.
  const copy = ({items,...rest}) => ({...JSON.parse(JSON.stringify(rest)),items:items.map(x=>({...x}))});
  const invalid = '私人唱片数据不完整或版本不兼容，原记录已保留。';
  const conflict = '其他页面已更新私人唱片，请重新解锁。';
  const cancelled = '私人唱片已锁定，请重新解锁。';
  const unavailable = '无法使用本机加密，请在 HTTPS 或本机预览中打开。';
  const noDB = '无法使用浏览器的本机存储。请检查隐私设置或更换浏览器，原记录已保留。';
  const full = '浏览器空间不足。请腾出空间或换一张较小的封面，原记录已保留。';
  const missing = '找不到本机的加密唱片库。请检查浏览器资料或恢复加密备份。';
  const maxFile = 64 * 1024 * 1024;
  let host, D, C, session = null, epoch = 0, queue = Promise.resolve();
  function check(value, message = invalid) {
    if (!value) throw Error(message);
  }
  function supported() {
    check(host && C && D && window.isSecureContext && wc?.subtle, unavailable);
  }
  function stored() {
    try { return window.localStorage.getItem(slot) }
    catch { throw Error('无法读取浏览器存储，请检查隐私设置。') }
  }
  // The v1 slot still holds legacy password archives, or a small v2 revision marker.
  // The marker never carries content or key material. Unknown versions fail closed.
  function marker(raw) {
    if (!raw || raw.length > 256) return null;
    try {
      const m = JSON.parse(raw);
      if (m?.format === format && m.v === 2 && typeof m.protected === 'boolean' &&
          typeof m.id === 'string' && /^v_[a-f0-9]{32}$/.test(m.id)) return m;
    } catch {}
    return null;
  }
  function isProtected() {
    const raw = stored();
    return raw !== null && marker(raw)?.protected !== false;
  }
  function lock() {
    const wasOpen = !!session;
    session = null;
    epoch++;
    if (wasOpen) host?.onLock?.();
  }
  function verify(token, raw) {
    check(token === epoch, cancelled);
    if (raw !== stored()) { lock(); throw Error(conflict) }
  }
  function locked() {
    if (session) {
      try { verify(epoch,session.raw) }
      catch { if (session) lock() }
    }
    return !session;
  }
  // A lock invalidates pending dialogs, writes and queued edits, including after pagehide.
  function run(task) {
    const token = epoch;
    const op = queue.then(() => {
      supported();
      check(token === epoch, cancelled);
      return task(token);
    });
    queue = op.then(() => {}, () => {});
    return op;
  }
  function idFor(prefix) {
    return prefix + Array.from(wc.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2,'0')).join('');
  }
  const known = id => typeof id === 'string' && !!id && host.get(id)?.id === id;
  function text(s, max, label, required = false) {
    check(typeof s === 'string' && s.length <= max && (!required || s.trim()), '请检查' + label + '，最多 ' + max + ' 个字符。');
    return s;
  }
  function checkCover(value, trusted) {
    if (value === undefined || value === '') return '';
    if (trusted?.has(value)) return value;
    const bad = '封面需为不超过 100 KB 的正方形 JPEG 图片，请重新选图。';
    const prefix = 'data:image/jpeg;base64,';
    check(typeof value === 'string' && value.startsWith(prefix) && value.length <= 136560, bad);
    const encoded = value.slice(prefix.length);
    check(encoded.length % 4 === 0 && /^[a-zA-Z0-9+/]+={0,2}$/.test(encoded), bad);
    let bytes;
    try { bytes=atob(encoded) } catch { throw Error(bad) }
    const word = i => bytes.charCodeAt(i)*256 + bytes.charCodeAt(i+1);
    check(bytes.length<=102400 && word(0)===0xffd8 && word(bytes.length-2)===0xffd9,bad);
    // Check frame dimensions again on import. Never allow a URL, SVG or oversized frame.
    for(let i=2;i+10<bytes.length;){
      check(bytes.charCodeAt(i++)===255,bad);
      while(bytes.charCodeAt(i)===255)i++;
      const code=bytes.charCodeAt(i++), len=word(i);
      check(len>=2 && i+len<=bytes.length-2 && code!==0xda,bad);
      if([0xc0,0xc1,0xc2].includes(code)){
        const h=word(i+3), w=word(i+5);
        check(len>=8 && w===h && h>0 && h<=480,bad);
        return value;
      }
      i+=len;
    }
    throw Error(bad);
  }
  function item(x,trusted) {
    check(x && typeof x.id === 'string' && /^p_[a-f0-9]{32}$/.test(x.id) && !known(x.id));
    check(x.year === null || Number.isInteger(x.year) && x.year > 0 && x.year <= 9999, '请填写有效的发行年份。');
    check(x.publicId === null || known(x.publicId), '找不到关联的站内唱片，原记录已保留。');
    check(Number.isSafeInteger(x.at) && x.at > 0 && x.at < 8640000000000000);
    return {id:x.id, artist:text(x.artist,200,'音乐人',true).trim(), album:text(x.album,200,'专辑名',true).trim(),
      year:x.year, edition:text(x.edition,100,'版本').trim(), publicId:x.publicId, note:text(x.note,8000,'听后记'), at:x.at,
      cover:checkCover(x.cover,trusted)};
  }
  function validate(data) {
    check(data?.v === 1 && Array.isArray(data.items) && Array.isArray(data.mixes) && data.collection?.v === 2);
    const trusted = session && new Set(session.data.items.map(x=>x.cover));
    const items = data.items.map(x=>item(x,trusted)), ids = new Set(items.map(x => x.id)), seen = new Set();
    check(ids.size === items.length);
    const mixes = data.mixes.map(m => {
      check(m && typeof m.id === 'string' && /^t_[a-f0-9]{32}$/.test(m.id) && !seen.has(m.id));
      seen.add(m.id);
      check(Array.isArray(m.ids) && m.ids.length > 0 && m.ids.length <= 500 && new Set(m.ids).size === m.ids.length,
        '每个专题可放 1 至 500 张不同唱片。');
      check(m.ids.every(id => ids.has(id) || known(id)), '专题中有无法识别的唱片，原记录已保留。');
      return {id:m.id,title:text(m.title,60,'专题名',true).trim(),ids:m.ids.slice()};
    });
    const collection = C.read(data.collection,ids);
    for (const f of ['likes','panels','weights']) check(!Object.keys(collection[f]).length);
    check(Object.keys(data.collection.wish).length === Object.keys(collection.wish).length);
    return {v:1,items,mixes,collection};
  }
  function empty() {
    return {v:1,items:[],mixes:[],collection:C.read({v:1,heard:{},wish:{}},new Set())};
  }
  function encode(bytes) {
    let s = '';
    for (let i=0; i<bytes.length; i+=8192) s += String.fromCharCode(...bytes.subarray(i,i+8192));
    return btoa(s);
  }
  const decode = s => Uint8Array.from(atob(s),c => c.charCodeAt(0));
  function pack(cipher) { return JSON.stringify({format,v:1,cipher}) }
  function unpack(raw) {
    check(typeof raw === 'string' && raw.length <= maxFile, '请选择不超过 64 MB 的私人唱片备份。');
    let obj;
    try { obj = JSON.parse(raw) } catch { throw Error(invalid) }
    check(obj?.format === format && obj.v === 1 && D.isCipher(obj.cipher), '请选择有效的私人唱片备份。');
    return obj.cipher;
  }
  // Password keys are held in memory only. Portable backups always use a separate password.
  async function sessionKey(pass, cipher) {
    const input = await wc.subtle.importKey('raw',new TextEncoder().encode(pass),'PBKDF2',false,['deriveKey']);
    return wc.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',iterations:cipher.iterations,salt:decode(cipher.salt)},
      input,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
  }
  async function passwordKey(pass) {
    const cipher = {iterations:600000,salt:encode(wc.getRandomValues(new Uint8Array(16)))};
    return {key:await sessionKey(pass,cipher),cipher};
  }
  // Only an opt-in password prevents another person using this browser from opening the shelf.
  // Device mode relies on IndexedDB's structured cloning of a non-extractable Web Crypto key.
  function dbError(err) {
    return Error(err?.name==='QuotaExceededError' ? full : noDB);
  }
  function openDB() {
    return new Promise((resolve,reject)=>{
      let req, stopped=false;
      const fail=()=>{stopped=true;reject(Error(noDB))};
      try { req=window.indexedDB.open('Ivealbums-local-collection',1) }
      catch { return fail() }
      req.onupgradeneeded=()=>req.result.createObjectStore('revisions');
      req.onerror=req.onblocked=fail;
      req.onsuccess=()=>{
        const db=req.result;
        if (stopped) return db.close();
        db.onversionchange=()=>db.close();
        resolve(db);
      };
    });
  }
  function request(db,mode,op,ready) {
    return new Promise((resolve,reject)=>{
      let tx, result, problem;
      try {
        tx=db.transaction('revisions',mode);
        const s=tx.objectStore('revisions'), req=op(s);
        req.onsuccess=()=>{
          result=req.result;
          if(ready)try { ready(result,s) }
          catch (err) { problem=err;tx.abort() }
        };
        tx.oncomplete=()=>resolve(result);
        tx.onabort=()=>reject(problem||dbError(tx.error));
      } catch(err) {reject(dbError(err))}
    });
  }
  function aad(raw) {return new TextEncoder().encode(raw)}
  async function readRevision(m,raw,pass) {
    const db=await openDB();
    let row;
    try { row=await request(db,'readonly',s=>s.get(m.id)) }
    finally { db.close() }
    check(row,missing);
    const {cipher,iv,ct}=row;
    check(m.protected ? cipher?.iterations===600000 && cipher?.salt?.length===24 && !row.key :
        !cipher && row.key?.extractable===false && row.key?.algorithm?.name==='AES-GCM',invalid);
    const key=m.protected ? await sessionKey(pass,cipher) : row.key;
    let data;
    try {
      const bytes=await wc.subtle.decrypt({name:'AES-GCM',iv,additionalData:aad(raw)},key,ct);
      data=JSON.parse(new TextDecoder().decode(bytes));
    } catch {throw Error(m.protected?'口令不对或数据已损坏，未改动原记录。':invalid)}
    return {key,cipher,data:validate(data)};
  }
  async function commit(token,expected,data,key,cipher) {
    verify(token,expected);
    // The old revision remains authoritative until this write has committed to disk.
    const next={format,v:2,id:idFor('v_'),protected:!!cipher};
    const raw=JSON.stringify(next), previous=marker(expected);
    const iv=wc.getRandomValues(new Uint8Array(12));
    const bytes=new TextEncoder().encode(JSON.stringify(data));
    check(bytes.length<(maxFile-2048)*0.75,'私人唱片已超过备份容量，原记录已保留。');
    const ct=await wc.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad(raw)},key,bytes);
    const db=await openDB();
    try {
      verify(token,expected);
      await request(db,'readwrite',s=>s.add(cipher ? {iv,ct,cipher} : {iv,ct,key},next.id));
      try {
        // This second transaction serializes the compare-and-swap across tabs even without Web Locks.
        await request(db,'readwrite',s=>s.count(previous?.id || next.id),(count,s)=>{
          verify(token,expected);
          // A stale renderer might not have received its storage event yet.
          if (count!==1) { lock(); throw Error(previous ? conflict : missing) }
          try {window.localStorage.setItem(slot,raw)}
          catch(err) {throw dbError(err)}
          if (previous) s.delete(previous.id);
        });
      } catch(err) {
        if(stored()!==raw) {
          await request(db,'readwrite',s=>s.delete(next.id)).catch(()=>{});
          throw err;
        }
        // A cleanup failure cannot invalidate the new, already durable ciphertext.
        if(previous) await request(db,'readwrite',s=>s.delete(previous.id));
      }
      verify(token,raw);
      session={raw,data,key,cipher};
    } finally {db.close()}
  }
  async function openData(cipher, pass) {
    let data;
    try { data = await D.unseal(cipher,pass) }
    catch { throw Error('口令不对或数据已损坏，未改动原记录。') }
    return validate(data);
  }
  async function local(token, raw, initial, importing=false) {
    verify(token,raw);
    if (session) { verify(token,session.raw); return session }
    const create=raw===null, m=marker(raw);
    const legacy=!create && !m ? unpack(raw) : null;
    let pass=null;
    if(create ? importing : legacy || m.protected) {
      pass=await D.ask({
        create,title:create?'设置私人唱片口令':'解锁私人唱片',
        description:create?'为导入的唱片设置本机口令，刷新后会重新锁定。':'刷新页面后会重新锁定。'
      });
      if(pass===null)return null;
      verify(token,raw);
    }
    if(create) {
      const keys=importing ? await passwordKey(pass) : {
        key:await wc.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']),cipher:null
      };
      await commit(token,raw,initial,keys.key,keys.cipher);
    } else {
      const result=legacy ? {
        data:await openData(legacy,pass),key:await sessionKey(pass,legacy),
        cipher:{iterations:legacy.iterations,salt:legacy.salt}
      } : await readRevision(m,raw,pass);
      verify(token,raw);
      session={raw,...result};
    }
    return session;
  }
  function resume() {
    return run(async token=>{
      const raw=stored();
      if(marker(raw)?.protected!==false) return false;
      return !!await local(token,raw);
    });
  }
  function protect() {
    return run(async token=>{
      const active=session;
      check(active,cancelled);
      verify(token,active.raw);
      if(active.cipher)return true;
      const pass=await D.ask({create:true,title:'设置私人唱片口令',
        description:'以后刷新页面需要输入口令。请妥善保管，忘记后无法找回。'});
      if(pass===null)return false;
      verify(token,active.raw);
      const {key,cipher}=await passwordKey(pass);
      await commit(token,active.raw,active.data,key,cipher);
      return true;
    });
  }
  function edit(fn) {
    return run(async token => {
      const active = session;
      check(active,cancelled);
      verify(token,active.raw);
      const draft = copy(active.data);
      const result = fn(draft);
      const data = validate(draft);
      await commit(token,active.raw,data,active.key,active.cipher);
      return result;
    });
  }
  function entry(data,id) {
    const x = data.items.find(x => x.id === id);
    check(x,'未找到这张私人唱片。');
    return x;
  }
  function save(patch) {
    return edit(data => {
      const x = patch.id ? entry(data,patch.id) : {id:idFor('p_'),edition:'',year:null,publicId:null,note:'',at:Date.now()};
      for (const f of ['artist','album','edition','note','cover']) if (own(patch,f)) x[f] = patch[f];
      if (own(patch,'year')) x.year = patch.year == null || patch.year === '' ? null :
        typeof patch.year === 'string' && /^\d{1,4}$/.test(patch.year) ? Number(patch.year) : patch.year;
      if (!patch.id) data.items.push(x);
      return x.id;
    });
  }
  function change(id,fn) {
    return edit(data => {
      const x = entry(data,id);
      fn(data.collection,x);
      return true;
    });
  }
  function wish(id) {
    return change(id,s => {
      check(!s.heard[id],'请先取消已听。');
      if (s.wish[id]) delete s.wish[id]; else s.wish[id] = Date.now();
    });
  }
  function heard(id) {
    return change(id,s => {
      if (s.heard[id]) { s.archivedHeard[id] = s.heard[id]; delete s.heard[id] }
      else if (s.archivedHeard[id]) {
        s.heard[id] = s.archivedHeard[id]; delete s.archivedHeard[id]; delete s.wish[id];
      } else C.finish(s,id,Date.now());
    });
  }
  function replay(id) {
    return change(id,s => {
      check(s.heard[id],'请先标为已听。');
      C.finish(s,id,Date.now());
    });
  }
  function rate(id,score,parts) {
    return change(id,s => C.rate(s,id,score,Date.now(),parts));
  }
  function remove(id) {
    return edit(data => {
      entry(data,id);
      data.items = data.items.filter(x => x.id !== id);
      for (const f of fields) delete data.collection[f][id];
      for (const m of data.mixes) m.ids = m.ids.filter(k => k !== id);
      data.mixes = data.mixes.filter(m => m.ids.length);
      return true;
    });
  }
  function mix({id,title,ids}) {
    return edit(data => {
      const m = id ? data.mixes.find(x => x.id === id) : {id:idFor('t_')};
      check(m,'未找到这个私人专题。');
      m.title = title; m.ids = ids;
      if (!id) data.mixes.push(m);
      return m.id;
    });
  }
  function removeMix(id) {
    return edit(data => {
      const index = data.mixes.findIndex(x => x.id === id);
      check(index >= 0,'未找到这个私人专题。');
      data.mixes.splice(index,1);
      return true;
    });
  }
  function backup() {
    return run(async token => {
      const active = await local(token,stored(),empty());
      if (!active) return null;
      const pass = await D.ask({title:'设置私人唱片备份口令',create:true,description:'导入这份备份时需要此口令，请妥善保管。'});
      if (pass === null) return null;
      verify(token,active.raw);
      const cipher = await D.seal(active.data,pass);
      verify(token,active.raw);
      return pack(cipher);
    });
  }
  // An ID collision with independent edits preserves both complete timelines. Reusing
  // an existing identical copy keeps repeated imports and mixed playlists idempotent.
  function combine(draft, incoming) {
    const stats = {added:0,conflicts:0,mixes:0};
    const remap = new Map();
    function insert(list,row,prefix,signature,field) {
      const existing = list.find(x => x.id === row.id);
      if (existing) {
        const key = signature(row,incoming);
        if (signature(existing,draft) === key) return row.id;
        const match = list.find(x => signature(x,draft) === key);
        if (match) return match.id;
        row = {...row,id:idFor(prefix)};
        stats.conflicts++;
      }
      list.push(row);
      stats[field]++;
      return row.id;
    }
    const mark = ({id,...meta},s) => JSON.stringify([meta,...fields.map(f => s.collection[f][id])]);
    const topic = m => JSON.stringify([m.title,m.ids]);
    for (const x of incoming.items) {
      const id = insert(draft.items,x,'p_',mark,'added');
      remap.set(x.id,id);
      for (const f of fields) {
        const row = incoming.collection[f][x.id];
        if (row !== undefined) draft.collection[f][id] = row;
      }
    }
    for (const m of incoming.mixes) {
      const row = {...m,ids:m.ids.map(id => remap.get(id) || id)};
      insert(draft.mixes,row,'t_',topic,'mixes');
    }
    return stats;
  }
  function restore(raw) {
    return run(async token => {
      const cipher = unpack(raw), before = stored();
      const pass = await D.ask({title:'输入私人唱片备份口令',description:'同一编号若有不同记录，会保留两份。'});
      if (pass === null) return null;
      const incoming = await openData(cipher,pass);
      const active = await local(token,before,incoming,true);
      if (!active) return null;
      if (before === null) return {added:incoming.items.length,conflicts:0,mixes:incoming.mixes.length};
      const draft = copy(active.data);
      const result = combine(draft,incoming);
      if (result.added || result.mixes) {
        const data = validate(draft);
        await commit(token,active.raw,data,active.key,active.cipher);
      } else verify(token,active.raw);
      return result;
    });
  }
  window.addEventListener('pagehide',lock);
  window.addEventListener('storage',event => {
    if (event.key === slot || event.key === null) locked();
  });
  window.IvePrivate = Object.freeze({
    // The page loads its scripts in parallel, then initializes the UI.
    init(options) { if (host) lock(); host = options; D = window.IveDiary; C = window.IveCollection },
    exists:() => stored() !== null, protected:isProtected, protect, resume, locked, lock, snapshot:() => locked() ? null : copy(session.data),
    unlock:() => run(async token => !!await local(token,stored(),empty())),
    save, wish, heard, replay, rate, remove, mix, removeMix, backup, restore,
    note:(id,note) => change(id,(_,x) => {x.note = note}),
    link:(id,publicId) => change(id,(_,x) => {x.publicId = publicId})
  });
})();
