/* Personal annotations on the album's existing gold plate. No persistent state here. */
(() => {
 'use strict';
 let current;
 const label = g => g === '?' ? '待评' : g === '.' ? '不适用' : g.replace('-', '−');
 const action = (key, title) => '<button type="button" data-diy="' + key + '">' + title + '</button>';
 const focus = el => el?.focus({preventScroll:true});

 function mount(panel, {x, folio, draw, read, save, notify}) {
   const original = folio.entries[x.id]?.grades;
   if (!panel || !original) { current = null; return; }
   if (current?.panel === panel) return;
   const {axes, ranks} = folio;
   const last = ranks.length - 1;
   const originalPlot = panel.querySelector('.axPlot');
   const originalInfo = panel.querySelector('.axInfo');
   const explanation = panel.querySelector('#axisRead');
   const heading = panel.querySelector('.axFolio span');
   const edition = heading.textContent;
   const strip = document.createElement('div');
   strip.className = 'diyStrip';
   strip.setAttribute('role', 'group');
   strip.setAttribute('aria-label', '切换评分面板');
   strip.innerHTML = action('editorial', '编辑部') + action('mine', '我的面板') + action('edit', '');
   panel.before(strip);
   const btn = key => strip.querySelector('[data-diy="' + key + '"]');
   const template = document.createElement('template');
   let mode = 'editorial', draft = null, saved = read(), index = 0;
   let plot = originalPlot, info = originalInfo, wasHidden;

   function nav() {
     btn('editorial').setAttribute('aria-pressed', mode === 'editorial');
     btn('mine').setAttribute('aria-pressed', mode !== 'editorial');
     btn('mine').hidden = !(draft || saved);
     btn('edit').hidden = mode === 'edit';
     btn('edit').textContent = draft ? '继续调整' : saved ? '调整面板' : '自定义面板';
   }

   function editorial() {
     if (mode === 'editorial') return;
     plot.replaceWith(originalPlot);
     info.replaceWith(originalInfo);
     plot = originalPlot;
     info = originalInfo;
     heading.textContent = edition;
     explanation.hidden = wasHidden;
     delete panel.dataset.diyView;
     mode = 'editorial';
     nav();
   }

   // Parse off-DOM and reuse only the plot. No second card, shared IDs or editorial actions.
   function paint(grades) {
     const previous = document.activeElement?.dataset.diyDim;
     template.innerHTML = draw(grades);
     const next = template.content.querySelector('.axPlot');
     next.setAttribute('aria-label', mode === 'edit' ? '选取要调整的维度' : '选择维度查看我的评分');
     for (const key of next.querySelectorAll('[data-dim]')) {
       const i = Number(key.dataset.dim);
       delete key.dataset.dim;
       key.dataset.diyDim = i;
       key.removeAttribute('aria-expanded');
       key.removeAttribute('aria-controls');
       key.setAttribute('aria-label', axes[i][0] + ' ' + label(grades[i]));
       key.setAttribute('aria-pressed', index === i);
     }
     // An isolated rating has no polygon area. Give every value its own point.
     const ns = 'http://www.w3.org/2000/svg';
     const dots = document.createElementNS(ns, 'g');
     dots.setAttribute('class','diyDots');
     grades.forEach((g,i) => {
       const k = ranks.indexOf(g);
       if (k < 0) return;
       const r = 540 * (ranks.length - k) / ranks.length;
       const point = document.createElementNS(ns, 'circle');
       point.setAttribute('cx', 900 + Math.sin(i * Math.PI / 8) * r);
       point.setAttribute('cy', 900 - Math.cos(i * Math.PI / 8) * r);
       point.setAttribute('r', i === index ? 22 : 10);
       if (i === index) point.setAttribute('class', 'diySelected');
       dots.append(point);
     });
     next.querySelector('svg').append(dots);
     plot.replaceWith(next);
     plot = next;
     if (previous !== undefined) focus(plot.querySelector('[data-diy-dim="' + previous + '"]'));
   }

   function update() {
     const grades = mode === 'edit' ? draft : saved;
     const g = grades[index], k = ranks.indexOf(g), name = axes[index][0];
     const count = grades.filter(v => ranks.includes(v)).length;
     paint(grades);
     info.querySelector('.diyCount').textContent = '已评 ' + count + ' / ' + axes.length;
     info.querySelector('.diyCompare').textContent = '编辑部 ' + label(original[index]);
     if (mode === 'mine') {
       info.querySelector('.diyReading').textContent = name + '　' + label(g);
       info.querySelector('.diyHint').textContent = axes[index][1];
       return;
     }
     info.querySelector('.diyDimension').value = index;
     info.querySelector('.diyGrade').value = g;
     const range = info.querySelector('input');
     range.value = k < 0 ? Math.floor(last / 2) : last - k;
     range.dataset.blank = k < 0;
     range.style.setProperty('--level', k < 0 ? '0%' : (last - k) / last * 100 + '%');
     range.setAttribute('aria-label', '调整' + name + '等级');
     range.setAttribute('aria-valuetext', label(g));
     info.querySelector('[data-diy=save]').disabled = count === 0;
     info.querySelector('[data-diy=blank]').textContent = count ? '清空重评' : '沿用原图';
   }

   function personal(edit) {
     if (mode === 'editorial') wasHidden = explanation.hidden;
     if (edit && !draft) draft = (saved || original).slice();
     mode = edit ? 'edit' : 'mine';
     panel.dataset.diyView = mode;
     heading.textContent = 'My Review';
     explanation.hidden = true;
     const next = document.createElement('div');
     next.className = 'axInfo ' + (edit ? 'diyTools' : 'diyReview');
     const details = '<div class="diyMeta"><span class="diyCompare"></span><span class="diyCount"></span></div>';
     if (edit) {
       next.innerHTML = '<div class="diyChoose"><button type="button" data-diy="prev" aria-label="上一维度">←</button>' +
         '<select class="diyDimension" aria-label="评分维度"></select><select class="diyGrade" aria-label="我的等级"></select>' +
         '<button type="button" data-diy="next" aria-label="下一维度">→</button></div>' +
         '<div class="diyScale"><button type="button" data-diy="down" aria-label="降低一级">−</button>' +
         '<input type="range" min="0" max="' + last + '" step="1">' +
         '<button type="button" data-diy="up" aria-label="提高一级">＋</button></div>' + details +
         '<div class="diyActions">' + action('blank', '清空重评') + action('cancel', '取消') + action('save','保存面板') + '</div>';
       axes.forEach(([name], i) => next.querySelector('.diyDimension').add(new Option(name, i)));
       [...ranks,'?','.'].forEach(g => next.querySelector('.diyGrade').add(new Option(label(g), g)));
     } else {
       next.innerHTML = '<p class="diyReading" aria-live="polite"></p><p class="diyHint"></p>' + details +
         '<div class="diyActions">' + action('delete','删除我的面板') + action('adjust','调整面板') + '</div>';
     }
     info.replaceWith(next);
     info = next;
     nav();
     update();
   }

   function persist(value) {
     if (!save(value)) { notify('面板未保存，请重试'); return; }
     saved = value;
     draft = null;
     if (value) personal(false);
     else editorial();
     focus(btn(value ? 'mine' : 'editorial'));
     notify(value ? '已保存我的面板' : '已删除我的面板');
   }

   function editHere(fromHeader = false) {
     if (mode !== 'edit') personal(true);
     focus(btn('mine'));
     // Entering from the lower action can leave the whole plot above the sticky bar.
     // Reposition only on entry, never while selecting a dimension or dragging a grade.
     const inset = (document.querySelector('.bar')?.offsetHeight || 0) + 8;
     if (fromHeader || plot.getBoundingClientRect().top < inset || info.getBoundingClientRect().bottom > innerHeight) {
       window.scrollTo({top:window.scrollY + strip.getBoundingClientRect().top - inset, behavior:'instant'});
     }
   }
   function assign(grade) {
     draft[index] = grade;
     update();
   }
   function handle(e) {
     const key = e.target.closest('[data-diy],[data-diy-dim]');
     if (!key) return;
     e.stopPropagation();
     if (key.dataset.diyDim !== undefined) {
       index = Number(key.dataset.diyDim);
       update();
       return;
     }
     switch (key.dataset.diy) {
       case 'editorial': editorial(); break;
       case 'mine': personal(!!draft); break;
       case 'edit': case 'adjust': editHere(); break;
       case 'prev': case 'next':
         index = (index + (key.dataset.diy === 'prev' ? -1 : 1) + axes.length) % axes.length;
         update();
         break;
       case 'down': case 'up': {
         const v = Number(info.querySelector('input').value) + (key.dataset.diy === 'down' ? -1 : 1);
         assign(ranks[last - Math.max(0,Math.min(last,v))]);
         break;
       }
       case 'blank':
         draft = draft.some(g => ranks.includes(g)) ? Array(axes.length).fill('?') : original.slice();
         update();
         break;
       case 'cancel':
         draft = null;
         if (saved) personal(false); else editorial();
         focus(btn('edit'));
         break;
       case 'save': persist(draft.slice()); break;
       case 'delete':
         key.parentElement.innerHTML = '<span>删除此面板？</span>' + action('keep','取消') + action('confirm','确认删除');
         focus(info.querySelector('[data-diy=keep]'));
         break;
       case 'keep': personal(false); focus(info.querySelector('[data-diy=delete]')); break;
       case 'confirm': persist(null); break;
     }
   }
   strip.addEventListener('click', handle);
   panel.addEventListener('click', handle);
   panel.addEventListener('change', e => {
     if (e.target.matches('.diyDimension')) { index = Number(e.target.value); update(); }
     if (e.target.matches('.diyGrade')) assign(e.target.value);
   });
   panel.addEventListener('input', e => {
     if (e.target.matches('.diyTools input[type=range]')) assign(ranks[last - Number(e.target.value)]);
   });
   nav();
   current = {panel, open:() => editHere(true)};
 }

 window.IveDIY = {mount, open() {
   if (!current?.panel.isConnected) return false;
   current.open();
   return true;
 }};
})();
