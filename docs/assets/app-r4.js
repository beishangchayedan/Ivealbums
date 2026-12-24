'use strict';
window.IveStart = function () {
// 只读取专辑的 id、a、n、tags、y、chapters。分类与推荐不依赖页面或播放器状态。
const { styleGroups, similarAlbums, relatedReason } = (() => {
  // 单独匹配每个标签，避免把「另类嘻哈」算成另类摇滚，或把「车库摇滚」算成电子乐。
  const groups = [
    ['摇滚', /摇滚|J-Rock|Heartland|英伦入侵|后摇|原型朋克/],
    ['独立与另类', /^(华语)?(独立(?!民谣)|另类(?!R&B|嘻哈|金属|乡村))|垃圾摇滚|噪音|低保真|英伦摇滚|盯鞋|梦幻|Jangle Pop|后摇|Emo/],
    ['朋克与新浪潮', /朋克|新浪潮|哥特/],
    ['硬摇滚与金属', /硬摇滚|金属|NWOBHM/],
    ['迷幻与前卫', /迷幻|前卫|酸性?摇滚|艺术摇滚|交响摇滚|数学摇滚/],
    ['民谣与唱作', /民谣(?!采样)|唱作|乡村|Americana|美国根源/],
    ['流行', /流行|[JK]-Pop|City Pop|Jangle Pop|歌谣|涩谷系|成人当代/],
    ['R&B 与灵魂', /R&B|灵魂(?!采样)|新杰克摇摆|摩城复兴/],
    ['放克与迪斯科', /放克|迪斯科|P-Funk/],
    ['嘻哈与说唱', /嘻哈|说唱|G-Funk|武当系|恐怖核/],
    ['爵士与融合', /爵士(?!嘻哈)|波普|融合|波萨诺瓦/],
    ['电子与舞曲', /电子|EDM|浩室|UK车库|未来车库|合成器|舞曲|IDM|大节拍/],
    ['氛围与实验', /氛围|实验|先锋|后摇|IDM/],
    ['雷鬼与世界音乐', /雷鬼|世界音乐|牙买加|非洲|波萨诺瓦|弗拉门戈|拉丁|印度/]
  ];

  // 只用于排序的邻近风格。原标签及曲库记录一律保持原样。
  const neighbours = [
    /早期摇滚|摇滚先驱|英伦入侵|早期流行/,
    /蓝调摇滚|布鲁斯|根源摇滚|南方摇滚|乡村摇滚|Americana|Heartland/,
    /流行摇滚|软摇滚|钢琴摇滚|竞技场摇滚/,
    /前卫摇滚|艺术摇滚|交响摇滚|前卫金属|数学摇滚|后摇/,
    /艺术流行|实验流行|前卫流行|巴洛克流行/,
    /迷幻摇滚|迷幻流行|酸性?摇滚|^迷幻$/,
    /盯鞋|梦幻|噪音流行|噪音摇滚/,
    /^(硬核朋克|政治朋克|朋克|朋克摇滚|原型朋克|英伦朋克|流行朋克|艺术朋克)$/,
    /后朋克|新浪潮|哥特|舞曲朋克/,
    /垃圾摇滚|另类金属|重金属|硬摇滚/,
    /金属|NWOBHM/,
    /华语(独立)?摇滚|中国摇滚|粤语摇滚/,
    /华语流行|粤语流行|华语R&B|华语灵魂/,
    /民谣(?!采样)|唱作人/,
    /乡村|根源摇滚|Americana|美国根源/,
    /新灵魂|华语灵魂/,
    /另类R&B|实验R&B|电子R&B/,
    /当代R&B|新杰克摇摆/,
    /南方灵魂|孟菲斯灵魂|灵魂乐|摩城复兴|蓝眼灵魂|流行灵魂/,
    /放克|P-Funk|G-Funk/,
    /迪斯科|浩室|舞曲$|EDM|大节拍|UK车库/,
    /合成器|电子流行|新浪潮/,
    /未来车库|UK车库/,
    /未来车库|IDM|氛围电子|极简电子|实验电子|氛围/,
    /另类嘻哈|爵士嘻哈|器乐嘻哈|抽象嘻哈|采样艺术/,
    /东岸|硬核说唱|武当系/,
    /西岸|匪帮说唱|G-Funk/,
    /政治说唱|意识说唱/,
    /陷阱说唱|南部嘻哈|迷幻嘻哈/,
    /车库摇滚|^车库$|后朋克复兴/,
    /冷爵士|调式爵士|钢琴爵士|波普/,
    /声乐爵士|波萨诺瓦|爵士流行|民谣爵士/,
    /先锋爵士|精神爵士|自由爵士/,
    /融合爵士|电子爵士|当代爵士|爵士摇滚/,
    /雷鬼|非洲节拍|世界音乐/
  ];
  const broad = /^(流行|摇滚|电子|放克|R&B|嘻哈|爵士|民谣|另类|独立|实验|先锋|前卫|迷幻|J-Pop|K-Pop|J-Rock|华语流行|华语独立|华语摇滚|中国摇滚)$/;
  const skip = /^(现场|概念专辑|摇滚先驱|复古|宏大制作|电影原声|录音室革命|录音室实验|艺术|合唱|东岸|西岸)$/;
  const canonical = t => {
    const name = t.split('/')[0];
    return ({
      灵魂乐: '灵魂', 蓝调摇滚: '布鲁斯摇滚', 酸摇滚: '酸性摇滚',
      激流金属: '鞭击金属', Heartland摇滚: 'Heartland'
    })[name] || name;
  };

  // 同一风格内的精选组合。只有双方实际共享分类时才会加分。
  // 面板新入库的作品往往只有一个 R&B 标签，彼此不宜仅按发行年份排序。
  const listeningSets = [
    ['r1175', 'r1166', 'r1088', 'r1858', 'r1084', 'r2162', 'r1846'],
    ['r1413', 'pprocess', 'r1498', 'r1394', 'r1412', 'r1507', 'r1462'],
    ['r265', 'r235', 'r327', 'r391', 'r243', 'r247', 'r266'],
    ['r2080', 'r2100', 'r2086', 'r2104', 'r2081', 'r2096', 'r2092'],
    ['r255', 'r379', 'r1685', 'r261', 'r1689', 'r1681', 'r1698'],
    ['r431', 'r1710', 'r1718', 'r1726', 'r1680', 'r1722', 'r1734'],
    ['r1944', 'r1287', 'r896', 'r2280', 'r1734', 'r1742', 'r1048'],
    ['r2131', 'r892', 'r907', 'r1372', 'r1924', 'r2197'],
    ['r2187', 'r2214', 'r2100', 'r2272', 'r2181', 'r2189', 'r2087'],
    ['r2155', 'r2149', 'r2162', 'r2145', 'r1938', 'r2165', 'r2242'],
    ['r2292', 'r453', 'r383', 'r239', 'r1714', 'r315', 'r2013'],
    ['r311', 'r367', 'r319', 'r542', 'r447', 'r1279', 'r251'],
    ['r704', 'r605', 'r585', 'r633', 'r572', 'r546', 'r2104'],
    ['r298', 'r503', 'r576', 'r363', 'r538', 'r469', 'r474'],
    ['r1912', 'r866', 'r870', 'r762', 'r1132', 'r2092', 'r801'],
    ['r753', 'r752', 'r726', 'r721', 'r688', 'r862', 'r712'],
    ['r1237', 'r1183', 'r1275', 'r1971', 'r546', 'r1233', 'r1458'],
    ['r1519', 'r1595', 'r1191', 'r726', 'r2131', 'r1607', 'r976'],
    ['r1875', 'r1892', 'r554', 'r1929', 'r2088', 'r943', 'r1876'],
    ['r1925', 'r1924', 'r1971', 'r1323', 'r1418', 'r1967', 'r1417'],
    ['r1955', 'r1938', 'r1954', 'r1963', 'r1950', 'r1888'],
    ['r2224', 'r2264', 'r2304', 'r2223', 'r2300', 'r2131', 'r2197'],
    ['r2284', 'r2088', 'r2276', 'r2141', 'r1191', 'r1161', 'r1929'],
    ['r1515', 'r1247', 'r1398', 'r1319', 'r1170', 'r1503', 'r1408'],
    ['r1933', 'r1959', 'r1934', 'r1565', 'r969', 'r2150', 'r2238'],
    ['r2163', 'r2149', 'r1954', 'r1858', 'r2162', 'r2145', 'plove-deluxe'],
    ['r1394', 'povergrown', 'pprocess', 'ptake-me-apart', 'r1462', 'p333'],
    ['pkaleidoscope', 'pfreudian', 'pivory', 'r1412', 'r1507', 'pabsolutely', 'pgemini-rights'],
    ['pmalibu', 'pego-death', 'pgemini-rights', 'pisolation', 'r1498', 'r1377', 'pbirds-eye'],
    ['plove-deluxe', 'pvelvet-rope', 'r1858', 'r1084', 'r1846', 'r1203'],
    ['pconfessions', 'r1228', 'r1203', 'r1241', 'r1124', 'pvelvet-rope'],
    ['panti', 'r1591', 'r1450', 'r1507', 'p333', 'pjaguar-ii', 'r1303'],
    ['pwasteland', 'ptrapsoul', 'pover-it', 'r1402', 'r1398', 'r1507', 'plost-found'],
    ['pjaguar-ii', 'pbirds-eye', 'plost-found', 'pisolation', 'r1498', 'r1175']
  ];

  const artist = x => String(x.a || '').trim().toLowerCase();
  const tagsOf = x => Array.isArray(x.tags) ? x.tags : [];
  function styleGroups(x) {
    const tags = tagsOf(x);
    const names = groups.filter(([, rule]) => tags.some(t => rule.test(t))).map(([name]) => name);
    // Black Radio 的唯一标签是爵士嘻哈，原曲库另将它收在第 8 章爵士。
    if (x.a === 'Robert Glasper' && x.chapters?.includes(8) && tags.includes('爵士嘻哈')
        && !names.includes('爵士与融合')) names.push('爵士与融合');
    return names;
  }

  const profiles=new WeakMap();
  function profile(x) {
    if(profiles.has(x))return profiles.get(x);
    const raw = tagsOf(x);
    const profileData={
      x, artist: artist(x), groups: styleGroups(x), tags: raw.map(canonical),
      near: neighbours.map(rule => raw.findIndex(t => rule.test(t)))
    };
    profiles.set(x,profileData);return profileData;
  }
  function compare(left, right) {
    const shared = left.groups.filter(name => right.groups.includes(name));
    const same = left.artist && left.artist === right.artist;
    if (!shared.length && !same) return null;
    const common = [];
    let score = Math.min(shared.length, 3) * 8;
    left.tags.forEach((t, i) => {
      const j = right.tags.indexOf(t);
      if (j < 0 || skip.test(t)) return;
      const weight = (broad.test(t) ? 23 : 56) / (1 + 0.30 * (i + j));
      score += weight;
      common.push({ t, weight });
    });
    let bestNear = 0;
    left.near.forEach((i, k) => {
      const j = right.near[k];
      if (i >= 0 && j >= 0) bestNear = Math.max(bestNear, 25 / (1 + 0.3 * (i + j)));
    });
    score += bestNear;

    const { x } = left, y = right.x;
    // 年份和篇章只在已有风格关系的作品中用于区分先后，绝不独立构成推荐依据。
    if (shared.length) {
      const gap = Math.abs(x.y - y.y);
      if (Number.isFinite(gap)) score += 9 / (1 + gap / 7);
      score += Math.min(12, selected(y.id).length * 4);
      if (x.chapters?.some(c => y.chapters?.includes(c))) score += 2;
      for (const set of listeningSets) {
        const a = set.indexOf(x.id), b = set.indexOf(y.id);
        if (a < 0 || b < 0) continue;
        score += a === 0 ? 190 - 17 * b : b === 0 ? 49 : 26 - 2 * Math.abs(a - b);
      }
    }
    const matched = common.sort((a, b) => b.weight - a.weight)[0];
    const reason = same ? '同一艺人的另一张专辑'
      : matched ? '两张都归入「' + matched.t + '」'
      : '同属「' + shared[0] + '」';
    return { y, artist: right.artist, same, score, reason };
  }

  function relatedReason(x, y) {
    if (!x || !y || x === y || (x.id != null && x.id === y.id)) return '';
    return compare(profile(x), profile(y))?.reason || '';
  }
  const ranks=new Map();
  function similarAlbums(x, records, excludedIDs = new Set(), limit = 6) {
    if (!x || !Array.isArray(records) || !(limit >= 1)) return [];
    let ranked=ranks.get(x);
    if(!ranked){
      const left = profile(x);
      ranked = [];
      for (const y of records) {
        if(!y||x===y||(x.id!=null&&y.id===x.id))continue;
        const match = compare(left,profile(y));
        if(match)ranked.push(match);
      }
      ranked.sort((a,b)=>b.score-a.score);
      if(ranks.size>=12)ranks.delete(ranks.keys().next().value);
      ranks.set(x,ranked)
    }
    const chosen = [], seen = new Set();
    let more;
    for (const entry of ranked) {
      if(excludedIDs.has(entry.y.id))continue;
      if (entry.same) { if (!more) more = entry; continue; }
      const key = entry.artist || entry.y.id;
      if (seen.has(key)) continue;
      seen.add(key);
      chosen.push(entry);
      if (chosen.length >= limit) break;
    }
    // 先推荐不同艺人，同一艺人最多 1 张，并尽量放在第 4 位之后。
    if (more && (chosen.length < limit || more.score >= chosen[chosen.length - 1].score)) {
      const rank = chosen.filter(m => m.score > more.score).length;
      chosen.splice(Math.max(3, rank), 0, more);
    }
    return chosen.slice(0, limit).map(item => item.y);
  }
  return { styleGroups, similarAlbums, relatedReason };
})();


const ink={"back":"<svg aria-hidden=\"true\" focusable=\"false\" xmlns=\"http://www.w3.org/2000/svg\" width=\"19\" height=\"19\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.65\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M20.5 12h-17M10 5.5 3.5 12l6.5 6.5\"/></svg>","bookmark":"<svg aria-hidden=\"true\" focusable=\"false\" xmlns=\"http://www.w3.org/2000/svg\" width=\"17\" height=\"17\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.65\" stroke-linejoin=\"round\"><path d=\"M5.5 3.2h13v17.6L12 16.25l-6.5 4.55Z\"/></svg>","change":"<svg aria-hidden=\"true\" focusable=\"false\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"18\" height=\"18\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3.4 9a9.1 9.1 0 0 1 16.9-.6l.55 1.4M21 4.5v5.3h-5.3M20.6 15a9.1 9.1 0 0 1-16.9.6l-.55-1.4M3 19.5v-5.3h5.3\"/></svg>","check":"<svg aria-hidden=\"true\" focusable=\"false\" xmlns=\"http://www.w3.org/2000/svg\" width=\"17\" height=\"17\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"m4 12 5.25 5.25L20 6.5\"/></svg>","disc":"<svg aria-hidden=\"true\" focusable=\"false\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 36 36\" width=\"36\" height=\"36\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.35\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"18\" cy=\"18\" r=\"15.9\"/><path d=\"M5.35 19.25A12.7 12.7 0 0 1 16.2 5.43M8.65 17.05A9.5 9.5 0 0 1 15 9.12M30.65 16.75A12.7 12.7 0 0 1 19.8 30.57M27.35 18.95A9.5 9.5 0 0 1 21 26.88\"/><circle cx=\"18\" cy=\"18\" r=\"5.45\"/><circle cx=\"18\" cy=\"18\" r=\"1.42\" stroke=\"none\" fill=\"currentColor\"/></svg>","forward":"<svg aria-hidden=\"true\" focusable=\"false\" xmlns=\"http://www.w3.org/2000/svg\" width=\"19\" height=\"19\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.65\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3.5 12h17M14 5.5l6.5 6.5-6.5 6.5\"/></svg>","search":"<svg aria-hidden=\"true\" focusable=\"false\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"22\" height=\"22\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.65\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"10.4\" cy=\"10.4\" r=\"7.25\"/><path d=\"m15.7 15.7 5.4 5.4\"/></svg>","sleeve":"<svg aria-hidden=\"true\" focusable=\"false\" xmlns=\"http://www.w3.org/2000/svg\" width=\"208\" height=\"140\" viewBox=\"0 0 208 140\" fill=\"none\" stroke=\"#2e2b26\" stroke-linecap=\"round\" stroke-linejoin=\"round\">\n<g stroke-width=\".82\"><path d=\"M13 121q38-7 95-5m-77 8q22-3 87-6m-56 7q21-3 88-5m-30-3 42-.7\" opacity=\".59\"/></g>\n<g transform=\"rotate(-6 104 70)\">\n<path d=\"M27 13 133 19l-4 109-110-8Z\" fill=\"#f1eee7\" stroke-width=\"1.55\"/>\n<path d=\"m23 119 3-86 5-10m-3 93 2-76m3 37-1 42 68 5m12-102 15 2\" stroke-width=\".9\"/>\n<circle cx=\"139\" cy=\"67\" r=\"51\" fill=\"#23211f\" stroke=\"#23211f\" stroke-width=\"1.6\"/>\n<g stroke=\"#fcfaf5\" fill=\"none\"><circle cx=\"139\" cy=\"67\" r=\"49.80\" stroke-width=\"0.85\" opacity=\"0.88\"/><circle cx=\"139\" cy=\"67\" r=\"47.72\" stroke-width=\"0.38\" opacity=\"0.53\"/><circle cx=\"139\" cy=\"67\" r=\"45.64\" stroke-width=\"0.38\" opacity=\"0.53\"/><circle cx=\"139\" cy=\"67\" r=\"43.56\" stroke-width=\"0.38\" opacity=\"0.53\"/><circle cx=\"139\" cy=\"67\" r=\"41.48\" stroke-width=\"0.85\" opacity=\"0.53\"/><circle cx=\"139\" cy=\"67\" r=\"39.40\" stroke-width=\"0.38\" opacity=\"0.88\"/><circle cx=\"139\" cy=\"67\" r=\"37.32\" stroke-width=\"0.38\" opacity=\"0.53\"/><circle cx=\"139\" cy=\"67\" r=\"35.24\" stroke-width=\"0.38\" opacity=\"0.53\"/><circle cx=\"139\" cy=\"67\" r=\"33.16\" stroke-width=\"0.85\" opacity=\"0.53\"/><circle cx=\"139\" cy=\"67\" r=\"31.08\" stroke-width=\"0.38\" opacity=\"0.53\"/><circle cx=\"139\" cy=\"67\" r=\"29.00\" stroke-width=\"0.38\" opacity=\"0.88\"/><circle cx=\"139\" cy=\"67\" r=\"26.92\" stroke-width=\"0.38\" opacity=\"0.53\"/><circle cx=\"139\" cy=\"67\" r=\"24.84\" stroke-width=\"0.85\" opacity=\"0.53\"/><circle cx=\"139\" cy=\"67\" r=\"22.76\" stroke-width=\"0.38\" opacity=\"0.53\"/><circle cx=\"139\" cy=\"67\" r=\"20.68\" stroke-width=\"0.38\" opacity=\"0.53\"/><path d=\"M154.5 24.6L145.5 49.3\" stroke-width=\"0.56\" opacity=\".82\"/><path d=\"M156.3 22.1L146.2 48.4\" stroke-width=\"0.22\" opacity=\".82\"/><path d=\"M157.2 22.2L146.8 47.6\" stroke-width=\"0.56\" opacity=\".82\"/><path d=\"M156.9 24.9L147.6 46.8\" stroke-width=\"0.56\" opacity=\".82\"/><path d=\"M156.3 28.1L148.3 46.1\" stroke-width=\"0.22\" opacity=\".82\"/><path d=\"M156.7 29.1L149.1 45.3\" stroke-width=\"0.56\" opacity=\".82\"/><path d=\"M158.3 27.2L147.3 50.0\" stroke-width=\"0.56\" opacity=\".82\"/><path d=\"M160.5 24.6L148.0 49.3\" stroke-width=\"0.22\" opacity=\".82\"/><path d=\"M161.8 24.0L148.8 48.5\" stroke-width=\"0.56\" opacity=\".82\"/><path d=\"M161.5 26.2L149.6 47.8\" stroke-width=\"0.56\" opacity=\".82\"/><path d=\"M160.5 29.4L150.4 47.1\" stroke-width=\"0.22\" opacity=\".82\"/><path d=\"M160.4 31.2L151.2 46.5\" stroke-width=\"0.56\" opacity=\".82\"/><path d=\"M161.8 30.2L149.0 50.9\" stroke-width=\"0.56\" opacity=\".82\"/><path d=\"M164.3 27.8L149.8 50.3\" stroke-width=\"0.22\" opacity=\".82\"/><path d=\"M166.0 26.5L150.6 49.6\" stroke-width=\"0.56\" opacity=\".82\"/><path d=\"M166.0 28.0L151.5 49.0\" stroke-width=\"0.56\" opacity=\".82\"/><path d=\"M164.8 31.1L152.4 48.4\" stroke-width=\"0.22\" opacity=\".82\"/><path d=\"M164.0 33.4L153.3 47.8\" stroke-width=\"0.56\" opacity=\".82\"/><path d=\"M165.0 33.3L150.5 52.0\" stroke-width=\"0.56\" opacity=\".82\"/><path d=\"M167.5 31.3L151.4 51.4\" stroke-width=\"0.22\" opacity=\".82\"/><path d=\"M169.8 29.7L152.3 50.9\" stroke-width=\"0.56\" opacity=\".82\"/></g><circle cx=\"139\" cy=\"67\" r=\"16.2\" fill=\"#fbfaf5\"/><circle cx=\"139\" cy=\"67\" r=\"2.4\" fill=\"#2b2825\" stroke=\"none\"/><path d=\"M130 61q8-9 18-2m-14 16q5 3 11 0\" stroke-width=\"1.3\"/>\n<path d=\"m16 14 107-1.3-.1 44Q116 67 123 76l-.8 46L15 122Z\" stroke-width=\"1.8\" fill=\"#fbfaf6\"/>\n<path d=\"m19 17 100-1m-100 3.5-.4 97M20 119l97-.2M120 20v33m-1 29v32\" stroke-width=\".78\"/>\n<path d=\"M27 27q47-3 82-1l2 73-84 1Z\" stroke-width=\"1.15\"/>\n<path d=\"M28 66q9-10 23-8t24 6 34-7M29 74q11-10 21-9t22 4q21 6 38-6\" stroke-width=\".9\"/>\n<circle cx=\"69\" cy=\"48\" r=\"10\" fill=\"#8b3a3a\" stroke=\"none\"/><path stroke-width=\"0.6\" d=\"M28 75q14 -12 33 -6t47 -4\"/><path stroke-width=\"0.82\" d=\"M29 77q14 -11 33 -6t46 -4\"/><path stroke-width=\"1.04\" d=\"M30 79q14 -10 33 -6t45 -4\"/><path stroke-width=\"0.6\" d=\"M31 81q14 -9 33 -6t44 -4\"/><path stroke-width=\"0.82\" d=\"M28 83q14 -8 33 -6t47 -4\"/><path stroke-width=\"1.04\" d=\"M29 85q14 -7 33 -6t46 -4\"/><path stroke-width=\"0.6\" d=\"M30 87q14 -12 33 -6t45 -4\"/><path stroke-width=\"0.82\" d=\"M31 89q14 -11 33 -6t44 -4\"/><path stroke-width=\"1.04\" d=\"M28 91q14 -10 33 -6t47 -4\"/><path stroke-width=\"0.6\" d=\"M29 93q14 -9 33 -6t46 -4\"/><path stroke-width=\"0.82\" d=\"M30 95q14 -8 33 -6t45 -4\"/><path d=\"M28 107h36m-35 3 19-.2m54-3h7v5h-7z\" stroke-width=\"1.3\"/></g></svg>"};
// Some Android browsers support modern syntax but lack flatMap and newer built-ins.
function flattenBy(list, project){
 const result=[];
 for(const item of list) for(const value of project(item)) result.push(value);
 return result
}
const classics=window.LISTENING_CATALOG,editions=window.IVE_MONTHS||[],monthlyAlbums=flattenBy(editions,m=>m.albums);
const extra=window.IV_NEW||{items:[],sets:[]}, additions=extra.items.map(x=>({...x,added:true,chapters:[],tracks:x.tracks||[],trackCount:x.trackCount||0,group:x.alias||[],tags:x.tags||[],release:x.n,by:x.a,sub:'',playable:true,platform:x.platform||'网易云音乐'}));
const setByKey=new Map(extra.sets.map(s=>[s.id,s]));
function chinese(x,small=false){
 const name=window.IVE_DATA.searchNames[x.id];
 if(!name)return '';
 const [a,n]=name;
 const text=[n&&(!/^(同名专辑|同名唱片|首张专辑)$/.test(n)||!a)?n:'',a&&!(n||'').includes(a)?a:''].filter(Boolean).join(' · ');
 return text?'<small class="ivChinese'+(small?' chipName':'')+'" lang="zh-Hans">'+E(text)+'</small>':''
}
for(const x of [...classics,...monthlyAlbums,...additions]){
 const row=window.IVE_DATA.searchNames[x.id]||[];
 const [artist,title,aliases=[],a,n]=row;
 x.group=Array.from(new Set([...(x.group||[]),x.a,x.n,artist,title,...aliases].filter(Boolean)));
 if(a)x.a=a;
 if(n)x.n=n;
 if(x.added){const info=setByKey.get(x.set);x.group.push(info.title,info.place,info.group)}
}
const records=classics.concat(monthlyAlbums,additions),byId=new Map(records.map(x=>[x.id,x])),get=id=>byId.get(id),
 page=document.querySelector('#page'),book=document.querySelector('#book'),notice=document.querySelector('#notice');
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const E=escape,pad=n=>String(n).padStart(2,'0'),key='listening-archive-v1',dateKey=()=>{const d=new Date();return [d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-')};
const chapterNames=["I 摇滚创世纪","II 专辑艺术的觉醒","III 影像与奇观","IV 真实的重量","V 数字裂痕","VI 单曲时代的专辑","VII 隔离时期的歌声","VIII 即兴的哲学","IX 机器作为乐器","X 亲密的与手工的","XI 身体的智慧","XII 翻译即创造","XIII 全球与地方","XIV 我们自己的声音"];
const features=records.filter(x=>x.feature).sort((a,b)=>a.feature.issue-b.feature.issue||a.feature.order-b.feature.order);
const issues=['','年轻而不安','欲望与日常','爱里的主语'];
const filtered=(list,s)=>list.filter(x=>s==='all'||(s==='new'&&!heard(x))||(s==='done'&&heard(x))||(s==='wish'&&wished(x)));
let route='',resetTimer,undo=null,archiveReady=false,storageBad=false;
const C=window.IveCollection,diary=window.IveDiary;
const collectionKey='ivealbums:collection:v2',oldBookKey=key+':issues-v1:guest';
let lastSaved=null,readBlocked=false;
function restore(){
 const empty={v:2,heard:{},archivedHeard:{},wish:{},ratings:{},likes:{},weights:{},panels:{},book:{pins:[],mixes:[]},recent:[],today:null,vault:null};
 try{
  lastSaved=localStorage.getItem(collectionKey);
  const data=lastSaved??localStorage.getItem(key),v=data?JSON.parse(data):null;
  const savedBook=lastSaved?v.book:(JSON.parse(localStorage.getItem(oldBookKey)||'null')??v?.book);
  if(!lastSaved&&data!==null&&v?.v!==1)throw Error();
  if(lastSaved&&v?.v!==2)throw Error();
  if(v?.vault&&!diary.isCipher(v.vault))throw Error();
  readBlocked=false;
  const loaded={...empty,...(v?C.read(v,byId):{}),book:savedBook||empty.book,
   recent:Array.isArray(v?.recent)?v.recent.filter(r=>get(r?.id)&&Number.isInteger(r.day)):[],
   today:v?.today&&get(v.today.id)&&Array.isArray(v.today.skip)?v.today:null,
   opened:get(v?.opened)?v.opened:null,vault:v?.vault||null};
  return loaded
 }catch{readBlocked=storageBad=true;return empty}
}
if(!Array.isArray(window.IVE_MONTHS)){
  page.innerHTML='<p class="ivPending" role="alert">月刊数据未载入。请刷新重试。</p>';return
 }
let state=restore();
const heard=x=>state.heard[x.id],wished=x=>state.wish[x.id],lookup=x=>x.tracks||[];
const day=()=>Math.floor(Date.parse(dateKey()+'T00:00:00Z')/86400000);
function tell(msg,rev=false,askId=''){
 clearTimeout(resetTimer);notice.hidden=false;
 notice.innerHTML='<span>'+E(msg)+'</span>'+(askId?'<button data-personal="rate" data-id="'+E(askId)+'">评分</button>':'')+(rev?'<button data-act="undo">撤销</button>':'');
 resetTimer=setTimeout(()=>notice.hidden=true,6000)
}
function persist(){
 if(readBlocked){tell('未能读取原有记录，已暂停写入。请检查浏览器权限或重载。');return false}
 try{
  if(localStorage.getItem(collectionKey)!==lastSaved){tell('其他页面已更新唱片集，请刷新后再试。');return false}
  const raw=JSON.stringify(state);
  localStorage.setItem(collectionKey,raw);lastSaved=raw;return true
 }catch{storageBad=true;tell('本次更改无法保存。请检查浏览器的存储空间和权限。');return false}
}
function applySnapshot(next){
 const old=state;
 state=next;
 if(!persist()){state=old;return false}
 return true
}
diary.init({
 read:()=>state.vault,get,notify:tell,refresh,
 save(cipher,expected){
  if(JSON.stringify(expected??null)!==JSON.stringify(state.vault??null))return false;
  if(!applySnapshot({...state,vault:cipher}))return false;
  undo=null;return true
 }
});
function daily(force=false){
 const current=get(state.today?.id);
 if(!force&&state.today?.date===dateKey()&&current)return current;
 const all=records.filter(x=>!x.month&&x.playable);
 const newOnes=all.filter(x=>!heard(x)),skip=(state.today?.date===dateKey()?state.today.skip:[])||[];
 if(force&&current)skip.push(current.id);
 const pool=newOnes.filter(x=>!skip.includes(x.id)),base=pool.length?pool:newOnes.length?newOnes:all;
 const todayNumber=day(),recent=new Set(state.recent.filter(x=>todayNumber-x.day<7).map(x=>x.id));
 let choices=base.filter(x=>!recent.has(x.id)&&x.a!==current?.a);
 if(!choices.length)choices=base.filter(x=>x.id!==current?.id);
 if(!choices.length)choices=base;
 let x=choices.find(wished);
 if(!x&&!state.today&&!Object.keys(state.heard).length)x=get('r1175');
 const favorites=choices.filter(x=>x.feature||x.blurb||selected(x.id).length);
 if(!x){let q=(day()+skip.length)%3!==0&&favorites.length?favorites:choices;x=q[(day()*73+skip.length*17)%q.length]}
 state.today={id:x.id,date:dateKey(),skip};state.recent=[{day:day(),id:x.id},...state.recent].slice(0,60);
 persist();return x
}
// Mobile selects 176px lists and 360px detail jackets. Always keep the original as a fallback.
const compactMode=innerWidth<900||navigator.deviceMemory<=2||!!navigator.connection?.saveData;
const offlineAssets=typeof window.ivSleeve==='function';
const pendingCovers=new Set(),localWatch=new Set(),fetchingCovers=new Map(),heldCovers=new Set();
let coverFrame=0,settleCovers=0,quickUntil=0,lastY=scrollY,lastScroll=0,lastTurn=-1000,scanFrame=0;
const margin=compactMode?115:360;
function fullArt(x){
 if(x.added)return x.art;
 if(x.month)return offlineAssets?'data:image/jpeg;base64,'+document.getElementById('month-'+x.id).textContent:x.cover;
 return offlineAssets?window.ivSleeve(x):x.cover
}
function artwork(x,full){
 if(offlineAssets)return fullArt(x);
 if(compactMode&&!full)return 'lite/'+x.id+'.webp';
 if(x.added||!compactMode&&(full||x.month))return fullArt(x);
 return 'thumbs/'+x.id+'.webp'
}
function visibleArt(img,range){
 if(!img.isConnected||img.closest('[hidden]'))return false;
 const r=img.getBoundingClientRect();
 return r.width>0&&r.height>0&&r.bottom>=-range&&r.top<=innerHeight+range&&r.right>=-range&&r.left<=innerWidth+range
}
function releaseArt(img){
 const stop=fetchingCovers.get(img);
 if(stop)stop();
 heldCovers.delete(img);
 img.removeAttribute('src')
}
function attachCover(img){
 if(!img.isConnected||img.hasAttribute('src'))return;
 const album=get(img.dataset.sleeve||img.dataset.cover);
 if(!album)return;
 const src=artwork(album,img.hasAttribute('data-large'));
 if(!src){if(offlineAssets)window.ivWaitCover(img,album);return}
 // Limit actual in-flight requests. A hung image may neither load nor fail.
 let finished=false,repeat=false,timeout;
 const done=()=>{
  if(finished)return;
  finished=true;clearTimeout(timeout);
  img.onload=img.onerror=null;fetchingCovers.delete(img);
  wakeCovers()
 };
 function failed(){
  if(!repeat&&img.isConnected){
   repeat=true;
   const other=fullArt(album);
   if(other&&other!==src){load(other);return}
   if(!offlineAssets&&src.indexOf('?')<0){load(src+'?retry=1');return}
  }
  done();img.removeAttribute('src');heldCovers.delete(img);img.dataset.jacketError='1'
 }
 function load(url){
  clearTimeout(timeout);timeout=setTimeout(failed,7200);img.src=url
 }
 img.onload=done;img.onerror=failed;img.decoding='async';img.loading='eager';
 heldCovers.add(img);if(compactMode&&heldCovers.size>17)scanArt();fetchingCovers.set(img,done);delete img.dataset.jacketError;load(src)
}
function wakeCovers(){
 if(coverFrame||!pendingCovers.size||fetchingCovers.size>=(compactMode?3:8))return;
 const wait=quickUntil-performance.now();
 if(wait>0){
  if(!settleCovers)settleCovers=setTimeout(()=>{settleCovers=0;wakeCovers()},Math.ceil(wait)+1);
 }else coverFrame=requestAnimationFrame(drawCovers)
}
function drawCovers(){
 coverFrame=0;
 if(quickUntil>performance.now()){wakeCovers();return}
 const until=performance.now()+4;
 for(const img of pendingCovers){
  if(fetchingCovers.size>=(compactMode?3:8))break;
  pendingCovers.delete(img);
  if(visibleArt(img,margin+5))attachCover(img);
  if(performance.now()>=until)break
 }
 wakeCovers()
}
function noticeImage(img,inside){
 if(inside&&img.isConnected&&!img.hasAttribute('src'))pendingCovers.add(img);
 else pendingCovers.delete(img)
}
const nearCover=typeof IntersectionObserver!=='function'?null:new IntersectionObserver(changes=>{
 for(const c of changes)noticeImage(c.target,c.isIntersecting||c.intersectionRatio>0);
 wakeCovers()
},{rootMargin:margin+'px'});
function scanArt(){
 if(scanFrame)return;
 scanFrame=requestAnimationFrame(()=>{
  scanFrame=0;
  if(!nearCover)for(const img of localWatch){if(book.hidden&&img.dataset.cover||img.hasAttribute('src'))continue;noticeImage(img,visibleArt(img,margin))}
  if(compactMode&&heldCovers.size>17){
   const gone=[];
   for(const img of heldCovers)if(!visibleArt(img,Math.max(225,innerHeight*.54)))gone.push(img);
   for(const img of gone)releaseArt(img)
  }
  wakeCovers()
 })
}
function observeArt(img){
 if(nearCover)nearCover.observe(img);
 else{localWatch.add(img);scanArt()}
}
function watchCovers(root,add){
 if(root.nodeType!==1)return;
 function single(img){
  if(add){observeArt(img);return}
  if(img.isConnected)return;
  pendingCovers.delete(img);localWatch.delete(img);nearCover?.unobserve(img);
  if(heldCovers.has(img))releaseArt(img)
 }
 const sel='img[data-sleeve],img[data-cover]';
 if(root.matches(sel))single(root);
 else if(root.firstElementChild)root.querySelectorAll(sel).forEach(single)
}
new MutationObserver(list=>{
 for(const op of list){
  for(const node of op.removedNodes)watchCovers(node,false);
  for(const node of op.addedNodes)if(node.isConnected)watchCovers(node,true)
 }
 if(!nearCover)scanArt()
}).observe(document.body,{subtree:true,childList:true,attributes:!nearCover,attributeFilter:!nearCover?['hidden']:undefined});
window.addEventListener('scroll',()=>{
 const now=performance.now(),y=scrollY,span=now-lastScroll;
 if(span<105&&Math.abs(y-lastY)>Math.max(86,span*4.7))quickUntil=now+87;
 lastY=y;lastScroll=now;
 if(!nearCover||compactMode&&heldCovers.size>17)scanArt()
},{passive:true});
window.addEventListener('resize',scanArt);
window.addEventListener('pageshow',scanArt);
window.addEventListener('online',()=>{
 document.querySelectorAll('img[data-jacket-error]').forEach(img=>noticeImage(img,visibleArt(img,margin)));
 wakeCovers()
});
window.addEventListener('beforeprint',()=>{
 if(!compactMode)document.querySelectorAll((book.hidden?'#page img[data-sleeve]':'#book img[data-cover]')+':not([src])').forEach(attachCover)
});
function notePageTurn(){
 const now=performance.now();
 quickUntil=compactMode&&now-lastTurn<230?now+110:0;
 lastTurn=now;lastScroll=0
}
function cover(x,high=false,full=false){
 const alt=x.a+'《'+x.n+'》专辑封面';
 const attrs=(full?' data-large':'')+(high&&full?' fetchpriority="high"':'')+' data-sleeve="'+x.id+'"';
 return '<span class="jacket"><span aria-hidden="true">'+E(x.n)+'</span><img alt="'+E(alt)+'" decoding="async"'+attrs+'></span>'
}

const href=x=>'#album/'+x.id;
function out(url,txt,cls='',x){
 return '<a class="'+cls+'" target="_blank" rel="noopener noreferrer" '+(x?'data-play="'+x.id+'" ':'')+'href="'+E(url)+'">'+txt+'</a>'
}
function wishButton(x){
 return heard(x)?'':'<button class="want" data-act="want" data-id="'+x.id+'" aria-pressed="'+!!wished(x)+'">'+(wished(x)?ink.bookmark+'已想听':ink.bookmark+'想听')+'</button>'
}
function status(x){
 return '<button class="mark '+(heard(x)?'on':'')+'" aria-pressed="'+!!heard(x)+'" data-act="done" data-id="'+x.id+'">'+(heard(x)?ink.check+'已听':'听完了')+'</button>'+wishButton(x)
}
function block(x,i=0,shelfSize){
 const saved=heard(x),inShelf=route==='shelf'&&saved;
 let note=wished(x)?'<small class="wishNote">想听</small>':'';
 if(inShelf){
  const date=new Date(saved.date),number=String(accessions.get(x.id)).padStart(3,'0');
  note='<span class="accession"><i>№ '+number+'</i><time>'+date.getFullYear()+'.'+pad(date.getMonth()+1)+'.'+pad(date.getDate())+'</time></span>'
 }
 const rating=route==='shelf'&&points(x)!==undefined?'<span class="shelfScore" aria-label="我的评分 '+points(x).toFixed(1)+'">'+points(x).toFixed(1)+'</span>':'';
 return '<article class="record"><a href="'+href(x)+'">'+cover(x,i<5)+note+'<span class="cardName">'+rating+E(x.n)+'</span><span class="cardMeta">'+E(x.a)+' <i>· '+x.y+'</i></span>'+chinese(x,true)+'</a><button aria-label="'+E(x.n)+(saved?' 已听，取消已听':' 标记听完')+'" class="quick '+(saved?'on':'')+'" data-id="'+x.id+'" data-act="done">'+(saved?inShelf&&saved.plays>1?'✓ 听过 '+saved.plays+' 次':'✓ 已听':'听完了')+'</button></article>'
}
const grid=list=>{
 const count=route==='shelf'?Object.keys(state.heard).length:0;
 return '<div class="rack">'+list.map((x,i)=>block(x,i,count)).join('')+'</div>'
};
const sec=(label,title,url,link)=>'<div class="sec"><h2>'+title+(label?'<i lang="en">'+E(label)+'</i>':'')+'</h2>'+(url?'<a href="'+url+'">'+link+ink.forward+'</a>':'')+'</div>';
const specialIssues=window.IVE_DATA.specialIssues.concat(extra.sets.map(s=>({
  title:s.title,no:s.no,section:s.section,category:s.category,intro:s.intro,
  picks:additions.filter(x=>x.set===s.id).map(x=>[x.id,x.note])
})));
const oldLeads=["《Ctrl》把母亲谈论控制的声音留在了唱片两头。SZA 在中间忙着猜别人的心思，拿自己的身材、年龄和别的女人比。等母亲重新开口，你已经陪一个年轻人把她听过无数次的道理，亲自弄糟了一遍。", "夜里跳舞的人也得吃早饭。麦克斯韦在《Urban Hang Suite》里写一场相逢，开场的器乐曲在唱片末尾有了回音。两个人能否在天亮以后继续相处，和一支舞曲能否慢下来，竟然成了同一个问题。舞池里只须合拍，过日子还得迁就彼此的钟点。", "说起一段没能开始的恋爱，中文很省事，三个字就够了，错过了。史蒂夫·莱西却把《Bad Habit》里那句迟来的领悟唱了又唱。对方有过好感，自己也动了心。每多唱一次，那个一直躲在省略号里的主语便清楚一点。"];
const issueBook=issues.slice(1).map((title,i)=>({
 no:i+1,title,category:'R&B',section:'R&B',intro:oldLeads[i],picks:features.filter(x=>x.feature.issue===i+1).map(x=>[x.id,x.feature.deck||capsules[x.id]])
})).concat(specialIssues);
const byNumber=n=>issueBook.find(z=>z.no===n);
const amount=z=>z.picks.reduce((n,[id])=>n+Number(!!heard(get(id))),0);
const topicIndex=new Map();
for(const z of issueBook)for(const [id] of z.picks){
 if(!topicIndex.has(id))topicIndex.set(id,[]);
 topicIndex.get(id).push(z)
}
const linkedTo=id=>(topicIndex.get(id)||[]).slice();
const labelIssue=z=>E(z.category)+'　'+pad(z.no);
for(const z of issueBook){
 if(z.section==='嘻哈与电子')z.section=z.category==='电子'?'电子与实验':'嘻哈';
 if(z.section==='摇滚与民谣')z.section=({10:'民谣与乡村',13:'朋克与重型',16:'民谣与乡村',25:'流行'})[z.no]||'摇滚';
 if(z.section==='爵士与灵魂')z.section=z.category.includes('爵士')?'爵士':z.category==='当代 R&B'?'R&B':'灵魂与放克';
}
const sections=['全部','华语与亚洲','流行','摇滚','民谣与乡村','爵士','R&B','灵魂与放克','嘻哈','电子与实验','朋克与重型','世界音乐'];
let issueSection='全部',issueSearch='';
const bookKey=()=>oldBookKey;
function validateBook(v){
 if(!v||!Array.isArray(v.pins)||!Array.isArray(v.mixes))throw Error('专题格式');
 const pins=[...new Set(v.pins.filter(n=>Number.isInteger(n)&&byNumber(n)))],seen=new Set();
 const mixes=v.mixes.map(m=>{
  if(!m||typeof m.uid!=='string'||!/^[a-z0-9-]{1,55}$/.test(m.uid)||seen.has(m.uid)||typeof m.title!=='string'||!m.title.trim()||m.title.length>72||!Array.isArray(m.ids)||!m.ids.length||m.ids.length>records.length||!m.ids.every(id=>get(id)))throw Error('专题内容');
  seen.add(m.uid);
  return {uid:m.uid,title:m.title.trim(),ids:[...new Set(m.ids)]}
 });
 return {pins,mixes}
}
function localBook(strict=false){
 try{return validateBook(state.book)}
 catch(e){if(strict)throw e;return {pins:[],mixes:[]}}
}
function commitBook(edit){
 try{
  const obj=localBook(true);edit(obj);
  if(!applySnapshot({...state,book:validateBook(obj)}))return false;
  undo=null;return true
 }catch{tell('专题未能保存，原有专题已保留。');return false}
}
function issueCards(list){
 return '<div class="issues curated">'+list.map(z=>{
  const n=amount(z),total=z.picks.length;
  const target=z.uid?'#mix/'+z.uid+'" data-mix="'+z.uid:'#issue/'+z.no+'" data-issue="'+z.no;
  return '<a href="'+target+'">'+cover(get(z.picks[0][0]))+
  '<span class="issueText"><i>'+(z.uid?'我的选辑':labelIssue(z))+'</i><b>'+E(z.title)+'</b><small>'+(n===total?'✓ 已集齐 '+total+' 张':n?'已听 '+n+' / '+total+' 张':total+' 张专辑')+'</small></span></a>'
 }).join('')+'</div>'
}
function railTitle(label,headline){return sec(label,headline,'#issues','全部 '+issueBook.length+' 期')}
function issuePreview(){
 const picks=[5,10,12,44,40,16].map(byNumber);
 return railTitle('Features','唱片专题')+issueCards(picks)
}
function asIssue(m){
 return {uid:m.uid,title:m.title,picks:m.ids.map(id=>[id,capsules[id]])}
}
function shelfIssues(){
 const local=localBook(),mine=local.mixes.map(asIssue),pins=local.pins.map(byNumber);
 const started=issueBook.filter(z=>!local.pins.includes(z.no)&&amount(z)>0).sort((a,b)=>{
  const done=z=>Number(amount(z)===z.picks.length),last=z=>Math.max(...z.picks.map(([id])=>heard(get(id))?.date||0));
  return done(a)-done(b)||last(b)-last(a)
 });
 return '<section class="myFeatures">'+
 '<div class="sec mixHead"><h2>我的专题<i lang="en">My selections</i></h2><div class="mixActions"><a href="#issues">全部 '+issueBook.length+' 期 '+ink.forward+'</a><button data-act="newMix">＋ 新建专题</button></div></div>'+
 (mine.length?issueCards(mine):'')+
 (pins.length?'<div class="pinnedList">'+issueCards(pins)+'</div>':'')+
 (started.length?'<div class="sec autoProgress"><h2>收听进度<i lang="en">By issue</i></h2></div>'+issueCards(started.slice(0,6))+
 (started.length>6?'<details class="moreProgress"><summary>再看 '+(started.length-6)+' 期</summary>'+issueCards(started.slice(6))+'</details>':''):'')+
 (!mine.length&&!pins.length&&!started.length?'<div class="mixFirst"><a href="#issues">＋ 从现有专题中添加</a></div>':'')+'</section>'
}
function issueText(z){
 if(!z.findText)z.findText=short([z.title,z.category,z.section,...z.picks.map(([id])=>{const x=get(id);return [x.n,x.a,x.sub,...(x.group||[]),...x.tags].join(' ')})].join(' '));
 return z.findText
}
// Use the catalogue's original option order and change handler.
function enhanceDepthPicker(){
 const original=page.querySelector('label.depthPick'), select=original?.querySelector('select');
 if(!select || !select.options.length || !HTMLElement.prototype.showPopover)return;
 const host=document.createElement('div'), trigger=document.createElement('button'), list=document.createElement('div');
 const label=select.getAttribute('aria-label')||'切换进阶风格', current=select.selectedIndex;
 const index=n=>String(n+1).padStart(2,'0');
 host.className='depthPick ivDepthPicker';
 trigger.type='button';trigger.className='ivDepthToggle';
 trigger.setAttribute('aria-label',label+'，'+select.options[current].text);
 trigger.setAttribute('aria-expanded','false');trigger.setAttribute('aria-haspopup','listbox');
 trigger.innerHTML='<i aria-hidden="true">'+index(current)+'</i>';
 trigger.append(original.querySelector('span'),original.querySelector('svg'));
 list.id='ivDepthOptions';list.setAttribute('role','listbox');list.setAttribute('aria-label',label);
 list.setAttribute('popover','auto');
 trigger.setAttribute('aria-controls',list.id);trigger.setAttribute('popovertarget',list.id);
 const options=Array.from(select.options,(option,i)=>{
  const el=document.createElement('div');el.tabIndex=-1;el.setAttribute('role','option');
  el.setAttribute('aria-selected',String(i===current));
  const no=document.createElement('i');no.setAttribute('aria-hidden','true');no.textContent=index(i);
  el.append(no,option.text);list.append(el);
  el.onclick=()=>choose(i);
  return el;
 });
 select.tabIndex=-1;select.setAttribute('aria-hidden','true');
 host.append(select,trigger,list);original.replaceWith(host);
 let active=current, stop;
 const visible=()=>list.matches(':popover-open');
 function position(){
  if(!trigger.isConnected){stop?.abort();return}
  const vv=window.visualViewport, width=vv?.width||innerWidth, height=vv?.height||innerHeight;
  const top=vv?.offsetTop||0,left=vv?.offsetLeft||0;
  const anchor=trigger.getBoundingClientRect(), edge=12, gap=7;
  const w=Math.min(460,width-2*edge);
  list.style.width=w+'px';
  list.style.left=Math.max(left+edge,Math.min(anchor.left,left+width-edge-w))+'px';
  const below=top+height-anchor.bottom-edge-gap, above=anchor.top-top-edge-gap;
  const up=below<Math.min(340,above);
  list.style.maxHeight=Math.max(80,up?above:below)+'px';
  list.style.top=(up?Math.max(top+edge,anchor.top-gap-list.offsetHeight):anchor.bottom+gap)+'px';
 }
 function focusAt(i){
  active=(i+options.length)%options.length;
  const el=options[active];el.focus({preventScroll:true});
  const box=list.getBoundingClientRect(),r=el.getBoundingClientRect();
  if(r.top<box.top+6)list.scrollTop+=r.top-box.top-6;
  else if(r.bottom>box.bottom-6)list.scrollTop+=r.bottom-box.bottom+6;
 }
 function choose(i){
  if(visible())list.hidePopover();
  if(i!==current){
   select.selectedIndex=i;
   select.dispatchEvent(new Event('change',{bubbles:true}));
  }
  page.querySelector('.ivDepthToggle')?.focus({preventScroll:true});
 }
 list.addEventListener('beforetoggle',e=>{
  trigger.setAttribute('aria-expanded',String(e.newState==='open'));
  if(e.newState==='closed'){stop?.abort();active=current}
 });
 list.addEventListener('toggle',()=>{
  if(!visible())return;
  position();focusAt(active);
  stop?.abort();stop=new AbortController();
  const opts={signal:stop.signal,passive:true};
  window.addEventListener('resize',position,opts);
  window.visualViewport?.addEventListener('resize',position,opts);
  window.addEventListener('scroll',()=>{if(visible())list.hidePopover()},opts);
  document.addEventListener('focusin',e=>{if(visible()&&!host.contains(e.target))list.hidePopover()},opts);
 });
 host.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey)return;
  const k=e.key, start=k==='Home', end=k==='End', opened=visible();
  if(opened&&k==='Escape'){e.preventDefault();list.hidePopover();trigger.focus({preventScroll:true});return}
  if(opened&&(k==='Enter'||k===' ')){e.preventDefault();choose(active);return}
  const rows=Math.ceil(options.length/2);
  const step={ArrowDown:1,ArrowUp:-1,ArrowLeft:-rows,ArrowRight:rows}[k];
  if(!step&&!start&&!end)return;
  e.preventDefault();
  active=start?0:end?options.length-1:opened?active+step:current;
  if(!opened)list.showPopover({source:trigger});
  focusAt(active);
 });
}

