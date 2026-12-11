(function () {
  var app = document.getElementById('app');
  var T = null, cache = {};
  var SEAL = { '2RS': 'iki taraf contalı', '2Z': 'iki taraf metal kapaklı', 'Z': 'tek taraf metal kapaklı', 'RS': 'tek taraf contalı' };
  var PRIO = ['FAG', 'INA', 'NKE', 'NTN', 'SNR', 'NTN-SNR', 'IKO', 'ZWA', 'HCH', 'MRS', 'SKF', 'NSK', 'Timken', 'Koyo', 'Nachi'];

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function get(u) {
    if (!cache[u]) cache[u] = fetch(u).then(function (r) { if (!r.ok) throw new Error(u); return r.json(); });
    return cache[u];
  }
  function tree() { return T ? Promise.resolve(T) : get('data/tree.json').then(function (t) { T = t; return t; }); }
  function catHash(p) { return '#k-' + p.split('/').join('--'); }
  function label(p) { return T.cats[p] ? T.cats[p].l : p; }
  function crumbs(items) {
    return '<nav class="bc" aria-label="Konum"><span><a href="#ana">Ana sayfa</a></span>' + items.map(function (x) {
      return '<span>' + (x[0] ? '<a href="' + x[0] + '">' + esc(x[1]) + '</a>' : esc(x[1])) + '</span>';
    }).join('') + '</nav>';
  }
  function pathCrumbs(p) {
    var parts = p.split('/'), out = [];
    for (var i = 1; i <= parts.length; i++) { var q = parts.slice(0, i).join('/'); out.push([catHash(q), label(q)]); }
    return out;
  }
  function treeHtml(cur) {
    function ul(p) {
      var c = T.cats[p];
      return '<ul>' + c.ch.map(function (k) {
        var on = k === cur ? ' class="on"' : '';
        var sub = (cur === k || cur.indexOf(k + '/') === 0) && T.cats[k].ch.length ? ul(k) : '';
        return '<li><a href="' + catHash(k) + '"' + on + '><span>' + esc(T.cats[k].l) + '</span><small>' + T.cats[k].n + '</small></a>' + sub + '</li>';
      }).join('') + '</ul>';
    }
    return '<aside class="tree"><h3>Ürün grupları</h3><ul>' + T.top.map(function (t) {
      var on = t === cur ? ' class="on"' : '';
      return '<li><a href="' + catHash(t) + '"' + on + '><span>' + esc(T.cats[t].l) + '</span><small>' + T.cats[t].n + '</small></a>' + ((cur === t || cur.indexOf(t + '/') === 0) ? ul(t) : '') + '</li>';
    }).join('') + '</ul></aside>';
  }
  function card(p) {
    var c = T.cats[p];
    return '<a class="cat" href="' + catHash(p) + '"><img src="assets/img/p/s/' + c.ic + '.jpg" alt="" width="64" height="64" loading="lazy"><span><b>' + esc(c.l) + '</b><small>' + c.n + ' ürün</small></span></a>';
  }
  function setTitle(t) { document.title = t + ' | Özevren Rulman'; }
  function nav(active) {
    document.querySelectorAll('.nav a').forEach(function (a) { a.classList.toggle('on', a.getAttribute('href') === '#' + active); });
  }

  function viewTpl(id) {
    var t = document.getElementById('tpl-' + id);
    app.innerHTML = t ? t.innerHTML : '';
    window.OzvBindSearch(app);
  }

  function viewRoot() {
    var h = '<div class="wrap">' + crumbs([['', 'Ürünler']]) + '<div class="cat-l">' + treeHtml('') + '<div><h1>Ürün kataloğu</h1><p class="lead">' +
      'Ürünler ailelerine ve serilerine göre gruplanmıştır. Bir grup seçin ya da ihtiyacınız olan ürün kodunu arama kutusuna yazın.</p>' +
      T.top.map(function (t) {
        return '<h2 style="margin-top:26px;font-size:24px"><a href="' + catHash(t) + '">' + esc(T.cats[t].l) + '</a> <small class="muted" style="font-size:15px">' + T.cats[t].n + '</small></h2><div class="subs">' + T.cats[t].ch.map(card).join('') + '</div>';
      }).join('') + '</div></div></div>';
    app.innerHTML = h;
    setTitle('Ürün kataloğu');
  }

  function viewCat(p, serSlug) {
    var c = T.cats[p];
    if (!c) { viewNotFound(); return; }
    var ser = null;
    if (serSlug) c.ser.forEach(function (s) { if (s[1] === serSlug) ser = s[0]; });
    var bc = pathCrumbs(p);
    if (ser) bc.push(['', ser]); else bc[bc.length - 1] = ['', c.l];
    var h = '<div class="wrap">' + crumbs(bc) + '<div class="cat-l">' + treeHtml(p) + '<div><h1>' + esc(c.l) + (ser ? ': ' + esc(ser) : '') + '</h1><p class="lead">' + esc(c.d) + '</p>';
    if (c.ch.length) h += '<div class="subs">' + c.ch.map(card).join('') + '</div>';
    if (c.leaf) {
      h += '<h2 style="font-size:22px">Ürünler</h2><div class="panel"><div class="filt"><input class="f-t" type="search" placeholder="Bu listede kod ara" aria-label="Bu listede kod ara"><select class="f-b" aria-label="Marka"></select><select class="f-s" aria-label="Seri"></select><span class="n f-n">Yükleniyor…</span></div><div id="plist" data-dim="' + (c.dim ? 1 : 0) + '"' + (ser ? ' data-series="' + esc(ser) + '"' : '') + '><p class="muted" style="padding:20px 14px">Liste yükleniyor…</p></div></div>';
    }
    h += '</div></div></div>';
    app.innerHTML = h;
    setTitle(ser ? ser + ' ' + c.l : c.l);
    if (c.leaf) {
      get('data/c/' + p.split('/').join('-') + '.json').then(function (rows) {
        window.OzvTable(document.getElementById('plist'), '', { data: rows, link: function (s) { return '#urun-' + s; } });
      });
    }
  }

  function fmt(x) { return String(x).replace('.', ','); }
  function viewProduct(slug) {
    var k = /[0-9a-z]/.test(slug.charAt(0)) ? slug.charAt(0) : '_';
    app.innerHTML = '<div class="wrap band"><p class="muted">Ürün yükleniyor…</p></div>';
    get('data/u/' + k + '.json').then(function (m) {
      var leaf = m[slug];
      if (!leaf) { viewNotFound(); return; }
      return Promise.all([get('data/c/' + leaf + '.json'), get('data/p/' + leaf + '.json')]).then(function (r) { renderProduct(slug, leaf, r[0], r[1]); });
    }).catch(viewNotFound);
  }
  var KIND = {
    B: [['d', 'İç çap'], ['D', 'Dış çap'], ['B', 'Genişlik']], T: [['d', 'İç çap'], ['D', 'Dış çap'], ['T', 'Toplam genişlik']],
    H: [['d', 'Mil pulu iç çapı'], ['D', 'Yatak pulu dış çapı'], ['H', 'Yükseklik']], S: [['d<sub>1</sub>', 'Mil çapı'], ['d', 'Rulman deliği'], ['B<sub>1</sub>', 'Manşon genişliği']],
    C: [['d', 'Mil çapı'], ['D', 'Dış çap'], ['C', 'Makara genişliği']], F: [['F<sub>w</sub>', 'Makara yolu çapı'], ['D', 'Dış çap'], ['C', 'Genişlik']], U: [['d', 'Mil çapı'], null, null]
  };
  var TECH = [
    ['Cr', 'perf', 'C<sub>r</sub>', 'Dinamik yük sayısı, radyal', 'N'], ['C0r', 'perf', 'C<sub>0r</sub>', 'Statik yük sayısı, radyal', 'N'],
    ['Ca', 'perf', 'C<sub>a</sub>', 'Dinamik yük sayısı, eksenel', 'N'], ['C0a', 'perf', 'C<sub>0a</sub>', 'Statik yük sayısı, eksenel', 'N'],
    ['Cur', 'perf', 'C<sub>ur</sub>', 'Yorulma sınır yükü, radyal', 'N'], ['Cua', 'perf', 'C<sub>ua</sub>', 'Yorulma sınır yükü, eksenel', 'N'],
    ['nG', 'perf', 'n<sub>G</sub>', 'Limit hız', '1/min'], ['nB', 'perf', 'n<sub>ϑr</sub>', 'Referans hız', '1/min'], ['m', 'perf', '≈m', 'Ağırlık', 'kg'],
    ['da_min', 'mount', 'd<sub>a min</sub>', 'Mil omuzu minimum çapı', 'mm'], ['da_max', 'mount', 'd<sub>a max</sub>', 'Mil omuzu maksimum çapı', 'mm'],
    ['Da_max', 'mount', 'D<sub>a max</sub>', 'Yuva omuzu maksimum çapı', 'mm'], ['Da_min', 'mount', 'D<sub>a min</sub>', 'Yuva omuzu minimum çapı', 'mm'],
    ['ra_max', 'mount', 'r<sub>a max</sub>', 'Maksimum köşe radyüsü', 'mm'], ['r_min', 'dims', 'r<sub>min</sub>', 'Minimum pah ölçüsü', 'mm'], ['a', 'dims', 'a', 'Yük merkezi mesafesi', 'mm'],
    ['D1', 'dims', 'D<sub>1</sub>', 'Dış bilezik iç çapı', 'mm'], ['d1', 'dims', 'd<sub>1</sub>', 'İç bilezik omuz çapı', 'mm'],
    ['d2', 'dims', 'd<sub>2</sub>', 'İç bilezik yuvarlanma yolu çapı', 'mm'], ['ds', 'dims', 'd<sub>s</sub>', 'Yağlama deliği çapı', 'mm'],
    ['ns', 'dims', 'n<sub>s</sub>', 'Yağlama kanalı genişliği', 'mm'], ['Tmin', 'temp', 'T<sub>min</sub>', 'Çalışma sıcaklığı, en düşük', '°C'],
    ['Tmax', 'temp', 'T<sub>max</sub>', 'Çalışma sıcaklığı, en yüksek', '°C'], ['e', 'calc', 'e', 'Fa/Fr sınır değeri (X ve Y faktörleri için)', ''],
    ['Y', 'calc', 'Y', 'Eksenel yük faktörü', ''], ['Y1', 'calc', 'Y<sub>1</sub>', 'Dinamik eksenel yük faktörü', ''], ['Y2', 'calc', 'Y<sub>2</sub>', 'Dinamik eksenel yük faktörü', ''], ['Y0', 'calc', 'Y<sub>0</sub>', 'Statik eksenel yük faktörü', '']
  ];
  var GROUPS = [['perf', 'Ana boyutlar ve performans verileri'], ['mount', 'Montaj ölçüleri'], ['dims', 'Boyutlar'], ['temp', 'Sıcaklık aralığı'], ['calc', 'Hesaplama faktörleri']];
  function numTr(v) { return Number(v).toLocaleString('tr-TR', { maximumFractionDigits: 3 }); }
  function uv(v, u) { return u ? '<span class="uv" data-v="' + v + '" data-u="' + u + '">' + numTr(v) + ' ' + u + '</span>' : numTr(v); }
  function medVal(v, u) {
    if (['mm', 'N', 'kg', '°C', '1/min'].indexOf(u) >= 0 && /^-?\d+(\.\d+)?$/.test(v)) return uv(parseFloat(v), u);
    return esc(v) + (u ? ' ' + esc(u) : '');
  }
  function toNum(x) { return parseFloat(String(x).replace(',', '.')); }

  function renderProduct(slug, leaf, list, det) {
    var i = -1;
    for (var j = 0; j < list.length; j++) if (list[j][0] === slug) { i = j; break; }
    if (i < 0) { viewNotFound(); return; }
    var row = list[i], d = det[i];
    var path = null;
    Object.keys(T.cats).forEach(function (cp) { if (cp.split('/').join('-') === leaf) path = cp; });
    var c = T.cats[path];
    var disp = row[1], brand = row[2], ser = row[3], dims = (row[4] || row[5] || row[6]) ? [row[4], row[5], row[6]] : null;
    var kod = d[1], key = d[2], note = d[3], desc = d[4], fam = d[5], dsrc = d[6], dkind = d[7] || 'B', dw = d[8] || '', tv = d[10] || {}, tsrc = d[11] || '';
    var name = disp + (brand ? ' ' + brand : '');
    var flags = {};
    key.split('|').slice(2).forEach(function (x) { var a = x.split('='); if (a.length === 2) flags[a[0]] = a[1]; });
    var eqs = [];
    if (key && fam !== 'pb' && fam !== 'ln' && fam !== 'ot') {
      for (var e = 0; e < det.length; e++) if (e !== i && det[e][2] === key) eqs.push(list[e]);
      eqs.sort(function (a, b) {
        var pa = PRIO.indexOf(a[2]), pb = PRIO.indexOf(b[2]);
        return (pa < 0 ? 99 : pa) - (pb < 0 ? 99 : pb) || String(a[1]).localeCompare(b[1]);
      });
    }
    var others = [];
    eqs.forEach(function (q) { if (q[2] && q[2] !== brand && others.indexOf(q[2]) < 0) others.push(q[2]); });
    var img = 'assets/img/p/' + c.ic + '.jpg';
    var info = [['Marka', brand ? esc(brand) : 'Belirtilmemiş'], ['Ürün numarası', esc(disp)], ['Ürün grubu', '<a href="' + catHash(path) + '">' + esc(c.l) + '</a>']];
    if (ser) info.push(['Seri', esc(ser)]);
    if (flags.seal) info.push(['Sızdırmazlık', SEAL[flags.seal] || flags.seal]);
    if (flags.clr) info.push(['İç boşluk', esc(flags.clr)]);
    if (note) info.push(['Açıklama', esc(note)]);
    if (kod) info.push(['Stok kodu', esc(kod)]);
    var groups = ['<div class="tg"><h3>Ürün bilgileri</h3><table class="tt">' + info.map(function (x) { return '<tr><th>' + x[0] + '</th><td colspan="2">' + x[1] + '</td></tr>'; }).join('') + '</table></div>'];
    var syms = KIND[dkind] || KIND.B, dimRows = [], keys = '';
    if (dims) {
      [0, 1, 2].forEach(function (n) { if (dims[n] !== '' && dims[n] != null && syms[n]) dimRows.push([syms[n][0], uv(toNum(dims[n]), 'mm'), syms[n][1]]); });
      keys = '<div class="pd-keys">' + dimRows.map(function (r) { return '<div><span>' + r[0] + '</span><b>' + r[1].replace(/<[^>]+>/g, '') + '</b></div>'; }).join('') + '</div>';
    }
    var med = d[9] && d[9]._f ? d[9] : null;
    if (med) {
      var mrows = med._f.map(function (x) { return [x[0], medVal(x[1], x[2]), esc(x[3])]; });
      if (med._m) mrows.push(['≈m', medVal(String(med._m[0]), med._m[1]), 'Ağırlık']);
      var have = { Cr: 1, C0r: 1, Ca: 1, C0a: 1 }, msyms = {};
      med._f.forEach(function (x) { msyms[x[0]] = 1; });
      TECH.forEach(function (t) { if (msyms[t[2]]) have[t[0]] = 1; });
      if (med._m) have.m = 1;
      TECH.forEach(function (t) { if (t[1] === 'perf' && tv[t[0]] != null && !have[t[0]]) mrows.push([t[2], uv(tv[t[0]], t[4]), t[3]]); });
      groups.push('<div class="tg"><h3>Ana boyutlar ve performans verileri</h3><table class="tt">' + mrows.map(function (r) { return '<tr><th class="sy">' + r[0] + '</th><td class="va">' + r[1] + '</td><td class="de">' + r[2] + '</td></tr>'; }).join('') + '</table></div>');
    }
    var byG = {}, anyTech = !!med;
    TECH.forEach(function (t) { if (tv[t[0]] != null && !(med && (t[1] === 'perf' || have[t[0]]))) { (byG[t[1]] = byG[t[1]] || []).push([t[2], uv(tv[t[0]], t[4]), t[3]]); anyTech = true; } });
    GROUPS.forEach(function (g) {
      var rows = (g[0] === 'perf' && !med ? dimRows : []).concat(byG[g[0]] || []);
      if (!rows.length) return;
      var title = g[0] === 'perf' && !(byG.perf || []).length ? 'Ana boyutlar' : g[1];
      groups.push('<div class="tg"><h3>' + title + '</h3><table class="tt">' + rows.map(function (r) { return '<tr><th class="sy">' + r[0] + '</th><td class="va">' + r[1] + '</td><td class="de">' + r[2] + '</td></tr>'; }).join('') + '</table></div>');
    });
    var sfx = [], seen = {};
    desc.replace(/\//g, ' / ').split(/[\s\-]+/).slice(1).forEach(function (tok) {
      for (var s = 0; s < T.suffix.length; s++) {
        if (new RegExp(T.suffix[s][0]).test(tok)) { if (!seen[tok]) { sfx.push([tok, T.suffix[s][1]]); seen[tok] = 1; } break; }
      }
    });
    if (sfx.length) groups.push('<div class="tg"><h3>Sonek açıklaması</h3><table class="tt">' + sfx.map(function (x) { return '<tr><th class="sx">' + esc(x[0]) + '</th><td colspan="2">' + esc(x[1]) + '</td></tr>'; }).join('') + '</table></div>');
    var srcs = [];
    if (med) srcs.push('Schaeffler medias kataloğu' + (med._l ? ' (aynı temel tasarım, iç boşluk hariç)' : ''));
    if (Object.keys(tv).length) srcs.push(tsrc || 'üretici kataloğu');
    var noteHtml = srcs.length ? '<p class="note">Teknik veriler: ' + srcs.join(' ve ') + '.</p>' : (dims ? '<p class="note">' + (dsrc === 'iso' ? 'Ana boyutlar ISO standart sınır ölçüleridir; özel tasarımlarda üretici kataloğu esas alınır.' : 'Ölçüler ürün tanımından alınmıştır.') + '</p>' : '');
    var fig = '';
    if (dw) {
      var main = dw === 'sr' && tv.D1 != null && tv.d2 != null ? 'sr-full' : dw;
      fig = '<figure class="tech-dw"><img src="assets/img/t/dw-' + main + '.svg" alt="' + esc(c.l) + ' ölçü çizimi" width="320" height="380">' +
        (dw === 'sr' && tv.da_min != null ? '<img class="mnt" src="assets/img/t/dw-mnt-sr.svg" alt="Montaj ölçüleri çizimi" width="320" height="174">' : '') + '</figure>';
    }
    var tog = (dimRows.length || anyTech) ? '<div class="utg" role="group" aria-label="Birim sistemi"><button type="button" class="on" data-unit="m">Metrik</button><button type="button" data-unit="i">İngiliz ölçü sistemi</button></div>' : '';
    var techHtml = '<section class="pd-sec" id="teknik"><div class="sec-h"><h2>Teknik veriler</h2>' + tog + '</div><div class="tech' + (fig ? '' : ' nodw') + '">' + fig + '<div class="tech-tb">' + groups.join('') + noteHtml + '</div></div></section>';
    var eqHtml = '';
    if (eqs.length) {
      eqHtml = '<section class="pd-sec" id="esdegerler"><div class="sec-h"><div><h2>Eşdeğer ürünler</h2><p>Bu ürünle aynı ölçü ve özellikteki stok ürünleri' + (others.length ? ': ' + others.slice(0, 8).map(esc).join(', ') : '') + '.</p></div></div>' +
        '<div class="panel"><div class="scroll"><table class="t"><thead><tr><th>Ürün</th><th>Marka</th><th class="num">Teklif</th></tr></thead><tbody>' +
        eqs.slice(0, 60).map(function (q) { return '<tr><td><a class="code" href="#urun-' + esc(q[0]) + '">' + esc(q[1]) + '</a></td><td>' + esc(q[2] || '-') + '</td><td class="num"><button class="btn btn-o addq" data-add data-s="' + esc(q[0]) + '" data-c="' + esc(q[1]) + '" data-b="' + esc(q[2]) + '">Ekle</button></td></tr>'; }).join('') +
        '</tbody></table></div></div><p class="note">Eşdeğerlik; temel ölçü serisi, sızdırmazlık, iç boşluk ve konik delik bilgisine göre belirlenir. Kafes malzemesi ve iç tasarım markaya göre değişebilir; kritik uygulamalarda teknik ekibimize danışın.</p></section>';
    }
    var tabs = '<nav class="pd-tabs"><a href="#teknik" data-jump="teknik">Teknik veriler</a>' + (eqs.length ? '<a href="#esdegerler" data-jump="esdegerler">Eşdeğer ürünler <small>' + eqs.length + '</small></a>' : '') + '</nav>';
    var bc = pathCrumbs(path); bc.push(['', disp]);
    app.innerHTML = '<div class="wrap">' + crumbs(bc) +
      '<div class="pd2"><div class="pd-media"><img src="' + img + '" alt="' + esc(c.l) + '" width="900" height="712"></div>' +
      '<div class="pd-info"><p class="pd-eye"><a href="' + catHash(path) + '">' + esc(c.l) + '</a>' + (ser ? ' · ' + esc(ser) : '') + '</p>' +
      '<h1 class="code">' + esc(disp) + (brand ? ' <span class="bdg">' + esc(brand) + '</span>' : '') + '</h1>' + keys +
      '<div class="buy2"><p class="pr">Fiyat ve teslim süresi talep üzerine</p><p class="muted">Ürünü teklif listesine ekleyin, satış ekibimiz aynı gün dönüş yapsın.</p>' +
      '<div class="row"><input id="q" type="number" min="1" value="1" aria-label="Adet"><button class="btn btn-p" data-add data-qty="q" data-s="' + esc(slug) + '" data-c="' + esc(disp) + '" data-b="' + esc(brand) + '">Teklif listesine ekle</button></div>' +
      '<a class="btn btn-o" style="width:100%" href="tel:+902163944545">Satış ekibi: 0 216 394 45 45</a></div>' +
      '<ul class="pd-ok"><li>Yetkili distribütör güvencesiyle orijinal ürün</li><li>İstanbul lojistik merkezlerinden 7/24 sevkiyat</li>' +
      (eqs.length ? '<li>' + eqs.length + ' eşdeğer ürün stokta: <a href="#esdegerler" data-jump="esdegerler">listeyi gör</a></li>' : '') + '</ul></div></div>' +
      tabs + techHtml + eqHtml + '</div>';
    if (window.OzvUnits) window.OzvUnits(document.getElementById('teknik'));
    setTitle(name);
  }

  function viewNotFound() {
    app.innerHTML = '<div class="wrap band"><h1>Sayfa bulunamadı</h1><p class="muted">Aradığınız ürün ya da grup bulunamadı. Ürün kodunu arama kutusuna yazın.</p><p><a class="btn btn-p" href="#urunler">Ürün kataloğu</a></p></div>';
  }

  function route() {
    var h = location.hash.replace(/^#/, '');
    if (h === 'esdegerler' || h === 'tarihce' || h === 'misyon') return;
    window.scrollTo(0, 0);
    tree().then(function () {
      if (!h || h === 'ana') { viewTpl('ana'); nav(''); setTitle('Rulman ve güç aktarım kataloğu'); }
      else if (h === 'urunler') { viewRoot(); nav('urunler'); }
      else if (h.indexOf('k-') === 0) {
        var parts = h.slice(2).split('---');
        viewCat(parts[0].split('--').join('/'), parts[1]); nav('urunler');
      }
      else if (h.indexOf('urun-') === 0) { viewProduct(h.slice(5)); nav('urunler'); }
      else if (h.indexOf('ara') === 0) {
        var q = h.slice(4).replace(/-/g, ' ');
        viewTpl('ara'); nav('urunler'); setTitle('Ürün arama');
        var si = document.getElementById('sq'); if (si) si.value = q;
        window.OzvSearchPage(q);
      }
      else if (h === 'teklif') { viewTpl('teklif'); window.OzvQuoteInit(); setTitle('Teklif listesi'); nav(''); }
      else if (document.getElementById('tpl-' + h)) { viewTpl(h); nav(h); setTitle(h.charAt(0).toUpperCase() + h.slice(1)); }
      else viewNotFound();
    }).catch(function () { app.innerHTML = '<div class="wrap band"><p>Katalog verisi yüklenemedi.</p></div>'; });
  }

  document.addEventListener('submit', function (e) {
    var f = e.target.closest('form.srch');
    if (!f) return;
    e.preventDefault();
    var v = f.querySelector('input').value.trim();
    if (v) location.hash = window.OzvLinks.q(v);
  });
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-jump]');
    if (a) { e.preventDefault(); var el = document.getElementById(a.getAttribute('data-jump')); if (el) el.scrollIntoView({ behavior: 'smooth' }); }
  });
  window.addEventListener('hashchange', route);
  route();
})();
