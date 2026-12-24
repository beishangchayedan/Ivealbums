// Umami Cloud /api/send. Never forward form values, personal lists or raw URLs.
(function () {
  'use strict';
  var script = document.currentScript;
  var site = script && script.getAttribute('data-website-id');
  if (!site || !/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(site) ||
      location.protocol !== 'https:' || !/^(www\.)?ivealbums\.com$/.test(location.host) ||
      navigator.doNotTrack === '1' || window.doNotTrack === '1' || navigator.globalPrivacyControl ||
      !window.fetch || !window.MutationObserver || !window.URLSearchParams) return;

  var names = {
    today: '今日推荐', archive: '唱片史', guide: '听觉漫游', path: '漫游路线', pair: '两张对听',
    library: '曲库', search: '搜索', style: '相似专辑', shelf: '唱片集', mix: '自建专题',
    issues: '唱片专题', issue: '专题详情', monthly: '独立月刊', album: '专辑'
  };
  var platforms = {
    'music.163.com': '网易云音乐', 'y.qq.com': 'QQ 音乐',
    'music.apple.com': 'Apple Music', 'open.spotify.com': 'Spotify'
  };
  var lastPage, initial = true, catalogue;
  var page = document.getElementById('page');
  var book = document.getElementById('book');
  var notice = document.getElementById('notice');
  if (!page || !book || !notice) return;

  // Only recognise public campaign tags. Ignore unknown query parameters.
  var query = new URLSearchParams(location.search);
  var source = query.get('utm_source');
  var campaign = '';
  if (/^(douyin|wechat|moments|github)$/.test(source)) {
    campaign = '?utm_source=' + source + '&utm_medium=social';
    if (query.get('utm_campaign') === 'launch') campaign += '&utm_campaign=launch';
  }
  var referrer = '';
  try {
    var host = new URL(document.referrer).hostname;
    if (/^(www\.|v\.)?douyin\.com$|^(github\.com|weixin\.qq\.com|mp\.weixin\.qq\.com)$/.test(host)) {
      referrer = 'https://' + host + '/';
    }
  } catch (_) {}

  function record(view, name, platform) {
    var payload = {
      website: site, hostname: location.hostname, language: navigator.language,
      screen: window.screen.width + 'x' + window.screen.height,
      url: view.path + (initial ? campaign : ''), title: view.title,
      referrer: initial ? referrer : ''
    };
    if (name) payload.name = name;
    if (platform) payload.data = { platform: platform };
    // No client identifier or cache. A blocked request must never delay navigation.
    try {
      window.fetch('https://gateway.umami.is/api/send', {
        method: 'POST', credentials: 'omit', referrerPolicy: 'no-referrer', keepalive: true,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({type: 'event', payload: payload})
      }).catch(function () {});
    } catch (_) {}
  }

  function album(id) {
    if (!catalogue) {
      catalogue = Object.create(null);
      var add = function (item) { catalogue[item.id] = item; };
      (window.LISTENING_CATALOG || []).forEach(add);
      (window.IV_NEW && window.IV_NEW.items || []).forEach(add);
      (window.IVE_MONTHS || []).forEach(function (month) { month.albums.forEach(add); });
    }
    return catalogue[id];
  }

  // The app sets data-view on pushState, Back, Forward and redraws. Canonical
  // routes prevent double counts from changing a track or saving a rating.
  function pageview() {
    var parts = (location.hash.slice(1) || 'today').split('/');
    var key = document.body.getAttribute('data-view');
    if (parts[0] !== key || document.prerendering) return;
    if (/^s\d{1,2}$/.test(key)) key = 'archive';
    if (!Object.prototype.hasOwnProperty.call(names, key)) return;
    var path = key === 'today' ? '/' : '/' + key;
    var title = names[key];
    if (key === 'album') {
      var item = album(parts[1]);
      if (!item || !page.querySelector('.detailTop')) return;
      path += '/' + item.id;
      title = item.n + ' · ' + item.a;
    }
    if (lastPage && path === lastPage.path) return;
    lastPage = {path: path, title: title.slice(0, 240)};
    record(lastPage);
    initial = false;
  }

  var observer = new MutationObserver(pageview);
  observer.observe(document.body, {attributes: true, attributeFilter: ['data-view']});
  document.addEventListener('prerenderingchange', pageview);
  pageview();

  // Record successful actions, not form contents or clicks on Cancel.
  var pending = new WeakMap();
  function finish(event) {
    var check = pending.get(event);
    if (check) { pending.delete(event); check(); }
  }
  window.addEventListener('click', finish);
  window.addEventListener('submit', finish);
  document.addEventListener('click', function (event) {
    if (!lastPage || !event.target.closest) return;
    var link = event.target.closest('a[data-play]');
    if (link) {
      var service = platforms[link.hostname];
      if (/\.bandcamp\.com$/.test(link.hostname)) service = 'Bandcamp';
      if (typeof service === 'string') record(lastPage, '点击音乐入口', service);
      return;
    }
    var button = event.target.closest('button[data-act],button[data-personal="heart"]');
    if (!button) return;
    var act = button.getAttribute('data-act') || 'heart';
    if (!/^(want|done|replay|heart)$/.test(act)) return;
    var previous = notice.firstElementChild, view = lastPage;
    var previousDialog = document.querySelector('.quickRate.justHeard');
    // These controls update the notice or open a rating dialog synchronously
    // after persistence. Observe the result without reading browser storage.
    pending.set(event, function () {
      var feedback = notice.firstElementChild;
      var changed = feedback && previous !== feedback && !notice.hidden;
      if (act === 'want' && changed && feedback.textContent === '已加入想听') record(view, '加入想听');
      if (act === 'heart' && changed && feedback.textContent === '已加入「喜欢的单曲」') record(view, '喜欢单曲');
      if (act === 'done' || act === 'replay') {
        var dialog = document.querySelector('.quickRate.justHeard');
        if (dialog && dialog !== previousDialog) record(view, act === 'done' ? '标记已听' : '重听');
      }
    });
  }, true);

  document.addEventListener('submit', function (event) {
    var form = event.target;
    if (!lastPage || !form.matches || !form.matches('dialog.quickRate form.rateForm')) return;
    var view = lastPage;
    pending.set(event, function () {
      if (!form.isConnected) record(view, '保存评分');
    });
  }, true);
})();