function enhanceIssueNav(){
 const strip=page.querySelector('.issueNav');
 if(!strip||strip.classList.contains('ivIssueNav'))return;
 const buttons=Array.from(strip.querySelectorAll('[data-choice]'));
 const selected=strip.querySelector('[aria-pressed=true]');
 if(!selected)return;
 strip.classList.add('ivIssueNav');strip.setAttribute('role','group');strip.setAttribute('aria-label','专题分类');
 const old=enhanceIssueNav.previous;enhanceIssueNav.previous=null;
 function reveal(item,animate=false){
  const box=strip.getBoundingClientRect(), r=item.getBoundingClientRect();
  const delta=r.left<box.left+6?r.left-box.left-6:r.right>box.right-6?r.right-box.right+6:0;
  if(delta)strip.scrollBy({left:delta,behavior:animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches?'smooth':'instant'});
 }
 if(old)strip.scrollLeft=old.scroll;
 reveal(selected);
 if(old&&old.choice!==selected.dataset.choice){
  const r=selected.getBoundingClientRect();
  selected.style.setProperty('--from-x',(old.x-r.left)+'px');
  selected.style.setProperty('--from-w',old.w+'px');
  selected.classList.add('ivSlide');
 }
 strip.addEventListener('click',e=>{
  if(!e.target.closest('[data-choice]'))return;
  const r=selected.getBoundingClientRect();
  enhanceIssueNav.previous={choice:selected.dataset.choice,x:r.left,w:r.width,scroll:strip.scrollLeft};
 });
 strip.addEventListener('focusin',e=>reveal(e.target,true));
 strip.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey)return;
  const i=buttons.indexOf(e.target),n=buttons.length;
  const next={ArrowLeft:(i+n-1)%n,ArrowRight:(i+1)%n,Home:0,End:n-1}[e.key];
  if(i<0||!Number.isInteger(next))return;
  e.preventDefault();buttons[next].focus({preventScroll:true});buttons[next].click();
 });
 if(typeof ResizeObserver==='function'){
  const observer=new ResizeObserver(()=>{
   if(strip.isConnected)reveal(selected);else observer.disconnect();
  });
  observer.observe(strip);
 }
}

