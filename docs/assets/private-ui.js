// The public shelf and these private records intentionally have different storage.
(function () {
  'use strict';
  let env, P, publicById, box, priorFocus, active = false, editing = false;
  let mode = '', busy = false, back = null, generation = 0, command, submit, input;
  const $ = id => document.getElementById(id);
  const e = s => String(s == null ? '' : s).replace(/[&<>"']/g, c =>
    ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
  const text = (x, y) => [x,y].filter(Boolean).join(' · ');
  const bar = (...parts) => '<div class="pvBar">'+parts.filter(Boolean).join('')+'</div>';
  const foot = (...parts) => '<div class="pvFoot">'+parts.join('')+'</div>';
  const B = (action, label, val='', cls='', attr='') =>
    '<button type="button" class="pvBtn '+cls+'" data-pv="'+action+'" data-val="'+e(val)+'" '+attr+'>'+e(label)+'</button>';
  const primary = label => '<button class="pvBtn pvMain" type="submit">'+e(label)+'</button>';
  const small = s => '<p class="pvHint">'+e(s)+'</p>';
  const date = ts => ts ? new Date(ts).toLocaleDateString('zh-CN',{year:'numeric',month:'long',day:'numeric'}) : '';
  const field = (name,label,value='',max=200,attr='') => '<label class="pvField"><span>'+e(label)+'</span><input name="'+name+'" maxlength="'+max+'" value="'+e(value)+'" '+attr+'></label>';
  const area = (name,label,value,max) => '<label class="pvField"><span>'+e(label)+'</span><textarea rows="4" name="'+name+'" maxlength="'+max+'">'+e(value)+'</textarea></label>';
  const form = s => '<form method="dialog" autocomplete="off" class="pvForm">'+s+'</form>';
  const glyph = '<svg class="pvVinyl" viewBox="0 0 44 44" width="44" height="44" aria-hidden="true"><circle cx="22" cy="22" r="21" fill="#282521"/><g stroke="#9f9686" fill="none" stroke-width=".5" opacity=".75"><circle cx="22" cy="22" r="18"/><circle cx="22" cy="22" r="15"/><circle cx="22" cy="22" r="12"/></g><circle cx="22" cy="22" r="8" fill="#bc995e"/><circle cx="22" cy="22" r="1.8" fill="#fff"/></svg>';
  function exists() {try {return P.exists()} catch {return false}}
  function identify(item) {
    return '<span class="pvId"><strong>'+e(item.album || item.n)+'</strong><span>'+
      e([item.artist || item.a,item.year || item.y,item.edition].filter(Boolean).join(' · '))+'</span></span>';
  }
  const symbols = {
    add:'M12 4v16M4 12h16', pencil:'M4 17 17 4a2.2 2.2 0 0 1 3 3L7 20l-4 1zM14.5 6.5l3 3',
    send:'M3 5.5h18v13H3z M3 6l9 7 9-7',
    next:'m9 5 7 7-7 7', lock:'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3m-4 4v3',
    file:'M12 16V3m-5 5 5-5 5 5M4 13v7h16v-7',
    image:'M3 4h18v16H3zM3 17l5-5 4 4 3-3 6 6M16 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0',
    more:'M5 12h.1M12 12h.1M19 12h.1', done:'m4 12 5 5L20 6'
  };
  const ico = name => '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+(name==='more'?3:1.6)+'" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+symbols[name]+'"/></svg>';
  const keyBtn=(key,label,name,cls='')=>'<button type="button" data-pv="'+key+'" class="pvBtn '+cls+'">'+(name?ico(name):'')+e(label)+'</button>';
  function sleeve(r) {
    const linked=publicById.get(r.publicId || r.id);
    const src=r.cover?.startsWith('data:image/jpeg;base64,')?r.cover:linked?'lite/'+linked.id+'.webp':'';
    return src?'<img class="pvArt" src="'+e(src)+'" alt="'+e(r.album||r.n)+'" loading="lazy" decoding="async">':
      '<span class="pvArt pvPaper" aria-hidden="true"><i>'+e((r.album||'I').trim().slice(0,1))+'</i>'+glyph+'</span>';
  }
  function row(r, action, end, icon=false) {
    return '<button class="pvRow" type="button" data-pv="'+action+'" data-val="'+e(r.id)+'">'+(icon?sleeve(r):'')+
      identify(r)+'<span class="pvEnd">'+e(end)+'</span></button>';
  }
  function personalTile(r,c) {
    const score=c.ratings[r.id]?.score;
    const mark=c.heard[r.id]?'已听':c.wish[r.id]?'想听':'';
    return '<button type="button" data-pv="view" data-val="'+r.id+'" class="pvSleeve">'+sleeve(r)+
      '<strong>'+e(r.album)+'</strong><span>'+e(text(r.artist,r.year))+'</span>'+
      (r.edition?'<span>'+e(r.edition)+'</span>':'')+
      (mark?'<small>'+mark+'</small>':'')+
      (score==null?'':'<i aria-label="我的评分 '+score.toFixed(1)+'">'+score.toFixed(1)+'</i>')+'</button>';
  }
  function list(data, limit, q='') {
    const c=data.collection;
    const items=data.items.slice().reverse().filter(r=>includes(r,q));
    if(!items.length)return small(q?'没有找到这张唱片。':'这里可以放曲库外的唱片，也可以单独收藏另一种版本。');
    return '<div class="pvGallery">'+items.slice(0,limit).map(r=>personalTile(r,c)).join('')+'</div>'+
      (items.length>limit?B('moreItems','再看 '+Math.min(24,items.length-limit)+' 张','','pvMoreItems'):'');
  }
  let resuming=false, resumeError='';
  const hasPin=()=>{try{return P.protected()}catch{return true}};
  function refresh() {
    const host=$('privateShelf');
    if (!host || !P) return;
    const data=P.snapshot(), locked=!data&&exists()&&hasPin();
    const n=data?.items.length||0;
    if(!data && exists() && !locked && !resuming && !resumeError){
      resuming=true;
      P.resume().then(opened=>{if(!opened)resumeError='重新打开私藏'}).catch(err=>{
        resumeError=err.message||'私藏暂时无法打开';
      }).finally(()=>{resuming=false;refresh()});
    }
    const strip=n?'<div class="pvRack">'+data.items.slice(-6).reverse().map(r=>personalTile(r,data.collection)).join('')+'</div>':'';
    host.classList.toggle('pvHasRecords',!!n);
    const controls='<div class="pvShelfHead"><h2><button type="button" class="pvBtn" data-pv="open">私人唱片库'+
       (n?'<em>'+n+' 张</em>':'')+ico(locked?'lock':'next')+'</button></h2>'+
      '<div class="pvTools">'+(locked?B('open','解锁'):B('mixes','私人专题'))+
      (data&&hasPin()?B('lock','锁定'):'')+
      '<button class="pvBtn pvMore" type="button" data-pv="manage" aria-label="管理私人唱片库" title="管理私人唱片库">'+ico('more')+'</button></div></div>';
    const issue=resumeError&&!data?small(resumeError):'';
    const body=host.querySelector('.pvPrivateBody');
    if(body)body.innerHTML=controls+issue+strip;
    const buttons=host.querySelector('.pvHeroActions');
    if(buttons)buttons.innerHTML=keyBtn('add','添加唱片','add','pvMain')+
       keyBtn('suggest','建议收录','send','pvOutline');
  }
  function manage(){
    const locked=P.locked(), protect=hasPin();
    show('manage','管理私人唱片库','My collection',
      small(protect?'本机已设置口令，重新打开时需解锁。':'本机免口令，使用这个浏览器的人也能看到私藏。')+
      '<div class="pvSettings">'+(protect?(locked?keyBtn('open','解锁','lock'):keyBtn('lock','锁定','lock')):keyBtn('protect','设置口令','lock'))+
      keyBtn('backup','备份与恢复','file')+'</div>',null);
  }

  function say(message, error=false) {
    const n=$('pvMessage'); if (!n) return;
    n.textContent=message; n.classList.toggle('pvError',error);
  }
  function okToLeave() {return !editing || window.confirm('放弃这次未保存的修改？')}
  function close(force=false) {
    if (!force && (busy || !okToLeave())) return;
    generation++;
    if (box) {
      if (box.open) box.close();
      box.remove();
    }
    box=null; command=submit=input=back=null; mode=''; editing=busy=false;
    if (priorFocus?.isConnected) priorFocus.focus({preventScroll:true});
    priorFocus=null;
  }
  function onLock() {
    close(true);
    refresh();
  }
  function show(view,title,caption,body,previous,actions={},save=null,changed=null) {
    if (!box) {
      priorFocus=document.activeElement;
      box=document.createElement('dialog');
      box.className='ivPrivate';
      box.setAttribute('aria-labelledby','pvTitle');
      box.addEventListener('cancel',ev=>{ev.preventDefault(); close()});
      box.addEventListener('keydown',ev=>ev.stopPropagation());
      box.addEventListener('submit',ev=>{
        ev.preventDefault();ev.stopPropagation();
        if(submit) run(()=>submit(new FormData(ev.target),ev.target));
      });
      box.addEventListener('input',ev=>{
        if (ev.target.form && ev.target.name) editing=true;
        if (input) input(ev.target);
      });
      document.body.appendChild(box);
    }
    box.classList.toggle("pvSharing",['suggest','review'].includes(view));
    box.dataset.screen=view;
    mode=view; back=previous; command=actions; submit=save; input=changed; editing=false;
    box.innerHTML='<div class="pvHeader">'+(back?B('back','‹ 返回'):'<span></span>')+
      '<em>'+e(caption)+'</em>'+B('close','×','','pvX','aria-label="关闭"')+'</div>'+
      '<div class="pvBody"><h2 id="pvTitle" tabindex="-1">'+e(title)+'</h2>'+body+'</div>'+
      '<div id="pvMessage" role="status" aria-live="polite"></div>';
    if(!box.open) box.showModal();
    box.scrollTop=0;
    $('pvTitle').focus({preventScroll:true});
  }
  async function run(work) {
    if(busy) return;
    busy=true;
    const g=generation;
    const target=box;
    if(target) target.setAttribute('aria-busy','true');
    try {await work()}
    catch(err) {
      const msg=err?.message || '操作未完成，请重试。';
      if (box) say(msg,true); else env.toast(msg);
    } finally {
      if (g===generation) busy=false;
      if (target) target.removeAttribute('aria-busy');
    }
  }
  function cleanQuery(s){return String(s||'').replace(/\s+/g,'').toLowerCase()}
  function includes(r,q) {
    return cleanQuery([r.artist,r.album,r.year,r.edition].join(' ')).includes(cleanQuery(q));
  }
  function lookup(q) {
    if (!q.trim()) return [];
    return env.search(q).filter(r=>publicById.has(r.id));
  }
  function library(tab='items') {
    const data=P.snapshot(); if (!data) return onLock();
    const mixes=tab==='mixes';
    let count=24;
    function listing(q='') {
      if (!mixes) return list(data,count,q);
      const found=data.mixes.filter(m=>cleanQuery(m.title).includes(cleanQuery(q)));
      return found.map(m=>row({id:m.id,album:m.title,artist:m.ids.length+' 张唱片'},'mixView','打开')).join('')||
        small(q?'没有找到专题。':'把私藏和站内唱片编在一起，按你想要的顺序听。');
    }
    const tabs='<div class="pvTabs">'+[['items','唱片',data.items.length],['mixes','专题',data.mixes.length]].map(([key,name,len])=>
      B('tab',name+' '+len,key,'','aria-pressed="'+(tab===key)+'"')).join('')+'</div>';
    show('library','私人唱片库','Private collection',
      bar(tabs,mixes?B('mix','＋ 新建专题','','pvMain'):B('add','＋ 添加唱片','','pvMain'))+
      '<input class="pvSearch" type="search" placeholder="'+(mixes?'搜索专题':'搜索私藏唱片、艺人、版本')+'" aria-label="搜索私藏">'+
      '<div id="pvListing">'+listing()+'</div>'+foot(B('backup','备份与恢复'),B('suggest','建议收录'),hasPin()?B('lock','锁定'):B('protect','设置口令')),
      null,{tab:library,mixView:id=>mixView(id),moreItems:()=>{
        const needle=box.querySelector('.pvSearch').value;
        count+=24;$('pvListing').innerHTML=listing(needle);
        $('pvListing').querySelectorAll('.pvSleeve')[count-24]?.focus({preventScroll:true});
      }},null,el=>{count=24;$('pvListing').innerHTML=listing(el.value)});
  }
  function metadata(r) {
    return field('album','专辑名',r.album,200,'required')+
      field('artist','艺人',r.artist,200,'required')+
      '<div class="pvPair">'+field('year','发行年',r.year,4,'inputmode="numeric" pattern="[0-9]{1,4}" placeholder="可选"')+
      field('edition','版本',r.edition,100,'placeholder="如 日版、首版"')+'</div>';
  }
  function collect(fd) {
    const d={}; for(const key of ['album','artist','edition','year']) d[key]=String(fd.get(key)||'').trim();
    if (!d.album||!d.artist) throw Error('请填上专辑名和艺人。');
    if (d.year && !/^(?!0+$)\d{1,4}$/.test(d.year)) throw Error('请检查发行年份。');
    d.year=d.year?Number(d.year):null;return d;
  }
  function duplicateHint(seed, privateData) {
    const a=cleanQuery(seed.artist), n=cleanQuery(seed.album);
    if(!n) return '';
    if(privateData) {
      const hit=privateData.items.find(x=>x.id!==seed.id && cleanQuery(x.album)===n && (!a||cleanQuery(x.artist)===a));
      if(hit) return small('私藏已有《'+hit.album+'》'+(hit.edition?'（'+hit.edition+'）':'')+'，收藏另一版时可以注明版本。');
    }
    const hit=sameRecord(seed);
    return hit ? small('站内已有 '+hit.a+'《'+hit.n+'》。若为另一版，请注明版本。') : '';
  }
  function duplicateInput(seed,privateData) {
    return el=>{
      if(!['artist','album'].includes(el.name))return;
      const fields=el.form.elements;
      $('pvDuplicate').innerHTML=duplicateHint({id:seed.id,artist:fields.artist.value,album:fields.album.value},privateData);
    };
  }
  // Read the image header before decoding. Re-encoding the crop drops file metadata.
  async function photoHeader(file) {
    if(!file?.size || file.size>16*1024*1024)throw Error('请选择 16 MB 以内的照片。');
    const bytes=await new Promise((ok,bad)=>{
      const read=new FileReader();
      read.onload=()=>ok(new Uint8Array(read.result));
      read.onerror=()=>bad(Error('照片无法读取。'));
      read.readAsArrayBuffer(file.slice(0,524288));
    });
    const v=new DataView(bytes.buffer), u=i=>v.getUint16(i), str=(i,n)=>String.fromCharCode(...bytes.slice(i,i+n));
    let w=0,h=0;
    if(bytes.length>25 && bytes[0]===137 && str(1,3)==='PNG' && str(12,4)==='IHDR'){
      w=v.getUint32(16);h=v.getUint32(20);
    }else if(bytes.length>30 && str(0,4)==='RIFF' && str(8,4)==='WEBP'){
      const kind=str(12,4), low=i=>v.getUint16(i,true);
      if(kind==='VP8X'){w=1+low(24)+bytes[26]*65536;h=1+low(27)+bytes[29]*65536}
      if(kind==='VP8 '){w=low(26)&16383;h=low(28)&16383}
      if(kind==='VP8L'){const val=v.getUint32(21,true);w=1+(val&16383);h=1+((val>>>14)&16383)}
    }else if(bytes.length>4 && u(0)===65496){
      let i=2;
      while(i+9<=bytes.length&&bytes[i]===255){
        if(bytes[i+1]===255){i++;continue}
        if([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(bytes[i+1])){
          h=u(i+5);w=u(i+7);break
        }
        const len=u(i+2);if(len<2)break;i+=len+2;
      }
    }
    if(!w||!h)throw Error('请使用 JPG、PNG 或 WebP 图片。');
    if(w*h>26000000||w>12000||h>12000)throw Error('照片尺寸过大，请先裁小再试。');
  }
  function cropWidget(initial) {
    const area=$('pvCrop'), picker=$('pvFile'), canvas=$('pvCanvas'), tip=$('pvPhotoTip'), zoom=$('pvZoom');
    const out=canvas.getContext('2d',{alpha:false});
    let saved=initial||'', source=null, factor=1, ox=0,oy=0, drag=null, pending=0;
    function paint(){
      const have=!!saved||!!source;
      area.dataset.filled=have?'yes':'no';
      $('pvRemoveArt').hidden=!have;
      $('pvPickArt').textContent=have?'更换封面':'上传封面';
      $('pvZoomBar').hidden=!source;
      canvas.hidden=!source;
      $('pvInitial').hidden=!!source||!saved;
      canvas.style.cursor=source?'grab':'';
      if(!source)return;
      const side=Math.min(source.naturalWidth,source.naturalHeight)/factor;
      const xmax=(source.naturalWidth-side)/2,ymax=(source.naturalHeight-side)/2;
      ox=Math.max(-xmax,Math.min(xmax,ox));oy=Math.max(-ymax,Math.min(ymax,oy));
      out.fillStyle='#fff';out.fillRect(0,0,480,480);
      out.imageSmoothingQuality='high';
      out.drawImage(source,xmax+ox,ymax+oy,side,side,0,0,480,480);
    }
    function pick(){if(!pending)picker.click()}
    $('pvPickArt').onclick=pick;
    $('pvBlank').onclick=pick;
    $('pvInitial').onclick=pick;
    $('pvRemoveArt').onclick=()=>{
      if(pending)return;
      source=null;saved='';editing=true;tip.textContent='';paint();
    };
    picker.onchange=async()=>{
      const file=picker.files[0];if(!file||pending)return;
      picker.value='';pending=1;tip.textContent='正在读取…';say('');
      let url;
      try{
        await photoHeader(file);
        if(!area.isConnected)return;
        const img=new Image();
        url=URL.createObjectURL(file);
        await new Promise((ok,bad)=>{img.onload=ok;img.onerror=()=>bad(Error('照片无法打开，请换一张。'));img.src=url});
        if(!area.isConnected)return;
        source=img;factor=1;zoom.value='1';ox=oy=0;editing=true;
        tip.textContent='拖动图片调整位置';paint();
      }catch(err){
        if(area.isConnected){tip.textContent='';say(err.message,true)}
      }finally{pending=0;if(url)URL.revokeObjectURL(url)}
    };
    zoom.oninput=()=>{factor=Number(zoom.value);paint()};
    canvas.onpointerdown=ev=>{
      if(!source)return;
      canvas.setPointerCapture(ev.pointerId);
      drag={x:ev.clientX,y:ev.clientY,a:ox,b:oy,id:ev.pointerId};
    };
    canvas.onpointermove=ev=>{
      if(!source||drag?.id!==ev.pointerId)return;
      const k=Math.min(source.naturalHeight,source.naturalWidth)/(factor*canvas.clientWidth);
      ox=drag.a+(drag.x-ev.clientX)*k;oy=drag.b+(drag.y-ev.clientY)*k;paint();
    };
    canvas.onlostpointercapture=()=>{drag=null};
    canvas.onkeydown=ev=>{
      if(!source||!/^Arrow/.test(ev.key))return;
      ev.preventDefault();
      const k=Math.min(source.naturalHeight,source.naturalWidth)/factor/20;
      ox+=k*((ev.key==='ArrowRight')-(ev.key==='ArrowLeft'));
      oy+=k*((ev.key==='ArrowDown')-(ev.key==='ArrowUp'));paint();
    };
    paint();
    return ()=>{
      if(pending)throw Error('请稍等，封面正在处理。');
      if(!source)return saved;
      for(const q of [.91,.82,.68,.52,.40]){
        const url=canvas.toDataURL('image/jpeg',q);
        if(url.length<136500&&url.startsWith('data:image/jpeg;base64,'))return url;
      }
      throw Error('这张封面无法压缩，请换一张图片。');
    };
  }
  function editor(seed={},previous=()=>library()) {
    const data=P.snapshot();
    const art='<div class="pvUpload"><div id="pvCrop">'+
      '<button type="button" id="pvBlank" aria-label="选择封面图片">'+ico('image')+'</button>'+
      '<button type="button" id="pvInitial" aria-label="更换封面图片">'+(seed.cover?sleeve(seed):'')+'</button>'+
      '<canvas width="480" height="480" id="pvCanvas" tabindex="0" aria-label="封面裁剪，用方向键或拖动调整位置"></canvas></div>'+
      '<input type="file" id="pvFile" accept="image/jpeg,image/png,image/webp" aria-label="选择照片" hidden>'+
      '<div class="pvPhotoSide"><div id="pvZoomBar" hidden><input id="pvZoom" type="range" min="1" max="3" step="0.01" value="1" aria-label="缩放封面"></div>'+
      '<div class="pvPhotoButtons"><button type="button" id="pvPickArt" class="pvBtn">上传封面</button>'+
      '<button type="button" id="pvRemoveArt" class="pvBtn">移除</button></div>'+
      '<span id="pvPhotoTip" role="status"></span></div></div>';
    let crop;
    show('edit',seed.id?'编辑唱片':'添加唱片','Private collection',
      form('<div class="pvEditor">'+art+'<div>'+metadata(seed)+'<div id="pvDuplicate">'+duplicateHint(seed,data)+'</div></div></div>'+
        area('note','私人听后记',seed.note,8000)+foot(hasPin()?small('仅存本机'):small('本机免口令，可在「···」中加锁。'),primary(seed.id?'保存修改':'加入私藏'))),
      previous,{},async fd=>{
        const d=collect(fd);
        const id=await P.save({...d,id:seed.id,note:fd.get('note'),cover:crop()});
        refresh(); detail(id); say('已保存到私人唱片库。');
      },duplicateInput(seed,data));
    crop=cropWidget(seed.cover);
  }
  function detail(id, previous=()=>library()) {
    const data=P.snapshot(), r=data?.items.find(x=>x.id===id);
    if (!r) return library();
    const linked=publicById.get(r.publicId);
    const c=data.collection, h=c.heard[id], score=c.ratings[id]?.score;
    const again=()=>detail(id,previous);
    async function write(p,message='') {await p;refresh();again();if(message)say(message)}
    const trail=h?'<details class="pvHistory"><summary>'+e(date(h.date))+' 初听 · 共 '+h.plays+' 次</summary>'+
      h.events.slice().reverse().map(t=>'<p>'+e(date(t.at))+'　'+(t.play===1?'初听':'第 '+t.play+' 次')+'　'+
      (t.score==null?'':t.score.toFixed(1)+' 分')+'</p>').join('')+'</details>':'';
    show('detail',r.album,'Private record','<div class="pvRecord"><button type="button" data-pv="edit" aria-label="编辑唱片封面">'+sleeve(r)+'</button><div>'+small([r.artist,r.year,r.edition].filter(Boolean).join(' · '))+
      bar(B('rate',score==null?'打分':'我的评分 '+score.toFixed(1),'','pvMain'),
        B('heard',h?'✓ 已听':'听完了','','','aria-pressed="'+!!h+'"'),
        h?B('replay','重听'):B('wish',c.wish[id]?'✓ 想听':'想听','','','aria-pressed="'+!!c.wish[id]+'"'))+
      '</div></div>'+trail+'<div class="pvNote">'+bar('<strong>私人听后记</strong>',B('edit',r.note?'编辑':'写一笔'))+
      (r.note?'<p>'+e(r.note)+'</p>':'')+'</div>'+
      (linked?row(linked,'public','站内专辑 ↗'):'')+
      bar(B('edit','编辑唱片'),B('choose','加入专题'),linked?B('unlink','解除关联'):B('link','关联站内唱片'))+
      foot(B('suggest','建议收录',r.id),B('remove','删除私藏','','pvDanger')),previous,{
        rate:()=>rating(r,c.ratings[id],again),
        heard:()=>write(P.heard(id)), replay:()=>write(P.replay(id),'已记下这次重听。'),
        wish:()=>write(P.wish(id)), edit:()=>editor(r,again), choose:()=>chooseMix(r,again),
        link:()=>linkEditor(r,again), unlink:()=>write(P.link(id,null),'已解除关联。'),
        public:goPublic, suggest:()=>suggest(r,again),
        remove:async()=>{
          if(!confirm('删除这张私藏？听后记、评分和收听记录也会删除，私人专题中将移除这张唱片，空专题也会删除。')) return;
          await P.remove(id);refresh();library();say('已删除。');
        }
      });
  }
  function goPublic(id) {
    if (!publicById.has(id)) throw Error('这张站内唱片暂时不可用。');
    close(true);env.go('#album/'+id);
  }
  function rating(r,existing,again) {
    const marks=['旋律','节奏','编曲','演绎','制作','曲序'];
    const number=(name,label,value)=>field(name,label,value,4,'inputmode="decimal" placeholder="0–10"');
    const toScore=(s,label)=>{
      const v=s.trim();
      if(!v) return null;
      if(!/^(?:[0-9](?:\.\d)?|10(?:\.0)?)$/.test(v)) throw Error(label+'请输入 0 到 10 分，最多一位小数。');
      return Number(v);
    };
    show('rate','我的评分','My rating',small(r.album)+form(
      number('score','总分',existing?.score)+
      '<details class="pvHistory"><summary>分项评分</summary><div class="pvGrades">'+
      marks.map((name,i)=>number('part'+i,name,existing?.parts?.[i])).join('')+'</div></details>'+
      foot(existing?B('unrate','清除评分'):'',primary('保存评分'))),
      again,{unrate:async()=>{await P.rate(r.id,null);refresh();again()}},async fd=>{
        const n=toScore(fd.get('score'),'总分');
        if(n===null) throw Error('请给出总分。');
        const parts=marks.map((name,i)=>toScore(fd.get('part'+i),name));
        await P.rate(r.id,n,parts);refresh();again();say('评分已保存。');
      });
  }
  function linkEditor(r,again) {
    const results=q=>{
      const ids=lookup(q);
      return ids.slice(0,16).map(x=>row(x,'associate','关联')).join('')||small('试试专辑名或艺人名。');
    };
    show('link','关联站内唱片','In the catalogue',small(r.artist+' · '+r.album)+
      '<input class="pvSearch" type="search" aria-label="搜索站内唱片" value="'+e(r.album)+'">'+
      '<div id="pvChoices">'+results(r.album)+'</div>',again,{
        associate:async id=>{
          const t=publicById.get(id);
          if(!t || !confirm('关联 '+t.a+'《'+t.n+'》？私藏资料和站内记录仍各自保留。')) return;
          await P.link(r.id,id);refresh();again();say('已关联。');
        }
      },null,el=>{$('pvChoices').innerHTML=results(el.value)});
  }
  function chooseMix(r,again) {
    const options=P.snapshot().mixes;
    show('choose','加入私人专题','Private issues',small(r.album)+
      bar(B('newMix','＋ 新建专题','','pvMain'))+
      options.map(m=>row({id:m.id,album:m.title,artist:m.ids.length+' 张唱片'},'choose',m.ids.includes(r.id)?'已加入':'加入')).join(''),
      again,{
        newMix:()=>mixEdit({ids:[r.id]},again),
        choose:async id=>{
          const m=options.find(v=>v.id===id);
          if(m.ids.includes(r.id)) return say('已经在这个专题里了。');
          await P.mix({...m,ids:m.ids.concat(r.id)});refresh();again();say('已加入「'+m.title+'」。');
        }
      });
  }
  const mixes=()=>library('mixes');
  function mixView(id) {
    const data=P.snapshot(), m=data?.mixes.find(x=>x.id===id);
    if(!m) return mixes();
    const again=()=>mixView(id);
    const privateById = new Map(data.items.map(x=>[x.id,x]));
    show('mixView',m.title,'Private issue',bar(small(m.ids.length+' 张唱片'),B('editMix','调整顺序与选片'))+
      '<ol class="pvSequence">'+m.ids.map(id=>{
        const r=privateById.get(id);
        return '<li>'+(r?row(r,'record','私藏'):publicById.has(id)?row(publicById.get(id),'public','站内 ↗'):small('唱片暂时不可用'))+'</li>';
      }).join('')+'</ol>'+foot(B('removeMix','删除专题','','pvDanger')),mixes,{
        public:goPublic, record:id=>detail(id,again),editMix:()=>mixEdit(m,again),
        removeMix:async()=>{
          if(!confirm('删除这个私人专题？其中的唱片仍会保留。'))return;
          await P.removeMix(id);refresh();mixes();
        }
      });
  }
  function mixEdit(m={ids:[]},previous=mixes) {
    const data=P.snapshot(), map=new Map(data.items.map(r=>[r.id,r])), ids=m.ids.slice();
    function ordered() {
      return ids.length?ids.map((id,i)=>{
        const r=map.get(id)||publicById.get(id);
        return '<div class="pvOrder"><em>'+(i+1)+'</em>'+identify(r?{...r,edition:text(map.has(id)?'私藏':'站内',r.edition)}:{album:'唱片暂时不可用'})+
          B('up','↑',id,'','aria-label="第 '+(i+1)+' 张上移"'+(!i?' disabled':''))+
          B('down','↓',id,'','aria-label="第 '+(i+1)+' 张下移"'+(i===ids.length-1?' disabled':''))+
          B('drop','×',id,'','aria-label="移除第 '+(i+1)+' 张"')+'</div>';
      }).join(''):small('从下面挑几张唱片。');
    }
    function results(q='') {
      const own=data.items.filter(r=>!ids.includes(r.id)&&includes(r,q)).slice(0,8);
      const pub=(q.trim()?lookup(q):env.records).filter(r=>!ids.includes(r.id)).slice(0,8);
      return own.map(r=>row(r,'pick','＋ 私藏')).join('')+pub.map(r=>row(r,'pick','＋ 站内')).join('')||small('没有找到其他唱片。');
    }
    function redraw(id,action) {
      editing=true;
      $('pvOrder').innerHTML=ordered();$('pvChoices').innerHTML=results($('pvNeedle').value);
      $('pvCount').textContent=ids.length+' 张';
      const buttons=Array.from($('pvOrder').querySelectorAll('button:enabled'));
      const next=buttons.find(b=>b.dataset.val===id && b.dataset.pv===action)||buttons.find(b=>b.dataset.val===id);
      if(next) next.focus({preventScroll:true}); else $('pvNeedle').focus({preventScroll:true});
      say('已选 '+ids.length+' 张');
    }
    function move(id,step) {
      const i=ids.indexOf(id), k=i+step;
      if(i<0||k<0||k>=ids.length)return;
      ids.splice(i,1);ids.splice(k,0,id);redraw(id,step>0?'down':'up');
    }
    show('mix',m.id?'编辑专题':'新建私人专题','Private issue',
      form(field('title','专题名',m.title,60,'required')+
        '<div class="pvMixHead"><span id="pvCount">'+ids.length+' 张</span>'+primary('保存专题')+'</div>'+
        '<div id="pvOrder">'+ordered()+'</div>')+
      '<input class="pvSearch" type="search" id="pvNeedle" aria-label="搜索私藏和站内曲库" placeholder="在私藏和站内曲库中搜索">'+
      '<div id="pvChoices">'+results()+'</div>',previous,{
        pick:id=>{if(!ids.includes(id)){ids.push(id);redraw(id,'pick')}},
        drop:id=>{const k=ids.indexOf(id);if(k>=0){ids.splice(k,1);redraw(id,'drop')}},
        up:id=>move(id,-1),down:id=>move(id,1)
      },async fd=>{
        if(!ids.length) throw Error('请选择至少一张唱片。');
        const id=await P.mix({id:m.id,title:fd.get('title').trim(),ids});
        refresh();mixView(id);say('专题已保存。');
      },el=>{if(el.id==='pvNeedle') $('pvChoices').innerHTML=results(el.value)});
  }
  function download(name,content,mime) {
    const anchor=document.createElement('a');
    const href=URL.createObjectURL(new Blob([content],{type:mime}));
    anchor.href=href; anchor.download=name; anchor.hidden=true;
    document.body.appendChild(anchor); anchor.click(); anchor.remove();
    setTimeout(()=>URL.revokeObjectURL(href),60000);
  }
  function backup() {
    show('backup','备份与恢复','Private collection',
      small('封面、私人唱片、专题、评分和听后记随备份一起加密。请另存备份口令，遗失后无法恢复。')+
      (exists()?bar(B('export','导出加密备份','','pvMain')):'')+
      form('<label class="pvField"><span>从加密备份恢复</span><input name="backup" type="file" accept=".json,application/json" required></label>'+
        small('只合并新增记录。相同编号下的不同内容会分别保留。')+foot(primary('导入备份'))),
      P.locked()?null:()=>library(),{
        export:async()=>{
          const payload=await P.backup(); refresh();
          if(payload){
            download('Ivealbums-private-'+new Date().toISOString().slice(0,10)+'.json',payload,'application/json');
            say('已发起下载，请在下载列表查看加密备份。');
          }
        }
      },async (fd,el)=>{
        const file=fd.get('backup');
        if(!file?.size || file.size>64*1024*1024) throw Error('请选择小于 64 MB 的加密备份。');
        const result=await P.restore(await file.text());
        el.reset();refresh();
        if(!result)return;
        library();
        say('已导入 '+result.added+' 张唱片、'+result.mixes+' 个专题。'+(result.conflicts?'另存了 '+result.conflicts+' 项不同记录。':''));
      });
  }
  function sameRecord(seed){
    const n=cleanQuery(seed.album),a=cleanQuery(seed.artist);
    if(!n)return null;
    return lookup(seed.album).find(x=>{
      const [artist,title]=window.IVE_DATA.searchNames[x.id]||[];
      return [x.n,title].some(y=>y&&cleanQuery(y)===n)&&(!a||[x.a,artist].some(y=>y&&cleanQuery(y)===a));
    });
  }
  const project='https://github.com/beishangchayedan/Ivealbums/issues';
  function propose(d,content){
    const title=Array.from('建议收录 · '+d.artist+'《'+d.album+'》').slice(0,110).join('');
    const link=project+'/new?title='+encodeURIComponent(title);
    // Preserve the full suggestion if a long body cannot fit in the URL.
    let dest=link+'&body='+encodeURIComponent(content);
    if(dest.length>1900 && $('pvCopy').dataset.ready!=='yes'){
      dest=link;
      $('pvCopy').hidden=false;
      $('pvCopy').focus();$('pvCopy').select();
      $('pvCopy').dataset.ready='yes';
      say('内容较长，请先复制全文，再点一次 GitHub，粘贴到正文里。');
      return;
    }
    if(dest.length>1900)dest=link;
    const a=document.createElement('a');
    a.href=dest;a.rel='noopener noreferrer';a.target='_blank';
    document.body.appendChild(a);a.click();a.remove();
  }
  function suggest(seed={},previous=null) {
    // Explicit allowlist. A suggestion never reads a private note, rating, ID or play history.
    const {album='',artist='',year='',edition='',link='',reason=''}=seed;
    const meta={album,artist,year,edition};
    show('suggest','建议收录','For the editors',
      '<div class="pvSuggestTop">'+small('想让哪张唱片加入曲库？')+'<a href="'+project+'" target="_blank" rel="noopener noreferrer">查看公开建议 ↗</a></div>'+
      form(metadata(meta)+'<div id="pvDuplicate">'+duplicateHint(meta)+'</div>'+
        field('link','发行页链接（可选）',link,1200,'type="url" placeholder="https://"')+
        area('reason','推荐理由（可选）',reason,1200)+foot(primary('预览建议'))),
      previous,{},fd=>{
        const d=collect(fd);
        d.link=String(fd.get('link')).trim();
        d.reason=String(fd.get('reason')).trim();
        if(d.link){
          let url;
          try {url=new URL(d.link)} catch {}
          if(!url || !/^https?:$/.test(url.protocol) || url.username || url.password) throw Error('请填写公开的 http 或 https 链接。');
        }
        const known=sameRecord(d);
        if(known && !d.edition && (!d.year||Number(known.y)===d.year)){
          throw Error('曲库已有 '+known.a+'《'+known.n+'》。如果是另一个版本，请在「版本」里注明。');
        }
        const content=['Ivealbums · 建议收录','《'+d.album+'》','艺人　'+d.artist,d.year?'发行年　'+d.year:'',
          d.edition?'版本　'+d.edition:'',d.link?'发行页　'+d.link:'',d.reason?'\n推荐理由\n'+d.reason:''].filter(Boolean).join('\n');
        const revise=()=>suggest(d,previous);
        show('review','确认收录建议','For the editors',
          '<div class="pvProof">'+identify(d)+(d.link?'<p>'+e(d.link)+'</p>':'')+(d.reason?'<p>'+e(d.reason)+'</p>':'')+'</div>'+
          '<textarea id="pvCopy" aria-label="建议稿全文" readonly hidden>'+e(content)+'</textarea>'+
          small('可以复制到微信发给站主。前往 GitHub 会带上这份建议，登录并确认提交后公开。')+
          foot(B('download','下载文本'),typeof navigator.share==='function'?B('share','分享'):'',B('send','前往 GitHub ↗'),B('copy','复制建议','','pvMain')),revise,{
            send:()=>propose(d,content),
            share:async()=>{
              try {await navigator.share({text:content})}
              catch(error) {if(error.name!=='AbortError')say('分享未打开，请复制建议到微信。')}
            },
            copy:async()=>{
              try {await navigator.clipboard.writeText(content);say('已复制，粘贴到微信即可发送。')}
              catch {
                const target=$('pvCopy');if(!target)return;
                target.hidden=false;target.focus();target.select();target.setSelectionRange(0,target.value.length);
                say('已选中建议稿，请长按或按 Ctrl / ⌘ + C 复制。');
              }
            },
            download:()=>{download('Ivealbums-suggestion.txt',content,'text/plain;charset=utf-8');say('已发起文本下载，建议稿未发送。')}
          });
      },duplicateInput(meta));
  }
  async function act(action,val,seed={}) {
    if(action==='back'){if(back&&okToLeave()) back();return}
    if(command && Object.prototype.hasOwnProperty.call(command,action)) return command[action](val);
    if(action==='suggest') return suggest(seed,mode==='library'?()=>library():null);
    if(action==='manage')return manage();

    if(action==='lock'){P.lock();env.toast('私人唱片库已锁定。');return}
    if(action==='backup')return backup();
    if(P.locked()) {
      if(!await P.unlock())return;
      refresh();
    }
    if(action==='protect'){
      if(await P.protect()){refresh();manage();say('口令已设置。重新打开页面时会自动锁定。')}
      return;
    }
    if(action==='add')editor(seed);
    else if(action==='mix')mixEdit();
    else if(action==='mixes')mixes();
    else if(action==='view')detail(val);
    else library();
  }
  function init(options) {
    env=options; P=window.IvePrivate; publicById=new Map(env.records.map(r=>[r.id,r]));
    if(!active) {
      active=true;
      document.addEventListener('click',ev=>{
        const el=ev.target.closest?.('[data-private],#privateShelf [data-pv],dialog.ivPrivate [data-pv]');
        if(!el || el.disabled)return;
        ev.preventDefault();ev.stopPropagation();
        const d=el.dataset;
        const seed={artist:d.artist||'',album:d.album||d.query||'',year:d.year||''};
        if(d.private && !['add','suggest','open'].includes(d.private))return;
        if(d.pv==='close') return close();
        run(()=>act(d.private||d.pv,d.val,seed));
      }, true);
      window.addEventListener('pagehide',()=>close(true));
      window.addEventListener('hashchange',()=>close(true));
      window.addEventListener('pageshow',ev=>{if(ev.persisted)refresh()});
      window.addEventListener('storage',ev=>{if(ev.key===receiptKey||ev.key==='ivealbums:private:v1'){resumeError='';refresh()}});
    }
    refresh();
  }
  window.PersonalUI=Object.freeze({init,refresh,onLock});
})();
