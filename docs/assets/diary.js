// Private notes and backup envelopes. The host persists ciphertext only.
(() => {
  'use strict';
  const iterations = 600000;
  let host, session = null, revision = 0, editor = null, promptBox = null, opening = false;
  const current = () => host.read() || null;
  const secure = () => window.isSecureContext && !!window.crypto?.subtle;
  const unavailable = '此页面无法使用本机加密。请在 HTTPS 或本机预览中打开。';
  function requireCrypto() {
    if (!secure()) throw Error(unavailable);
  }
  function encode(bytes) {
    let raw = '';
    for (let i = 0; i < bytes.length; i += 8192) raw += String.fromCharCode(...bytes.subarray(i, i + 8192));
    return btoa(raw);
  }
  function decode(str) {
    const raw = atob(str), bytes = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
    return bytes;
  }
  function isCipher(obj) {
    if (!obj || typeof obj !== 'object' || Array.isArray(obj) || Object.keys(obj).length !== 7 ||
      obj.v !== 1 || obj.alg !== 'AES-GCM' || obj.kdf !== 'PBKDF2-SHA256' || obj.iterations !== iterations ||
      typeof obj.salt !== 'string' || obj.salt.length !== 24 || typeof obj.iv !== 'string' || obj.iv.length !== 16 ||
      typeof obj.ct !== 'string' || obj.ct.length < 24 || obj.ct.length % 4 !== 0) return false;
    try {
      return decode(obj.salt).length === 16 && decode(obj.iv).length === 12 &&
        !/[^A-Za-z0-9+/]/.test(obj.ct.slice(0,-2)) && /^(?:[A-Za-z0-9+/][A-Za-z0-9+/=]|==)$/.test(obj.ct.slice(-2));
    } catch { return false }
  }
  const same = (a,b) => a === b || (!!a && !!b && a.salt === b.salt && a.iv === b.iv && a.ct === b.ct &&
    a.v === b.v && a.alg === b.alg && a.kdf === b.kdf && a.iterations === b.iterations);
  async function derive(password, salt) {
    requireCrypto();
    if (typeof password !== 'string' || !password.trim()) throw Error('请填写口令。');
    const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
    const key = await crypto.subtle.deriveKey({
      name:'PBKDF2', hash:'SHA-256', salt, iterations
    }, material, {name:'AES-GCM',length:256}, false, ['encrypt','decrypt']);
    return {key, salt:encode(salt)};
  }
  async function fresh(password) {
    requireCrypto();
    return derive(password,crypto.getRandomValues(new Uint8Array(16)));
  }
  async function encrypt(data, keys) {
    requireCrypto();
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const bytes = new TextEncoder().encode(JSON.stringify(data));
    const ct = await crypto.subtle.encrypt({name:'AES-GCM',iv}, keys.key, bytes);
    return {v:1,alg:'AES-GCM',kdf:'PBKDF2-SHA256',iterations,salt:keys.salt,iv:encode(iv),ct:encode(new Uint8Array(ct))};
  }
  async function decrypt(cipher,keys) {
    requireCrypto();
    const bytes = await crypto.subtle.decrypt({name:'AES-GCM',iv:decode(cipher.iv)}, keys.key, decode(cipher.ct));
    return JSON.parse(new TextDecoder().decode(bytes));
  }
  async function seal(data,password) { return encrypt(data,await fresh(password)) }
  async function unseal(cipher,password) {
    if (!isCipher(cipher)) throw Error('备份格式有误。');
    return decrypt(cipher, await derive(password,decode(cipher.salt)));
  }

  // Native dialogs keep keyboard focus and cancel handling separate from the page.
  function sheet(label) {
    const box = document.createElement('dialog');
    box.className = 'ivDiary';
    box.setAttribute('aria-label',label);
    box.addEventListener('click',ev=>ev.stopPropagation());
    box.addEventListener('keydown',ev=>ev.stopPropagation());
    document.body.append(box);
    return box;
  }
  function remove(box) {
    if (!box) return;
    box.querySelectorAll('textarea,input').forEach(el=>el.value='');
    box.close();
    box.textContent='';
    box.remove();
  }
  function ask({title='输入口令',description='',create=false,error=''}={}) {
    if (!secure()) { host?.notify(unavailable); return Promise.resolve(null) }
    if (promptBox) return Promise.resolve(null);
    return new Promise(resolve=>{
      const box = sheet(title);
      const parent = editor?.box;
      if (parent) parent.hidden = true;
      const close = value => {
        if (promptBox?.box !== box) return;
        promptBox = null;
        remove(box);
        if (parent?.isConnected) {parent.hidden = false; parent.querySelector('textarea')?.focus()}
        resolve(value);
      };
      promptBox = {box, cancel:()=>close(null)};
      box.classList.add('ivPass');
      box.innerHTML = '<h2></h2><p class="diaryHelp"></p>' +
        '<form method="dialog" autocomplete="off" novalidate>' +
        '<label>口令<input type="password" autocomplete="off" spellcheck="false" autofocus></label>' +
        (create?'<label>确认口令<input type="password" autocomplete="off" spellcheck="false"></label>' +
          '<p class="diaryHint">至少 6 个字符，忘记后无法找回。</p>':'') +
        '<p role="alert"></p><div class="diaryActions"><button type="button">取消</button>' +
        '<button class="diaryPrimary" type="submit">确定</button></div></form>';
      box.querySelector('h2').textContent = title;
      box.querySelector('.diaryHelp').textContent = description;
      box.querySelector('[role=alert]').textContent=error;
      const form = box.querySelector('form'), fields = [...form.querySelectorAll('input')];
      const fail = (message,input) => {
        box.querySelector('[role=alert]').textContent = message;
        input.focus();input.select();
      };
      form.onsubmit = ev=>{
        ev.preventDefault();
        const value = fields[0].value;
        if (!value.trim()) return fail('请填写口令。', fields[0]);
        if (create && Array.from(value.trim()).length < 6) return fail('请使用至少 6 个字符。', fields[0]);
        if (create && value !== fields[1].value) return fail('两次口令不同，请重新确认。', fields[1]);
        close(value);
      };
      form.querySelector('button[type=button]').onclick = ()=>close(null);
      box.oncancel = ev=>{ev.preventDefault();close(null)};
      box.showModal();
      if (description) box.setAttribute('aria-description',description);
    });
  }

  // Hold non-extractable keys only in this page. Never keep a password in the session.
  function lock() {
    revision++;
    session = null;
    promptBox?.cancel();
    editor?.close();
    host?.refresh();
  }
  function changed() {
    if ((session && !same(session.cipher,current())) || (editor && !same(editor.expected,current()))) lock();
  }
  function locked() {return !session || !same(session.cipher,current())}
  function list() {
    if (locked()) return [];
    return [...session.notes.values()].map(x=>({...x})).sort((a,b)=>b.at-a.at);
  }
  function notesOf(data) {
    if (data?.v !== 1 || !Array.isArray(data.notes)) throw Error('听后记格式有误。');
    const result = new Map();
    for (const x of data.notes) {
      if (!x || typeof x.id!=='string' || !host.get(x.id) || result.has(x.id) ||
        typeof x.text!=='string' || !x.text.trim() || !Number.isSafeInteger(x.at) || x.at<1 || x.at>8640000000000000)
        throw Error('听后记内容有误。');
      result.set(x.id,{id:x.id,text:x.text,at:x.at});
    }
    return result;
  }
  const payload = entries=>({v:1,notes:[...entries.values()]});
  async function requestNotes(cipher,importing=false) {
    if (!isCipher(cipher)) throw Error('听后记格式有误。');
    const seq = revision;
    let error = '';
    while (revision===seq && secure()) {
      const pass = await ask({
        title:importing?'解锁备份里的听后记':'解锁私人听后记',
        error, description:importing?'请输入为备份里的听后记设置的口令。同一张专辑的手记以本机为准。':'解锁后可以阅读和编辑这台设备上的手记。刷新页面会重新锁定。'
      });
      if (pass===null || seq!==revision) return null;
      const keys = await derive(pass,decode(cipher.salt));
      let data;
      try { data = await decrypt(cipher,keys) }
      catch {error='口令不对，或手记数据已损坏。请重新输入，也可以取消。';continue}
      if (seq!==revision) return null;
      return {keys,cipher,notes:notesOf(data)};
    }
    return null;
  }
  async function unlock() {
    if (!secure()) {host.notify(unavailable);return false}
    changed();
    if (!locked()) return true;
    const cipher = current();
    if (!cipher) return false;
    try {
      const loaded = await requestNotes(cipher);
      if (!loaded) return false;
      if (!same(cipher,current())) {host.notify('手记已更新，请重新打开。');return false}
      session = loaded;
      host.refresh();
      return true;
    } catch {
      host.notify('无法读取听后记，原记录已保留。');
      return false;
    }
  }
  async function merge(incoming) {
    if (!isCipher(incoming)) throw Error('听后记格式有误。');
    const before = current();
    if (!before || same(before,incoming)) return incoming;
    if (!await unlock()) return null;
    const local = session;
    if (!local || !same(before,local.cipher)) return null;
    const imported = incoming.salt===local.keys.salt ? {notes:notesOf(await decrypt(incoming,local.keys))} :
      await requestNotes(incoming,true);
    if (!imported || local!==session || !same(before,current())) return null;
    const merged = new Map(local.notes);
    for (const [id,entry] of imported.notes) if (!merged.has(id)) merged.set(id,entry);
    if (merged.size===local.notes.size) return before;
    const cipher = await encrypt(payload(merged),local.keys);
    return local===session && same(before,current()) ? cipher : null;
  }

  async function open(id) {
    const album = host.get(id);
    if (!album || opening || editor || promptBox) return;
    if (!secure()) {host.notify(unavailable);return}
    opening = true;
    try {
      changed();
      if (current() && !await unlock()) return;
      if (current() && locked()) return;
      showEntry(album);
    } finally {opening=false}
  }
  function showEntry(album) {
    const {id} = album, expected = current(), item = session?.notes.get(id);
    const box = sheet('私人听后记');
    box.innerHTML = '<div class="diaryTop"><h2>私人听后记</h2>' +
      '<button type="button" data-lock>锁定</button><button type="button" data-close aria-label="关闭">×</button></div>' +
      '<h3></h3><p class="diaryWho"></p><div class="diaryBody"></div>' +
      '<p role="alert"></p><div class="diaryActions"></div>';
    const $ = s=>box.querySelector(s);
    const close = ()=>{
      if (editor?.box!==box) return;
      editor=null;
      remove(box);
    };
    editor = {box,expected,close};
    $('h3').textContent = album.n;
    $('.diaryWho').textContent = album.a;
    $('[data-lock]').hidden = !expected;
    const body = $('.diaryBody'), actions = $('.diaryActions'), alert = $('[role=alert]');
    let busy = false, input = null, cancelPrompt = null;
    function action(label,handler,kind='') {
      const b = document.createElement('button');
      b.type='button';b.textContent=label;b.onclick=handler;b.className=kind;
      actions.append(b);return b;
    }
    function resetButtons() {
      actions.textContent='';alert.textContent='';cancelPrompt=null;
    }
    function writing() {
      resetButtons();
      const help = document.createElement('small');
      help.textContent = expected?'仅存本机 · 已加密':'首次保存需设置口令';
      actions.append(help);
      action('取消',()=>leave(item?reading:close));
      action('保存',()=>store(false),'diaryPrimary');
    }
    function edit() {
      input = document.createElement('textarea');
      input.setAttribute('aria-label','听后记正文');
      input.spellcheck=false;input.autocomplete='off';
      input.placeholder='听完这张唱片，想记住哪一刻？';
      input.value = item?.text || '';
      body.textContent='';body.appendChild(input);writing();input.focus();
    }
    function reading() {
      input = null;
      resetButtons();
      const text = document.createElement('p');
      text.textContent = item.text;
      body.textContent='';body.appendChild(text);
      if (text.scrollHeight>text.clientHeight) text.tabIndex=0;
      const time = document.createElement('small');
      time.textContent = new Date(item.at).toLocaleDateString('zh-CN');
      actions.append(time);
      action('删除',()=>confirmAction('删除这篇听后记？删除后无法恢复。','确认删除',()=>store(true),'取消',reading));
      action('编辑',edit,'diaryPrimary').focus();
    }
    function confirmAction(message,yes,accept,no,cancel) {
      resetButtons();alert.textContent=message;
      cancelPrompt=cancel;
      action(no,cancel).focus();
      action(yes,accept,'diaryPrimary');
    }
    function leave(next) {
      if (busy) return;
      if (input && input.value!==(item?.text||'')) {
        confirmAction('还有未保存的内容。','放弃修改',next,'接着写',()=>{writing();input.focus()});
      } else next();
    }
    async function store(deleting) {
      if (busy) return;
      const text = input?.value || '';
      if (!deleting && !text.trim()) {alert.textContent='请先写下几句话。';input.focus();return}
      busy=true;
      if (input) input.readOnly=true;
      box.setAttribute('aria-busy','true');
      const active = ()=>editor?.box===box;
      try {
        let keys = session?.keys;
        if (!keys) {
          const pass = await ask({title:'设置听后记口令',description:'听后记会加密保存在这个浏览器中。请记好口令，换设备前先导出备份。',create:true});
          if (pass===null || !active()) return;
          keys=await fresh(pass);
        }
        const next = new Map(session?.notes);
        if (deleting) next.delete(id);
        else next.set(id,{id,text,at:Date.now()});
        const cipher = await encrypt(payload(next),keys);
        if (!active()) return;
        if (!same(expected,current()) || !host.save(cipher,expected)) {
          alert.textContent='保存失败。请检查浏览器存储空间，或确认其他页面是否更新了手记。';
          return;
        }
        session={keys,cipher,notes:next};
        close();
        host.refresh();
        host.notify(deleting?'听后记已删除':'听后记已保存');
      } catch {
        if (active()) alert.textContent='未能保存听后记，原记录已保留。请重试。';
      } finally {
        busy=false;
        if (input) input.readOnly=false;
        box.removeAttribute('aria-busy');
      }
    }
    box.onkeydown = ev=>{
      if (input&&(ev.ctrlKey||ev.metaKey)&&ev.key==='Enter'&&!ev.isComposing&&!cancelPrompt) {
        ev.preventDefault();void store(false);
      }
    };
    box.oncancel = ev=>{ev.preventDefault();if(!busy) cancelPrompt ? cancelPrompt() : leave(close)};
    $('[data-lock]').onclick = ()=>leave(lock);
    $('[data-close]').onclick = ()=>leave(close);
    box.showModal();
    if (item) reading(); else edit();
  }
  window.addEventListener('pagehide',()=>{if (session||promptBox||editor)lock()});
  window.IveDiary = Object.freeze({
    init(options){host=options},open,list,lock,locked,unlock,changed,ask,seal,unseal,isCipher,merge
  });
})();