function filterIssues(){
 const target=document.getElementById('issueMatches');if(!target)return;
 const words=issueSearch.trim().split(/\s+/).map(short).filter(Boolean);
 const found=issueBook.filter(z=>(issueSection==='全部'||z.section===issueSection)&&words.every(w=>issueText(z).includes(w)||String(z.no)===w||pad(z.no)===w)).reverse();
 target.innerHTML=found.length?issueCards(found):'<p class="noIssues">没有匹配的专题。<button data-act="resetIssues">看全部专题</button></p>';
 document.getElementById('matchCount').textContent=found.length+' 期';
}
function allIssues(){
 page.innerHTML='<section class="sectionTop issueIndex"><div class="issueTitle"><h1>唱片专题</h1><span id="matchCount" aria-live="polite"></span>'+
 '<input type="search" id="issueSearch" placeholder="搜专题、专辑或音乐人" autocomplete="off" aria-label="搜索专题、专辑或音乐人" value="'+E(issueSearch)+'"></div>'+
 '<div class="issueNav">'+sections.map(s=>'<button type="button" data-act="issueSection" data-choice="'+E(s)+'" aria-pressed="'+(issueSection===s)+'">'+E(s)+'</button>').join('')+'</div></section><div id="issueMatches"></div>'+about();
 document.getElementById('issueSearch').oninput=e=>{issueSearch=e.target.value;filterIssues()};filterIssues();enhanceIssueNav()
}
function pinIssue(n){
 const z=byNumber(n);if(!z)return;
 let added=false;
 if(!commitBook(obj=>{added=!obj.pins.includes(n);obj.pins=added?[n,...obj.pins]:obj.pins.filter(k=>k!==n)}))return;
 refresh();tell(added?'《'+z.title+'》已添加到我的专题':'已取消收藏，听歌记录已保留')
}
function issue(no,uid){
 const m=uid&&localBook().mixes.find(x=>x.uid===uid);
 const z=uid?(m&&asIssue(m)):byNumber(no);
 if(!z){if(uid)page.innerHTML='<div class="empty"><a href="#shelf">未找到这个专题，返回唱片集</a></div>';else allIssues();return}
 const count=amount(z),size=z.picks.length;
 if(!uid)rememberIssue(z);
 if(!uid&&z.no>3&&z.no<=120&&!z.picks[0][1]){
  const copyTicket=renderTicket;
  ensurePart('reasons/'+pad(z.no%12)).then(()=>{
   if(copyTicket!==renderTicket||route!=='issue/'+z.no)return;
   page.querySelectorAll('.issueRecord p').forEach((p,i)=>{if(z.picks[i]?.[1])p.textContent=z.picks[i][1]})
  }).catch(()=>{})
 }
 const list=z.picks.map(([id,reason],i)=>{
  const x=get(id);
  return '<article class="record issueRecord"><a href="'+href(x)+'">'+cover(x,i<3)+'<span class="issueRecordText"><i class="pieceNo">'+pad(i+1)+'</i>'+
  '<span class="cardName">'+E(x.n)+'</span><span class="cardMeta">'+E(x.a)+' <i>· '+x.y+'</i></span>'+chinese(x,true)+'</span></a>'+
  '<p>'+E(reason||capsules[id])+'</p><button data-act="done" data-id="'+x.id+'" class="quick '+(heard(x)?'on':'')+'" aria-label="'+E(x.n)+' '+(heard(x)?'取消已听':'标记听完')+'">'+(heard(x)?'✓ 已听':'听完了')+'</button></article>'
 }).join('');
 const others=issueBook.filter(v=>v!==z).sort((a,b)=>Number(b.section===z.section)-Number(a.section===z.section)||Math.abs(a.no-no)-Math.abs(b.no-no));
 const next=z.picks.find(([id])=>!heard(get(id)))||z.picks[0],pinned=localBook().pins.includes(z.no);
 const manage=uid?'<button data-act="editMix" data-mid="'+uid+'">编辑专题</button><button data-act="deleteMix" data-mid="'+uid+'">删除专题</button>':
 '<button data-act="pinIssue" data-no="'+z.no+'" aria-pressed="'+pinned+'">'+(pinned?'✓ 已加入我的专题':'＋ 添加到我的专题')+'</button>';
 if(m)document.title=m.title+' · Ivealbums';
 page.innerHTML='<div class="breadcrumb"><a class="back" href="'+(m?'#shelf':'#issues')+'">'+ink.back+(m?'我的专题':'全部专题')+'</a><a href="'+(m?'#issues':'#shelf')+'">'+(m?'全部专题':'我的唱片集')+' ↗</a></div>'+
 '<section class="issueLead"><div><span class="kicker">'+(m?'我的选辑':labelIssue(z))+'</span><h1>'+E(z.title)+'</h1>'+
 '<p class="dim">'+(count===size?'✓ 这一期已集齐 '+size+' 张':'已听 '+count+' / '+size+' 张')+(m?'':'<br><a href="'+deepHref(issueRoute.get(z.no).program.t)+'">'+E(issueRoute.get(z.no).program.t.group)+' · 进阶专题 '+ink.forward+'</a>')+'</p></div>'+
 '<div>'+(m?'':'<p class="issueBlurb">'+E(z.intro)+'</p>')+'<div class="mixActions"><a href="#album/'+next[0]+'">'+(count===size?'回到第一张':count?'继续听':'从第一张听起')+ink.forward+'</a>'+manage+'</div></div></section>'+
 '<div class="issueGrid">'+list+'</div>'+(m?'':deepTrail(z))+railTitle('More features','更多专题')+issueCards(others.slice(0,3))+about()
}
function deleteMix(uid){
 const m=localBook().mixes.find(x=>x.uid===uid);
 if(m&&confirm('删除专题《'+m.title+'》？专辑和听歌记录都会保留。')&&commitBook(o=>o.mixes=o.mixes.filter(x=>x.uid!==uid)))go('#shelf')
}
window.addEventListener('storage',e=>{if(e.key===bookKey()&&!document.getElementById('mixEditor')&&/^(shelf|issue\/|mix\/)/.test(route))refresh()});
function mixEditor(uid){
 if(document.getElementById('mixEditor'))return;
 const owner=bookKey(),start=localBook().mixes.find(m=>m.uid===uid);
 if(uid&&!start){tell('这个专题已被移除');return}
 const ids=start?[...start.ids]:[];
 const box=document.createElement('dialog');box.id='mixEditor';box.setAttribute('aria-labelledby','mixHeading');
 box.innerHTML='<div class="mixToolbar"><h2 id="mixHeading">'+(start?'编辑专题':'新建专题')+'</h2><button data-close aria-label="关闭专题编辑">×</button></div>'+
 '<label for="mixName">专题名称</label><input id="mixName" maxlength="72" autocomplete="off" placeholder="比如，夜班车上的唱片" value="'+E(start?.title||'')+'">'+
 '<div class="mixToolbar mixTabs"><button data-view="all" aria-pressed="true">选唱片</button><button data-view="chosen" aria-pressed="false">已选 <span id="pickCount"></span></button></div>'+
 '<input type="search" id="mixQuery" autocomplete="off" placeholder="搜专辑、歌手或年份" aria-label="搜索专辑、歌手或年份">'+
 '<div class="mixResults" tabindex="0" aria-label="唱片列表"></div><p role="alert" class="mixAlert"></p>'+
 '<div class="mixToolbar mixFoot"><span>保存在当前浏览器</span><button class="cta" data-act="saveMix">保存专题</button></div>';
 const el=s=>box.querySelector(s),query=el('#mixQuery'),name=el('#mixName'),list=el('.mixResults'),alert=el('.mixAlert');
 const startRoute=route;let view='all',limit=30,currentTerm='';
 const canLeave=()=>((name.value===(start?.title||''))&&JSON.stringify(ids)===JSON.stringify(start?.ids||[]))||confirm('放弃这次尚未保存的编辑？');
 function paint(){
  el('#pickCount').textContent=ids.length;
  const words=query.value.toLowerCase().trim().split(/\s+/).map(short).filter(Boolean);
  const chosen=view==='chosen';
  const source=chosen?ids.map(get):records.filter(x=>!words.length||words.every(w=>short([x.a,x.n,x.sub,x.y,...(x.group||[]),...x.tags].join(' ')).includes(w)));
  list.innerHTML=source.slice(0,limit).map((x,i)=>{
   const selected=ids.includes(x.id);
   return '<div class="pickerRow"><button type="button" data-pick="'+x.id+'" aria-pressed="'+selected+'">'+cover(x)+'<span class="pickAlbum"><b>'+E(x.n)+'</b><small>'+E(x.a)+' · '+x.y+'</small></span><span class="pickIcon">'+(chosen?'移除':selected?'✓':'＋')+'</span></button>'+
    (chosen&&i?'<button data-up="'+x.id+'" aria-label="上移 '+E(x.n)+'">↑</button>':'')+'</div>'
  }).join('')||'<p class="noIssues">'+(chosen?'还没有选唱片。':'换个名字再找找。')+'</p>';
  if(source.length>limit)list.insertAdjacentHTML('beforeend','<button class="mixMore" data-more>再看 '+Math.min(30,source.length-limit)+' 张</button>');
 }
 function switchMode(mode){
  view=mode;query.hidden=mode==='chosen';limit=30;list.scrollTop=0;
  box.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.view===view));paint()
 }
 query.oninput=()=>{limit=30;list.scrollTop=0;paint()};
 box.onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  const d=b.dataset;alert.textContent='';
  if('close'in d){if(canLeave())box.close();return}
  if(d.view){switchMode(d.view);return}
  if('more'in d){limit+=30;paint();return}
  if(d.pick||d.up){
   const id=d.pick||d.up,idx=ids.indexOf(id),y=list.scrollTop;
   if(d.up&&idx>0)[ids[idx-1],ids[idx]]=[ids[idx],ids[idx-1]];
   else if(d.pick){if(idx<0)ids.push(id);else ids.splice(idx,1)}
   paint();list.scrollTop=y;
   el('[data-pick="'+id+'"]')?.focus({preventScroll:true});return
  }
  if(d.act!=='saveMix')return;
  if(owner!==bookKey()||startRoute!==route){box.close();tell('当前身份或页面已改变，请重新打开专题。');return}
  const title=name.value.trim();
  if(!title){alert.textContent='先给专题起个名字。';name.focus();return}
  if(!ids.length){alert.textContent='至少选一张唱片。';switchMode('all');query.focus();return}
  const existing=localBook().mixes;
  if(existing.some(m=>m.uid!==uid&&m.title===title)){alert.textContent='我的专题中已有这个名字。';name.focus();return}
  if(uid&&JSON.stringify(existing.find(m=>m.uid===uid))!==JSON.stringify(start)){alert.textContent='这期专题已在另一页改动，请重新打开。';return}
  const next={uid:uid||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10),title,ids};
  if(!commitBook(o=>{o.mixes=[next,...o.mixes.filter(m=>m.uid!==uid)]})){alert.textContent='保存失败，请检查浏览器存储空间或权限。';return}
  box.close();
  if(route==='mix/'+next.uid)render();
  else go('#mix/'+next.uid)
 };
 box.oncancel=e=>{if(!canLeave())e.preventDefault()};
 box.onclose=()=>box.remove();
 document.body.appendChild(box);paint();box.showModal();name.focus()
}
function collectBook(v){
 const local=localBook(true),items=v?validateBook(v):{pins:[],mixes:[]};
 const seen=new Set(local.pins);let count=0;
 for(const n of items.pins)if(!seen.has(n)){count++;local.pins.push(n)}
 for(const m of items.mixes){
  if(local.mixes.some(a=>a.title===m.title&&String(a.ids)===String(m.ids)))continue;
  if(local.mixes.some(a=>a.uid===m.uid))m.uid=Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,9);
  local.mixes.push(m);count++
 }
 return {local,count}
}
function recordBadge(x){
 const z=linkedTo(x.id)[0];
 return z?'<a href="#issue/'+z.no+'">'+E(z.title)+' ↗</a>':''
}
function completeAlert(x){
 if(route.startsWith('mix/')){
  const own=localBook().mixes.find(m=>m.uid===route.split('/')[1]);
  if(own&&own.ids.every(id=>heard(get(id))))return '《'+own.title+'》'+own.ids.length+' 张已集齐';
 }
 const z=linkedTo(x.id).sort((a,b)=>Number(route==='issue/'+b.no)-Number(route==='issue/'+a.no)).find(z=>amount(z)===z.picks.length);
 if(z)return '《'+z.title+'》'+z.picks.length+' 张已集齐';
 return Object.keys(state.heard).length===1?'《'+x.n+'》是你收藏的第一张唱片':'《'+x.n+'》已收入唱片集'
}
function safetyPanel(){
 return '<details class="savePanel"><summary>站内收听记录与备份</summary><p>记录仅在这个浏览器中保存。加密备份包含已听、想听、个人专题、评分、分项评分、重听记录、喜欢的单曲和听后记。支持导入旧版备份。换网址或设备前请先导出。</p><div class="safety"><div><button data-act="export">导出记录</button><button data-act="import">导入记录</button></div></div></details>'
}
const capsules={...window.IVE_DATA.capsules};
for(const x of additions)capsules[x.id]=x.note;
for(const x of monthlyAlbums)capsules[x.id]=x.copy;
let extended;
// Journal entries remain available in the editorial source.
const guides={"apple":{"title":"Apple Music 百佳","link":"https://100best.music.apple.com/us"},"rs":{"title":"滚石五百佳","link":"https://au.rollingstone.com/music/music-lists/best-albums-of-all-time-32520/"},"nme":{"title":"NME 百强","link":"https://www.nme.com/photos/the-500-greatest-albums-of-all-time-100-1-1426116"},"pf60":{"title":"Pitchfork 六十年代","link":"https://pitchfork.com/features/lists-and-guides/the-200-best-albums-of-the-1960s/"},"pf80":{"title":"Pitchfork 八十年代","link":"https://pitchfork.com/features/lists-and-guides/the-200-best-albums-of-the-1980s/"},"pf90":{"title":"Pitchfork 九十年代","link":"https://pitchfork.com/features/lists-and-guides/the-best-albums-of-the-1990s/"},"pf10":{"title":"Pitchfork 2010 年代","link":"https://pitchfork.com/features/lists-and-guides/the-200-best-albums-of-the-2010s/"}};
const picksById={"r255":["apple","rs","nme"],"r260":["pf60"],"r261":["apple","pf60"],"r266":["pf60"],"r267":["rs","nme","pf60"],"r268":["apple","rs","pf60"],"r269":["rs","nme","pf60"],"r271":["rs","nme"],"r272":["apple","rs","nme","pf60"],"r276":["pf60"],"r277":["apple","rs","nme","pf60"],"r278":["rs","nme","pf60"],"r282":["apple","rs","nme","pf60"],"r288":["nme","pf60"],"r289":["rs","nme","pf60"],"r293":["apple","rs","pf60"],"r294":["pf60"],"r302":["pf60"],"r306":["apple","rs","pf60"],"r307":["pf60"],"r311":["apple","rs","pf60"],"r315":["pf60"],"r319":["pf60"],"r323":["pf60"],"r327":["pf60"],"r335":["nme","pf60"],"r339":["pf60"],"r343":["pf60"],"r347":["pf60"],"r355":["pf60"],"r359":["nme","pf60"],"r363":["pf60"],"r367":["nme","pf60"],"r371":["pf60"],"r375":["pf60"],"r379":["pf60"],"r383":["pf60"],"r387":["pf60"],"r425":["apple","nme"],"r447":["apple","rs","nme"],"r452":["apple","rs","nme"],"r457":["apple","rs","nme"],"r462":["apple","rs","nme"],"r479":["nme"],"r480":["apple","rs"],"r500":["apple"],"r508":["apple","rs","nme"],"r509":["apple","rs"],"r513":["nme"],"r525":["apple"],"r534":["apple"],"r546":["nme"],"r550":["apple"],"r555":["apple","nme"],"r563":["rs","nme"],"r567":["apple","rs","nme"],"r572":["apple","rs","nme"],"r581":["apple","rs","nme"],"r585":["rs"],"r589":["apple"],"r601":["nme"],"r605":["nme"],"r617":["nme"],"r629":["rs"],"r633":["apple","rs","nme"],"r637":["nme"],"r678":["apple","rs","nme","pf80"],"r683":["nme","pf80"],"r687":["pf80"],"r688":["pf80"],"r689":["apple","rs","nme","pf80"],"r690":["apple","rs","pf80"],"r695":["pf80"],"r696":["pf80"],"r717":["apple","pf80"],"r721":["apple","rs","pf80"],"r722":["pf80"],"r727":["apple","pf80"],"r735":["nme","pf80"],"r743":["pf80"],"r748":["apple","pf80"],"r752":["pf80"],"r753":["apple","pf80"],"r757":["nme","pf80"],"r758":["apple","pf80"],"r762":["pf80"],"r763":["apple","pf80"],"r768":["pf80"],"r772":["pf80"],"r776":["pf80"],"r784":["pf80"],"r788":["rs","pf80"],"r792":["pf80"],"r793":["apple","nme","pf80"],"r797":["pf80"],"r801":["pf80"],"r809":["apple","pf80"],"r813":["pf80"],"r817":["pf80"],"r821":["pf80"],"r825":["apple","pf80"],"r829":["apple","rs","nme","pf80"],"r837":["nme","pf80"],"r838":["nme","pf80"],"r842":["pf80"],"r846":["pf80"],"r850":["pf80"],"r854":["apple","pf80"],"r858":["nme","pf80"],"r862":["pf80"],"r866":["pf80"],"r870":["pf80"],"r888":["pf90"],"r892":["pf90"],"r896":["apple","rs","pf90"],"r897":["pf90"],"r901":["apple","rs","nme","pf90"],"r902":["nme","pf90"],"r907":["nme","pf90"],"r919":["apple","nme","pf90"],"r924":["pf90"],"r934":["nme","pf90"],"r938":["apple","rs","pf90"],"r944":["pf90"],"r948":["apple","pf90"],"r956":["pf90"],"r960":["apple","rs","nme","pf90"],"r964":["pf90"],"r969":["apple","pf90"],"r974":["nme"],"r975":["pf90"],"r976":["apple","pf90"],"r980":["apple"],"r984":["apple","rs","nme","pf90"],"r988":["apple","rs","pf90"],"r989":["pf90"],"r993":["apple","pf90"],"r997":["nme"],"r998":["apple","nme"],"r1002":["apple","pf90"],"r1006":["nme","pf90"],"r1010":["nme"],"r1014":["pf90"],"r1018":["nme","pf90"],"r1022":["nme","pf90"],"r1023":["apple","rs","nme","pf90"],"r1027":["pf90"],"r1031":["pf90"],"r1036":["apple","pf90"],"r1040":["pf90"],"r1044":["pf90"],"r1048":["pf90"],"r1052":["pf90"],"r1068":["pf90"],"r1080":["pf90"],"r1084":["apple","pf90"],"r1088":["apple","rs","nme","pf90"],"r1092":["pf90"],"r1096":["nme","pf90"],"r1100":["pf90"],"r1104":["apple","rs","pf90"],"r1108":["pf90"],"r1116":["pf90"],"r1124":["pf90"],"r1140":["nme"],"r1144":["pf90"],"r1161":["apple","rs"],"r1162":["nme"],"r1166":["apple","rs"],"r1183":["apple"],"r1187":["apple","rs"],"r1195":["apple","nme"],"r1275":["nme"],"r1279":["apple","rs","nme"],"r1331":["apple","pf10"],"r1356":["apple","rs","nme","pf10"],"r1360":["pf10"],"r1364":["pf10"],"r1368":["pf10"],"r1372":["pf10"],"r1376":["pf10"],"r1385":["apple"],"r1389":["pf10"],"r1390":["pf10"],"r1398":["apple","pf10"],"r1402":["pf10"],"r1406":["apple","pf10"],"r1407":["rs","pf10"],"r1408":["pf10"],"r1412":["pf10"],"r1413":["apple","pf10"],"r1417":["pf10"],"r1418":["pf10"],"r1422":["pf10"],"r1423":["apple"],"r1428":["apple","pf10"],"r1432":["pf10"],"r1436":["pf10"],"r1440":["pf10"],"r1444":["apple"],"r1445":["pf10"],"r1449":["apple","pf10"],"r1450":["apple","rs","pf10"],"r1454":["pf10"],"r1458":["apple","pf10"],"r1462":["pf10"],"r1466":["pf10"],"r1470":["pf10"],"r1474":["pf10"],"r1478":["pf10"],"r1482":["pf10"],"r1486":["pf10"],"r1490":["pf10"],"r1494":["pf10"],"r1498":["apple","pf10"],"r1502":["apple","pf10"],"r1507":["pf10"],"r1511":["apple","pf10"],"r1515":["apple"],"r1519":["pf10"],"r1523":["pf10"],"r1531":["apple"],"r1539":["pf10"],"r1591":["apple"],"r1680":["pf60"],"r1690":["pf60"],"r1726":["pf60"],"r1730":["pf10"],"r1767":["pf10"],"r1776":["apple"],"r1784":["pf10"],"r1813":["pf10"],"r1817":["pf10"],"r1846":["pf90"],"r1858":["pf90"],"pprocess":["pf10"],"plove-deluxe":["apple","pf90"],"pvelvet-rope":["pf90"],"pconfessions":["apple"],"panti":["apple","pf10"],"a1445732603":["nme","pf90"],"a701395363":["nme","pf80"],"a580708374":["apple","pf60"],"a1440837282":["nme","pf90"],"a177964575":["nme","pf60"],"a1440831636":["apple","pf80"],"a302943429":["apple","pf90"],"a1440846597":["nme","pf60"],"a574050396":["apple","pf80"],"a302077857":["nme","pf90"],"a1440714879":["apple","pf10"],"a1440758226":["nme","pf10"],"a1589236833":["pf90"],"a1469552026":["pf60"],"a1462213924":["pf10"],"a1524651063":["pf80"],"a1051022913":["pf10"],"a1440873068":["pf10"],"a1769721510":["pf90"],"a1455686798":["pf60"],"a1440923277":["pf90"],"a80815644":["pf80"],"a354800970":["pf10"],"a830083942":["pf80"],"a153019510":["pf90"],"a1094407338":["pf80"],"a393789238":["pf60"],"a1783197295":["pf10"],"a57937208":["pf90"],"a1443150912":["pf60"],"a1839148090":["pf10"],"a1440941776":["pf60"],"a905117516":["pf80"],"a919520252":["pf10"],"a1469578042":["pf60"],"a1442399872":["pf10"],"a1440747053":["pf80"],"a933585548":["pf60"],"a1234022242":["pf60"],"a1444213589":["pf90"],"a6769529005":["pf10"],"a518081279":["pf60"],"a626204707":["pf10"],"a726407617":["nme"],"a1440915686":["pf90"],"a1015769589":["pf60"],"a1444218854":["pf90"],"a1444178693":["pf10"],"a1691135003":["pf90"],"a716767448":["pf10"],"a162563989":["pf80"],"a1388413681":["pf90"],"a1320853683":["pf10"],"a1440764608":["pf10"],"a1173106678":["pf10"],"a986011611":["pf10"],"a1203295856":["pf10"],"a367788829":["pf10"],"a190392344":["pf90"],"a185985535":["pf60"],"a1664602251":["pf90"],"a580708520":["pf60"],"a74769392":["pf60"],"a1740845714":["pf80"],"a1622045624":["apple"],"a1533513577":["nme"],"a1440632803":["pf90"],"a1440866782":["apple"],"a911319255":["pf10"],"a140755569":["pf80"],"a1440841450":["apple"],"a1470464025":["pf10"],"a1488020290":["apple"],"a681237313":["pf10"],"a1440815323":["pf10"],"a1445667726":["apple"],"a1625866382":["apple"],"a1440848092":["pf10"],"a1372735578":["pf10"],"a799995884":["nme"],"a1440745549":["pf60"],"a1399202539":["pf10"],"a1138094621":["pf60"],"a1440859822":["pf10"],"a785719208":["pf10"],"a192480256":["pf60"],"a1248865596":["pf10"],"a1444104538":["pf60"],"a515449028":["pf10"],"a1154297137":["pf10"],"a1442864862":["pf60"],"a1715946508":["pf80"],"a971178450":["pf10"],"a1065975041":["pf60"],"a192745941":["pf80"],"a1475002920":["pf80"],"a1328551614":["pf10"],"a425059566":["pf10"],"a411842895":["pf10"],"a1053742064":["pf10"],"a1442836193":["pf60"],"a1450001113":["pf10"],"a1440818106":["pf10"],"a1456510195":["pf10"],"a1133782044":["pf10"],"a1440820988":["pf80"],"a1435546528":["pf10"],"a117018235":["pf80"],"a309677190":["pf90"],"a211676462":["pf80"],"a429316869":["pf10"],"a1443844653":["pf60"],"a258634938":["pf90"],"a6845817301":["pf80"],"a1469551646":["pf60"],"a1777307230":["pf90"],"a1813861028":["pf90"],"a520002126":["nme"],"a1443133185":["pf10"],"a832060615":["pf60"],"a1230526714":["pf90"],"a1443220479":["pf60"],"a1629181905":["pf80"],"a1193426815":["pf10"],"a1443533039":["pf60"],"a1497701141":["pf80"],"a799980711":["nme"],"a268522887":["pf90"],"a906136610":["pf90"],"a1524751068":["pf10"],"a826494813":["pf60"],"a1440834648":["pf80"],"a313345408":["pf90"],"a1018383064":["pf60"],"a1668437008":["pf80"],"a1443152697":["pf60"],"a520273579":["pf80"],"a1784316789":["pf10"],"a714558121":["pf60"],"a1749665545":["pf90"],"a1213453132":["pf10"],"a1812986267":["pf90"],"a453456287":["pf10"],"a726157248":["nme"],"a1877073621":["pf90"],"a310810412":["pf80"],"a81873103":["pf60"],"a1508621774":["pf90"],"a399211729":["pf90"],"a1675560159":["pf80"],"a20885553":["pf60"],"a721248274":["pf80"],"a1586500437":["pf10"],"a192812283":["pf90"],"a1440656068":["pf60"],"a909173677":["pf10"],"a1440644146":["pf90"],"a1440838775":["pf60"],"a885232946":["pf80"],"a1435812605":["pf80"],"a190514687":["pf60"],"a1564514397":["pf80"],"a290334563":["pf60"],"a1654811465":["pf90"],"a1706571318":["pf80"],"a711997145":["pf60"],"a1589270190":["pf90"],"a1660602019":["pf10"],"a300947363":["pf80"],"a724303425":["pf90"],"a186320155":["pf60"],"a515427828":["pf80"],"a1440839718":["pf10"],"a216662095":["pf80"],"a1436781118":["pf10"],"a1614256828":["pf80"],"a1440762537":["pf60"],"a1368156323":["pf10"],"a1526175563":["pf80"],"a1617046223":["pf90"],"a1443566849":["pf60"],"a1440764567":["pf80"],"a150364075":["pf60"],"a1444073507":["pf60"],"a1537809701":["pf10"],"a1028835855":["pf80"],"a1485050192":["pf90"],"a846162460":["pf90"],"a1454595364":["pf10"],"a309893729":["pf90"],"a1120325818":["pf90"],"a3242008":["pf80"],"a1840270927":["pf80"],"a263570527":["pf90"],"a170506766":["pf60"],"a1785241792":["pf10"],"a1618407715":["pf80"],"a1469575128":["pf60"],"a1502476612":["pf90"],"a1851163385":["pf90"],"a1440838993":["pf90"],"a968903924":["pf10"],"a558685692":["pf60"],"a258199307":["pf80"],"a1443616528":["pf90"],"a1443179202":["pf60"],"a1471399927":["pf80"],"a1827462634":["pf60"],"a1485059758":["pf10"],"a395918916":["pf80"],"a1890580956":["pf90"],"a1445093801":["pf60"],"a281074742":["pf90"],"a1196727792":["pf80"],"a256717097":["pf60"],"a63616899":["pf80"],"a1469582687":["pf60"],"a1440845400":["pf90"],"a714861155":["pf80"],"a1590072758":["pf90"],"a1423339042":["pf60"],"a1391898131":["pf10"],"a371769370":["pf80"],"a303229013":["pf60"],"a6830857209":["pf80"],"a806267243":["pf10"],"a260737609":["nme"],"a1447554595":["pf10"],"a1610301015":["pf90"],"a311570820":["pf90"],"a1440928854":["pf60"],"a1840296378":["pf10"],"a1031831705":["pf80"],"a926190405":["pf90"],"a1441162701":["pf10"],"a1443840333":["pf60"],"a1393146587":["pf90"],"a95911817":["pf80"],"a724050563":["pf90"],"a1472441105":["pf80"],"a314874253":["pf90"],"a1320234252":["pf80"],"a1443092485":["pf60"],"a529633909":["pf10"],"a81379263":["pf90"],"a1518271845":["pf80"],"a262624233":["pf80"],"a1440817005":["pf90"],"a1424641183":["pf10"],"a282971465":["pf80"],"a1443993070":["pf90"],"a1790539349":["pf60"],"a393789531":["pf10"],"a1453956129":["pf80"],"a723351765":["pf90"],"a723875837":["pf80"],"a1360297744":["pf60"],"a1721075471":["pf10"],"a1736650461":["pf90"],"a1781062549":["pf60"],"a1040968369":["pf80"],"a1651324003":["pf10"],"a6765559053":["pf90"],"a1524077428":["pf80"],"a1614037635":["pf80"],"a268557390":["pf60"],"a1440913414":["pf90"],"a1311639242":["pf10"],"a1554111548":["pf90"],"a1439276930":["pf60"],"a1440848808":["pf90"],"a1664589722":["pf60"],"a1443130618":["pf60"],"a1784790555":["pf80"],"a267427339":["pf80"],"a271361254":["pf90"],"a59401239":["pf60"],"a256097651":["pf80"],"a197210446":["pf80"],"a1656232371":["pf80"],"a1440843867":["pf80"],"a280175064":["pf90"],"a652038965":["pf10"],"a1444106058":["pf60"],"a981370459":["pf90"],"a1528512217":["pf60"],"a1429971639":["pf10"],"a265632476":["pf60"],"a6827360076":["pf90"],"a1318903981":["pf80"],"a967382746":["pf60"],"a332667010":["pf90"],"a1589252471":["pf10"],"a1629185300":["pf90"],"a1469578985":["pf60"],"a1621823222":["pf90"],"a79023568":["pf80"],"a289013081":["pf60"],"a892018539":["pf90"],"a251006541":["pf80"],"a192696351":["pf90"],"a220379166":["pf80"],"a1440876015":["pf60"],"a5506844":["pf90"],"a933583586":["pf60"],"a1443416614":["pf90"],"a1505810198":["pf10"],"a1440889477":["pf80"],"a1018518208":["pf80"],"a724777639":["pf60"],"a79773890":["pf90"],"a443085887":["pf80"],"a1488044164":["pf60"],"a997480334":["pf60"],"a1496934909":["pf80"],"a1591647717":["pf10"],"a1168166996":["pf90"],"a1030447122":["pf60"],"a1259271132":["pf60"],"a442164816":["pf80"],"a288167174":["pf90"],"a1694558201":["pf10"],"a1322069305":["pf80"],"a332165657":["pf90"],"a262208338":["pf60"],"a1484895061":["pf80"],"a724539305":["pf90"],"a1438440902":["pf80"],"a1450813475":["pf60"],"a1440925670":["pf90"],"a1440825417":["pf60"],"a1614602121":["pf80"],"a1444059812":["pf90"],"a216101627":["pf60"],"a684746326":["pf80"],"a1250228683":["pf90"],"a724403605":["pf60"],"a1558590143":["pf80"],"a150112402":["pf60"],"a49249888":["pf90"],"a1443845510":["pf60"],"a1812969997":["pf80"],"a1745717923":["pf10"],"a1553542062":["pf60"],"a49249797":["pf80"],"a1450008124":["pf90"],"a1018520424":["pf80"],"a1440887343":["pf10"],"a1443144709":["pf60"],"a1452634824":["pf80"],"a1880966670":["pf60"],"a1097595431":["pf60"],"a1440836169":["pf80"],"a1443164599":["pf60"],"a883276305":["pf10"],"a1442907937":["pf60"],"a403725691":["pf80"],"a1596850637":["pf10"],"a1444030624":["pf60"],"a892503890":["pf10"],"a1727652920":["pf60"],"a1272313113":["pf80"],"a1639156399":["pf10"],"a111190810":["pf60"],"a1443189179":["pf60"],"a1440832181":["pf10"],"a931104226":["pf80"],"a106225386":["pf60"],"a1443512910":["pf80"],"a203773381":["pf60"],"a1500818100":["pf80"],"a1435442616":["pf10"],"a974793635":["pf10"],"a51221050":["pf80"],"a164154166":["pf60"],"a447911188":["pf80"],"a281619447":["pf80"],"a257558067":["pf60"],"a1440916770":["pf10"],"a1442919400":["pf60"],"a93548793":["pf80"],"a1410812654":["pf10"],"a626208502":["pf60"],"a1227049864":["pf10"],"a207145771":["pf60"],"a1386727307":["pf10"],"a383364019":["pf80"],"a1895654870":["pf80"],"a693584837":["pf80"],"a1465968804":["pf60"],"a1209208698":["pf60"],"a864156360":["pf10"],"a995303638":["pf80"],"a820969262":["pf10"],"a1234738223":["pf60"],"a61616986":["pf80"],"a1440922029":["pf60"],"a1443130097":["pf10"],"a1290503336":["pf80"],"a1194785023":["pf60"],"a6815740504":["pf80"],"a1443829596":["pf60"],"a1854835848":["pf10"],"a1452840817":["pf80"],"a669854622":["pf10"],"a1720191004":["pf60"],"a281713749":["pf60"],"a1450438412":["pf10"],"a1444105522":["pf60"],"a1044831318":["pf80"],"a1440715246":["pf80"],"a983119568":["pf80"],"a1788542114":["pf60"],"a1833178030":["pf60"],"a63607785":["pf80"],"a1324319630":["pf10"],"a1313329534":["pf10"],"a1452852226":["pf60"],"a270246707":["pf80"],"a1439241418":["pf60"],"a1440943482":["pf80"],"a332852875":["pf80"],"a1586496309":["pf10"],"a1872419155":["pf80"],"a1388853738":["pf10"],"a1440947180":["pf60"],"a1751927386":["pf80"],"a723778170":["pf60"],"a1166241178":["pf10"],"a1135178050":["pf80"],"a1111704765":["pf10"],"a256609835":["pf60"],"a1675559869":["pf10"],"a1675502169":["pf60"],"a1760177641":["pf80"],"a993161423":["pf10"],"a1709762262":["pf10"],"a299826399":["pf80"],"a1442892074":["pf60"],"a355708784":["pf10"],"a1442996026":["pf60"],"a1570392464":["pf80"],"a318173213":["pf80"],"a975310963":["pf10"],"a1296521451":["pf60"],"a1421489180":["pf80"],"a1551053217":["pf60"],"a595552450":["pf10"],"a1196876429":["pf80"],"a724608454":["pf60"],"a723474259":["pf60"],"a1296860777":["pf80"],"a267829603":["pf80"],"a197973066":["pf60"],"a884998023":["pf10"],"a487155859":["pf60"]};
const selected=id=>picksById[id]||[];
const creditsByAlbum=new Map();
for(const [id,items] of Object.entries(picksById))for(const code of items){
 if(!creditsByAlbum.has(code))creditsByAlbum.set(code,[]);
 creditsByAlbum.get(code).push(id)
}
function noteFor(x){
 const z=extended[x.id];
 return E(z?.body||capsules[x.id]);
}
const sayings=window.IVE_DATA.sayings;
let notePosition=0,anchorDay='',noteDeck=[];
function setNotes(){
 const today=dateKey();if(anchorDay===today)return;
 const n=sayings.length/3,days=day()-Math.floor(Date.UTC(2026,11,18)/86400000);
 const start=((days%n+n)%n)*3;
 noteDeck=sayings.slice(start,start+3);
 anchorDay=today;notePosition=0
}
function dailyNote(){
 const [en,cn,name,source,url,breakAt]=noteDeck[notePosition];
 const original=breakAt?E(en.slice(0,breakAt).trim())+'<br>'+E(en.slice(breakAt).trim()):E(en);
 return '<button class="quoteArrow" data-act="backNote" aria-label="上一句">'+ink.back+'</button>'+
 '<figure class="quotation"><blockquote cite="'+E(url)+'"><p lang="en">'+original+'</p><p lang="zh-CN">'+E(cn)+'</p></blockquote>'+
 '<figcaption><a lang="en" title="'+E(source)+'" aria-label="'+E(name+'，'+source)+'" target="_blank" rel="noopener noreferrer" href="'+E(url)+'"><span aria-hidden="true">—</span> '+E(name)+'</a></figcaption></figure>'+
 '<button class="quoteArrow" data-act="nextNote" aria-label="下一句">'+ink.forward+'</button>'
}
function resetAtMidnight(){
 const now=new Date(),tomorrow=new Date(now);tomorrow.setHours(24,0,0,50);
 setTimeout(()=>{if(route==='today'&&!document.hidden&&dateKey()!==anchorDay)render(false);resetAtMidnight()},Math.max(tomorrow-now,1000))
}
resetAtMidnight();
const vinyl='<div class="blackDisc" aria-hidden="true"><div class="discCore"><span>Ive<i>albums</i></span><b></b><small>33 ⅓ &nbsp; · &nbsp; A</small></div></div>';
const neighbourCache=new Map();
function matchedList(x,limit=6){
 const stamp=x.id+'|'+limit+'|'+Object.keys(state.heard).join(',');
 if(neighbourCache.has(stamp))return neighbourCache.get(stamp);
 const excluded=new Set(Object.keys(state.heard));
 const choice=similarAlbums(x,records,excluded,limit);
 if(choice.length<limit)for(const y of similarAlbums(x,records,new Set(),limit))if(choice.length<limit&&!choice.includes(y))choice.push(y);
 if(neighbourCache.size>=20)neighbourCache.delete(neighbourCache.keys().next().value);
 neighbourCache.set(stamp,choice);
 return choice
}
function recommended(x){
 let selection=matchedList(x);
 return '<div class="rack suggestions">'+selection.map((y,i)=>block(y,route.startsWith("album/")?i+6:i).replace('</a><button','<span class="kin">'+E(relatedReason(x,y).replace(/^(两张都归入|同属)「(.+)」$/,'$2').replace('同一艺人的另一张专辑','同一艺人')).replace(/\//g,' · ')+'</span></a><button')).join('')+'</div>'
}
const chapterInfo=[{"name":"摇滚创世纪"},{"name":"专辑艺术的觉醒"},{"name":"影像与奇观"},{"name":"真实的重量"},{"name":"数字裂痕"},{"name":"单曲时代的专辑"},{"name":"隔离时期的歌声"},{"name":"即兴的哲学"},{"name":"机器作为乐器"},{"name":"亲密的与手工的"},{"name":"身体的智慧"},{"name":"翻译即创造"},{"name":"全球与地方"},{"name":"我们自己的声音"}];
const spotChapters=new Map([["r235",1],["r500",2],["r721",3],["r901",4],["r1279",5],["r1407",6],["r1578",7],["r255",8],["r1195",9],["r1291",10],["r447",11],["r1924",12],["r2000",13],["r2187",14]]);
let leadTimer;
function typesetLead(x){
 clearTimeout(leadTimer);
 const src=setFor.get(x.id);
 if(src&&!window.IVE_DATA.leads?.[x.id])leadTimer=setTimeout(()=>{
  ensurePart(src.replace('sets/','leads/')).then(()=>{
   const p=page.querySelector('[data-lead-id="'+x.id+'"]');
   if(p&&window.IVE_DATA.leads[x.id])p.textContent=window.IVE_DATA.leads[x.id]
  }).catch(()=>{})
 },quickUntil>performance.now()?135:0);
 return E(window.IVE_DATA.leads?.[x.id]||capsules[x.id]||x.note||'')
}
const styleCounts=new Map();
for(const x of records)for(const tag of x.tags)styleCounts.set(tag,1+(styleCounts.get(tag)||0));
function themeFor(x){
 if(!x)return {name:'',group:'',tag:''};
 const tag=x.tags.find(t=>styleCounts.get(t)>=6&&t.split('/')[0].length<=10)||'';
 const group=tag?'':styleGroups(x)[0]||'';
 return {name:tag.split('/')[0]||group,tag,group}
}
let activeTheme='';
function themeHeading(x){
 const choice=themeFor(x);
 return choice.name?sec('Similar albums','相似专辑','#style/'+x.id,E(choice.name)+'专题'):sec('Similar albums','相似专辑','#library','全部曲库')
}
function openTheme(x){
 if(activeTheme!==x?.id){
  activeTheme=x?.id||'';group=period=chapter=sourceFilter=term=fold='';filter='all';sortBy=0;display=36;
  const theme=themeFor(x);tag=theme.tag;group=theme.group;
 }
 document.body.dataset.view='library';library()
}
// 独立月刊。曲目和收藏与主曲库共用同一套编号。
function monthRange(m){
 const day=d=>'<time datetime="'+E(d)+'">'+E(d.replace(/-/g,'.'))+'</time>';
 return '<span class="monthRange">'+day(m.start)+' — '+day(m.end)+'</span>'
}
function monthBack(x){
 const m=editions.find(z=>z.slug===x.month);
 return '<a href="#monthly/'+m.slug+'">独立月刊 '+monthRange(m)+' ↗</a>'
}
function monthProgress(m){
 const n=m.albums.filter(heard).length;
 return n===m.albums.length?'本期已听完':n?'已听 '+n+' / '+m.albums.length:m.albums.length+' 张新作'
}
function monthEntry(m){
 if(!m)return '';
 return '<a class="monthEntry" href="#monthly/'+m.slug+'">'+
  '<span class="monthLabel">独立月刊 '+monthRange(m)+'</span>'+
  '<span class="monthTitle">'+E(m.title)+'</span>'+
  '<span class="monthStack" aria-hidden="true">'+m.albums.slice(0,4).map(x=>cover(x)).join('')+'</span>'+
  '<span class="monthGo">'+monthProgress(m)+ink.forward+'</span></a>'
}
function monthEssay(x){
 const m=editions.find(z=>z.slug===x.month);
 return '<section class="essay axisEssay" id="review"><div class="sec"><h2>独立月刊 '+monthRange(m)+'</h2><a href="#monthly/'+m.slug+'">本期选片 →</a></div>'+
 '<article><p>'+E(x.copy)+'</p></article><div class="monthSources">'+[x.source,x.more].filter(Boolean).map(([label,url])=>out(url,E(label)+' ↗','guideRef')).join('')+'</div></section>'
}
function monthPick(x,i){
 const song=x.tracks[x.pick-1];
 return '<article class="monthPick"><a class="monthArt" href="'+href(x)+'">'+cover(x,i===0,true)+'</a>'+
 '<div class="monthText"><div class="monthStamp"><time datetime="'+x.released+'">'+x.released.slice(5).replace('-','.')+'</time><span>'+E(x.tags[0])+'</span></div>'+
 '<h2><a href="'+href(x)+'">'+E(x.n)+'</a></h2><div class="monthBy">'+E(x.a)+'</div>'+
 '<p>'+E(x.copy)+'</p>'+
 '<div class="monthActions"><a class="monthSong" href="'+songHref(x,song)+'"><span>先听</span> '+E(song.t)+' '+ink.forward+'</a>'+
 '<a class="monthAll" href="'+href(x)+'">全 '+x.trackCount+' 首</a>'+wishButton(x)+(heard(x)?'<a href="'+href(x)+'">已听 ✓</a>':'')+'</div></div></article>'
}
function monthPage(id){
 const m=editions.find(z=>z.slug===id);
 if(!m){
  page.innerHTML='<section class="monthArchive"><a href="#today">← 今日推荐</a><h1>独立月刊</h1>'+
   (id?'<p role="status">未找到这一期。</p>':'')+
   (editions.length?editions.map(monthEntry).join(''):'<p>本月选片整理中。</p>')+'</section>'+about();
  return
 }
 document.title=m.title+' · 独立月刊 · Ivealbums';
 page.innerHTML='<section class="monthIssue"><nav class="monthNav"><a href="#today">'+ink.back+'今日推荐</a><a href="#monthly">月刊目录 '+ink.forward+'</a></nav>'+
 '<header class="monthMast"><div class="monthFolio">独立月刊 <i>№ '+pad(m.no)+'</i></div>'+
 '<h1>'+E(m.title)+'</h1>'+
 '<div class="monthDates">'+monthRange(m)+'<span class="monthProgress">'+monthProgress(m)+'</span></div>'+
 '<p>'+E(m.intro)+'</p></header>'+
 '<div class="monthList">'+m.albums.map(monthPick).join('')+'</div>'+
 '<nav class="monthNav monthEnd"><a href="#monthly">月刊目录</a><a href="#today">回到今日推荐 '+ink.forward+'</a></nav></section>'+about()
}

function home(){
 const x=daily(),f=x.feature,d=new Date(),recent=get(state.opened);
 const dateLabel=pad(d.getDate())+' '+['January','February','March','April','May','June','July','August','September','October','November','December'][d.getMonth()]+' '+d.getFullYear();
 setNotes(x);
 const shelf=records.filter(heard).sort((a,b)=>heard(b).date-heard(a).date).slice(0,6);
 const resume=homeTrail();
 page.innerHTML='<section class="lead"><div class="coverSide"><a href="'+href(x)+'" aria-label="查看 '+E(x.n)+' 的曲目">'+cover(x,true,true)+'</a></div>'+
 '<div class="leadText"><div class="eyebrow"><span>今日<em>推荐</em></span><time datetime="'+dateKey()+'">'+dateLabel+'</time></div>'+
 '<h1 data-cjk="'+(/[一-龥]/.test(x.n))+'" class="'+(x.n.length>26?'long':(x.n.length>15||x.n.replace(/[一-龥]/g,'aa').length>13?'medium':''))+'"><a href="'+href(x)+'">'+E(x.n).replace(/'|&#39;/g,'’')+'</a></h1><p class="who" data-cjk="'+(/[一-龥]/.test(x.a))+'">'+E(x.a)+'<span>'+x.y+'</span></p>'+chinese(x)+
 '<p class="linecopy" data-lead-id="'+x.id+'">'+typesetLead(x)+'</p>'+
 '<div class="actions"><a class="cta" href="'+href(x)+'">看曲目'+ink.forward+'</a>'+wishButton(x)+'<button class="ivSwap" data-act="next">'+ink.change+'换一张</button></div>'+
 (resume?'<div class="heroBottom">'+resume+'</div>':'')+'</div></section>'+
 monthEntry(editions[0])+
 '<aside class="dailyNote" id="dailyNote" aria-label="每日引文" aria-live="polite">'+dailyNote()+'</aside>'+
 (recent&&recent!==x&&!heard(recent)?'<div class="recap"><a href="'+href(recent)+'">刚才在听　'+E(recent.n)+' ↗</a>'+wishButton(recent)+'</div>':'')+
 themeHeading(x)+recommended(x)+
 (shelf.length?sec('My collection','最近入架','#shelf','唱片集')+grid(shelf):'')+
 issuePreview(x)+about()
}
function about(){
 return '<div class="credit"><a class="footerLogo" href="#today" aria-label="Ivealbums 首页">Ive<em>albums</em></a></div>'
}
// Search-only character folding. Displayed titles and platform queries stay intact.
const hanSearch=new Map([..."並亂亞伕佈佔併來侶侷係個們倖倣倫偉側傑傘備傢傳傷傾僅僕價儀儂儅儘償優儸兒內兩冊凈凱別刪則剋剎剛創劃劇劉劍勁動務勝勞勢勣勵勸匯區協卻厭參吋吳呂呎員唄唸問啞啟啣喚喪喫喬單嗎嘗噁噓噴噸噹嚮嚴囉囌國圍園圓圖團埡執堅報場塊塗塵墮墻壇壓壞夠夢夾奧奪妳婦婭媽嬌孃孫學宮實寧審寫寬寵寶將專尋對導層屬岡島峽嵒巖師帶幣幫幹幾庫廁廠廢廣廳張強彆彈彊彌彎彙彿徑從復徬恆恥悅悵惡惱愛慄慇態慘慣慮慶憂憊憑憤憶懇應懞懲懶懷懸懺懼戀戰戲扺抆挶捨捲掃掛採揚換揹搆損搖搶撐撫擁擇擊擋擔據擠擬擴擺攏攷敗敘敵數斷旂時晝暉暘暢暫暸曆曇曖書會朮東條楊楓業極榦榮槃構槍樂樑樓標樣樸樹樺橋機檔檢檯檸檻櫃欄權歐歡歲歷歸殘殺殼毀毬氣氾汍汎決沒沖浬涼淚淨淺減測湊湯準溫滅滯滾滿漢漸漿潑潔潛潤澀澤濃濛濟濱瀟瀧瀰灑灘灣為烏無煩熱燄燈燒燬爛爭爺爾牆牴牽狀猶獄獎獨獲獵獸獻玆珮現瑣瑪環瓊甦畢畫異當疊痠瘋療癥癮發盜盡監盤盧眾睏瞞瞭矇砲硃確碼磚磯礎礙礫祇祐祕禮禰禱稜種稱穀穌積穩穫窮竅竇竊競筆箇箏節範篠篤簡簽籃籐籤粵糰糲糾紀約紅紋納紐純紙級細終絃組結絕絡給絨統絲經綜綠綢維網綴綵綺綻緊緒線緣編緩練緻縣縫縯總績繃織繞繩繪繫繼續纍纏纔罰罷羅義習耑聖聞聯聰聲職聽聾肅脣脩脫腦腳膠膩膽臉臟臥臨臺與興舉舊艦艷茲莊莖華萊萬葉著葯蒼蓋蓮蔣蕎蕭薑薔薦薩藍藝藥蘇蘭處虛號螞螢蟲蟻蠅術衛衝衹裏補裝裡製複褲襬襯襲覈見規視親覺觀觸訂計訊討託記訪設許訴註証評詞詠詢試詩話該誇誌認誕誘語誠誡誤說誰課調談請諒論諭諸諾謀謂謊謙講謝謠證識譜譟議護譽讀變讓讚豐豔豬貓貝貞負貢貫責買費貼資賈賓賜賞賡賢質賬賴賽贅贈贊贖贛趕趙跡跼踫躍車軋軌軍軟軸較載輔輕輝輟輩輪輯轉辦辭辯農迴這連週進遊運過達違遙遜遞遠適遲遷選遺邁還邊郃郵鄉鄧鄭鄰鄺醜醫醬釀釋釘釦鈞鈣鈴鈺鉆鉗鉤銀銅銘銜銷銹鋒鋪鋼錄錘錢錨錯錶鍊鍵鎔鎗鎧鎮鏈鏡鏽鐘鐵鑑鑒鑽長門閃閉開閑閒間閤闆闊關阨陣陰陳陽隊階隕際隨險隱隻雖雙雜雞離難雲電霧靈靜鞦韆韋韓韻響頂項順須頌預頒頓頗領頤頭頻顆題額願顛類顧顫顯風颱颺飄飛飯飽飾餓餘館饒馬馭馴駐駒駕騰騷驅驗驚骯髒體髮鬆鬚鬧魚魯鮑鮮鱗鳥鳳鳴鴉鴿鵝鶴鷗鷹鹽麗麥麵麼黃點鼕齊齒齡齣龍龔"].map((ch,i)=>[ch,"并乱亚夫布占并来侣局系个们幸仿伦伟侧杰伞备家传伤倾仅仆价仪侬当尽偿优罗儿内两册净凯别删则克刹刚创划剧刘剑劲动务胜劳势积励劝汇区协却厌参寸吴吕尺员呗念问哑启衔唤丧吃乔单吗尝恶嘘喷吨当向严罗苏国围园圆图团垭执坚报场块涂尘堕墙坛压坏够梦夹奥夺你妇娅妈娇娘孙学宫实宁审写宽宠宝将专寻对导层属冈岛峡岩岩师带币帮干几库厕厂废广厅张强别弹强弥弯汇佛径从复旁恒耻悦怅恶恼爱栗殷态惨惯虑庆忧惫凭愤忆恳应蒙惩懒怀悬忏惧恋战戏抵擦局舍卷扫挂采扬换背构损摇抢撑抚拥择击挡担据挤拟扩摆拢考败叙敌数断旗时昼晖阳畅暂了历昙暧书会术东条杨枫业极干荣盘构枪乐梁楼标样朴树桦桥机档检台柠槛柜栏权欧欢岁历归残杀壳毁球气泛丸泛决没冲里凉泪净浅减测凑汤准温灭滞滚满汉渐浆泼洁潜润涩泽浓蒙济滨潇泷弥洒滩湾为乌无烦热焰灯烧毁烂争爷尔墙抵牵状犹狱奖独获猎兽献兹佩现琐玛环琼苏毕画异当叠酸疯疗症瘾发盗尽监盘卢众困瞒了蒙炮朱确码砖矶础碍砾只佑秘礼祢祷棱种称谷稣积稳获穷窍窦窃竞笔个筝节范筱笃简签篮藤签粤团粝纠纪约红纹纳纽纯纸级细终弦组结绝络给绒统丝经综绿绸维网缀彩绮绽紧绪线缘编缓练致县缝演总绩绷织绕绳绘系继续累缠才罚罢罗义习端圣闻联聪声职听聋肃唇修脱脑脚胶腻胆脸脏卧临台与兴举旧舰艳兹庄茎华莱万叶着药苍盖莲蒋荞萧姜蔷荐萨蓝艺药苏兰处虚号蚂萤虫蚁蝇术卫冲只里补装里制复裤摆衬袭核见规视亲觉观触订计讯讨托记访设许诉注证评词咏询试诗话该夸志认诞诱语诚诫误说谁课调谈请谅论谕诸诺谋谓谎谦讲谢谣证识谱噪议护誉读变让赞丰艳猪猫贝贞负贡贯责买费贴资贾宾赐赏赓贤质账赖赛赘赠赞赎赣赶赵迹局碰跃车轧轨军软轴较载辅轻辉辍辈轮辑转办辞辩农回这连周进游运过达违遥逊递远适迟迁选遗迈还边合邮乡邓郑邻邝丑医酱酿释钉扣钧钙铃钰钻钳钩银铜铭衔销锈锋铺钢录锤钱锚错表链键熔枪铠镇链镜锈钟铁监鉴钻长门闪闭开闲闲间合板阔关厄阵阴陈阳队阶陨际随险隐只虽双杂鸡离难云电雾灵静秋千韦韩韵响顶项顺须颂预颁顿颇领颐头频颗题额愿颠类顾颤显风台扬飘飞饭饱饰饿余馆饶马驭驯驻驹驾腾骚驱验惊肮脏体发松须闹鱼鲁鲍鲜鳞鸟凤鸣鸦鸽鹅鹤鸥鹰盐丽麦面麽黄点冬齐齿龄出龙龚"[i]]));
let searchNoise;
try{searchNoise=new RegExp('[\\s\\p{P}\\p{M}]','gu')}
catch{searchNoise=/[\s!-/:-@[-\x60{-~\u0300-\u036f\u2000-\u206f\u3000-\u303f，。？！：；]/g}
const [trad,simp]=window.IVE_DATA.han;
for(let i=0;i<trad.length;i++)if(!hanSearch.has(trad[i]))hanSearch.set(trad[i],simp[i]);
const short=s=>s.replace(/[\u3400-\u9fff]/g,ch=>hanSearch.get(ch)||ch).normalize('NFKD').toLowerCase().replace(searchNoise,'');
const hay=new Map(),songIndex=new Map();
function albumText(x){
 if(!hay.has(x.id))hay.set(x.id,[x.a,x.n,x.sub,...x.group,x.by,x.release,x.y,...x.tags,...groupMap.get(x.id)].map(v=>short(String(v??''))).join('|'));
 return hay.get(x.id)
}
let nextIndex=0,searchScheduled=false,titlesTimer=0;
function titleAt(x,i){
 const row=window.IV_TITLES?.[x.id]?.[i];
 if(!row)return lookup(x)[i];
 return Array.isArray(row)?{t:row[0],disc:row[1],no:row[2]}:{t:row,disc:1,no:i+1}
}
function queueSearch(){
 if(!window.IV_TITLES||searchScheduled||nextIndex===records.length)return;
 searchScheduled=true;
 const fill=()=>{
  searchScheduled=false;
  const list=document.getElementById('list');
  if(!list||!term||page.hidden)return;
  const until=performance.now()+5;
  do{
   const x=records[nextIndex++],rows=window.IV_TITLES[x.id]||lookup(x);
   songIndex.set(x.id,rows.map(r=>short(typeof r==='string'?r:Array.isArray(r)?r[0]:r.t)))
  }while(nextIndex<records.length&&performance.now()<until);
  if(nextIndex===records.length){list.ivSearch=false;paintList()}
  else queueSearch()
 };
 requestAnimationFrame(fill)
}
function searchPending(){
 const list=document.getElementById('list');
 if(window.IV_TITLES){queueSearch();return}
 if(list.ivSearch)return;
 list.ivSearch=true;
 setTimeout(()=>{
  if(!list.isConnected||!term||page.hidden){list.ivSearch=false;return}
  ensurePart('titles').then(()=>{
   list.ivSearch=false;queueSearch()
  },()=>{
   list.ivSearch=false;
   if(!list.isConnected||!term||page.hidden)return;
   const el=document.createElement('button');el.type='button';el.className='ivPending';
   el.textContent='歌曲检索加载失败，点此重试';el.onclick=()=>{el.remove();paintList()};
   list.querySelector('.ivPending')?.remove();list.prepend(el)
  })
 },180)
}

const modes=['all','new','done','wish'],labels=['全部','未听','已听','想听'];
let filter='all',term='',chapter='',tag='',period='',display=36,group='',fold='';
const groups=['R&B 与灵魂','流行','摇滚','爵士与融合','嘻哈与说唱','电子与舞曲','独立与另类','民谣与唱作','放克与迪斯科','迷幻与前卫','氛围与实验','朋克与新浪潮','硬摇滚与金属','雷鬼与世界音乐'];
const groupMap=new Map(records.map(x=>[x.id,Array.from(new Set([...(x.added?[setByKey.get(x.set).group]:[]),...styleGroups(x)]))]));
const tags=new Map(flattenBy(records,x=>x.tags).map(t=>[t,t.split('/')[0]]));
let sortBy=0;
const orders=[['收录顺序',null],['年代从新到旧',(a,b)=>b.y-a.y],['年代从早到晚',(a,b)=>a.y-b.y],['艺人名称',(a,b)=>a.a.localeCompare(b.a,'zh-CN')]];
function filters(list=records){
 const sorter='<label class="order"><select id="sortOrder" aria-label="曲库排序">'+orders.map(([label],i)=>'<option value="'+i+'" '+(sortBy===i?'selected':'')+'>'+label+'</option>').join('')+'</select></label>';
 const link=sourceFilter?'<div class="guideLinks">'+out(guides[sourceFilter].link,E(guides[sourceFilter].title)+' ↗','guideRef')+'</div>':'';
 return link+'<div class="filter">'+modes.map((k,i)=>'<button aria-pressed="'+(filter===k)+'" data-act="filter" data-mode="'+k+'">'+labels[i]+' <small>'+filtered(list,k).length+'</small></button>').join('')+sorter+'</div>'
}
document.addEventListener('change',ev=>{
 if(ev.target.id==='sortOrder'){sortBy=Number(ev.target.value);display=36;paintList();document.getElementById('sortOrder')?.focus({preventScroll:true})}
});
let sourceFilter='';
const fields=['group','tag','period','chapter','guide'];
const tagCompare=window.Intl&&Intl.Collator?new Intl.Collator('zh-CN').compare:(a,b)=>a.localeCompare(b);
const sortedTags=[...tags].sort((a,b)=>tagCompare(a[1],b[1]));
function facets(){
 const yearMin=Math.floor(Math.min(...records.map(x=>Number(x.y)))/10);
 const yearMax=Math.floor(Math.max(...records.map(x=>Number(x.y)))/10);
 const decades=Array.from({length:yearMax-yearMin+1},(_,i)=>[String(yearMax-i),(yearMax-i)*10+' 年代']);
 const chapters=chapterInfo.map((v,i)=>[String(i+1),v.name]).concat([['series','R&B 专题']]);
 const possible=new Set(flattenBy(records.filter(x=>!group||groupMap.get(x.id).includes(group)),x=>x.tags));
 const genres=sortedTags.filter(([t])=>possible.has(t));
 const sources=Object.entries(guides).filter(([k])=>creditsByAlbum.has(k)).map(([k,g])=>[k,g.title]);
 const data={group:['全部风格',groups.map(g=>[g,g]),group],tag:['细分曲风',genres,tag],period:['年代',decades,period],chapter:['篇章',chapters,chapter],guide:['榜单',sources,sourceFilter]};
 const down='<svg aria-hidden="true" width="13" height="13" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.35"><path d="m1.7 4 4.3 4.2 4.3-4.2"/></svg>';
 const tray=Object.entries(data).map(([key,[title,choices,v]])=>{
  const chosen=choices.find(a=>a[0]===v)?.[1]||title;
  return '<button type="button" data-act="fold" data-key="'+key+'" aria-controls="facetOptions" aria-expanded="'+(fold===key)+'" class="'+(v?'has':'')+'" title="'+E(chosen)+'"><span>'+E(chosen)+'</span>'+down+'</button>'
 }).join('');
 let row='';
 if(fold&&fields.includes(fold)){
  const [label,opts,v]=data[fold];
  const options=[['',fold==='group'?'全部风格':'全部'],...opts];
  row='<div class="picks" aria-label="'+label+'">'+options.map(([id,text])=>'<button type="button" data-act="facet" data-field="'+fold+'" data-value="'+E(id)+'" aria-pressed="'+(id===v)+'">'+E(text)+'</button>').join('')+'</div>'
 }
 document.getElementById('facets').innerHTML='<div class="tray">'+tray+(group||tag||period||chapter||sourceFilter?'<button data-act="resetFilters" class="reset">清除筛选</button>':'')+'</div><div id="facetOptions" class="subtray '+(fold==='tag'?'longTray':'')+'" '+(fold?'':'hidden')+'>'+row+'</div>'
}
document.addEventListener('keydown',ev=>{
 if(ev.key==='Escape'&&fold&&document.getElementById('facets')){
  const last=fold;fold='';facets();document.querySelector('[data-key="'+last+'"]')?.focus({preventScroll:true});
 }
});
// The magnifier and the catalogue have independent filters.
const browseState=new Map();
function useBrowser(view){
 if(route==='library'||route==='search'){
  browseState.set(route,{group,period,tag,chapter,sourceFilter,term,filter,display,sortBy})
 }
 if(view!=='library'&&view!=='search')return;
 const saved=browseState.get(view);
 activeTheme=fold='';
 if(saved)({group,period,tag,chapter,sourceFilter,term,filter,display,sortBy}=saved);
 else{sourceFilter=group=period=tag=chapter=term='';filter='all';display=36;sortBy=0}
}

// Only an opaque key travels with history. Queries live in this tab's memory.
// The global finder deliberately has no access to private playlists or notes.
const finderHistory=new Map();
let finderSeq=0,finderState=null,finderArtists=null;
function finderView(focus){
 const key=history.state?.finderKey||'entry',returning=finderHistory.has(key);
 finderState=finderHistory.get(key)||{q:'',tab:'all',limit:24,artist:''};
 finderHistory.set(key,finderState);
 if(finderHistory.size>48)finderHistory.delete(finderHistory.keys().next().value);
 term=finderState.q;
 const icon=document.querySelector('header .searchgo svg')?.outerHTML||'';
 page.innerHTML='<section class="ivFind" aria-labelledby="ivFindTitle"><header class="ivFindBar">'+
  '<h1 id="ivFindTitle">搜索</h1><div role="search" class="ivFindBox"><label for="query">'+icon+'</label>'+
  '<input type="search" spellcheck="false" autocorrect="off" autocapitalize="off" autocomplete="off" enterkeyhint="search" id="query" maxlength="180" aria-controls="list" aria-label="搜索专辑、音乐人、单曲或专题" placeholder="专辑、音乐人、单曲或专题" value="'+E(term)+'">'+
  '<button type="button" class="ivFindClear" aria-label="清空搜索" hidden><svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20"><circle r="9" cx="10" cy="10" fill="currentColor"/><path d="M6.5 6.5l7 7m0-7-7 7" stroke="white" stroke-width="1.5" stroke-linecap="round"/></svg></button></div>'+
  '<button type="button" class="ivFindExit" data-act="back">取消</button></header>'+
  '<div class="ivFindStatus" role="status" aria-live="polite"></div><div id="list" class="ivFindList"></div></section>';
 const input=document.getElementById('query'),list=document.getElementById('list'),clear=page.querySelector('.ivFindClear');
 const write=(q,artist='')=>{
  if(route!=='search'||!list.isConnected)return;
  input.value=term=q;
  Object.assign(finderState,{q,artist,tab:artist?'albums':'all',limit:24});
  finderPaint()
 };
 let composing=false;
 function check(){if(input.value!==term)write(input.value)}
 input.oncompositionstart=()=>{composing=true};
 input.oncompositionend=()=>{composing=false;check()};
 input.oninput=e=>{if(!composing&&!e.isComposing)check()};
 input.onkeydown=e=>{
  if(composing||e.isComposing||e.keyCode===229)return;
  if(e.key==='Enter'){e.preventDefault();check();input.blur()}
  if(e.key==='Escape'){
   e.preventDefault();
   if(input.value)write('');
   else page.querySelector('.ivFindExit').click()
  }
 };
 clear.onclick=()=>{write('');input.focus({preventScroll:true})};
 list.onclick=e=>{
  const b=e.target.closest('button[data-find]');
  if(!b)return;
  const kind=b.dataset.find;
  if(kind==='artist'){
   const artist=get(b.dataset.key)?.a;
   if(artist){write(artist,artist);scrollTo(0,0)}
   return
  }
  if(kind==='more'){
   const before=finderState.limit;
   finderState.limit+=24;finderPaint();
   list.querySelectorAll('.ivFindRows a,.ivFindArtists button,.rack article>a,.curated>a')[before]?.focus({preventScroll:true});
   return
  }
  finderState.tab=b.dataset.key;finderState.limit=24;finderPaint();
  list.querySelector('.ivFindModes button[aria-pressed=true]')?.focus({preventScroll:true})
 };
 finderPaint();
 if(focus&&!returning)input.focus({preventScroll:true})
}
function finderStart(){
 const stack=[5,6,125,44].map(byNumber).filter(Boolean);
 return '<div class="ivFindStart"><div class="ivFindHead"><h2>从专题开始</h2><a href="#issues">全部专题 '+ink.forward+'</a></div>'+
  '<div class="ivFindEditions">'+stack.map(z=>{
   const front=z.picks.slice(0,3).map(([id])=>cover(get(id))).reverse().join('');
   return '<a href="#issue/'+z.no+'"><span aria-hidden="true" class="ivFindStack">'+front+'</span><small>'+labelIssue(z)+'</small><b>'+E(z.title)+'</b></a>'
  }).join('')+'</div></div>'
}
function finderGroups(){
 if(finderArtists)return finderArtists;
 const groups=new Map();
 for(const x of records){
  const zh=window.IVE_DATA.searchNames[x.id]?.[0];
  let artist=groups.get(x.a);
  if(!artist){artist={x,zh:'',name:short(x.a),count:0};groups.set(x.a,artist)}
  artist.count++;
  if(zh&&!artist.zh){artist.zh=zh;artist.name+='|'+short(zh)}
 }
 finderArtists=Array.from(groups.values());return finderArtists
}
function finderPaint(){
 const list=document.getElementById('list');
 if(!list||!list.classList.contains('ivFindList')||!finderState)return;
 const status=page.querySelector('.ivFindStatus'),q=term.trim(),words=q.split(/\s+/).map(short).filter(Boolean);
 page.querySelector('.ivFindClear').hidden=!term;
 if(!q){status.textContent='';list.innerHTML=finderStart();return}
 // Preserve symbol-only names without triggering an all-record match.
 const keys=words.length?words:[q];
 const match=t=>keys.every(w=>t.includes(w));
 const s=finderState,loading=!!words.length&&nextIndex<records.length;
 if(loading)searchPending();
 const top=[],albums=[],songs=[],issueHits=new Set();
 const artists=finderGroups().filter(a=>match(words.length?a.name:a.x.a));
 for(const x of records){
  const fields=words.length?albumText(x):x.a+'|'+x.n;
  const missing=keys.filter(w=>!fields.includes(w));
  if(s.artist?x.a===s.artist:!missing.length){
   if(match(words.length?short(x.n):x.n)||short(window.IVE_DATA.searchNames[x.id]?.[1]||'')===keys.join(''))top.push(x);
   else albums.push(x);
   for(const z of topicIndex.get(x.id)||[])issueHits.add(z)
  }
  if(loading||!words.length||s.artist)continue;
  const names=songIndex.get(x.id)||[];
  for(let i=0;i<names.length;i++){
   const name=names[i];
   if(missing.length?!missing.every(w=>name.includes(w)):!keys.some(w=>name.includes(w)))continue;
   const song=titleAt(x,i);
   if(song)songs.push({x,song})
  }
 }
 const topics=[],also=[];
 for(const z of issueBook){
  if(match(words.length?short(z.title+' '+z.category+' '+z.section):z.title)||String(z.no)===q)topics.push(z);
  else if(issueHits.has(z))also.push(z)
 }
 const result={albums:top.concat(albums),artists,songs,issues:topics.concat(also)};
 const captions={albums:'专辑',artists:'音乐人',songs:'单曲',issues:'专题'};
 const kinds=Object.keys(captions),present=kinds.filter(k=>result[k].length);
 status.textContent=present.map(k=>captions[k]+' '+result[k].length).join('，')+(loading?' 正在搜索单曲':'');
 const ask='<div class="ivFindAsk"><button data-private="suggest" data-query="'+E(q)+'">建议收录</button>'+
  '<button data-private="add" data-query="'+E(q)+'">添加自己的唱片</button></div>';
 if(!present.length&&!loading){
  status.textContent='没有找到匹配的结果';
  list.innerHTML='<div class="ivFindNone"><p>没有找到「'+E(q)+'」</p>'+ask+'</div>';return
 }
 const tab=present.includes(s.tab)?s.tab:'all';
 let html='';
 if(present.length>=2&&!s.artist){
  html+='<div class="ivFindModes" role="group" aria-label="搜索范围">'+['all',...present].map(k=>'<button data-find="tab" data-key="'+k+'" aria-pressed="'+(tab===k)+'">'+(captions[k]||'全部')+'</button>').join('')+'</div>'
 }
 const single=present.length===1||tab!=='all';
 const show=k=>tab==='all'||tab===k;
 const priority=topics.length&&match(short(topics[0].title))?['issues','albums','artists','songs']:['albums','artists','songs','issues'];
 for(const k of priority){
  if(!show(k)||!result[k].length)continue;
  const limit=single?s.limit:k==='albums'?6:3;
  const items=result[k].slice(0,limit),n=result[k].length;
  const extra=n>limit&&!single?'<button data-find="tab" data-key="'+k+'">全部'+captions[k]+' '+ink.forward+'</button>':'';
  html+='<section class="ivFindGroup"><div class="ivFindHead"><h2>'+captions[k]+' <i>'+n+'</i></h2>'+extra+'</div>';
  if(k==='albums'&&n===1){
   const x=items[0];
   html+='<article class="record ivFindSingle"><a href="'+href(x)+'">'+cover(x)+
    '<span><b class="cardName">'+E(x.n)+'</b><span class="cardMeta">'+E(x.a)+' <i>· '+E(x.y)+'</i></span>'+
    chinese(x)+'</span>'+ink.forward+'</a></article>'
  }else if(k==='albums')html+=grid(items);
  if(k==='artists')html+='<div class="ivFindArtists">'+items.map(({x,zh,count})=>
   '<button type="button" data-find="artist" data-key="'+E(x.id)+'"><span><b>'+E(x.a)+'</b>'+(zh&&zh!==x.a?'<small>'+E(zh)+'</small>':'')+'</span><small>'+count+' 张专辑 '+ink.forward+'</small></button>').join('')+'</div>';
  if(k==='songs')html+='<div class="ivFindRows">'+items.map(({x,song})=>
   '<a class="songMatch" href="'+songHref(x,song)+'">'+cover(x)+'<span><b>'+E(song.t)+'</b><small>'+E(x.a)+' · '+E(x.n)+'</small></span>'+ink.forward+'</a>').join('')+'</div>';
  if(k==='issues')html+=issueCards(items);
  if(n>limit&&single)html+='<button type="button" class="ivFindMore" data-find="more">显示更多 ↓</button>';
  html+='</section>'
 }
 if(loading)html+='<div class="ivPending" role="status">正在搜索单曲…</div>';
 list.innerHTML=html
}

function library(focus=false){
 if(route==='search')return finderView(focus);
 queueSearch();
 page.innerHTML='<section class="libTop"><h1>曲库<i>Records</i></h1><label class="finder"><svg aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><circle cx="10.4" cy="10.4" r="7.25"/><path d="m15.7 15.7 5.4 5.4"/></svg><input id="query" type="search" autocomplete="off" aria-label="搜专辑、歌手、歌曲、年份" placeholder="搜专辑、歌手、歌曲、年份" value="'+E(term)+'"></label>'+trailLink(null)+'</section>'+
 extraBar()+'<div id="facets"></div><div id="list"></div>'+about();
 const input=document.querySelector('#query');
 const searchNow=()=>{if(term!==input.value){term=input.value;display=36;paintList()}};
 input.oninput=e=>{if(!e.isComposing)searchNow()};
 input.oncompositionend=searchNow;
 facets();paintList();if(focus)input.focus({preventScroll:true})
}
function paintList(update=false){
 if(route==='search')return finderPaint();
 const words=term.trim().split(/\s+/).map(short).filter(Boolean),found=[],also=[],matches=new Map();
 const waitingForSongs=words.length&&nextIndex<records.length;
 if(waitingForSongs)searchPending();

 for(const x of records){
  if((sourceFilter&&!selected(x.id).includes(sourceFilter))||(group&&!groupMap.get(x.id).includes(group))||(chapter&&(chapter==='series'?!x.feature:(!x.chapters.includes(+chapter)&&spotChapters.get(x.id)!==+chapter)))||(tag&&!x.tags.includes(tag))||(period&&!String(x.y).startsWith(period)))continue;
  if(!words.length){found.push(x);continue}
  const missing=words.filter(w=>!albumText(x).includes(w));
  if(!missing.length){found.push(x);continue}
  if(waitingForSongs)continue;
  const names=songIndex.get(x.id),track=words.length===1?names.findIndex(name=>name.includes(words[0])):names.findIndex(name=>missing.every(w=>name.includes(w)));
  if(track!==-1){also.push(x);matches.set(x.id,lookup(x)[track]||titleAt(x,track))}
 }
 found.push(...also);
 const res=filtered(found,filter);if(sortBy)res.sort(orders[sortBy][1]);
 const list=document.getElementById('list'),prev=list.ivList;
 if(prev)cancelAnimationFrame(prev.frame);
 const pos=!prev&&!update&&history.state?.offset>0?history.state.recordAt:null;
 if(!res.length){
  list.ivList={};
  const offer=extraOffer(term);
  if(waitingForSongs){list.innerHTML=offer+'<div class="ivPending" role="status">正在搜索歌曲…</div>';return}
  const limited=sourceFilter||group||chapter||tag||period||filter!=='all';
  const label=limited?(words.length?'在全库搜索「'+E(term.trim())+'」':'清除筛选'):'清空搜索';
  list.innerHTML=offer+filters(found)+'<div class="empty">没有符合条件的唱片。<button data-act="'+(limited?'clear':'clearTerm')+'">'+label+'</button></div>';
  return
 }
 const reuse=update&&prev?.rack;
 if(reuse){
  list.querySelector('.guideLinks')?.remove();
  list.querySelector('.filter').outerHTML=filters(found);
  list.querySelector('.more')?.remove()
 }else list.innerHTML=filters(found)+'<div class="rack"></div>';
 const rack=list.querySelector('.rack');
 const v=list.ivList={list,rack,res,matches,marks:new Map(),end:0,frame:0};
 if(res.length>display)list.insertAdjacentHTML('beforeend','<div class="more"><button data-act="more">显示更多　↓</button><button data-act="all">展开全部 '+res.length+' 张</button></div>');
 if(reuse){
  // A mark, undo, restore or storage event must not throw away the visible covers.
  const n=Math.min(display,res.length,Math.max(36,prev.end));
  const old=new Map();
  v.gap=Math.min(prev.gap||0,Math.max(0,n-36));
  for(let i=prev.gap||0;i<prev.end;i++)old.set(prev.res[i],rack.children[i]);
  for(let i=v.gap;i<prev.gap;i++)rack.firstElementChild.remove();
  const wanted=new Set(res.slice(0,n));
  for(const [x,node] of old){
   if(!wanted.has(x)||prev.marks.get(x)!==libraryMark(x)){
    node.remove();
    old.delete(x)
   }
  }
  let cursor=rack.children[v.gap]||null;
  for(let i=v.gap;i<n;i++){
   const x=res[i],card=old.get(x),flag=libraryMark(x);
   if(card){
    if(card===cursor)cursor=cursor.nextElementSibling;
    else rack.insertBefore(card,cursor);
    v.marks.set(x,flag)
   }else{
    const html=libraryCard(v,x,i);
    if(cursor)cursor.insertAdjacentHTML('beforebegin',html);
    else rack.insertAdjacentHTML('beforeend',html)
   }
  }
  v.end=n
 }
 // History restoration needs the clicked row, even after changing the album in detail.
 let at=pos?res.findIndex(x=>x.id===pos.id):-1;
 if(pos&&at<0)at=Math.min(pos.index,res.length-1);
 // Deep returns paint the saved neighbourhood first. Reserve the exact space
 // above it until those earlier rows are ready, including variable title heights.
 if(at>=180&&at<display&&Array.isArray(pos?.heights)&&pos.heights.length>=180&&pos.width===innerWidth){
  v.gap=v.end=Math.floor((Math.min(at,pos.heights.length)-72)/36)*36;
  rack.innerHTML=pos.heights.slice(0,v.end).map(h=>'<i style="height:'+Number(h)+'px" aria-hidden="true"></i>').join('')
 }
 appendLibrary(v,reuse?0:at>=0?Math.max(36,at+18-v.end):36);
 if(at>=0&&at<v.end){
  const card=rack.children[at];
  const adjust=left=>{
   if(!card.isConnected||page.hidden||list.ivList!==v)return;
   const delta=card.getBoundingClientRect().top-pos.top;
   if(Math.abs(delta)>1)scrollBy(0,delta);
   if(left)requestAnimationFrame(()=>adjust(left-1))
  };
  requestAnimationFrame(()=>adjust(2))
 }
}
function libraryPosition(dest){
 const v=document.getElementById('list')?.ivList;
 if(!v?.end||page.hidden||!scrollY)return null;
 const cards=v.rack.children;
 let i=dest.startsWith('#album/')?v.res.findIndex(x=>href(x)===dest||dest.startsWith(href(x)+'/')):-1;
 if(i<0||i>=v.end){
  let lo=0,hi=v.end-1;
  while(lo<hi){
   const mid=(lo+hi)>>1;
   if(cards[mid].getBoundingClientRect().bottom<innerHeight/2)lo=mid+1;
   else hi=mid
  }
  i=lo
 }
 const heights=i>=180?Array.from({length:i},(_,k)=>cards[k].offsetHeight):null;
 return {id:v.res[i].id,index:i,top:cards[i].getBoundingClientRect().top,width:innerWidth,heights}
}
function libraryMark(x){return heard(x)?2:wished(x)?1:0}
function libraryCard(v,x,i){
 v.marks.set(x,libraryMark(x));
 const html=block(x,i,0),track=v.matches.get(x.id);
 if(!track)return html;
 if(!track.url&&v.matches.size<=3){
  const file=moreFor.get(x.id)||setFor.get(x.id);
  if(file)setTimeout(()=>{
   if(!v.list.isConnected||v.list.ivList!==v)return;
   ensurePart(file).then(()=>{
    if(!v.list.isConnected||v.list.ivList!==v)return;
    const hit=lookup(x).find(s=>s.disc===track.disc&&s.no===track.no);
    const a=v.rack.querySelector('a.songMatch[href="'+songHref(x,track)+'"]');
    if(!hit||!a)return;
    const dest=trackTarget(x,hit,trackChoice(x));
    a.outerHTML=out(dest.url,dest.label+'《'+E(hit.t)+'》 ↗','songMatch',x);
    v.matches.set(x.id,hit)
   }).catch(()=>{})
  },260)
 }
 const service=track.url?trackTarget(x,track,trackChoice(x)):null;
 const song=service?out(service.url,service.label+'《'+E(track.t)+'》 ↗','songMatch',x):
   '<a href="'+songHref(x,track)+'" class="songMatch">定位《'+E(track.t)+'》 →</a>';
 return html.replace('href="'+href(x)+'"','href="'+songHref(x,track)+'"').replace('<button ',()=>song+'<button ')
}
function extendLibrary(){
 const v=document.getElementById('list')?.ivList;
 if(!v?.rack)return;
 cancelAnimationFrame(v.frame);
 if(v.res.length<=display)v.list.querySelector('.more')?.remove();
 appendLibrary(v)
}
function appendLibrary(v,count=36){
 const {list,rack,res}=v;
 if(!rack.isConnected||list.ivList!==v||page.hidden)return;
 const target=Math.min(display,res.length),stop=Math.min(target,v.end+count);
 let html='';
 while(v.end<stop){
  const i=v.end++;
  html+=libraryCard(v,res[i],i)
 }
 if(html)rack.insertAdjacentHTML('beforeend',html);
 if(v.gap&&!html&&count){
  const start=Math.max(0,v.gap-36),nodes=[];
  for(let k=start;k<v.gap;k++){
   html+=libraryCard(v,res[k],k);
   nodes.push(rack.children[k])
  }
  nodes[0].insertAdjacentHTML('beforebegin',html);
  nodes.forEach(e=>e.remove());
  v.gap=start
 }
 if(v.end<target||v.gap){
  rack.setAttribute('aria-busy','true');
  v.frame=requestAnimationFrame(()=>{
   const busy=performance.now()-lastScroll<90||navigator.scheduling?.isInputPending?.();
   appendLibrary(v,!busy&&v.end<target?72:36)
  })
 }else rack.removeAttribute('aria-busy')
}
function readChoice(key){
 try{return localStorage.getItem('ivealbums:pref:'+key)}catch{return null}
}
function rememberChoice(key,value){
 try{localStorage.setItem('ivealbums:pref:'+key,value)}catch{}
}
function defaultShelf(){
 const available={done:Object.keys(state.heard).length,wish:Object.keys(state.wish).length,
  rated:Object.keys(state.ratings).length,liked:Object.keys(state.likes).length,notes:!!state.vault};
 const selected=readChoice('shelf');
 if(Object.prototype.hasOwnProperty.call(available,selected)&&available[selected])return selected;
 return Object.keys(available).find(k=>available[k])||'done'
}
let shelfMode=defaultShelf();
function shelfCovers(){
 const ids=['r315','r974','r2131','r464','r255'];
 return '<nav class="shelfCovers" aria-label="封面选辑">'+ids.map(id=>{
  const x=get(id);
  return '<a href="'+href(x)+'" aria-label="'+E(x.a+'《'+x.n+'》')+'">'+cover(x,true)+'</a>'
 }).join('')+vinyl+'</nav>'
}
let shelfOrder='recent',accessions=new Map();
function myTracks(){
 const rows=[];
 for(const [token,when] of Object.entries(state.likes)){
  const x=get(token.split(':')[0]);
  const s=lookup(x).find(t=>C.track(x,t)===token);
  if(s)rows.push({token,when,x,s})
 }
 if(!rows.length)return '<div class="empty emptyShelf">'+vinyl+'<p>遇到喜欢的歌，点曲目旁的爱心。</p><a class="cta" href="#library">去选唱片 →</a></div>';
 return '<section class="myTracks"><h2>喜欢的单曲</h2>'+rows.sort((a,b)=>b.when-a.when).map(({x,s})=>
  '<div class="song"><a class="likeCover" href="'+songHref(x,s)+'" aria-label="回到专辑《'+E(x.n)+'》">'+cover(x)+'</a>'+
  out(trackTarget(x,s,trackChoice(x)).url,'<span class="trackText"><b>'+E(s.t)+'</b><span class="singer">'+E(s.artist||x.a)+' · '+E(x.n)+'</span></span><span class="length">'+clock(s.sec)+'</span><span class="go">↗</span>','trackLink',x)+likeButton(x,s)+'</div>'
 ).join('')+'</section>'
}
function myNotes(){
 const locked=diary.locked(),list=locked?[]:diary.list();
 if(!state.vault)return '<div class="empty emptyShelf">'+vinyl+'<p>在专辑页点「听后记」，记下想留住的几句。</p><a class="cta" href="#library">去选唱片 →</a></div>';
 if(locked)return '<div class="empty noteGate"><p>听后记已锁定</p><button class="cta" data-personal="unlock">解锁听后记</button></div>';
 return '<section class="myNotes"><div class="sec"><h2>私人听后记</h2><button data-personal="lock">锁定</button></div>'+
 (list.map(({id,text,at})=>{
  const x=get(id);
  return '<article><a href="'+href(x)+'" aria-label="查看专辑 '+E(x.n)+'">'+cover(x)+'</a><button data-personal="note" data-id="'+id+'"><time>'+stampDate(at)+'</time><strong>'+E(x.n)+'</strong><p>'+E(text.slice(0,300))+'</p></button></article>'
 }).join('')||'<p>还没有写下听后记。</p>')+'</section>'
}
function shelf(){
 const heardList=records.filter(heard).sort((a,b)=>heard(b).date-heard(a).date);
 accessions=new Map(heardList.map((x,i)=>[x.id,heardList.length-i]));
 const wishes=records.filter(wished),rated=records.filter(x=>points(x)!==undefined),count=Object.keys(state.likes).length;
 const list=shelfMode==='done'?heardList:shelfMode==='wish'?wishes:rated;
 const when=x=>shelfMode==='rated'?state.ratings[x.id].at:shelfMode==='wish'?wished(x):C.last(heard(x));
 if(['done','wish','rated'].includes(shelfMode))list.sort((a,b)=>{
  const byTime=when(b)-when(a);
  if(shelfOrder==='recent')return byTime;
  const left=points(a),right=points(b);
  if(left==null||right==null)return Number(left==null)-Number(right==null)||byTime;
  return (left-right)*(shelfOrder==='high'?-1:1)||byTime
 });
 const tabs=[['done','已听',heardList.length],['wish','想听',wishes.length],['rated','已评分',rated.length],['liked','单曲',count],['notes','听后记',null]];
 const sortBox=list.length>1&&['done','rated','wish'].includes(shelfMode)?'<label class="sortShelf"><select id="shelfOrder" aria-label="唱片排序">'+
 [['recent',shelfMode==='rated'?'最近评分':shelfMode==='wish'?'最近想听':'最近听过'],['high','评分从高到低'],['low','评分从低到高']].map(([k,t])=>'<option value="'+k+'"'+(shelfOrder===k?' selected':'')+'>'+t+'</option>').join('')+'</select></label>':'';
 const empty=shelfMode==='done'?'听过的站内唱片会放在这里。':shelfMode==='rated'?'给一张唱片打分，它就会出现在这里。':'想留到以后听的唱片，可以放在这里。';
 const summary=heardList.length?'已听 '+heardList.length+' 张'+(wishes.length?'　想听 '+wishes.length+' 张':''):wishes.length?'想听 '+wishes.length+' 张':'';
 page.innerHTML='<section id="privateShelf"><div class="sectionTop collectionHead"><div class="shelfTitle"><div class="kicker">My collection</div><h1>我的唱片集</h1>'+
 (summary?'<p class="dim">'+summary+'</p>':'')+'</div>'+shelfCovers()+'<div class="pvHeroActions"></div></div>'+
 '<div class="pvPrivateBody"></div><div class="pvReceipts"></div></section>'+
 '<h2 class="ivPublicLabel">站内收藏</h2><div class="filter myFilter">'+tabs.map(([mode,title,n])=>'<button data-act="shelf" data-mode="'+mode+'" aria-pressed="'+(shelfMode===mode)+'">'+title+(n===null?'':' <small>'+n+'</small>')+'</button>').join('')+sortBox+'</div>'+
 (shelfMode==='liked'?myTracks():shelfMode==='notes'?myNotes():list.length?grid(list):'<div class="empty emptyShelf ivNewShelfEmpty"><p>'+empty+'</p><a class="cta" href="#library">去选唱片 →</a></div>')+
 shelfIssues()+safetyPanel()+about();
  window.PersonalUI?.refresh();
 const select=document.getElementById('shelfOrder');
 if(select)select.onchange=()=>{shelfOrder=select.value;shelf();document.getElementById('shelfOrder')?.focus({preventScroll:true})}
}

// The user's marks are separate from the editor's sixteen axes.
const heartPath='<svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linejoin="round"><path d="M12 20.6 4.4 13C-2.3 6.4 6.5-.8 12 5.9 17.5-.8 26.3 6.4 19.6 13Z"/></svg>';
const penPath='<svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M14.6 5.6l3.8 3.8M4 20l4.5-.8L20.2 7.5a2.7 2.7 0 0 0-3.8-3.8L4.8 15.5Z"/></svg>';
const points=x=>state.ratings[x.id]?.score;
const stampDate=t=>{const d=new Date(t);return d.getFullYear()+'.'+pad(d.getMonth()+1)+'.'+pad(d.getDate())};
const noteLink=x=>'<button type="button" class="penLink" data-personal="note" data-id="'+x.id+'">'+penPath+'听后记</button>';
const starMark='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="m12 2.4 3.05 6.2 6.85 1-4.95 4.83 1.17 6.8L12 18.02l-6.12 3.21 1.17-6.8L2.1 9.6l6.85-1Z"/></svg>';
function rateLink(x){
 const value=points(x),isSet=value!==undefined;
 return '<button type="button" class="rateLink" data-personal="rate" data-id="'+x.id+'" aria-haspopup="dialog" aria-label="'+(isSet?'我的评分 '+value.toFixed(1)+'，修改评分':'给这张专辑评分')+'">'+starMark+
 (isSet?'<span>我的评分</span><strong>'+value.toFixed(1)+'</strong>':'<span class="rateEmpty">打分</span>')+'</button>'
}
function likeButton(x,s){
 const token=C.track(x,s);
 return '<button type="button" class="likeTrack" data-personal="heart" data-token="'+E(token)+'" aria-pressed="'+!!state.likes[token]+'" aria-label="喜欢《'+E(s.t)+'》">'+heartPath+'</button>'
}
const partNames=['旋律','节奏','编曲','演绎','制作','曲序'];
function partForm(x,replay){
 const saved=replay?null:state.ratings[x.id]?.parts;
 return '<details class="ivParts"><summary>分项评分</summary><div class="ivPartGrid">'+partNames.map((name,i)=>{
  const score=saved?.[i];
  return '<label><span>'+name+'</span><input inputmode="decimal" autocomplete="off" type="text" data-part="'+i+'" placeholder="—" value="'+(score==null?'':score.toFixed(1))+'" aria-label="'+name+'，满分 10 分"></label>'
 }).join('')+'</div></details>'
}
function logOf(x){
 const h=heard(x);
 if(!h)return '';
 const lines=h.events.map(({play,at,score,parts},i)=>{
  const date=at?new Date(at):null;
  const when=date?date.getFullYear()+' 年 '+(date.getMonth()+1)+' 月 '+date.getDate()+' 日':'';
  const sameDay=i>0&&date&&h.events[i-1].at&&stampDate(h.events[i-1].at)===stampDate(at);
  const text=play===1?'第一次听完这张专辑':'重听';
  const current=play===h.plays;
  const caption=score==null?(current?'打分':''):'我的评分 <strong>'+score.toFixed(1)+'</strong>';
  const grade=current?'<button type="button" data-personal="rate" data-id="'+x.id+'" aria-haspopup="dialog">'+caption+'</button>':caption;
  const breakdown=parts?.map((val,j)=>val==null?'':'<span>'+partNames[j]+' '+val.toFixed(1)+'</span>').join('');
  const time=when?'<time datetime="'+date.toISOString()+'">'+when+(sameDay?' '+pad(date.getHours())+':'+pad(date.getMinutes()):'')+'</time>':'';
  return '<li><span class="logWhen">'+time+'<span>'+text+'</span></span><span class="logScore">'+grade+'</span>'+(breakdown?'<div class="logParts">'+breakdown+'</div>':'')+'</li>'
 });
 return '<div class="history"><ol class="listenLog">'+lines.join('')+'</ol><button data-act="replay" data-id="'+x.id+'">重听</button></div>'
}

function setLike(button){
 const key=button.dataset.token,[id]=key.split(':'),x=get(id);
 if(!x||!lookup(x).some(s=>C.track(x,s)===key))return;
 const old=state,likes={...state.likes},add=!likes[key];
 if(add)likes[key]=Date.now();else delete likes[key];
 if(!applySnapshot({...state,likes}))return;
 undo=old;
 if(route==='shelf')shelf();else button.setAttribute('aria-pressed',String(add));
 tell(add?'已加入「喜欢的单曲」':'已取消喜欢',true)
}
document.addEventListener('click',event=>{
 const open=page.querySelector('.ivMedia[open]');
 if(open&&!open.contains(event.target))open.open=false
});
document.addEventListener('keydown',event=>{
 if(event.key!=='Escape')return;
 const open=page.querySelector('.ivMedia[open]');
 if(open){open.open=false;open.querySelector('summary').focus({preventScroll:true})}
});
function closeRate(focus=false){
 const dlg=document.querySelector('dialog.quickRate');
 if(!dlg)return;
 const launch=dlg.backTo;
 dlg.close();dlg.remove();
 if(focus&&launch?.isConnected)launch.focus({preventScroll:true})
}
// An edit must not share the previous play history with Undo.
function copyListen(h){
 return {...h,events:h.events.map(e=>e.parts?{...e,parts:e.parts.slice()}:{...e})}
}
function openRate(x,automatic=false,message=''){
 if(!x||document.querySelector('dialog.quickRate'))return;
 const previous=points(x),known=previous!==undefined;
 const plays=heard(x);
 const replay=plays?.plays>1&&plays.events[plays.events.length-1]?.score==null;
 const form=document.createElement('form');form.className='rateForm';form.noValidate=true;
 const dialog=document.createElement('dialog');
 dialog.className='quickRate'+(automatic?' justHeard':'');dialog.setAttribute('aria-labelledby','rateQuestion');
 dialog.backTo=document.activeElement;
 notice.hidden=true;
 form.innerHTML='<div class="rateFormTitle"><span id="rateQuestion">'+(automatic?(replay?'再听一遍，你给几分？':'这张专辑，你给几分？'):'我的评分')+'</span><button type="button" data-personal="cancel-rate" aria-label="关闭">×</button></div>'+
  '<div class="rateAlbum">'+cover(x,true)+'<div><h2>'+E(x.n)+'</h2><p>'+E(x.a)+(replay&&known?' · 上次 '+previous.toFixed(1):'')+'</p></div></div>'+
  '<div class="rateTools"><div class="rateNumber"><button data-shift="-1" type="button" aria-label="减 0.1">−</button><input type="text" inputmode="decimal" name="score" aria-label="我的评分，满分 10 分" placeholder="—" autocomplete="off" spellcheck="false"><button type="button" data-shift="1" aria-label="加 0.1">＋</button></div>'+
  '<div class="rateTrack"><input name="fader" type="range" min="0" max="10" step="0.1" aria-label="拖动评分"><div><span>0</span><span>5</span><span>10</span></div></div></div>'+
  partForm(x,replay)+'<p class="rateProblem" role="alert" hidden></p><div class="rateBottom">'+(automatic?'<button type="button" data-personal="undo-finish">撤销收听</button><button type="button" class="later" data-personal="cancel-rate">稍后</button>':known?'<button type="button" data-personal="clear-rate">清除评分</button>':'<span>满分 10 分</span>')+
  '<button type="submit" data-personal="save-rate">保存评分</button></div>';
 dialog.append(form);document.body.append(dialog);
 const later=()=>{closeRate(true);if(automatic)tell(message,true,x.id)};
 dialog.querySelectorAll('[data-personal=cancel-rate]').forEach(btn=>btn.onclick=ev=>{ev.stopPropagation();later()});
 dialog.addEventListener('cancel',e=>{e.preventDefault();later()});
 dialog.addEventListener('close',()=>dialog.remove(),{once:true});
 dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientY<r.top||e.clientX>r.right||e.clientY>r.bottom)later()}});
 dialog.showModal();
 const input=form.elements.score,fader=form.elements.fader,warn=form.querySelector('.rateProblem');
 const parse=(field=input)=>{const raw=field.value.trim().replace(',','.');return /^(?:\d{1,2}(?:\.\d)?|\.\d)$/.test(raw)&&C.valid(Number(raw))?Number(raw):null};
 const draw=val=>{fader.value=String(val??0);fader.style.setProperty('--pos',fader.valueAsNumber*10+'%');warn.hidden=true;input.removeAttribute('aria-invalid')};
 const set=val=>{input.value=val.toFixed(1);draw(val)};
 if(known&&!replay)set(previous);else draw(null);
 fader.oninput=()=>set(fader.valueAsNumber);
 fader.onclick=()=>{if(input.value==='')set(fader.valueAsNumber)};
 input.oninput=()=>draw(parse());
 input.onfocus=()=>input.select();
 function shift(by){set(Math.min(100,Math.max(0,Math.round((parse()??0)*10)+by))/10)}
 form.querySelectorAll('[data-shift]').forEach(b=>b.onclick=()=>shift(+b.dataset.shift));
 form.onkeydown=e=>{
  if(e.key==='Escape'){e.preventDefault();later()}
  if(e.target===input&&['ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();shift(e.key==='ArrowUp'?1:-1)}
 };
 const partFields=[...form.querySelectorAll('[data-part]')];
 for(const field of partFields){
  field.onfocus=()=>field.select();
  field.oninput=()=>{field.removeAttribute('aria-invalid');warn.hidden=true};
 }
 function save(value){
  let parts=null;
  if(value!==null){
   parts=partFields.map(el=>el.value.trim()===''?null:parse(el));
   const mismatch=partFields.findIndex((el,i)=>el.value.trim()!==''&&parts[i]===null);
   if(mismatch>=0){
    form.querySelector('.ivParts').open=true;
    warn.textContent=partNames[mismatch]+'请输入 0 到 10 的分数，最多一位小数。';
    warn.hidden=false;partFields[mismatch].setAttribute('aria-invalid','true');partFields[mismatch].focus();return
   }
  }
  const old=state,next={...state,heard:{...state.heard},ratings:{...state.ratings}};
  if(heard(x))next.heard[x.id]=copyListen(heard(x));
  C.rate(next,x.id,value,Date.now(),parts);
  if(!applySnapshot(next)){warn.textContent='暂时无法保存，请检查本地存储。';warn.hidden=false;return}
  undo=old;closeRate();
  if(route==='shelf')shelf();
  else{
   page.querySelectorAll('.rateLink[data-id="'+x.id+'"]').forEach(link=>link.outerHTML=rateLink(x));
   if(route==='album/'+x.id||route.startsWith('album/'+x.id+'/track/')){
    const log=page.querySelector('.history');if(log)log.outerHTML=logOf(x);
   }
  }
  tell(value===null?'已清除评分':(automatic?'已记录收听　·　':'')+'我的评分　'+value.toFixed(1),true)
 }
 form.onsubmit=e=>{e.preventDefault();const val=parse();if(val===null){
  warn.textContent='请输入 0 到 10 之间的分数，最多一位小数。';warn.hidden=false;input.setAttribute('aria-invalid','true');input.focus({preventScroll:true});return
 }save(val)};
 const clear=form.querySelector('[data-personal="clear-rate"]');if(clear)clear.onclick=()=>save(null);
 if(!automatic&&!matchMedia('(pointer: coarse)').matches)input.focus({preventScroll:true});
}

// Album scoring. The legacy catalogue and shelf keys stay independent.
let folio16;
function gradeLabel(g){return g==='.'?'不适用':g==='?'?'待评':g.replace('-','−')}
function axisCard(x){
 const f=x.feature,entry=folio16.entries[x.id];
 if(!entry)return '';
 const g=entry.grades,note=entry.note;
 // Original A1 composition with the original shared paper and lettering. Ring paints are independent of grade radii.
 const paperRings=["#fbfaf7","#eeeae1","#f8f6f0","#ebe6dc","#fffdf9"];
 // Keep the editor's choices for tied grades, then use the original axis order.
 const focus=[...new Set([...entry.focus,...g.keys()])].filter(i=>folio16.ranks.includes(g[i]))
   .sort((i,j)=>folio16.ranks.indexOf(g[i])-folio16.ranks.indexOf(g[j])).slice(0,3);
 const pos=(i,r)=>[900+Math.sin(i*Math.PI/8)*r,900-Math.cos(i*Math.PI/8)*r].map(n=>+n.toFixed(2)).join(' ');
 let rings='',spokes='',fill='',edges='',keys='';
 const points=g.map((v,i)=>{let k=folio16.ranks.indexOf(v);return k<0?null:pos(i,k<=3?540:540*(20-k)/17)});
 for(let j=5;j>0;j--)rings+='<circle cx="900" cy="900" r="'+(108*j)+'" fill="'+paperRings[5-j]+'" stroke="#d6c8aa" stroke-width="5.4"/>';
 for(let j=0;j<16;j++)spokes+='M900 900L'+pos(j,540);
 const firstGap=points.indexOf(null),paths=[];
 if(firstGap<0) paths.push('M'+points.join('L')+'Z');
 else{
  let lane=[];
  for(let j=1;j<=16;j++){
   const p=points[(firstGap+j)%16];
   if(p)lane.push(p);
   else if(lane.length){paths.push('M'+lane.join('L'));lane=[]}
  }
 }
 for(const d of paths){
  // Leave ungraded sectors open. Do not connect the two sides of missing data.
  const area=firstGap<0?d:d+'L900 900Z';
  fill+='<path class="axArea" d="'+area+'" fill="rgba(184,155,107,.28)"/>';
  edges+='<path d="'+d+'" fill="none" stroke-linejoin="round" stroke="#8b6a38" stroke-width="5.6"/>';
 }
 const grid=rings+'<path d="'+spokes+'" fill="none" stroke="#d6c8aa" stroke-width="4.7"/>';
 const pct=n=>(n/18).toFixed(4)+'%';
 g.forEach((v,i)=>{
  const rank=folio16.ranks.indexOf(v),label=folio16.axes[i][0],p=folio16.labels[i],q=folio16.positions[rank<0?'—':v][i];
  const bx=(p[0]+q[0])/2,by=(p[1]+q[1])/2;
  function letter(z,k,cls,value){
   return '<span aria-hidden="true" class="axisGlyph ink16-'+cls+' aa'+k+'" style="left:'+((z[0]-bx)/2.64+50)+'%;top:'+((z[1]-by)/2.44+50)+'%">'+E(value)+'</span>';
  }
  keys+='<button type="button" aria-label="'+label+' '+gradeLabel(v)+'，查看解读" data-dim="'+i+'" aria-controls="axisRead" aria-expanded="false" class="axisKey" style="left:'+pct(bx)+';top:'+pct(by)+';">'+letter(p,i,'al',label)+letter(q,16+(rank<0?21:rank),rank===0?'ap':rank===1||rank===2?'as':'ag',rank<0?'—':gradeLabel(v))+'</button>'
 });
 const lead=f?f.deck:note;
 const cjk=/[一-龥ぁ-ヿ가-힣]/.test(x.n);
 const weight=Array.from(x.n).reduce((n,ch)=>n+(/[^\x00-\x7f]/.test(ch)?1.75:1),0);
 const length=weight>48?'extended':weight>24?'long':weight>13?'medium':'short';
 return '<section id="axisCard" class="axisCard" data-score="'+x.id+'" aria-labelledby="axTitle">'+
  '<header class="axEdition"><div class="axFolio"><span lang="en">Album Review</span><span>'+E(String(x.y))+'</span></div>'+
  '<div class="axIdentity"><div class="axSleeve" aria-hidden="true">'+cover(x,false,true)+'</div>'+
  '<div class="axByline"><h2 id="axTitle" class="axOriginal" data-cjk="'+cjk+'" data-length="'+length+'">'+E(x.n)+'</h2><p>'+E(x.a)+'</p></div></div></header>'+
  '<div class="axShow"><div class="axPlot" role="group" aria-label="选择维度查看评分解读"><svg viewBox="0 0 1800 1800" aria-hidden="true">'+grid+fill+edges+'</svg>'+keys+'</div></div>'+
  '<div class="axInfo"><p class="axLead">'+E(lead)+'</p>'+
  '<div class="axFocus" role="group" aria-label="突出表现">'+focus.map(i=>'<button type="button" aria-controls="axisRead" aria-expanded="false" data-dim="'+i+'"><span>'+folio16.axes[i][0]+'</span><b class="'+(g[i]==='S+'?'ink16-ap':/^S/.test(g[i])?'ink16-as':'ink16-ag')+'">'+gradeLabel(g[i])+'</b></button>').join('')+'</div>'+
  '<button type="button" class="axToggle" aria-controls="axisRead" aria-expanded="false" data-ax-open="'+focus[0]+'"><span>评分解读</span><i aria-hidden="true">＋</i></button></div>'+
  '<div id="axisRead" tabindex="-1" hidden></div></section>'
}
function axisExplain(panel,idx,show){
 const x=get(panel.dataset.score),entry=folio16.entries[x.id],g=entry.grades,grade=g[idx],a=folio16.axes[idx],box=panel.querySelector('#axisRead'),toggle=panel.querySelector('.axToggle');
 panel.querySelectorAll('[data-dim]').forEach(b=>b.setAttribute('aria-expanded',String(show&&+b.dataset.dim===idx)));
 toggle.setAttribute('aria-expanded',String(show));
 toggle.lastElementChild.textContent=show?'−':'＋';
 toggle.dataset.axOpen=idx;
 box.hidden=!show;
 if(!show){box.textContent="";return}
 const more=({"r768":{"12":["《Treasure》里有些段落纯以元音吟唱，部分词句也没有可靠文本。这里保留演唱评价，暂不判断全辑的词作。","乐队档案","https://cocteautwins.com/chapter-four.html"]},"r1780":{"12":["本站收录的版本含原曲和加唱版本。器乐与即兴人声占了相当篇幅，尚不足以判断整张的词作。","收录版本","https://music.apple.com/us/album/immunity/1688995695"]},"r2284":{"9":["目前只有关于创作与编排的材料，还不能判断英文版整张的收音与动态。"],"10":["不同录制版本的空间感不能互相替代。英文版全辑的声部平衡尚待核听。"],"12":["从中文到英文，创作者重写了部分意象，远行的经验在另一种语言里有了新的篇幅。","乐队访谈","https://noctismag.com/music/catching-up-with-mola-oddity/"],"15":["双语创作带来了跨语言的听众与行业回应，长期影响仍有待观察。","奖项记录","https://freshmusic.sg/2025/06/20/fma18win/"]},"a1322069305":{"12":["有演唱的曲子与人声采样交织在一起。目前能核实演唱者，尚缺可逐曲校对的歌词。","唱片署名","https://factoryrecords.org/cerysmatic/facd244.php"]},"r546":{"10":["这里参照伊基·波普的混音。吉他与鼓紧贴在一起，冲击很强，密集处的余地也相对少。","版本说明","https://iggyandthestoogesmusic.com/news/iggy-the-stooges-raw-power-50th-anniversary-legacy-edition-out-today/"]},"r892":{"12":["《Pitch the Baby》与《Iceblink Luck》把初为人母的经验写进断续可辨的言语里。","乐队回顾","https://cocteautwins.com/press-and-news/2020/09/17/30-years-in-heaven-or-las-vegas/"]},"r997":{"10":["《Columbia》里的磁带延迟在拍与拍之间加出新的脉冲，鼓和贝斯变得更有厚度。","混音师访谈","https://recordingyourmusic.blogspot.com/2016/07/owen-morris-on-mixing-definitely-maybe.html"]},"r261":{"12":["内页的诗也写进了终章。听《Psalm》的萨克斯，长短句和停顿都可沿着原诗的音节去读。","美国国会图书馆","https://www.loc.gov/static/programs/national-recording-preservation-board/documents/Coltrane.pdf"]},"a487155859":{"12":["《The Story of a Soldier》在器乐为主的配乐中保留了一段士兵的歌，歌词给战场添了普通人的声音。","作品署名","https://musicbrainz.org/release/80e242d1-8e3e-443f-a7b6-aa6b5191700f"]},"a1452634824":{"12":["《The Tale》里，词句的排列和人声的角色变化合在一起，听起来像一个人正边想边改口。","作曲家访谈","https://onbeing.org/programs/meredith-monk-archaeologist-of-the-human-voice/"]}})[x.id]?.[idx];
 const specific=x.feature?.ratings[idx].reason?.replace(/[；，。][^；，。]*锚点。?$/,'。')||more?.[0];
 const level=v=>v==='.'?'这张作品没有可单独评价的'+(idx===11?'主唱或合唱':idx===12?'歌词':idx===13?'多首曲目排序':a[0])+'。这条轴留空，不计低分。':v==='?'?'现有资料还不足以作出判断，暂时留空。':folio16.meanings[folio16.ranks.indexOf(v)];
 function benchmark(offset){
  const record=get(a[offset]);
  const self=record.id===x.id;
  if(folio16.entries[record.id].grades[idx]!=='S+')return '';
  return (self?'<div class="axExample">':'<a class="axExample" href="#album/'+record.id+'">')+cover(record)+'<div><div class="axLevel"><b>S+</b> 行业标杆'+(self?' · 本张':'')+'</div><strong>'+E(record.n)+'</strong><i>'+E(record.a)+'</i><p>'+E(a[offset+1])+'</p></div>'+(self?'</div>':'</a>')
 }
 box.innerHTML='<div class="axTabs" role="group" aria-label="选择评分维度">'+g.map((v,i)=>'<button type="button" data-pick="'+i+'" aria-pressed="'+(idx===i)+'">'+folio16.axes[i][0]+' <b>'+gradeLabel(v)+'</b></button>').join('')+'</div>'+
  '<div class="axReadBody"><div class="axVerdict"><div class="axCaption"><h3>'+a[0]+'</h3><b>'+gradeLabel(grade)+'</b></div><p>'+E(level(grade))+'</p>'+
  (specific?'<p class="axSpecific">'+E(specific)+'</p>':'')+(more?.[2]?out(more[2],more[1]+' ↗','axRef'):'')+
  '</div><div class="axPeers"><p class="axStandard">'+E(folio16.benchmarks[idx][0])+'</p>'+benchmark(2)+benchmark(4)+'</div></div>'+
  '<button type="button" data-ax-close class="axClose">收起解读 −</button>';
}
page.addEventListener('click',e=>{
 const btn=e.target.closest('#axisCard button');
 if(!btn)return;
 const panel=btn.closest('#axisCard'),box=panel.querySelector('#axisRead');
 if(btn.hasAttribute('data-ax-close')||btn.hasAttribute('data-ax-open')&&!box.hidden){
  const control=panel.querySelector('.axToggle');
  axisExplain(panel,+control.dataset.axOpen,false);
  control.focus({preventScroll:true});
  return;
 }
 const pick=btn.hasAttribute('data-pick'),i=Number(btn.dataset.pick??btn.dataset.dim??btn.dataset.axOpen);
 if(!(i>=0&&i<16))return;
 axisExplain(panel,i,true);
 if(pick)box.querySelector('[data-pick="'+i+'"]').focus({preventScroll:true});
});
function essay(x){
 const f=x.feature,src=extended[x.id];
 const link=f?'<a href="#issue/'+f.issue+'">R&amp;B 专题 0'+f.issue+'　'+pad(f.order)+' ↗</a>':'';
 const paragraphs=f?.body||(src?.sources?src.body.split('\n\n'):null);
 const text=paragraphs?paragraphs.map(t=>'<p>'+E(t)+'</p>').join(''):'<p>'+noteFor(x)+'</p>';
 return '<section class="essay axisEssay" id="review" aria-labelledby="articleTitle"><div class="sec"><h2 id="articleTitle">乐评 <i>Review</i></h2>'+link+'</div><article>'+text+'</article>'+
  (src?.sources?'<details class="axSources"><summary>资料出处</summary>'+src.sources.map(([name,url])=>out(url,E(name)+' ↗','guideRef')).join('')+'</details>':src?.url?out(src.url,E(src.source)+' ↗','guideRef'):'')+
  (x.blurb?'<details><summary>章节导赏</summary><p>'+E(x.blurb)+'</p></details>':'')+'</section>'
}
function clock(n){return n?Math.floor(n/60)+':'+pad(n%60):''}

// The extra track links follow the catalogue's displayed order, including multi-disc releases.
const domesticExtra=window.IVE_DATA.domesticExtra;
// Extra individual links verified by release, performer, disc, position, title and duration.
const extraSongs={"r315:1:1":3167704,"r1372:1:1":16649809,"r1372:1:2":16649810,"r1372:1:3":16649811,"r1372:1:4":16649812,"r1372:1:5":16649813,"r1372:1:6":16649814,"r1372:1:7":16649815,"r1372:1:8":16649816,"r1372:1:9":16649817,"r1372:1:10":16649818,"r793:1:1":16855732,"r793:1:2":16855733,"r793:1:3":16855734,"r793:1:4":16855735,"r793:1:5":16855736,"r793:1:7":16855738,"r793:1:8":16855739,"r793:1:10":16855741,"r793:1:11":16855742,"r793:1:12":16855743,"r793:1:13":16855744,"r649:1:2":17425019,"r649:1:3":17425020,"r649:1:5":17425022,"r649:1:6":17425023,"r649:1:7":17425024,"r649:1:8":17425025,"r649:1:9":17425026,"r649:1:10":17425027,"r649:1:11":17425028,"r649:1:12":17425029,"r649:1:13":17425030,"r649:1:14":17425031,"r649:1:15":17425033,"r817:1:1":17541735,"r817:1:2":17541736,"r817:1:3":17541737,"r817:1:4":17541738,"r817:1:5":17541739,"r817:1:6":17541740,"r817:1:7":17541741,"r817:1:8":17541742,"r817:1:9":17541743,"r817:1:10":17541744,"r1120:1:1":17572250,"r1120:1:2":17572251,"r1120:1:4":17572253,"r1120:1:6":17572255,"r1120:1:7":17572256,"r1120:1:9":17572258,"r1120:1:11":17572260,"r1120:1:13":17572262,"r1120:1:14":17572263,"r1120:1:17":17572266,"r1120:1:18":17572267,"r1432:1:1":18065889,"r1432:1:2":18065890,"r1432:1:3":18065891,"r1432:1:4":18065892,"r1432:1:5":18065893,"r1432:1:6":18065894,"r1432:1:7":18065895,"r1432:1:8":18065896,"r1432:1:10":18065898,"r1432:1:12":18065900,"r1432:1:13":18065901,"r306:1:2":18647785,"r306:1:6":18647789,"r306:1:8":18647791,"r306:1:9":18647792,"r306:1:11":18647794,"r1035:1:1":19373788,"r1035:1:2":19373789,"r1035:1:4":19373791,"r1035:1:5":19373792,"r1035:1:8":19373795,"r1035:1:9":19373796,"r1035:1:10":19373797,"r1035:1:11":19373798,"r1035:1:12":19373799,"r1035:1:14":19373801,"r1299:1:1":19539106,"r1299:1:6":19539111,"r1299:1:7":19539112,"r1299:1:8":19539113,"r1299:1:12":19539117,"r1241:1:2":19550017,"r1241:1:5":19550020,"r1241:1:6":19550021,"r1241:1:7":19550022,"r1241:1:9":19550024,"r1241:1:13":19550028,"r1241:1:14":19550029,"r1241:1:15":19550030,"r752:1:1":21231356,"r752:1:2":21231357,"r752:1:3":21231358,"r752:1:4":21231359,"r752:1:5":21231360,"r984:1:1":21268932,"r984:1:2":21268933,"r984:1:4":21268935,"r984:1:5":21268936,"r984:1:6":21268937,"r984:1:8":21268939,"r984:1:9":21268940,"r984:1:10":21268941,"r255:1:2":21329027,"r255:1:4":21329029,"r347:1:2":21597947,"r347:1:3":21597948,"r347:1:5":21597950,"r347:1:6":21597951,"r347:1:10":21597955,"r347:1:11":21597956,"r347:1:12":21597957,"r479:1:1":21969058,"r479:1:2":21969059,"r479:1:4":21969061,"r479:1:5":21969062,"r479:1:7":21969064,"r479:1:9":21969066,"r479:1:10":21969067,"r1092:1:1":22464749,"r1092:1:2":22464750,"r1092:1:4":22464752,"r1092:1:5":22464753,"r1092:1:6":22464754,"r1092:1:7":22464755,"r1092:1:9":22464757,"r1092:1:10":22464758,"r492:1:10":29848499,"r492:1:11":29848503,"r355:1:1":470688930,"r355:1:2":470688931,"r355:1:3":470688932,"r355:1:4":470688933,"r355:1:5":470688934,"r355:1:6":470688935,"r355:1:7":470688936,"r355:1:8":470688937,"r355:1:9":470688938,"r355:1:10":470688939,"r355:1:11":470688940,"r355:1:12":470688941,"r355:1:13":470688942,"r355:1:14":470688943,"r355:1:15":470688944};
const extraAlbums=new Set(Object.keys(extraSongs).map(k=>k.split(':')[0]));
let preferredService=readChoice('music')||'netease';
function musicQuery(x,s){
 const artist=(s?.artist||x.a).trim(),title=(s?s.t:x.n).trim();
 return encodeURIComponent(artist.toLowerCase()===title.toLowerCase()?title:artist+' '+title)
}
function qqTune(x,s){
 return {url:'https://y.qq.com/n/ryqq/search?w='+musicQuery(x,s)+'&t='+(s?'song':'album'),label:'QQ 音乐搜索'}
}
function tune(x,s){
 const extra=domesticExtra[x.id];
 let direct=x.platform==='网易云音乐'?(s?s.url:x.album):(s?s.cloud:x.netease);
 if(!direct&&extra&&extra.tracks.length===(x.tracks?.length??x.trackCount)){
  direct=s?extra.tracks[x.tracks.findIndex(t=>t===s||t.url===s.url)]:extra.album;
 }
 if(!direct&&s){
  const songId=extraSongs[C.track(x,s)];
  if(songId)direct='https://music.163.com/song?id='+songId
 }
 if(direct)return {url:direct,label:'网易云音乐'};
 return {url:'https://music.163.com/#/search/m/?s='+musicQuery(x,s)+'&type='+(s?'1':'10'),label:'网易云搜索'}
}
function trackTarget(x,s,site){
 if(site==='qq')return qqTune(x,s);
 if(site==='original')return {url:s?s.url:x.album,label:x.platform};
 return tune(x,s)
}
function trackChoice(x){
 return preferredService==='qq'?'qq':preferredService===x.platform&&x.platform!=='网易云音乐'?'original':'netease'
}
// Keep the HTTPS destination on the anchor. Only plain, explicit clicks can start an app.
function musicDestination(link){
 const u=new URL(link.href), host=u.hostname;
 if(u.protocol!=='https:'||u.username||u.password||u.port)return null;
 if(host==='music.163.com'){
  const m=/^\/(album|song)$/.exec(u.pathname),id=u.searchParams.get('id');
  if(m&&/^\d{1,22}$/.test(id||''))return {name:'网易云音乐',scheme:'orpheus://'+m[1]+'/'+id,pkg:'com.netease.cloudmusic'};
  if(u.hash.startsWith('#/search/m/?')){
   const fields=new URLSearchParams(u.hash.split('?')[1]);
   const query=fields.get('s');
   if(query)return {name:'网易云音乐',query,scheme:'orpheus://',pkg:'com.netease.cloudmusic'}
  }
 }
 if(host==='y.qq.com'&&u.pathname==='/n/ryqq/search'&&u.searchParams.get('w')){
  return {name:'QQ 音乐',query:u.searchParams.get('w'),scheme:'qqmusic://',pkg:'com.tencent.qqmusic'}
 }
 if(host==='music.apple.com')return {name:'Apple Music',desktop:u.href.replace(/^https:/,'musics:')};
 if(host==='open.spotify.com'){
  const m=/^\/(track|album)\/([A-Za-z0-9]{22})\/?$/.exec(u.pathname);
  if(m)return {name:'Spotify',desktop:'spotify:'+m[1]+':'+m[2]}
 }
 if(host.endsWith('.bandcamp.com'))return {name:'Bandcamp'};
 return null
}
function musicRoute(dest,web,ua,platform,touch){
 const android=/Android/i.test(ua),ios=/iPhone|iPad|iPod/i.test(ua)||(/Mac/.test(platform)&&touch>1);
 const wechat=/MicroMessenger|miniProgram/i.test(ua);
 const desktop=!android&&!ios&&(/Win|Mac/.test(platform)||dest.name==='Spotify');
 let app=dest.scheme||(desktop?dest.desktop:'');
 if(wechat)return {kind:'manual',app:''};
 if(!app)return {kind:'https',app:''};
 if(android&&dest.pkg&&/Chrome\//i.test(ua)&&!/\bwv\b|; wv\)/i.test(ua)){
  const [scheme,resource]=app.split('://');
  const uri='intent://'+resource+'#Intent;scheme='+scheme+';package='+dest.pkg+';S.browser_fallback_url='+encodeURIComponent(web)+';end';
  return {kind:'intent',app:uri}
 }
 return {kind:'scheme',app}
}
let stopMusicAttempt=()=>{}, closeMusicChoice=()=>{};
function releaseMusicUI(){stopMusicAttempt();closeMusicChoice()}
window.addEventListener('hashchange',releaseMusicUI);
window.addEventListener('popstate',releaseMusicUI);
window.addEventListener('pagehide',releaseMusicUI);
function visitMusicTarget(uri){location.assign(uri)}
function launchMusic(route,web){
 stopMusicAttempt();
 if(route.kind==='intent'){visitMusicTarget(route.app);return}
 // A browser cannot query installations of unrelated apps. Focus loss cancels the timer.
 let timer,bar;
 const cancel=()=>{
  clearTimeout(timer);
  window.removeEventListener('blur',pause);
  document.removeEventListener('visibilitychange',cancel);
  document.removeEventListener('pointerdown',cancel);
  document.removeEventListener('keydown',cancel);
  bar?.remove();stopMusicAttempt=()=>{}
 };
 stopMusicAttempt=cancel;
 const fallback=()=>{cancel();if(!document.hidden&&document.hasFocus())visitMusicTarget(web)};
 const pause=()=>{clearTimeout(timer)};
 window.addEventListener('blur',pause,{once:true});
 document.addEventListener('visibilitychange',cancel);
 document.addEventListener('pointerdown',cancel,{once:true});
 document.addEventListener('keydown',cancel,{once:true});
 // Keep a visible link for users who prefer the browser.
 bar=document.createElement('aside');bar.className='ivOpenBar';
 const open=document.createElement('a');open.href=web;open.textContent='打开网页版 ↗';
 open.referrerPolicy='no-referrer';
 const stop=document.createElement('button');stop.type='button';stop.textContent='取消';
 bar.append(open,stop);document.body.append(bar);
 bar.addEventListener('pointerdown',ev=>ev.stopPropagation());
 bar.addEventListener('keydown',ev=>{if(ev.key!=='Escape')ev.stopPropagation()});
 bar.addEventListener('focusin',pause);
 open.onclick=event=>{event.preventDefault();cancel();visitMusicTarget(web)};
 stop.onclick=cancel;
 timer=setTimeout(fallback,2200);
 try{visitMusicTarget(route.app)}catch{fallback()}
}
function chooseMusic(x,dest,route,web,link){
 const dialog=document.createElement('dialog');dialog.className='ivMusicChoice';
 dialog.setAttribute('aria-labelledby','ivPlayerName');
 const text=dest.query||[link.querySelector('.trackText b,.itSong > span:last-child')?.textContent||x.n,x.a].join(' · ');
 const action=route.app?'复制并打开':'复制名称';
 dialog.innerHTML='<div class="ivChoiceHead"><img alt=""><div><h2 id="ivPlayerName"></h2><p></p></div>'+
  '<button aria-label="关闭" type="button" class="ivMusicClose">×</button></div>'+
  '<div class="ivChoiceOptions"><button class="ivCopyLaunch" type="button">'+action+'</button>'+
  '<a rel="noreferrer noopener">'+(dest.query?'网页版搜索':'打开网页版')+' ↗</a></div>'+
  '<div class="ivCopyStatus" role="status"></div>';
 const status=dialog.querySelector('.ivCopyStatus'),launch=dialog.querySelector('.ivCopyLaunch');
 const art=dialog.querySelector('img');
 art.src=artwork(x,false);
 art.onerror=()=>art.hidden=true;
 dialog.querySelector('h2').textContent=dest.name;
 const label=dialog.querySelector('p');label.textContent=text;
 const a=dialog.querySelector('a');a.href=web;
 const dismiss=()=>{if(dialog.open)dialog.close();dialog.remove();closeMusicChoice=()=>{}};
 closeMusicChoice=dismiss;
 dialog.querySelector('.ivMusicClose').onclick=dismiss;
 dialog.addEventListener('cancel',event=>{event.preventDefault();dismiss()});
 dialog.addEventListener('click',event=>{
  if(event.target!==dialog)return;
  const r=dialog.getBoundingClientRect();
  if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dismiss()
 });
 a.addEventListener('click',()=>{if(dialog.open)dialog.close()});
 dialog.addEventListener('close',()=>{if(dialog.isConnected)dismiss()},{once:true});
 launch.onclick=async()=>{
  if(launch.disabled)return;
  launch.disabled=true;
  try{
   await navigator.clipboard.writeText(text);
   if(!dialog.open)return;
   if(route.app){dismiss();launchMusic(route,web)}
   else{launch.textContent='已复制';status.textContent='在'+dest.name+'中粘贴搜索'}
  }catch{
   if(dialog.open){
    const selection=window.getSelection(),range=document.createRange();range.selectNodeContents(label);
    selection?.removeAllRanges();selection?.addRange(range);
    status.textContent='请选择上方文字复制，或直接打开网页版。'
   }
  }finally{launch.disabled=false}
 };
 document.body.append(dialog);dialog.showModal();launch.focus({preventScroll:true})
}
function openMusic(ev,link){
 if(ev.defaultPrevented||ev.button!==0||ev.metaKey||ev.ctrlKey||ev.shiftKey||ev.altKey)return;
 const x=get(link.dataset.play),dest=musicDestination(link);
 if(!x||!dest)return;
 releaseMusicUI();
 const route=musicRoute(dest,link.href,navigator.userAgent,navigator.platform,navigator.maxTouchPoints);
 if(route.kind==='https'){link.target='_self';return}
 if(!window.HTMLDialogElement&&(dest.query||route.kind==='manual'))return;
 ev.preventDefault();
 if(dest.query||route.kind==='manual')chooseMusic(x,dest,route,link.href,link);
 else launchMusic(route,link.href)
}

function albumServices(x){
 const active=trackChoice(x),all=['netease','qq'];
 if(x.platform!=='网易云音乐')all.push('original');
 const link=site=>{
  const t=trackTarget(x,null,site);
  return out(t.url,E(t.label)+' ↗',site===active?'cta':'plain',x)
 };
 return {jumps:link(active),other:all.filter(site=>site!==active).map(link).join('')}
}
function trackServices(x){
 const choices=[['netease',x.tracks.some(s=>extraSongs[C.track(x,s)])?'网易云音乐':tune(x).label],['qq',qqTune(x).label]];
 if(x.platform!=='网易云音乐')choices.push(['original',x.platform]);
 return '<div class="trackServices" role="group" aria-label="选择打开曲目的平台" data-release="'+E(x.id)+'">'+
  choices.map(([site,label])=>'<button type="button" data-service="'+site+'" aria-pressed="'+(trackChoice(x)===site)+'">'+E(label)+'</button>').join('')+'</div>'
}
function trackHint(x,target){
 // On a partial release the two search-only rows should stand out from the direct links.
 return (x.partialNetease||extraAlbums.has(x.id))&&target.label==='网易云搜索'?'<em>网易云搜索</em>':''
}
document.addEventListener('click',ev=>{
 const btn=ev.target.closest('.trackServices button[data-service]');
 if(!btn||btn.getAttribute('aria-pressed')==='true')return;
 const bar=btn.closest('.trackServices'),x=get(bar.dataset.release);
 if(!x)return;
 const links=bar.closest('.tracklist').querySelectorAll('.song .trackLink');
 if(links.length!==x.tracks.length)return;
 preferredService=btn.dataset.service==='original'?x.platform:btn.dataset.service;
 rememberChoice('music',preferredService);
 const linksTop=albumServices(x),cta=page.querySelector('.detailTop .actions .cta');
 if(cta)cta.outerHTML=linksTop.jumps;
 const more=page.querySelector('.detailTop .smallLinks');
 if(more){
  more.querySelectorAll('a[data-play]').forEach(a=>a.remove());
  const video=more.querySelector('a.plain:not([data-play])');
  if(video)video.insertAdjacentHTML('beforebegin',linksTop.other);else more.insertAdjacentHTML('beforeend',linksTop.other)
 }
 bar.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
 links.forEach((link,i)=>{
  const s=x.tracks[i],target=trackTarget(x,s,trackChoice(x));
  link.href=target.url;
  link.querySelector('.trackTarget').textContent=target.label;
  link.querySelector('.trackHint').innerHTML=trackHint(x,target)
 })
});

const songHref=(x,s)=>href(x)+'/track/'+s.disc+'/'+s.no;
function showTrack(){
 const parts=/^album\/[a-z0-9-]+\/track\/(\d+)\/(\d+)$/.exec(route);
 if(!parts)return;
 const target=document.getElementById('song-'+parts[1]+'-'+parts[2]);
 if(!target)return;
 target.scrollIntoView({block:'center',behavior:'instant'});
 target.classList.add('ivTargetSong');
 target.querySelector('a')?.focus({preventScroll:true});
 setTimeout(()=>target.classList.remove('ivTargetSong'),2450)
}
function albumHead(x,pending=false){
 const intro=x.month?monthBack(x):recordBadge(x);
 const {jumps,other}=albumServices(x);
 const head='<div class="breadcrumb ivCrumbs"><button data-act="back" aria-label="返回上一页">'+ink.back+'返回</button>'+(pending?'':'<button class="trackJump" data-act="toTracks">曲目 ↓</button>'+(x.month?'':'<button data-act="toScore">评分面板 ↓</button>')+'<button data-act="read">'+(x.month?'月刊短评':'乐评')+' ↓</button>')+intro+'</div>'+
 '<section class="detailTop axAlbum">'+cover(x,true,true)+'<div class="axMeta"><div class="axTitleBlock"><div class="titleBy"><h1 id="ivAlbumTitle" data-cjk="'+(/[一-龥]/.test(x.n))+'" class="'+(x.n.length>25?'long':'')+'">'+E(x.n)+'</h1>'+(x.n.length>42?'<button class="ivTitleMore" data-personal="title" aria-controls="ivAlbumTitle" aria-expanded="false">展开全名</button>':'')+'<p class="who" data-cjk="'+(/[一-龥]/.test(x.a))+'">'+E(x.a)+'</p>'+chinese(x)+'</div><div class="ivRatingAside">'+(x.month||pending?'':window.IveSources.mount(x.id,folio16.entries[x.id],folio16))+'</div></div>'+
 '<div class="actions">'+jumps+status(x)+'</div>'+
 '<div class="ivTools" role="group" aria-label="我的聆听">'+rateLink(x) +noteLink(x)+(x.month||pending?'':window.IveSources.preview(x.id))+'</div>'+
 '<div class="smallLinks">'+(x.month?'':trailLink(x))+other+(x.video?out(x.video,'视频解析 ↗','plain'):'')+'</div></div></section>';
 return head
}
function extraBar(){return '<div class="xpBar">'+'<button data-private="add">＋ 添加自己的唱片</button><button data-private="suggest">建议收录 ↗</button></div>'}
function extraOffer(q){return q.trim()?'<div class="xpBar"><button data-private="add" data-query="'+E(q.trim())+'">＋ 添加到私人唱片库</button><button data-private="suggest" data-query="'+E(q.trim())+'">建议收录</button></div>':''}

function extraAlbum(x,t){
 const s=extra.sets.find(o=>o.id===x.set),seq=additions.filter(a=>a.set===x.set),idx=seq.indexOf(x),next=seq[idx+1],links=albumServices(x);
 const ref='<section class="xpEvidence"><h2>入选依据</h2>'+x.refs.map(r=>out(extra.urls[r[1]],'<span>'+E(r[0])+' ↗</span><small>'+E(r[2])+'</small>','xpRef')).join('')+'</section>';
 page.innerHTML='<div class="breadcrumb xpCrumbs"><button data-act="back">'+ink.back+'返回</button><a class="xpInside" href="#issue/'+s.no+'">'+E(s.title)+' ↗</a></div>'+
 '<section class="detailTop axAlbum xpRelease">'+cover(x,true,true)+'<div class="axMeta"><div class="axTitleBlock"><div class="titleBy"><small class="xpStamp">'+E(x.kind)+'　·　'+x.y+'</small><h1 id="ivAlbumTitle" style="white-space:normal;display:block;max-height:none;overflow-wrap:anywhere">'+E(x.n)+'</h1><p class="who">'+E(x.a)+'</p>'+chinese(x)+'</div></div><p class="xpBlurb">'+E(x.note)+'</p><div class="actions">'+links.jumps+status(x)+'</div><div class="ivTools">'+rateLink(x)+noteLink(x)+'</div><div class="smallLinks">'+links.other+'</div></div></section>'+
 (t?'<section class="tracklist"><div class="sec"><h2>专辑曲目 <i>Tracklist</i></h2></div>'+(x.version&&x.version!==x.n||x.partial?'<p class="xpVersion">'+E([x.version!==x.n?x.version:'',x.partial?'此版本共 '+x.partial+' 首，平台列出 '+x.tracks.length+' 首。保留原曲序。':''].filter(Boolean).join('　·　'))+'</p>':'')+trackServices(x)+t+'</section>':'')+logOf(x)+ref+
 '<div class="xpBar"><a href="#issue/'+s.no+'">'+E(s.title)+'　'+(idx+1)+' / '+seq.length+'</a>'+(next?'<a href="'+href(next)+'">下一张　'+E(next.n)+' →</a>':'<a href="#issues">全部专题 →</a>')+'</div>'+about()
}

function detail(x){
 if(!x){page.innerHTML='<div class="empty">未找到专辑。 <a href="#library">回到曲库</a></div>';return}
 const f=x.feature,tracks=lookup(x),by=x.by||x.a,head=x.added?"":albumHead(x);
 const discCount=new Set(tracks.map(t=>t.disc)).size;
 let t='',last=null;
 tracks.forEach((s,i)=>{
  if(discCount>1&&last!==s.disc)t+='<h3 class="discName">Disc '+pad(s.disc)+'</h3>';
  last=s.disc;
  let artist=s.artist||by;
  const target=trackTarget(x,s,trackChoice(x));
  const add=((f&&f.ix===i)||x.pick===i+1?'<em>推荐单曲</em>':'')+(s.restricted?'<em>'+E(x.platform)+' 部分地区受限</em>':'');
  t+='<div class="song" id="song-'+s.disc+'-'+s.no+'">'+out(target.url,'<span class="trackNo">'+pad(s.no)+'</span>'+
   '<span class="trackText"><b>'+E(s.t)+'</b>'+add+'<span class="trackHint">'+trackHint(x,target)+'</span><span class="singer">'+E(artist)+'</span></span>'+
   '<span class="length">'+clock(s.sec)+'</span><span class="trackTarget">'+E(target.label)+'</span><span class="go" aria-hidden="true">↗</span>','trackLink',x)+likeButton(x,s)+'</div>'
 });
 if(x.added)return extraAlbum(x,t);
 const entry=logOf(x);
 page.innerHTML=head+'<section class="tracklist"><div class="sec"><h2>专辑曲目 <i>Tracklist</i></h2>'+(x.version?'<small class="version">'+E(x.version)+'</small>':'')+'</div>'+
 (t?trackServices(x)+t:'<p>正在核对发行版本。</p>')+'<div class="endRecord">'+status(x)+'<a href="#shelf">我的唱片集 →</a></div>'+entry+'</section>'+(x.month?monthEssay(x):axisCard(x)+essay(x))+
 themeHeading(x)+recommended(x)+about();
}
let historyMarks;
function archive(){
 if(!archiveReady){
  book.innerHTML=window.IVE_BOOK;
  window.IVE_BOOK=null;
  book.querySelectorAll('.ar .at .sub').forEach(s=>{
   const row=s.closest('.ar'),img=row.querySelector('img[data-cover]'),x=img&&get(img.dataset.cover);
   if(x)img.alt=x.a+'《'+x.n+'》'+(x.added&&!x.art?'专题题签':'专辑封面');
   s.remove()
  });
  if(!nearCover)scanArt();
  historyMarks=book.querySelectorAll('.oldmark');
  archiveReady=true
 }
 for(const b of historyMarks){
  const mark=heard(get(b.dataset.id))?'✓ 已听':'听完了';
  if(b.textContent!==mark)b.textContent=mark
 }
}
const trails=window.IVE_DATA.trails;
// 路线只保存本机的阅读位置，已听状态取自唱片集。
const trailBySlug=slug=>trails.find(t=>t.slug===slug);
const trailURL=t=>'#path/'+t.slug;
const trailPairURL=(t,i)=>'#pair/'+t.slug+'/'+i;
const trailSeen=(t,i)=>Boolean(heard(get(t.steps[i][0])));
function trailProgress(t){
 const n=t.steps.filter((_,i)=>trailSeen(t,i)).length;
 return n===t.steps.length?'已听完 '+n+' 张':'已听 '+n+' / '+t.steps.length+' 张';
}
function trailNext(t,from=0){
 for(let j=0;j<t.steps.length;j++){
  const pos=(from+j)%t.steps.length;
  if(!trailSeen(t,pos))return pos;
 }
 return 0;
}
function trailRecent(){
 try{
  const spot=JSON.parse(localStorage.getItem(bookKey()+':trail'));
  const t=trailBySlug(spot?.slug);
  if(t&&spot.issue&&issueRoute.get(spot.issue)?.program.t===t){
   const p=programs.get(t.slug);return {t,step:0,pair:null,issue:nextIssue(p,spot.issue),complete:totalHeard(p.ids)===p.ids.length};
  }
  if(!t||!Number.isInteger(spot.step)||!t.steps[spot.step])return null;
  const f=Number.isInteger(spot.pair)&&t.forks[spot.pair];
  if(f&&f[0]===spot.step&&!(trailSeen(t,spot.step)&&heard(get(f[1]))))return {t,step:spot.step,pair:spot.pair};
  return {t,step:trailNext(t,spot.step),pair:null};
 }catch{return null}
}
function trailSave(t,step,pair=null){
 if(!t?.steps[step])return;
 try{localStorage.setItem(bookKey()+':trail',JSON.stringify({slug:t.slug,step,pair}))}catch{}
}
function trailContinue(spot){
 const {t,step,pair}=spot,compare=pair!==null;
 if(spot.issue)return '<a class="itMore" href="#issue/'+spot.issue.no+'">'+(spot.complete?'重听':'继续听')+' · '+E(spot.issue.title)+ink.forward+'</a>';
 const name=compare?'继续对听':t.steps.every((_,i)=>trailSeen(t,i))?'重听':'继续听';
 return '<a class="itMore" href="'+(compare?trailPairURL(t,pair):trailURL(t))+'"'+(compare?'':' data-it-to="'+step+'"')+'>'+name+' · '+E(t.group)+ink.forward+'</a>';
}
function homeTrail(){
 const last=trailRecent();
 if(!last?.issue)return last?trailContinue(last):'';
 const z=last.issue,done=amount(z),n=z.picks.length;
 const next=z.picks.find(([id])=>!heard(get(id)));
 const title='<a class="itMore" href="#issue/'+z.no+'">'+E(z.category)+'专题 · '+E(z.title)+ink.forward+'</a>';
 if(!done||!next)return title;
 const x=get(next[0]);
 return '<div class="ivContinue">'+title+'<a class="ivNext" href="'+href(x)+'"><span>已听 '+done+' / '+n+'</span><span>下一张《'+E(x.n)+'》</span>'+ink.forward+'</a></div>';
}
function trailLink(x){
 if(x){
  const direct=trails.find(t=>t.steps.some(([id])=>id===x.id));
  if(direct)return '<a class="itEntry" data-it-to="'+direct.steps.findIndex(([id])=>id===x.id)+'" href="'+trailURL(direct)+'">听觉漫游<span class="ivRouteName"> · '+E(direct.group)+'</span> '+ink.forward+'</a>';
  for(const t of trails){
   const pair=t.forks.findIndex(f=>f[1]===x.id);
   if(pair>=0)return '<a class="itEntry" href="'+trailPairURL(t,pair)+'">两张对听<span class="ivRouteName"> · '+E(t.forks[pair][3])+'</span> '+ink.forward+'</a>';
  }
  const z=topicIndex.get(x.id)?.[0];
  if(z)return '<a class="itEntry" href="#issue/'+z.no+'">听觉漫游<span class="ivRouteName"> · '+E(z.title)+'</span> '+ink.forward+'</a>';
 }
 return '<a class="itEntry" href="#guide">听觉漫游 '+ink.forward+'</a>';
}
const routePlan=[{"slug":"soul","chapters":[{"title":"福音的应答，情歌的口气","intro":"一首赞美诗唱到熟悉的地方，坐在最后一排的人也知道该在哪儿接一句。等到雷·查尔斯把这套问答带进舞厅，称呼换成了爱人，倒有一件事照旧。一个人肯把自己的软弱唱给满屋子陌生人听，因为知道会有人答应。","issues":[72,24,12]},{"title":"合唱散去，贝斯还在摇摆","intro":"美国民权运动留下的声音，有讲台上的演说，也有唱片里几乎混进闲谈的那句问候。《What's Going On》开场，人群还没静下来，萨克斯已经吹了起来。马文·盖伊要打听的那些街头消息，恰好就在人们互相寒暄的几分钟里流通。","issues":[80,87,104,108]},{"title":"一个音节能跳几步","intro":"一九九七年，照唱片行的分法，陶喆的第一张专辑该上国语流行的架子。听到《望春风》，家里讲闽南语的长辈倒可能先跟着唱起来。年轻人从美国节奏布鲁斯里学来的和声，给一九三三年的台湾歌谣添了新声部。一家人各自以为对方听不懂的音乐，有了短短一段交集。","issues":[111,17,47]},{"title":"独白里闯进了谁","intro":"电话铃响了，你接不接？一通私人留言编进唱片，选择权就到了陌生人手里。《Blonde》里，有位母亲反复叮嘱要出门读书的孩子，千万别碰毒品。流媒体让陌生人随时重放这份牵挂。我们对一个歌手的亲近感，有多少来自旁听了原本说给别人听的话？","issues":[1,2,3]},{"title":"一句情话的几种口音","intro":"在台北听一首节奏布鲁斯，中文的声调得跟鼓点商量位置。到了首尔和新奥尔良，连伴奏里那声叹气都有自己的来路。","issues":[137,153,179]}]},{"slug":"pop","chapters":[{"title":"副歌来得早，人物来得晚","intro":"小说家可以用半章来写一个人的出场，电台里的一首歌总共才三四分钟。Sade 替那位四处留情的男人挑中一支萨克斯，光滑，周到，连拐弯都不露痕迹。《Smooth Operator》最危险的地方，在于听众比受骗的人更早爱上了他。","issues":[46,25,38,78]},{"title":"华语情歌里的第二人称","intro":"中文情歌里的「你」没有性别，也用不着填姓名。九十年代，一盒《吻别》经过多少人的随身听，末尾那场分别就换过多少张脸。私人感情能做成这样大的一门生意，靠的竟是代词里那一点空白。","issues":[14,55,23,97]},{"title":"东京的独唱，首尔的合声","intro":"东京街头，一个人戴上耳机便有了一间单人房。首尔的偶像组合把同样大小的房间分给好几副嗓子，有人只分得一句。听久了，偏偏那一小句一响你就知道是谁。唱片公司精心经营整齐，歌迷却把辨认细微的差别练成了本领。","issues":[71,79,20,86]},{"title":"谁在用第一人称唱歌","intro":"写歌的人可以虚构多少个自己？凯特·布什在《Hounds of Love》的后半张，借一个落水者的眼睛看世界，街头霸王索性请漫画人物代为露面。等到社交媒体要求歌手每天交出一点真实生活，扮演一个角色，倒成了为自己保留私生活的办法。","issues":[93,92,85,110]},{"title":"合唱的人后来去了哪里","intro":"毕业照里那群人或许很久没再见过。哪天在街上听见当年一起唱的副歌，当时谁站在左边，谁每次都抢拍，竟然还记得。","issues":[121,122,123,128,150,157,160,161,162]}]},{"slug":"rock","chapters":[{"title":"一声喊以后，吉他怎样回答","intro":"小理查德一张口，那一串音节很难在字典里查到。隔着大西洋，年轻人听不清美国南方的俚语，倒可以用吉他学走那股劲儿。摇滚乐最早通行各地的一门外语，连一个完整的句子都不需要。","issues":[37,53,45]},{"title":"公路摇滚开回了哪条街","intro":"《鹿港小镇》里的年轻人已经到了台北，照理说，公路故事该有个好结局了。可他碰见了家乡来的人，连庙前的小店都想打听。八十年代的城市许诺工作，也叫人第一次发现，返乡车票能买到，出发时的故乡却未必还在。","issues":[28,91,31,5]},{"title":"地下室与体育场的回声","intro":"地下丝绒让卢·里德把几桩街坊秘闻说得只够邻桌听见。换到露天体育场，最后一排连歌手的脸都看不清，U2 的吉他便让一个音在空中多走几个来回。摇滚乐有了成万的听众以后，还能不能单独跟一个人说话？","issues":[69,120,98]},{"title":"排练室搬进了城市","intro":"一幢楼里有人练琴，邻居听到的是隔墙传来的鼓。这里的乐队后来有的开进了体育场，有的留在地下室，城市的记忆同时寄存在这两处。","issues":[131,132,154,158]}]},{"slug":"jazz","chapters":[{"title":"从一句人声记住爵士主题","intro":"爵士乐有一笔很大的家产，来自早已下档的百老汇戏。戏里的人物散了，曲调还在人们嘴边。知道一句歌词本来该落在哪个音上，才听得出歌手拖延的半拍里，有的是迟疑，有的是故意逗你着急。","issues":[32,40]},{"title":"小组里的领奏，乐谱上的分工","intro":"一九六一年六月的村先锋俱乐部，酒杯轻碰，邻桌还在小声说话。比尔·埃文斯的钢琴偶尔也停一停，任斯科特·拉法罗的低音提琴把一句话说远。三个人合奏最可贵的礼貌，大概是容许同伴把自己原来的意思带偏。","issues":[6,48]},{"title":"祷词、自由即兴与电声","intro":"爵士乐在六十年代争得了越来越多的自由，科尔特兰却给自己规定了四个音，把它们翻来覆去地吹，后来还念出了声。听过《A Love Supreme》再去听自由即兴，或许会对纪律多一分好奇。人究竟愿意把自由交给什么样的信念？","issues":[18,56,64]},{"title":"一张桌子，几种谈法","intro":"小编制里谁在打断谁，一听便知。等到大乐队把谱面铺满，留给个人的一小段空白反而更加可贵。","issues":[144,169]}]},{"slug":"rap","chapters":[{"title":"纽约，把接力押韵唱成街景","intro":"派对散场，拿麦克风的人原本也该下班了。可到了八十年代末，纽约的说唱唱片里陆续住进小偷、警察、邻居家的孩子。一个人换几副腔调就能演完一条街上的事，连从前只配在警车后座露一面的家伙也有了一大段台词。","issues":[33,41,21]},{"title":"西岸的车载低音，南方的慢拍","intro":"东西海岸的争论常把美国南方挤到地图的下沿。休斯敦的人倒有自己的办法，干脆把一盘磁带放慢，让一句话在车厢里多盘桓几秒。口音里的那个长元音，以前到外地会遭人取笑，如今成了外地人想要学会的节拍。","issues":[49,65,95]},{"title":"采样剪在哪里，鼓就落在哪里","intro":"一张爵士唱片翻到背面，独奏家歇口气，贝斯独自走了两小节。几十年后，唱机旁边的年轻人就等这两小节，取样，接成一圈。旧唱片上几乎分不到掌声的伴奏，可以养活整首新歌。封套上该怎么排名字，忽然成了个难题。","issues":[9,57,73]},{"title":"从半句哼唱到几副面孔","intro":"法庭讲究一句话是谁说的，说唱偏爱给自己另起名字。埃米纳姆让 Slim Shady 去干尽荒唐事，轮到以本名命名的专辑，他又得应付听众对那个坏家伙的期待。虚构的人物太受欢迎，现实里的人要怎样才能辞掉这个角色？","issues":[101,81,88,105]},{"title":"故事的证人","intro":"同一段往事换一个讲述者，主角就可能换人。留意唱片上那些被人喊出来的名字。几秒钟的插话足够把一个人留在街区的历史里。","issues":[148,174,181]}]},{"slug":"electronic","chapters":[{"title":"合成器从广播里走上前台","intro":"英国人曾经坐在家里，一边吃晚饭，一边从广播里听见外太空。BBC 的音效师手边有磁带、剪刀和日常器具，听众从没见过这些声音的来源。后来合成器摆上流行乐队的台前，未来有了键盘，也有了会在电视上露面的偶像。","issues":[36,62,99]},{"title":"混音台旁的舞客","intro":"舞池里谁最清楚一首歌该放多久？DJ 能看见往门口走的人，也看得见一段熟悉的前奏怎样让他们折回来。等舞曲灌成唱片，带回家独自播放，罗宾唱的那件委屈才格外清楚。满场的人都在跳舞，偏偏自己喜欢的人在和别人跳。","issues":[52,68,103]},{"title":"慢拍、空拍与错拍","intro":"布里斯托尔的低音拖得很长，鼓槌落下的次数却很少。耳朵一空，唱针的沙声、远处一句没说完的话都浮了上来。九十年代的英国夜生活，既有仓库里成千的人彻夜狂欢，也有清晨一个人回家，钥匙碰响楼道的几秒钟。","issues":[44,15,60]},{"title":"舞厅关门之后","intro":"清晨的街还很安静，昨晚的节拍却一路跟人回家。把灯光拿掉，留在耳机里的小动静会重新安排一次舞会。","issues":[143,175,176]}]},{"slug":"indie","chapters":[{"title":"从电台吉他到郊区日常","intro":"八十年代的美国郊区，草坪修得一样高，车库门也长得差不多。大学电台在夜里播起本地录的小唱片，收音机那头忽然有人嫌这里闷得要命。对一个还没钱搬出去的孩子，知道隔了三条街也有人这么想，已经算交到了朋友。","issues":[102,4,117,118]},{"title":"排练室外的口音","intro":"学英语的人被教过要把乡音改掉。拿一张《Parklife》照着学，伦敦街头的腔调却比教科书响亮得多。从英国的阶层差异听到台湾乐团在台语和国语之间换口气，有时一句话才起头，我们就已经猜起了对方在哪里长大。","issues":[22,106,63]},{"title":"副歌的音量由谁决定","intro":"按当年的流行唱法，一位女歌手有那么好的嗓子，副歌总该留给她唱几个漂亮的高音。希妮德·奥康纳却在《Troy》里把愤怒唱得令人坐立不安。若连发火的时候也得好听，那些夸奖歌声的词，究竟是在夸她，还是在管她？","issues":[66,113,114,119]},{"title":"失真里那条若隐若现的旋律","intro":"抄歌词曾是一件郑重的事。碰到 Cocteau Twins，一班同学倒可能各自抄出一首歌来。听不分明的词给每个人都留了位置。许多年后上网查到一个公认的版本，有人恐怕还舍不得纠正当年听错的那一句。","issues":[70,109,116]},{"title":"还能在哪里碰面","intro":"唱片行、地铁站、散场后的便利店，一座城市里适合偶遇的地方越来越少。这些唱片把本来擦肩而过的人放在了同一间屋子里。","issues":[124,127,142,146,155,159,163,182]}]},{"slug":"folk","chapters":[{"title":"木吉他怎样接上电","intro":"一九六五年，迪伦在纽波特背起电吉他。观众席上的嘘声究竟冲着音量、演出太短，还是那把琴，争到今天也没定论。倒是人们这份失望值得想一想。一个歌手靠唱出大伙的心事成名，大伙便也有权替他决定下一首怎么唱吗？","issues":[35,43]},{"title":"乡村唱腔里的去路与归途","intro":"火车开过福尔瑟姆监狱，车上的人有地方可去，听见汽笛的人只能猜他们去哪里。约翰尼·卡什把这首歌带进监狱演给囚犯听。乡村歌里再寻常不过的远行，换一批坐在台下的人，便成了自由最具体的样子。","issues":[83,90,39]},{"title":"把一场分手写进两面唱片","intro":"一段感情结束，通常两个人各自回家，各讲一个版本。乐队还得按合约去巡演。《Rumours》最让人难以想象的日常，是昨天刚听完对方写给自己的分手歌，今天又要在几千人面前，替那首歌唱准每一个和声。","issues":[59,10,51]},{"title":"缺席的人与录音里的合声","intro":"家里有人走了，旧录音便有了一种照片没有的本领。它让人重新等候。列侬在《Mother》开头留出几声丧钟，钟声隔得很远。知道接下来他就要开口，和明知歌里那个人再也不会答话，两种等待在一首歌里重叠了。","issues":[16,67,75]},{"title":"带不走的家当","intro":"搬家时要在一堆旧物里作取舍。歌里却能装下父母的乡音、几亩没能留下来的地，甚至是哪一年和谁吵过的架。","issues":[133,136,145,149,152,171,172,177,178]}]},{"slug":"funk","chapters":[{"title":"贝斯和鼓机怎样合伙","intro":"给《Cissy Strut》添满吉他和弦试试，恐怕连走路都会嫌挤。新奥尔良的乐手有一套街头游行教熟的本事，几个人同时出发，各自让出几步，聚在一起反倒走得更神气。一个集体能给每个人多大的活动余地，放克用休止符来算。","issues":[30,94]},{"title":"换气声如何接上迪斯科的长拍","intro":"一九七九年，唐娜·萨默把街边女人的吆喝、喇叭声和哨声带进了《Bad Girls》。车里的人刚出来寻欢，路边的人已经上了夜班。两边踩着同一条迪斯科低音往前走，算的却是两笔截然不同的时间账。","issues":[54,100]},{"title":"夜车经过霓虹灯","intro":"从首尔到台北，晚班车的窗户都能当镜子。城市流行歌把舞池里的律动调慢一点，正好陪人坐过最后几站。","issues":[135,151]}]},{"slug":"progressive","chapters":[{"title":"三分钟的迷幻与漫长的即兴","intro":"迷幻年代有两种相反的旅行。披头士靠剪接录音，让利物浦一眨眼就变了天。感恩至死在台上演《Dark Star》，同伴即兴走远了，其他人便耐心等着。前一种旅行回来可以反复重温，后一种得接受今晚走过的路明天再也找不着。","issues":[7,61]},{"title":"长曲怎样连成一整面唱片","intro":"黑胶有个天生的幕间休息。正面唱完，总得有人从沙发上起身，把唱片翻过来。听《Close to the Edge》时，这个寻常的动作忽然有了分量。足足一面过去，才听完一首歌。一个人愿意坐多久，曾经也是作曲家可以冒险的地方。","issues":[19,84]},{"title":"录音室里的角色与布景","intro":"一九七一年，伦敦的鲍威忙着设想自己还能变成谁，东京的 Happy End 却在《風街ろまん》里重画一座记忆中的城。吉他、钢琴和几轨重叠的人声，既足以让人提早搬进未来，也够给推土机开过的地方重新安上一扇窗。","issues":[77,8]},{"title":"黑胶唱片的两面","intro":"翻面之前的停顿，有时比一首歌还长。摇滚乐一面向民间旧调借材料，一面想把故事写得和整张唱片一样长。","issues":[125,141,165]}]},{"slug":"ambient","chapters":[{"title":"余音何时成了下一句的开头","intro":"一张刮花的 CD 卡住了。按维修手册，该擦干净，换一张试试。德国组合 Oval 却把跳读时一小截一小截的声响收集起来，编成《94 Diskont》。数字唱片最爱夸耀一尘不染，至于它也会受伤，倒是音乐家替它留了证据。","issues":[76,27,107]},{"title":"噪音散开以后的乐队","intro":"把格伦·布兰卡的电吉他合奏和 Talk Talk 的《Spirit of Eden》放在相邻的房间里，隔墙听一听。一边响得让人分不出是哪把琴，另一边静得连吸气都像一件乐器。耳朵要从多少声音里挑出一个人，才算听见了他？","issues":[112,115]},{"title":"银幕熄灭后的空间","intro":"电影院的灯亮了，刚才那段声音却还跟着人。只听唱片时，画面究竟由作曲的人留下多少，又由我们添上多少？","issues":[129,130,164,167,170]}]},{"slug":"punk","chapters":[{"title":"把前奏和停顿一起剪短","intro":"写第一首歌之前，得先攒钱买琴，再花几年练好。七十年代的朋克把这几件事的次序搅乱了。听过雷蒙斯，放学后离吃晚饭还剩一个钟头，仿佛也来得及组织一支乐队。少弹几个和弦，舞台下便可能少一个观众，多一个同行。","issues":[34,42]},{"title":"后朋克的低音线怎样进了舞池","intro":"曼彻斯特失去工厂的那些年，乐队的贝斯倒越来越忙。在欢乐分队的唱片里，它常爬上高音区，领着整首歌往前走。后来那几双手又把舞曲带进 New Order。城市旧有的作息散了，年轻人得自己找个钟点，约好再见面。","issues":[13,50,58]},{"title":"故意留下的毛边","intro":"一把吉他偏偏没对准鼓点，一声喊把拍子冲歪。工业化录音把误差变得越来越容易修改，有人专门把它留了下来。","issues":[126,156,168]}]},{"slug":"metal","chapters":[{"title":"吉他短句与穿透它的高音","intro":"一九九二年的北京，想象盛唐的长安，用得上几把电吉他。丁武把《梦回唐朝》里的字一个个拖长，鼓点在底下越追越密。那几年，年轻人急着听外面传来的新声音，也急着从里面找出一眼就认得的故乡。","issues":[74,82]},{"title":"高速拨弦的刹车，机器的喘息","intro":"一九八九年，Godflesh 在《Streetcleaner》里给鼓机安排了一份永远不会累的差事。吉他手却要靠手腕把同一条短句弹上几十遍。工业城市里，工人每天要和机器比耐力。到了夜里，乐队竟把这种筋疲力尽也写进了节拍。","issues":[89,96]},{"title":"响声中的尺度","intro":"在音乐节现场，站在音箱前排和山坡上的人听见两种不同的重量。回到唱片里，鼓的远近和失真的颗粒都能改变这段距离。","issues":[147,166,180]}]},{"slug":"world","chapters":[{"title":"牙买加吉他的反拍","intro":"金斯敦的街区舞会，几只大音箱朝着空地摆开。贝斯管得远，隔几条街也许就能听见，吉他却只挑两拍之间的缝隙，短短扫一下。等人循着低音走到近前，脚步已经替那把吉他补上了空着的半拍。","issues":[11]},{"title":"康加鼓和交错的吉他","intro":"《伊帕内玛的女孩》在专辑里先由若昂用葡萄牙语唱，阿斯特鲁德接过来，改唱英语。美国发行单曲时，剪掉了前面那段男声。我们管它叫同一首歌。可在一个只靠收音机认识巴西的家庭里，若昂从来没有开口唱过。","issues":[26,29]},{"title":"港口里的旧唱片","intro":"靠岸的行李里有一张旧唱片。节奏在不同的港口落脚，沿途染上本地的语言，也带回了关于远方的新想象。","issues":[134,138,139,140,173]}]}];
// 进阶专题沿用曲库 ID。每张唱片听完一次，所有收录它的专题都会同步更新。
const programs=new Map(), issueRoute=new Map();
for(const {slug,chapters} of routePlan){
 const t=trails.find(item=>item.slug===slug);
 const list=flattenBy(chapters,ch=>ch.issues.map(byNumber));
 const ids=[...new Set(flattenBy(list,z=>z.picks.map(([id])=>id)))];
 const program={t,chapters,list,ids};
 programs.set(slug,program);
 list.forEach((z,index)=>issueRoute.set(z.no,{program,index}));
}
const deepHref=t=>'#guide/'+t.slug;
const totalHeard=ids=>ids.reduce((n,id)=>n+Number(!!heard(get(id))),0);
const readMark=t=>{
 try{return Number(localStorage.getItem(bookKey()+':deep:'+t.slug))}catch{return 0}
};
function nextIssue(program,no){
 const {list}=program,i=Math.max(0,list.findIndex(z=>z.no===no));
 return [...list.slice(i),...list.slice(0,i)].find(z=>amount(z)<z.picks.length)||list[0]
}
function rememberIssue(z){
 const item=issueRoute.get(z.no);if(!item)return;
 const {t}=item.program;
 try{
  localStorage.setItem(bookKey()+':deep:'+t.slug,String(z.no));
  localStorage.setItem(bookKey()+':trail',JSON.stringify({slug:t.slug,issue:z.no}));
 }catch{}
}
function deepTrail(z){
 const {program,index}=issueRoute.get(z.no),{t,list}=program,following=list[index+1];
 const next=following?'#issue/'+following.no:deepHref(trails[(trails.indexOf(t)+1)%trails.length]);
 return '<nav class="depthNav" aria-label="专题顺序"><a href="'+deepHref(t)+'">'+ink.back+E(t.group)+' · '+(index+1)+' / '+list.length+'</a>'+
 '<a href="'+next+'">'+(following?'下一期 · '+E(following.title):'下一条路线 · '+E(trails[(trails.indexOf(t)+1)%trails.length].group))+ink.forward+'</a></nav>';
}
function guideHead(t,last){
 const current=t||last?.t||trails[0];
 return '<header class="itBanner"><div><h1><em>听</em>觉漫游</h1><p class="itSubtitle">循着一张唱片，走进一种风格。</p></div>'+
 (last?trailContinue(last):'')+'</header><nav class="depthTabs" aria-label="漫游方式">'+
 '<a href="#guide"'+(!t?' aria-current="page"':'')+'>风格入门 <i>'+trails.length+'</i></a>'+
 '<a href="'+deepHref(current)+'"'+(t?' aria-current="page"':'')+'>进阶专题 <i>'+issueRoute.size+'</i></a>'+
 '<span>已听 '+totalHeard(Array.from(topicIndex.keys()))+' / '+String(topicIndex.size).replace(/(\d)(?=(\d{3})+$)/g,'$1,')+' 张</span></nav>'
}
function advanced(program){
 const {t,chapters,list,ids}=program,n=trails.indexOf(t),next=trails[(n+1)%trails.length];
 const mark=readMark(t),z=nextIssue(program,mark),count=totalHeard(ids);
 document.title=t.group+' · 进阶专题 · Ivealbums';
 page.innerHTML='<section class="itPage itGuide depth">'+guideHead(t,null)+
 '<div class="depthTop"><div><label class="depthPick"><select aria-label="切换进阶风格">'+trails.map(item=>'<option value="'+item.slug+'"'+(item===t?' selected':'')+'>'+E(item.group)+'</option>').join('')+'</select><span>'+E(t.group)+'</span><svg viewBox="0 0 20 20" aria-hidden="true"><path d="m3 7 7 7 7-7" fill="none" stroke="currentColor" stroke-width="1.5"/></svg></label>'+
 '<span class="itMeta">'+list.length+' 期　·　已听 '+count+' / '+ids.length+' 张</span></div>'+
 '<a href="#issue/'+z.no+'" class="itMore">'+(count===ids.length?'重听':mark||count?'继续听':'起点')+' · '+E(z.title)+ink.forward+'</a></div>'+
 chapters.map((ch,j)=>'<section class="depthBlock"><div><h2><i>'+pad(j+1)+'</i>'+E(ch.title)+'</h2><p>'+E(ch.intro)+'</p></div>'+issueCards(ch.issues.map(byNumber))+'</section>').join('')+
 '<nav class="depthNav" aria-label="其他路线"><a href="'+trailURL(t)+'">'+ink.back+E(t.group)+'入门</a><a href="'+deepHref(next)+'">下一条路线 · '+E(next.group)+ink.forward+'</a></nav></section>'+about();
 page.querySelector('.depthPick select').onchange=e=>go('#guide/'+e.target.value);
 enhanceDepthPicker()
}
function trailIndex(slug){
 if(programs.has(slug))return advanced(programs.get(slug));
 document.title='听觉漫游 · Ivealbums';
 page.innerHTML='<section class="itPage itGuide">'+guideHead(null,trailRecent())+
 '<div class="itIndex">'+trails.map((t,i)=>{
  const x=get(t.steps[0][0]),p=programs.get(t.slug);
  return '<article class="itSpread"><a class="itRoute" href="'+trailURL(t)+'">'+cover(x,i<2)+'<span class="itText">'+
   '<span class="itLabel"><i>'+pad(i+1)+'</i>'+E(t.group)+'</span><strong>'+E(t.title)+'</strong>'+
   '<span class="itIntro">'+E(t.intro)+'</span></span></a><div class="depthLinks"><a href="'+trailURL(t)+'">入门 · '+trailProgress(t)+'</a><a href="'+deepHref(t)+'">进阶 · '+p.list.length+' 期专题 '+ink.forward+'</a></div></article>';
 }).join('')+'</div></section>'+about();
}


// The route stays readable and each album is already a working link on slow networks.
function fillTrailLinks(){
 const links=Array.from(page.querySelectorAll('[data-trail-track]'));
 if(!links.length)return;
 ensurePart('tracks').then(()=>{
  for(const link of links){
   if(!link.isConnected)continue;
   const x=get(link.dataset.trailTrack),s=lookup(x)[Number(link.dataset.song)];
   if(s)link.outerHTML=trailSong(x,s)
  }
 }).catch(()=>{})
}
function trailSong(x,s){
 const destination=trackTarget(x,s,trackChoice(x));
 return out(destination.url,'<span class="itPlayHint">'+E(destination.label)+' <span aria-hidden="true">↗</span></span><span>'+E(s.t)+'</span>','itSong',x)
}
function trailRecord(t,i,pair=null,side=''){
 const f=pair===null?null:t.forks[pair];
 const [id,songNo]=side==='B'?f.slice(1,3):t.steps[i];
 const x=get(id),s=lookup(x)[songNo],ok=!!heard(x);
 const title=side||pad(i+1);
 const listen=s?trailSong(x,s):'<a href="'+href(x)+'" class="itSong" data-trail-track="'+E(x.id)+'" data-song="'+Number(songNo)+'">查看专辑曲目 '+ink.forward+'</a>';
 const forks=side?'':t.forks.map(([pos,,,label],j)=>pos!==i?'':'<a class="itCompare" href="'+trailPairURL(t,j)+'">两张对听 · '+E(label)+ink.forward+'</a>').join('');
 return '<article class="itRecord" tabindex="-1" data-it-step="'+i+'"><a class="itAlbum" href="'+href(x)+'">'+cover(x,!!side||i<3)+
  '<div class="itText"><i class="itNumber">'+title+'</i><h3>'+E(x.n)+'</h3><span class="itBy">'+E(x.a)+' <i>· '+E(x.y)+'</i></span></div></a>'+
  listen+'<p class="itNote">'+E(side==='B'?f[4]:t.steps[i][2])+'</p>'+
  '<div class="itTools"><button type="button" data-act="done" data-id="'+id+'" class="itDone'+(ok?' on':'')+'" aria-label="'+E(x.n)+(ok?' 已听，取消已听':' 标记整张专辑听完')+'">'+(ok?ink.check+'已听':'整张听完了')+'</button>'+forks+'</div></article>';
}
function trailTop(t,isPair=false,step=0){
 return '<div class="itNav">'+(isPair?'<a href="'+trailURL(t)+'" data-it-to="'+step+'">'+ink.back+E(t.group)+'</a><a href="#guide">听觉漫游 '+ink.forward+'</a>':
  '<a href="#guide">'+ink.back+'听觉漫游</a><a href="#library">全部曲库 '+ink.forward+'</a>')+'</div>';
}
function trailFocus(node){
 if(!node||!node.isConnected)return;
 node.focus({preventScroll:true});
 node.scrollIntoView({block:'start'});
}
// 跳到唱片只在主动点「继续听」或关联链接时触发，不覆盖后退和更新听歌记录时的滚动位置。
let trailJump=null;
function trailPage(slug){
 const t=trailBySlug(slug);
 if(!t)return trailIndex();
 const last=trailRecent(),same=last?.t===t&&!last.issue;
 const jump=trailJump?.slug===slug?trailJump.step:null;
 trailJump=null;
 const position=jump??(same?last.step:0);
 const start=trailNext(t,position);
 const finished=t.steps.every((_,i)=>trailSeen(t,i));
 const n=trails.indexOf(t);
 const lead=Array.isArray(t.prologue)?t.prologue:String(t.prologue||t.intro).split(/\n+/);
 document.title=t.title+' · 听觉漫游 · Ivealbums';
 page.innerHTML='<div class="itPage itPath" data-it-path="'+slug+'">'+trailTop(t)+
  '<header class="itLead"><div><div class="itLabel"><i>'+pad(n+1)+'</i>'+E(t.group)+'</div><h1>'+E(t.title)+'</h1>'+
  '<div class="itMeta">'+'入门 · '+trailProgress(t)+'</div><div class="depthActions">'+
  '<button type="button" class="itMore" data-it-jump="'+start+'">'+(finished?'从头重听':start?'从第 '+(start+1)+' 张继续听':'从第一张听起')+' ↓</button><a class="itMore" href="'+deepHref(t)+'">进阶 · '+programs.get(slug).list.length+' 期专题 '+ink.forward+'</a></div></div>'+
  '<div class="itPrologue">'+lead.filter(Boolean).map(p=>'<p>'+E(p)+'</p>').join('')+'</div></header>'+
  t.stages.map((title,j)=>{
   const a=Math.floor(t.steps.length*j/t.stages.length),b=Math.floor(t.steps.length*(j+1)/t.stages.length);
   return '<section class="itStage"><h2><i>'+['I','II','III'][j]+'</i>'+E(title)+'</h2>'+
    '<div class="itGrid">'+t.steps.slice(a,b).map((_,k)=>trailRecord(t,a+k)).join('')+'</div></section>';
  }).join('')+'<div class="itNav itEnd"><a href="#guide">'+ink.back+'全部路线</a><a href="'+deepHref(t)+'">进阶 · '+E(t.group)+'专题 '+ink.forward+'</a></div></div>'+about();
 if(!same||jump!==null||last.pair!==null)trailSave(t,position);
 if(jump!==null){
  const node=page.querySelector('[data-it-step="'+jump+'"]');
  requestAnimationFrame(()=>trailFocus(node));
 }
}
function pairPage(slug,index){
 const t=trailBySlug(slug);
 if(!t)return trailIndex();
 if(!/^\d+$/.test(String(index))||!t.forks[+index])return trailPage(slug);
 const j=+index,[i,,,label]=t.forks[j],follow=t.forks[j+1];
 document.title=label+' · 两张对听 · Ivealbums';
 page.innerHTML='<div class="itPage itPair" data-it-path="'+slug+'" data-it-pair="'+j+'">'+trailTop(t,true,i)+
  '<header class="itPairIntro"><span class="itLabel">两张对听 · '+E(t.title)+'</span><h1>'+E(label)+'</h1></header>'+
  '<div class="itGrid">'+trailRecord(t,i,j,'A')+trailRecord(t,i,j,'B')+'</div>'+
  '<div class="itNav itEnd"><a href="'+trailURL(t)+'" data-it-to="'+Math.min(i+1,t.steps.length-1)+'">'+ink.back+'回到主线</a>'+
  (follow?'<a href="'+trailPairURL(t,j+1)+'">下一组 · '+E(follow[3])+ink.forward+'</a>':'<a href="#guide">全部路线 '+ink.forward+'</a>')+'</div></div>'+about();
 trailSave(t,i,j);
}
page.addEventListener('click',e=>{
 const el=e.target.closest('a,button');
 if(!el||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
 const path=el.closest('[data-it-path]'),t=trailBySlug(path?.dataset.itPath);
 if(el.hasAttribute('data-it-to')){
  const slug=el.hash.split('/')[1],step=Number(el.dataset.itTo);
  if(trailBySlug(slug)?.steps[step])trailJump={slug,step};
 }
 if(!t)return;
 if(el.hasAttribute('data-it-jump')){
  const i=Number(el.dataset.itJump);
  trailSave(t,i);
  trailFocus(path.querySelector('[data-it-step="'+i+'"]'));
  return;
 }
 const item=el.closest('[data-it-step]');
 if(item)trailSave(t,+item.dataset.itStep,path.hasAttribute('data-it-pair')?+path.dataset.itPair:null);
});
const loading=new Map();
// A direct chapter link can arrive before fonts and deferred rows get their real heights.
// Stop aligning as soon as the reader moves, changes page or starts reading.
let cancelChapterJump=()=>{};
function alignChapter(id){
 const target=document.getElementById(id);
 if(!target)return;
 const stop=new AbortController();
 let frame=0,finished=false;
 const cancel=()=>{
  if(finished)return;
  finished=true;stop.abort();cancelAnimationFrame(frame);
 };
 cancelChapterJump=cancel;
 for(const type of ['pointerdown','touchstart','wheel','keydown']){
  window.addEventListener(type,cancel,{passive:true,once:true,signal:stop.signal});
 }
 const align=()=>{
  if(finished||book.hidden||location.hash!=='#'+id){cancel();return}
  const edge=parseFloat(getComputedStyle(target).scrollMarginTop);
  if(Math.abs(target.getBoundingClientRect().top-edge)>2){
   target.scrollIntoView({block:'start',behavior:'instant'});
  }
 };
 function settle(left){
  if(finished)return;
  align();
  if(left>0)frame=requestAnimationFrame(()=>settle(left-1));
 }
 settle(5);
 document.fonts.ready.then(()=>{
  if(finished)return;
  cancelAnimationFrame(frame);
  settle(5);
 });
 setTimeout(cancel,1100);
}
// Album data is partitioned by the original catalogue order. Full tables stay
// available for song search, imports, and clients missing a partition.
let tracksReady=false;
const setFor=new Map(classics.map((x,i)=>[x.id,'sets/'+pad(i%32)]));
const albumsInSet=Array.from({length:32},(_,n)=>classics.filter((_,i)=>i%32===n));
const loadedSets=new Set(), moreFor=new Map();
additions.forEach((x,i)=>{if(x.trackCount)moreFor.set(x.id,'more/'+pad(i%32))});
const readyNames=new Set();
function likeParts(likes){
 const ids=Object.keys(likes).map(k=>k.split(':')[0]),files=new Set();
 for(const id of ids){
  const file=moreFor.get(id)||(tracksReady?null:setFor.get(id));
  if(file&&!partReady(file))files.add(file)
 }
 return Array.from(files)
}
let fullReviews=false,fullPress=false,partialPress;
function partReady(name){
 if(name==='titles')return !!window.IV_TITLES;
 if(name.startsWith('more/')||name.startsWith('leads/')||name.startsWith('reasons/'))return readyNames.has(name);
 if(name.startsWith('sets/'))return loadedSets.has(name);
 if(name==='tracks')return tracksReady;
 if(name==='reviews')return fullReviews;
 if(name==='press')return fullPress;
 if(name==='history')return archiveReady||!!window.IVE_BOOK;
 if(name==='glyphs')return !!document.getElementById('ivLocalLabels');
 return false
}
function checkTracks(rows,items){
 if(!rows||items.some(x=>!Array.isArray(rows[x.id])||rows[x.id].length!==x.trackCount||rows[x.id].some(t=>typeof t?.t!=='string')))throw Error('tracks')
}
function checkNotes(data,items){
 const f=data?.folio16;
 const valid=id=>{
  const e=f.entries?.[id];
  return Array.isArray(e?.focus)&&Array.isArray(e.grades)&&e.grades.length===16&&
   e.grades.every((g,i)=>typeof g==='string'&&f.positions[f.ranks.includes(g)?g:'—']?.[i])
 };
 if(!data?.extended||!f?.positions||!Array.isArray(f.ranks)||f.axes?.length!==16||f.labels?.length!==16||
    !f.meanings||!f.benchmarks||!f.axes.every(a=>a&&valid(a[2])&&valid(a[4]))||
    items.some(x=>!valid(x.id)||!data.extended[x.id]))throw Error('reviews')
}
function acceptPart(name){
 if(name.startsWith('reasons/')){
  const ix=Number(name.slice(8)),issues=window.IV_REASONS?.[ix];
  if(!issues)throw Error(name);
  for(const no of Object.keys(issues)){
   const z=byNumber(+no),rows=issues[no];
   if(!z||rows.length!==z.picks.length||!rows.every((x,i)=>x[0]===z.picks[i][0]&&typeof x[1]==='string'))throw Error(name)
  }
  for(const no of Object.keys(issues))byNumber(+no).picks=issues[no];
  delete window.IV_REASONS[ix];readyNames.add(name);return
 }
 if(name.startsWith('more/')){
  const ix=Number(name.slice(5)),rows=window.IV_MORE?.[ix];
  const items=additions.filter(x=>moreFor.get(x.id)===name);
  checkTracks(rows,items);
  for(const x of items)x.tracks=rows[x.id];
  delete window.IV_MORE[ix];readyNames.add(name);return
 }
 if(name.startsWith('leads/')){
  const ix=Number(name.slice(6));
  if(!window.IVE_DATA.leads?.[classics[ix].id])throw Error(name);
  readyNames.add(name);return
 }
 if(name.startsWith('sets/')){
  const idx=Number(name.slice(5)),items=albumsInSet[idx],data=window.IVE_SETS?.[idx];
  if(!data?.press?.albums||!data.press.sources)throw Error(name);
  checkTracks(data.tracks,items);checkNotes(data,items);
  if(!tracksReady)for(const x of items)x.tracks=data.tracks[x.id];
  if(!fullReviews){
   if(!folio16){folio16=data.folio16;extended=data.extended}
   else{Object.assign(extended,data.extended);Object.assign(folio16.entries,data.folio16.entries)}
  }
  if(!fullPress){
   if(!partialPress)partialPress=data.press;
   else Object.assign(partialPress.albums,data.press.albums);
   window.IV_PRESS=partialPress
  }
  delete window.IVE_SETS[idx];loadedSets.add(name);return
 }
 if(name==='tracks'){
  const rows=window.IVE_TRACKS;
  checkTracks(rows,classics);
  for(const x of classics)x.tracks=rows[x.id];
  delete window.IVE_TRACKS;
  tracksReady=true;queueSearch()
 }
 if(name==='reviews'){
  checkNotes(window.IVE_REVIEWS,classics);
  ({extended,folio16}=window.IVE_REVIEWS);fullReviews=true
 }
 if(name==='press'){
  const source=window.IV_PRESS;
  fullPress=!!(source&&source!==partialPress&&source.sources&&source.albums&&Object.keys(source.albums).length);
  if(!fullPress)window.IV_PRESS=partialPress;
  else partialPress=null
 }
 if(!partReady(name))throw Error(name)
}
// A WebView can leave a tag pending without firing either load or error.
// Never keep a rejected or stalled request in the shared in-flight map.
function requestPart(name,retry){
 return new Promise((resolve,reject)=>{
  const script=document.createElement('script');
  let done=false;
  const delay=name.startsWith('sets/')?(retry?4800:3200):8000;
  const timer=setTimeout(()=>finish(Object.assign(Error(name),{timedOut:true})),delay);
  function finish(error){
   if(done)return;
   done=true;clearTimeout(timer);
   script.onload=script.onerror=null;script.remove();
   if(error){reject(error);return}
   try{acceptPart(name);resolve()}catch(e){reject(e)}
  }
  script.src='./data/'+name+'.js?v=76d17e06a600'+(retry?'&retry='+Date.now():'');
  script.onload=()=>finish();
  script.onerror=()=>finish(Error(name));
  document.head.append(script)
 })
}
function ensurePart(name){
 if(partReady(name))return Promise.resolve();
 if(loading.has(name))return loading.get(name);
 const task=requestPart(name,false).catch(err=>{
  if(err.timedOut&&!name.startsWith('sets/'))throw err;
  return requestPart(name,true)
 });
 loading.set(name,task);
 const clear=()=>loading.delete(name);
 task.then(clear,clear);
 return task
}
function partsFor(v,id){
 if(v==='album'){
  const more=moreFor.get(id);
  if(more)return partReady(more)?[]:[more];
  const set=setFor.get(id);
  if(!set)return [];
  const parts=[];
  if(location.protocol==='file:'&&!partReady('glyphs'))parts.push('glyphs');
  if(!loadedSets.has(set)&&!(tracksReady&&fullReviews&&fullPress))parts.push(set);
  return parts
 }
 if(v==='shelf'&&shelfMode==='liked')return likeParts(state.likes);
 if(v==='archive'||/^s\d+$/.test(v))return partReady('history')?[]:['history'];
 return []
}
function warmAlbum(id){
 const name=setFor.get(id);
 if(!compactMode&&name&&!navigator.connection?.saveData)ensurePart(name).catch(()=>{})
}
// Only preheat the visible recommendation, never the complete song index.
window.addEventListener('load',()=>{
 const net=navigator.connection;
 if(compactMode||(net&&(net.saveData||/2g|3g/.test(net.effectiveType)))||document.hidden||route!=='today')return;
 const prefetch=()=>{if(!document.hidden&&route==='today')warmAlbum(state.today?.id)};
 if(window.requestIdleCallback)setTimeout(()=>requestIdleCallback(prefetch,{timeout:1600}),90)
},{once:true});
let renderTicket=0;
function pageFailed(move){
 const album=route.split('/')[0]==='album'&&get(route.split('/')[1]);
 book.hidden=true;page.hidden=false;
 // Keep the cover, album-level player links and Back available during failures.
 const pending=page.querySelector('[data-waiting]');
 const destination=pending||page;
 const msg=album?'曲目暂时没加载出来':'页面加载失败';
 destination.innerHTML='<div class="ivPending" role="alert">'+msg+'　<button type="button">重新加载</button> · <a href="#today">回到今日</a></div>';
 destination.querySelector('button').onclick=()=>render(move)
}
function render(move=true){
 try{renderView(move)}catch(e){console.error(e);pageFailed(move)}
}
function renderView(move=true){
 if(route!==(location.hash.slice(1)||'today')){
  closeRate();useBrowser(location.hash.slice(1).split('/')[0]);
  if(location.hash==='#shelf')shelfMode=defaultShelf()
 }
 cancelChapterJump();
 if(route!==(location.hash.slice(1)||'today')){
  document.getElementById('mixEditor')?.close();
  notePageTurn()
 }
 route=location.hash.slice(1)||'today';const [v,id]=route.split('/');
 document.body.dataset.view=v;page.classList.toggle('restorePath',v==='path'&&!!(history.state?.offset||!move||trailJump));const old=v==='archive'||/^s\d+$/.test(v);
 const ticket=++renderTicket,sections=partsFor(v,id);
 const current=()=>ticket===renderTicket&&(location.hash.slice(1)||'today')===route;
 book.hidden=!old;page.hidden=old;
 page.classList.toggle('ivRestore',v==='album'&&!!(history.state?.offset||!move));
 document.querySelectorAll('.bar nav a').forEach(a=>{const active=a.hash==='#'+(old?'archive':(['guide','path','pair'].includes(v)||(v==='issue'&&history.state?.fromGuide))?'guide':['style','album','explore'].includes(v)?'library':v==='issue'||v==='issues'||v==='monthly'?'today':v==='mix'?'shelf':v);if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
 const glass=document.querySelector('header .searchgo');
 if(glass){
  glass.setAttribute('aria-label','搜索专辑、音乐人、单曲或专题');
  if(v==='search')glass.setAttribute('aria-current','page');else glass.removeAttribute('aria-current')
 }
 document.title=(v==='search'?'搜索 · ':v==='album'&&get(id)?get(id).n+' · ':v==='issue'&&byNumber(+id)?byNumber(+id).title+' · ':v==='issues'?'唱片专题 · ':v==='monthly'?'独立月刊 · ':'')+'Ivealbums';
 if((v==='library'||v==='search')&&activeTheme){
 activeTheme='';group=period=tag=chapter=sourceFilter=term=fold='';filter='all';display=36;
 }
 if(sections.length){
  book.hidden=true;page.hidden=false;
  const x=v==='album'?get(id):null;
  const label=x?'正在加载曲目…':old?'正在加载唱片史…':'正在加载喜欢的单曲…';
  if(x?.added)extraAlbum(x,'');
  const waitingHead=x?.added?page.innerHTML.split('<section class="xpEvidence">')[0]:(x?albumHead(x,true):'');
  page.innerHTML=waitingHead+'<div data-waiting role="status"><div class="ivPending">'+label+'　<a href="#today">回到今日</a></div></div>';
  if(move)scrollTo(0,0);
  const wait=sections.map(name=>ensurePart(name).catch(err=>{
   if(compactMode||!current()||err.timedOut||!name.startsWith('sets/'))throw err;
   // Missing partition: fall back to the unchanged original tables.
   return Promise.all(['tracks','reviews','press'].map(ensurePart))
  }));
  Promise.all(wait).then(()=>{
   if(!current())return;
   if(partsFor(v,id).length){pageFailed(move);return}
   render(move)
  },()=>{if(current())pageFailed(move)});
  return
 }
 if(old)archive();
 else if(v==='guide')trailIndex(id);
 else if(v==='path'){trailPage(id);fillTrailLinks()}
 else if(v==='pair'){pairPage(id,route.split('/')[2]);fillTrailLinks()}
 else if(v==='style'){openTheme(get(id))}
 else if(v==='explore'){
  const to=setByKey.get(id),target=to?'issue/'+to.no:'issues';
  history.replaceState(history.state,'','#'+target);render(move);return
 }
 else if(v==='album')detail(get(id));
 else if(v==='library'||v==='search')library(v==='search'&&move);
 else if(v==='shelf')shelf();
 else if(v==='monthly')monthPage(id);
 else if(v==='issue')issue(+id);
 else if(v==='mix')issue(0,id);
 else if(v==='issues')allIssues();
 else home();
 if(move){
  if(/^s\d+$/.test(v)&&history.state?.offset==null)alignChapter(v);
  else if(v==='album'&&route.includes('/track/')&&history.state?.offset==null){
   scrollTo(0,0);showTrack()
  }else scrollTo(0,history.state?.offset||0)
 }
}
function fileSleeve(x,origin){
 const dest=document.querySelector('.bar a[href="#shelf"]');
 if(!dest||!origin||!artwork(x,false)||!Element.prototype.animate||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const r=dest.getBoundingClientRect(),img=document.createElement('img');
 const sx=origin.left+origin.width/2-24,sy=origin.top+origin.height/2-24;
 img.alt='';img.src=artwork(x,false)||origin.querySelector?.('img')?.src||'';img.className='flyingJacket';document.body.appendChild(img);
 const endX=r.left+r.width/2-24,endY=r.top+r.height/2-24;
 const step=(px,py,s,angle)=>({transform:'translate('+px+'px,'+py+'px) scale('+s+') rotate('+angle+'deg)'});
 const a=img.animate([{...step(sx,sy,.4,0),opacity:0},{...step(sx,sy-36,1.06,-6),offset:.25,opacity:1},{...step(endX,endY,.32,0),opacity:0}],{duration:620,easing:'cubic-bezier(.2,.72,.35,1)'});
 a.onfinish=a.oncancel=()=>img.remove()
}
function change(x,act,origin){
 if(!x)return;
 if(act==='done'&&heard(x))act='unhear';
 const old=state,next={...state,heard:{...state.heard},archivedHeard:{...state.archivedHeard},wish:{...state.wish}};
 let msg;
 if(act==='want'&&!heard(x)){
  if(wished(x)){delete next.wish[x.id];msg='已移出想听'}else{next.wish[x.id]=Date.now();msg='已加入想听'}
 }else if(act==='done'&&next.archivedHeard[x.id]){
  next.heard[x.id]=next.archivedHeard[x.id];
  delete next.archivedHeard[x.id];delete next.wish[x.id];
  msg='已恢复收听记录'
 }else if(act==='done'){
  C.finish(next,x.id,Date.now())
 }else if(act==='unhear'&&heard(x)){
  next.archivedHeard[x.id]=next.heard[x.id];
  delete next.heard[x.id];msg='已移出已听'
 }else if(act==='replay'&&heard(x)){
  next.heard[x.id]=copyListen(heard(x));C.finish(next,x.id,Date.now());msg='已记下第 '+next.heard[x.id].plays+' 次收听'
 }else return;
 if(!applySnapshot(next))return;
 undo=old;
 refresh();
 if(act==='done'&&old.archivedHeard[x.id]){tell(msg,true);return}
 if(act==='done'){fileSleeve(x,origin);msg=completeAlert(x)}
 if(act==='done'||act==='replay')openRate(x,true,msg);else tell(msg,true)
}
function refresh(){
 const y=scrollY,opened=[...page.querySelectorAll('details[open]')].map(d=>d.className);
 if((['library','search'].includes(route)||route.startsWith('style/')))paintList(true);else render(false);
 for(const d of page.querySelectorAll('details'))if(opened.includes(d.className))d.open=true;
 scrollTo(0,y)
}
function go(dest){
 if(dest==='#search'){
  // Start a new global search without disturbing Back from an album.
  browseState.delete('search');
  if(route==='search'){
   sourceFilter=group=chapter=tag=period=fold='';filter='all';display=36;
   library(true);document.getElementById('query')?.select();scrollTo(0,0);return
  }
 }
 if(dest==='#'+route){
  if(page.querySelector('[role="alert"]'))render();
  else if(scrollY)scrollTo(0,0);
  return
 }
 const previous=location.hash||'#today';
 try{
  if(scrollY||history.state?.offset)history.replaceState({...history.state,offset:scrollY,recordAt:libraryPosition(dest)},'');
  history.pushState({from:previous,...(dest==='#search'?{finderKey:Date.now()+'-'+(++finderSeq)}:{}),fromGuide:dest.startsWith('#issue/')&&(previous.startsWith('#guide/')||!!history.state?.fromGuide)},'',dest)
 }catch{
  // WebViews may rate-limit history updates during a burst of taps.
  location.hash=dest;return
 }
 if(location.hash!==dest){location.hash=dest;return}
 render()
}
function revertLast(){
 if(!undo)return;
 const next={...state,...payload(undo)};
 if(!applySnapshot(next))return;
 undo=null;diary.changed();refresh();tell('已撤销')
}
function payload(s){
 return {v:2,heard:s.heard,archivedHeard:s.archivedHeard,wish:s.wish,ratings:s.ratings,likes:s.likes,panels:s.panels,weights:s.weights,vault:s.vault,book:validateBook(s.book)}
}
async function backup(){
 try{
  if(readBlocked)throw Error();
  const pass=await diary.ask({title:'导出加密备份',description:'设置备份口令，导入时会用到。私人听后记仍由原来的手记口令保护。',create:true});
  if(!pass)return;
  const cipher=await diary.seal(payload(state),pass);
  const data=JSON.stringify({v:2,format:'Ivealbums',cipher}),a=document.createElement('a');
  a.download='Ivealbums-'+dateKey()+'.json';a.href=URL.createObjectURL(new Blob([data],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),8000);
  tell('已生成加密备份，请妥善保管口令。')
 }catch{tell('无法导出加密备份，请检查浏览器权限和原有记录。')}
}
function merge(){
 const input=document.createElement('input');input.type='file';input.accept='.json';
 input.onchange=async()=>{
  try{
   const file=input.files[0];if(!file)return;if(file.size>24000000||readBlocked)throw Error();
   let v=JSON.parse(await (file.text?file.text():new Response(file).text()));
   if(v?.v===2&&v.format==='Ivealbums'&&diary.isCipher(v.cipher)){
    const pass=await diary.ask({title:'导入加密备份',description:'请输入导出文件时设置的备份口令。',create:false});
    if(!pass)return;
    try{v=await diary.unseal(v.cipher,pass)}catch{tell('口令不正确或备份已损坏，未更改任何记录。');return}
    if(v?.v!==2||!v.book||(v.vault!=null&&!diary.isCipher(v.vault)))throw Error();
   }else if(v?.v!==1)throw Error();
   let songs;
   if(v.v===2&&Object.keys(v.likes||{}).length){
    for(const file of likeParts(v.likes))await ensurePart(file);
    songs=new Set(flattenBy(records,x=>lookup(x).map(s=>C.track(x,s))))
   }
   const before=state,stamp=lastSaved,incoming=C.read(v,byId,songs);
   const next=C.merge(state,incoming);
   next.book=collectBook(v.book).local;
   if(v.vault&&v.v===2&&JSON.stringify(v.vault)!==JSON.stringify(state.vault)){
    next.vault=await diary.merge(v.vault);
    if(!next.vault)return
   }
   if(stamp!==lastSaved){tell('唱片集刚刚有更新，请重新导入。');return}
   if(JSON.stringify(payload(next))===JSON.stringify(payload(before))){tell('没有需要新增的记录');return}
   if(!confirm('将备份合并到唱片集？同一张专辑保留本机的评分和听后记，补入新的记录与重听次数。'))return;
   if(!applySnapshot(next))return;
   undo=before;if(route==='shelf')shelfMode=defaultShelf();diary.changed();refresh();tell('已合并唱片集，原有记录已保留。',true)
  }catch{tell('没有读到有效的唱片集备份，原有记录未变。')}
 };input.click()
}
document.addEventListener('click',e=>{
 let link=e.target.closest('a'),row=e.target.closest('#book .ar, #book .spotlight-cover');
 const b=e.target.closest('button'),action=b?.dataset.act;
 const personal=b?.dataset.personal;
 if(personal){
  if(personal==='title'){
   const open=b.getAttribute('aria-expanded')==='true';
   b.setAttribute('aria-expanded',String(!open));b.textContent=open?'展开全名':'收起全名';return
  }
  if(personal==='undo-finish'){closeRate();revertLast();return}
  if(personal==='rate')openRate(get(b.dataset.id));
  else if(personal==='cancel-rate')closeRate(true);
  else if(personal==='heart')setLike(b);
  else if(personal==='note')diary.open(b.dataset.id);
  else if(personal==='lock')diary.lock();
  else if(personal==='unlock')void diary.unlock();
  return
 }
 if(link?.dataset.play){state.opened=link.dataset.play;persist();openMusic(e,link);return}
 if(link&&link.getAttribute('href')?.startsWith('#')&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey){e.preventDefault();go(link.hash);return}
 if(!link&&!b&&row){go(href(get(row.closest('[data-id]').dataset.id)));return}
 if(!action)return;
 switch(action){
 case 'next': notePageTurn();daily(true);render(false);break;
 case 'filter':filter=b.dataset.mode;display=36;paintList();break;
 case 'shelf':shelfMode=b.dataset.mode;rememberChoice('shelf',shelfMode);render(false);break;
 case 'backNote':case 'nextNote':{
 const n=noteDeck.length;notePosition=(notePosition+(action==='nextNote'?1:n-1))%n;
 const box=document.getElementById('dailyNote');box.innerHTML=dailyNote();box.querySelector('[data-act='+action+']')?.focus({preventScroll:true});break}
 case 'fold':fold=fold===b.dataset.key?'':b.dataset.key;facets();page.querySelector('[data-key='+b.dataset.key+']')?.focus({preventScroll:true});break;
 case 'facet':{
 const k=b.dataset.field,v=b.dataset.value;
 if(k==='group'){group=v;tag=''}else if(k==='chapter')chapter=v;else if(k==='tag')tag=v;else if(k==='period')period=v;else if(k==='guide')sourceFilter=v;
 display=36;fold='';facets();paintList();page.querySelector('[data-key='+k+']')?.focus({preventScroll:true});break}
 case 'resetFilters':sourceFilter=group=chapter=tag=period=fold='';display=36;facets();paintList();break;
 case 'clearTerm':term='';display=36;library(true);break;
 case 'clear':filter='all';sourceFilter=chapter=tag=period=group=fold='';display=36;library();break;
 case 'more':display+=36;extendLibrary();break;
 case 'all':display=records.length;extendLibrary();break;
 case 'back':if(history.state?.from)history.back();else go('#library');break;
 case 'undo':revertLast();break;
 case 'toScore':document.getElementById('axisCard')?.scrollIntoView({block:'start'});break;
 case 'read':document.getElementById('review')?.scrollIntoView({block:'start'});break;
 case 'toTracks':document.querySelector('.tracklist')?.scrollIntoView({block:'start'});break;
 case 'newMix':mixEditor();break;
 case 'editMix':mixEditor(b.dataset.mid);break;
 case 'deleteMix':deleteMix(b.dataset.mid);break;
 case 'pinIssue':pinIssue(Number(b.dataset.no));break;
 case 'resetIssues':issueSection='全部';issueSearch='';allIssues();break;
 case 'issueSection':issueSection=b.dataset.choice;allIssues();page.querySelector('[data-choice="'+issueSection+'"]')?.focus({preventScroll:true});break;


 case 'export':backup();break;
 case 'import':merge();break;
 default:change(get(b.dataset.id),action,b.getBoundingClientRect())
 }
});
document.addEventListener('error',e=>{if(e.target instanceof HTMLImageElement){e.target.hidden=true;e.target.closest('.cover,.spotlight-cover')?.classList.add('error')}},true);
window.addEventListener('storage',e=>{if((e.key===collectionKey||e.key===null)&&localStorage.getItem(collectionKey)!==lastSaved){state=restore();undo=null;diary.changed();closeRate();;refresh();notice.hidden=true}});
if('scrollRestoration'in history)history.scrollRestoration='manual';
function reroute(){if(route!==(location.hash.slice(1)||'today'))render()}
window.addEventListener('popstate',()=>render());
window.addEventListener('hashchange',reroute);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&route==='today'&&(state.today?.date!==dateKey()||anchorDay!==dateKey()))render(false)});
for(const [id,txt] of [["r235","孟菲斯的太阳录音棚里没有空调。1954年夏天，一个名叫埃尔维斯·普雷斯利的19岁卡车司机花了四美元录了两首歌作为给母亲的生日礼物。录音棚老板山姆·菲利普斯在控制室里听到了什么——一个白人男孩的嗓音里住着黑人蓝调的灵魂。两年后，这张处女专辑问世，封面上的年轻人仰天长啸，吉他在手，还不知道自己即将炸开整个二十世纪流行文化的闸门。猫王不是第一个唱摇滚的人，但他是在种族隔离尚未瓦解的五十年代，让\"跨界\"变成身体语言的第一个人。"],["r500","1973年3月，平克·弗洛伊德走进伦敦艾比路录音棚，用九个月时间将录音棚变成了声音实验室。心跳声、收银机的叮当、精神崩溃者的独白——这些不是装饰音效，它们就是音乐本身。《月之暗面》连续741周停留在Billboard专辑榜上，至今保持着人类历史上最畅销专辑之一的纪录。但真正让它不朽的不是销量，而是它回答了\"一个摇滚乐队能走多远\"的问题：从布鲁斯和情歌出发，一路走到关于疯狂、死亡、时间与现代人精神困境的哲学追问。"],["r721","1982年11月，二十四岁的迈克尔·杰克逊交出了《Thriller》。彼时他刚因《Off the Wall》在格莱美受到冷遇而愤怒——他告诉制作人昆西·琼斯：\"下一张，我们要做到没有人能忽视它。\"在洛杉矶西湖录音棚里，两人用了九个月，将每一首歌打磨成精密的声音建筑：Eddie Van Halen在《Beat It》中贡献了一段教科书级的吉他独奏，标题曲请来恐怖片传奇文森特·普莱斯朗诵旁白——一首歌成了一场微型电影。但真正让这张专辑飞升的，是1983年摩城二十五周年晚会上那六分钟。迈克尔戴着一只水晶手套走上舞台，《Billie Jean》的鼓点响起，他向后滑去——仿佛物理定律在他身上暂停了一瞬。全美国在电视机前尖叫。这不是一场演出。这是一个黑人男孩在种族与阶级尚未和解的里根时代，用身体重新定义了\"主流\"的含义。四十余年后，《Thriller》依然是史上最畅销的专辑——它证明了艺术的野心与商业的野心从来不是天然的敌人。"],["r901","1991年秋天，一张封面印着婴儿在水下追逐美元钞票的专辑出现在唱片店的货架上。没有人预料到，《Nevermind》会在几周内把迈克尔·杰克逊从排行榜上挤下来。科特·柯本不关心排行榜——他关心的是青少年那种无处安放的愤怒、对成人世界的不信任、以及想要同时被理解和被遗忘的矛盾欲望。1994年4月，他用一颗子弹结束了自己的生命，二十七岁。但在此之前，他留下了这张专辑：十二首歌，四十二分钟，力道足以将整个摇滚乐的版图从洛杉矶的华丽金属转向西雅图的法兰绒衬衫。它不是关于成功——它是关于不适，而正是因为这种不适太过真实，全世界一千万人买了它。"],["r1279","2006年深秋，二十三岁的伦敦女孩艾米·怀恩豪斯走进纽约布鲁克林的录音棚。制作人马克·荣森给她放了六十年代女子组合Shangri-Las的唱片，然后找来布鲁克林的Dap-Kings乐队——一群忠于摩城时代录音美学的乐手——为她搭建了一座声音的时间机器。于是有了《Back to Black》：开篇第一句\"They tried to make me go to rehab, I said no no no\"，直接成为一种文化基因被刻入英文词典。但把这张专辑仅仅看作一首拒绝戒酒所的宣言，是对它最大的误读。当艾米唱出\"Love Is a Losing Game\"，她的嗓音里有艾拉·费兹杰拉和比莉·哈乐黛的幽魂，却揉进了二十一世纪名人在狗仔镜头前缓慢自毁的全部苍凉。她二十七岁死于酒精中毒，和柯本、乔普林、亨德里克斯和莫里森组成了摇滚乐最不愿提起的那个俱乐部——\"27俱乐部\"。但在此之前，她用三十四分钟证明了一件事：灵魂乐不是一种风格，它关乎一个活生生的人是否愿意把自己的伤口摊在麦克风前面。"],["r1407","2014年8月，密苏里州弗格森市，一名手无寸铁的黑人少年被警察枪杀。当抗议的火焰在全美各地燃起时，肯德里克·拉马尔正在录音棚里完成这张专辑的最后部分——他推翻了原定的发行日期，重写了几段歌词。最终交出的《To Pimp a Butterfly》不是一张关于愤怒的专辑，而是一张关于愤怒如何转化为尊严的专辑。Thundercat用六弦贝斯编织出爵士乐的骨架，Flying Lotus贡献了迷幻电子质感的制作，乔治·克林顿的和声像来自另一个维度的福音。但真正贯穿全专的，是一首反复出现的诗——\"I remember you was conflicted\"——它被一句一句拆开，散布在不同曲目之间，直到最后的《Mortal Man》中完整呈现，并最终指向一个令人窒息的问题：如果纳尔逊·曼德拉活到今天，他是否也会被这个他曾为之奋斗的世界所吞噬？最后三十秒，肯德里克采访了已故的2Pac——用一段从未公开的采访录音——让整张专辑变成了一场跨越时空的对话。他在问前辈：我们还有希望吗？而录音的沉默比任何回答都更震耳。"],["r1578","2022年夏天，碧昂丝交出了一张没有先行单曲、没有预告片、没有任何预警的专辑。封面上的她骑在一匹全息质感的马上——赤裸、发光、不可一世。《Renaissance》的标题暗示这是一场\"文艺复兴\"，但它真正的野心不在于复兴什么，而在于挖掘：挖掘黑人酷儿舞曲文化被主流乐坛遗忘了四十年的一切。她的叔叔约翰尼——一个死于艾滋病的同性恋黑人男性——曾在八十年代纽约的地下俱乐部里为她第一次播放House音乐。这张专辑就是那个时刻的回声。从Grace Jones的采样到Ballroom文化的引用，从九十年代纽瓦克的俱乐部节拍到约翰内斯堡的Amapiano节奏，碧昂丝用十六首无缝衔接的曲目建造了一座声音的档案馆。但这不是一堂历史课——\"You won't break my soul\"这句歌词在隔离刚解封的世界里，成为了一代人的生存宣言。当全世界都在计算感染人数和失业率时，碧昂丝说：站起来，跳舞。快乐从不只是一种奢侈，它是一种反抗。"],["r255","1959年3月2日，迈尔斯·戴维斯带着六位乐手走进纽约哥伦比亚录音棚，没有给他们任何事先排练过的材料。他只是带来了几页写有音阶和旋律草稿的纸，然后说：开始吧。两天之后，《Kind of Blue》完成。这张以调式即兴取代和弦进行的爵士专辑，用一种令人窒息的克制和空间感，重新定义了音乐中的\"少即是多\"。六十多年后，它仍然是所有爵士专辑中最被推荐的第一张——因为它证明了伟大的即兴不是关于你能演奏多少音符，而是关于你能在沉默中听见什么。"],["r1195","1999年9月9日早上9点9分，托马斯·班加尔特正在巴黎的录音棚里调试一台采样器。突然之间，机器爆炸了——火花、烟雾、一个小型的电子末日。当他从医院醒来时，据说他告诉搭档盖-曼努尔：我们不再是人类了，我们是机器人。这个故事很可能是编造的，但机器人头盔从此再也没有摘下。两年后诞生的《Discovery》，表面上是两个法国男孩对七十年代迪斯科和八十年代动漫的深情致敬，内里却是一次关于采样作为艺术形式的哲学论证。他们从数百张被遗忘的旧唱片中挖掘出只持续一秒的片段——一声鼓、一个弦乐短句、一句模糊的和声——然后像拼装乐高一样将它们变成全新的曲子。\"One More Time\"是一首由机器人声演唱的舞池赞歌，却可能是二十一世纪最人性化的音乐宣言：它关于庆祝，关于重复，关于在重复中找到自由。2006年，Daft Punk在科切拉音乐节的金字塔舞台上做了一场演出，被普遍认为改变了电子音乐现场表演的范式。没有人看到他们的脸——只看到两顶头盔，和两万八千个正在跳舞的人。"],["r1291","2006年冬天，贾斯汀·弗农输掉了一场他以为会赢的牌。他的乐队解散了，他的女朋友离开了他，他的肝脏被单核细胞增多症击倒。于是他收拾起最基本的录音设备、一把木吉他和几件法兰绒衬衫，开着他父亲的皮卡进了威斯康星北部的森林。小木屋里没有暖气，没有手机信号，甚至没有一条修好的路。他在那里住了四个月，每天劈柴、打猎、录音。他并不想做一张专辑——他只是需要一个活下去的理由。那些歌从雪和沉默中渗出来：一层又一层叠加的假声像冻湖上的薄雾，简单的吉他指弹像壁炉中木柴的噼啪声。没有人声会被量化、修音、美化——它们只是几轨弗农自己唱了又唱的录音叠在一起，每一个不完美的呼吸都是故意的。专辑完成后，他给那个离开的女孩取了一个化名Emma，但他后来承认Emma并不特指任何人——她是一个隐喻，一个\"永远之前\"的时间标记，一个你再也回不去的起点。这张专辑证明了：最宏大的情感，往往只需要最小的声音。"],["r447","1970年，马文·盖伊的弟弟弗兰基从越南战场回到了华盛顿特区的家。他带回来的不是勋章，而是关于稻田、燃烧的村庄和再也回不来的战友的故事。马文听着，沉默了很久。然后他告诉摩城唱片创始人——也是他的妹夫——贝瑞·戈迪，他要做一张关于战争的专辑。戈迪的回答是：\"马文，你是性感的象征。没有人想听你讲政治。\"盖伊没有争辩。他只是停止工作。罢工。一个人躲进底特律的录音棚，把自己关于越战、种族骚乱、城市贫困和环境污染的全部愤怒、困惑和祈祷灌进了一首歌。\"Mother, mother, there’s too many of you crying\"——开篇第一句不是对着听众唱的，而是对着全世界的母亲唱的。贝斯线的起伏像心跳，萨克斯的即兴像街头对话，盖伊自己的声音被叠加了三层——他和自己对话，和自己争辩，和自己和解。《What’s Going On》不是一张抗议专辑。它是一个人在看到太多痛苦之后，坐下来，诚实地问了一个至今没有人能回答的问题。"],["r1924","1996年，东京地下音乐圈没有人能准确描述Fishmans。主唱佐藤伸治的嗓音纤细如童声，贝斯手柏原讓的线条在雷鬼和dub之间漂移，鼓手茂木欣一的节奏像一场永远在慢动作中发生的海啸。当大多数日本乐队还在模仿英式吉他摇滚时，他们交出了《Long Season》——一首长达三十五分钟的单曲，被拆成五个部分塞满整张CD。它没有传统的副歌，没有AB段结构，甚至没有清晰的歌词——佐藤的声音更多是一种乐器，在日语和自创的舌音之间游荡，\"季节\"这个词像潮汐一样反复出现。最令人心碎的部分在第三乐章：一段重复了十二遍的钢琴琶音，每一次重复都比上一次更轻，直到几乎消失——然后突然一切重新涌回来，比之前更满，更亮。1999年，佐藤伸治在录制最后一张专辑后因先天性心脏病去世，年仅三十三岁。在他最后的现场录音中——《98.12.28 男達の別れ》——你能听到整个乐队在告别，但没有人说出口。日本音乐有一种独特的品质：它能把悲伤翻译成某种近乎透明的东西。"],["r2000","2013年夏天，SM娱乐将f(x)的第二张正规专辑包装成了一盘粉色的VHS录像带——这对一支\"偶像女团\"来说简直不可理喻。没有人会为K-Pop专辑设计复古录像带的包装，正如没有人会在一首标题为《Rum Pum Pum Pum》的流行歌曲里用智齿来比喻初恋的疼痛。但f(x)从来不是一支普通的偶像团体。在SM的宇宙里，她们是被贴上\"实验\"标签的那一支——不够甜美、不够性感、不够\"正常\"——但也因此获得了所有女团中最令人眩晕的创作自由。《Pink Tape》的开场曲不是一首歌，而是一段近两分钟的声音素描：教室里粉笔的摩擦声、课间的闲聊、铅笔在纸上划过的沙沙声——然后贝斯线突然闯入，一切人声被处理成从另一端传来的梦境信号。这张专辑没有遵循当时K-Pop的任何规则，却因此成为了之后所有打破规则者的先例。2019年，f(x)成员崔雪莉——那个曾因为在社交媒体上不穿内衣而被网暴无数次的女孩——选择了离开。她的死亡让《Pink Tape》的回听多了一层无法剥离的重量：那些关于少女身份的探索，那些关于自由与束缚的暗喻，原来不只是概念——它们是真实的人生。"],["r2187","2010年，一支来自河北石家庄的乐队花了十年时间做出了他们的第一张专辑。小号手兼主唱董二千用华北平原上每一个普通人的口吻，唱出了工厂下岗、城市变迁与个体尊严的沉浮。开篇第一句——\"傍晚六点下班\"——是整整一代中国人的生物钟，它比任何社会学论文都更准确地描摹了后工业中国城市的精神地貌。这张专辑没有一首歌在追求流行。旋律在摇滚、民谣和爵士之间游走，小号声像雾霾中的一束探照灯。《杀死那个石家庄人》从一把木吉他的叙事歌谣逐渐堆积成噪音的悬崖——它的戏剧结构不是来自编曲公式，而是来自情感的真实重量。在崔健的旗帜之后，在魔岩三杰的传说之后，中国独立音乐一直在寻找一种不需要借用西方摇滚语法就能诚实地讲述本土经验的语言。《万能青年旅店》给出了它的答案：它只需要一支小号、一把吉他，和足够多的沉默。"]])get(id).blurb=txt;
if(window.IvePrivate&&window.PersonalUI) {
 window.IvePrivate.init({get,onLock:()=>window.PersonalUI.onLock()});
 window.PersonalUI.init({records,search(query){const ws=String(query).trim().split(/\s+/).map(short).filter(Boolean);return records.filter(x=>ws.every(w=>albumText(x).includes(w)))},go,toast:tell});
}
render();
if(storageBad)tell('当前浏览器无法保留本地记录，请开启本地存储。')
};
// An older cached index still runs app.js as its last deferred script.
if (!window.iveBootWait) window.IveStart();
