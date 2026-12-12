
window.OzvTable = function (pl, R, opts) {
  opts = opts || {};
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function norm(s) { return String(s || '').replace(/ı/g, 'I').toUpperCase().replace(/İ/g, 'I').replace(/Ş/g, 'S').replace(/Ğ/g, 'G').replace(/Ü/g, 'U').replace(/Ö/g, 'O').replace(/Ç/g, 'C').replace(/[^A-Z0-9]/g, ''); }
  var link = opts.link || function (slug) { return R + 'urun/' + slug + '/'; };
  var root = pl.closest('.panel') || document;
  var ft = root.querySelector('.f-t'), fb = root.querySelector('.f-b'), fs = root.querySelector('.f-s'), fn = root.querySelector('.f-n');
  var hasDim = pl.getAttribute('data-dim') === '1';
  var data = [], page = 0, PER = 50;
  function start(d) {
    data = d;
    var brands = {}, series = {};
    d.forEach(function (r) { var b = r[2] || 'Markasız'; brands[b] = (brands[b] || 0) + 1; if (r[3]) series[r[3]] = (series[r[3]] || 0) + 1; });
    fb.innerHTML = '<option value="">Tüm markalar (' + d.length + ')</option>' + Object.keys(brands).sort(function (a, b) { return brands[b] - brands[a]; }).map(function (b) { return '<option value="' + esc(b) + '">' + esc(b) + ' (' + brands[b] + ')</option>'; }).join('');
    var sk = Object.keys(series).sort(function (a, b) { return a.localeCompare(b, 'tr', { numeric: true }); });
    if (sk.length > 1) { fs.innerHTML = '<option value="">Tüm seriler</option>' + sk.map(function (s) { return '<option value="' + esc(s) + '">' + esc(s) + ' (' + series[s] + ')</option>'; }).join(''); fs.style.display = ''; }
    else fs.style.display = 'none';
    var pre = pl.getAttribute('data-series');
    if (pre) fs.value = pre;
    render();
  }
  function rows() {
    var t = norm(ft.value), b = fb.value, s = fs.value;
    return data.filter(function (r) {
      return (!b || (r[2] || 'Markasız') === b) && (!s || r[3] === s) && (!t || norm(r[1]).indexOf(t) >= 0);
    });
  }
  function render() {
    var list = rows();
    var pages = Math.max(1, Math.ceil(list.length / PER));
    if (page >= pages) page = pages - 1;
    var from = page * PER, to = Math.min(list.length, from + PER);
    fn.textContent = list.length + ' ürün';
    var slice = list.slice(from, to);
    var head = '<tr><th>Ürün</th><th>Marka</th><th class="hide-s">Seri</th>' + (hasDim ? '<th class="num">d</th><th class="num">D</th><th class="num">B</th>' : '') + '<th class="num">Teklif</th></tr>';
    var body = slice.length ? slice.map(function (r) {
      return '<tr><td><a class="code" href="' + link(r[0]) + '">' + esc(r[1]) + '</a></td><td>' + esc(r[2] || '-') + '</td><td class="hide-s">' + esc(r[3] || '') + '</td>' +
        (hasDim ? '<td class="num">' + esc(r[4] || '–') + '</td><td class="num">' + esc(r[5] || '–') + '</td><td class="num">' + esc(r[6] || '–') + '</td>' : '') +
        '<td class="num"><button class="btn btn-o addq" data-add data-s="' + esc(r[0]) + '" data-c="' + esc(r[1]) + '" data-b="' + esc(r[2]) + '">Ekle</button></td></tr>';
    }).join('') : '<tr><td colspan="7" class="muted" style="padding:28px 14px">Filtreye uyan ürün yok.</td></tr>';
    pl.innerHTML = '<div class="scroll"><table class="t"><thead>' + head + '</thead><tbody>' + body + '</tbody></table></div>' + pager(pages, from, to, list.length);
  }
  function pager(pages, from, to, n) {
    var out = '<nav class="pg" aria-label="Sayfalar">';
    if (pages > 1) {
      out += page > 0 ? '<a href="#" data-p="' + (page - 1) + '" aria-label="Önceki sayfa">‹</a>' : '';
      var last = -1;
      for (var i = 0; i < pages; i++) {
        if (i === 0 || i === pages - 1 || Math.abs(i - page) <= 2) {
          if (last >= 0 && i - last > 1) out += '<span class="gap">…</span>';
          out += i === page ? '<span class="on">' + (i + 1) + '</span>' : '<a href="#" data-p="' + i + '">' + (i + 1) + '</a>';
          last = i;
        }
      }
      out += page < pages - 1 ? '<a href="#" data-p="' + (page + 1) + '" aria-label="Sonraki sayfa">›</a>' : '';
    }
    out += '<span class="inf">' + (n ? (from + 1) + '–' + to + ' / ' + n : '0') + '</span><select class="f-per" aria-label="Sayfa başına">' + [25, 50, 100].map(function (x) { return '<option' + (x === PER ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select>';
    return out + '</nav>';
  }
  pl.addEventListener('click', function (e) {
    var a = e.target.closest('[data-p]');
    if (!a) return;
    e.preventDefault(); page = +a.getAttribute('data-p'); render();
    var top = root.getBoundingClientRect().top + window.scrollY - 90; if (window.scrollY > top) window.scrollTo(0, top);
  });
  pl.addEventListener('change', function (e) { if (e.target.classList.contains('f-per')) { PER = +e.target.value; page = 0; render(); } });
  [ft, fb, fs].forEach(function (el) { el.addEventListener('input', function () { page = 0; render(); }); });
  if (opts.data) start(opts.data);
  else fetch(R + pl.getAttribute('data-src')).then(function (r) { return r.json(); }).then(start).catch(function () { fn.textContent = 'Liste yüklenemedi'; });
};
(function () {
  var R = document.documentElement.getAttribute('data-root') || './';
  var L = window.OzvLinks || { p: function (s) { return R + 'urun/' + s + '/'; }, q: function (q) { return R + 'arama/?q=' + encodeURIComponent(q); } };
  var KEY = 'ozv-teklif';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function norm(s) {
    return String(s || '').replace(/ı/g, 'I').replace(/i/g, 'I').toUpperCase()
      .replace(/İ/g, 'I').replace(/Ş/g, 'S').replace(/Ğ/g, 'G').replace(/Ü/g, 'U').replace(/Ö/g, 'O').replace(/Ç/g, 'C')
      .replace(/[^A-Z0-9]/g, '');
  }
  function load() {
    try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { return []; }
  }
  function save(list) {
    try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) {}
    count();
  }
  function count() {
    var n = load().length;
    document.querySelectorAll('[data-qcount]').forEach(function (el) { el.textContent = n; });
  }
  var toastT;
  function toast(msg) {
    var t = document.getElementById('toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('on'); }, 2200);
  }
  function add(item, q) {
    var list = load();
    var f = list.find(function (x) { return x.s === item.s; });
    if (f) f.q = (f.q || 1) + q; else list.push({ s: item.s, c: item.c, b: item.b, q: q });
    save(list);
    toast(item.c + (item.b ? ' ' + item.b : '') + ' teklif listesine eklendi');
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-add]');
    if (!b) return;
    e.preventDefault();
    var q = 1;
    var qi = b.getAttribute('data-qty') ? document.getElementById(b.getAttribute('data-qty')) : null;
    if (qi) q = Math.max(1, parseInt(qi.value, 10) || 1);
    add({ s: b.getAttribute('data-s'), c: b.getAttribute('data-c'), b: b.getAttribute('data-b') }, q);
  });
  count();

  /* ---------- search index (sharded by first character) ---------- */
  var shards = {};
  function shardKey(q) {
    var c = q.charAt(0).toLowerCase();
    return /[0-9a-z]/.test(c) ? c : '_';
  }
  function getShard(k) {
    if (!shards[k]) {
      shards[k] = fetch(R + 'data/s/' + k + '.json').then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; });
    }
    return shards[k];
  }
  var BR = ['FAG', 'INA', 'SKF', 'NSK', 'NTN', 'SNR', 'NKE', 'IKO', 'TIMKEN', 'KOYO', 'MRS', 'ZWA', 'NACHI', 'HCH', 'ZKL', 'ZNL', 'TOYOPOWER', 'BANDO', 'SUPTEX', 'HIWIN', 'THK'];
  function find(q, limit) {
    var brand = '';
    var parts = String(q).trim().split(/\s+/).filter(function (w) {
      var u = norm(w);
      if (BR.indexOf(u) >= 0) { brand = u; return false; }
      return true;
    });
    var n = norm(parts.join(' '));
    if (!n) return Promise.resolve([]);
    return getShard(shardKey(n)).then(function (rows) {
      var a = [], b = [];
      for (var i = 0; i < rows.length; i++) {
        var r = rows[i];
        if (brand && norm(r[2]) !== brand) continue;
        if (r[0] === n || r[0].indexOf(n) === 0) a.push(r);
        else if (n.length > 2 && r[0].indexOf(n) > 0) b.push(r);
        if (a.length >= limit) break;
      }
      a.sort(function (x, y) { return x[0].length - y[0].length; });
      return a.concat(b).slice(0, limit);
    });
  }

  function bindSearch(form) {
    if (form._b) return; form._b = true;
    var inp = form.querySelector('input');
    var box = form.querySelector('.sugg');
    var sel = -1, timer;
    function close() { box.classList.remove('on'); sel = -1; }
    inp.addEventListener('input', function () {
      clearTimeout(timer);
      var v = inp.value.trim();
      if (norm(v).length < 2) { close(); return; }
      timer = setTimeout(function () {
        find(v, 10).then(function (res) {
          if (inp.value.trim() !== v) return;
          if (!res.length) { box.innerHTML = '<a href="' + L.q(v) + '"><b>Sonuç bulunamadı</b><small>Tüm katalogda arayın veya teklif listesine kod yazarak ekleyin</small></a>'; box.classList.add('on'); return; }
          box.innerHTML = res.map(function (r) {
            return '<a href="' + L.p(esc(r[3])) + '"><b>' + esc(r[1]) + '</b><span class="br">' + esc(r[2]) + '</span><small>' + esc(r[4]) + '</small></a>';
          }).join('') + '<a href="' + L.q(v) + '"><b>Tüm sonuçlar</b><small>"' + esc(v) + '" için arama sayfası</small></a>';
          box.classList.add('on'); sel = -1;
        });
      }, 120);
    });
    inp.addEventListener('keydown', function (e) {
      var items = box.querySelectorAll('a');
      if (!box.classList.contains('on') || !items.length) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
        items.forEach(function (a, i) { a.classList.toggle('k', i === sel); });
      } else if (e.key === 'Enter' && sel >= 0) {
        e.preventDefault(); location.href = items[sel].href;
      } else if (e.key === 'Escape') close();
    });
    document.addEventListener('click', function (e) { if (!form.contains(e.target)) close(); });
  }
  window.OzvBindSearch = function (root) { (root || document).querySelectorAll('form.srch').forEach(bindSearch); };
  window.OzvBindSearch();

  /* ---------- search results page ---------- */
  window.OzvFind = find;
  window.OzvSearchPage = function (q) {
    var sr = document.getElementById('sres');
    if (!sr) return;
    if (q == null) q = new URLSearchParams(location.search).get('q') || '';
    var si = document.getElementById('sq');
    if (si) si.value = q;
    var st = document.getElementById('stitle');
    if (!q) { sr.innerHTML = '<p class="empty">Ürün kodunu yazın: örneğin 6222-2RS-C3, 22230-E1-XL-K veya NU 2320.</p>'; }
    else {
      find(q, 400).then(function (res) {
        st.textContent = '"' + q + '" için ' + res.length + (res.length >= 400 ? '+' : '') + ' sonuç';
        if (!res.length) { sr.innerHTML = '<p class="empty">Bu kodla eşleşen stok kartı bulunamadı. Kodu farklı yazmayı deneyin ya da teklif formuna ekleyin; ekibimiz muadilini bulsun.</p>'; return; }
        sr.innerHTML = '<div class="scroll"><table class="t"><thead><tr><th>Ürün</th><th>Marka</th><th class="hide-s">Kategori</th><th></th></tr></thead><tbody>' +
          res.map(function (r) {
            return '<tr><td><a class="code" href="' + L.p(esc(r[3])) + '">' + esc(r[1]) + '</a></td><td>' + esc(r[2]) + '</td><td class="hide-s">' + esc(r[4]) + '</td><td class="num"><button class="btn btn-o addq" data-add data-s="' + esc(r[3]) + '" data-c="' + esc(r[1]) + '" data-b="' + esc(r[2]) + '">Teklife ekle</button></td></tr>';
          }).join('') + '</tbody></table></div>';
      });
    }
  }

  if (document.getElementById('sres') && !window.OzvLinks) window.OzvSearchPage();

  /* ---------- category product table ---------- */
  var pl = document.getElementById('plist');
  if (pl) window.OzvTable(pl, R);

  /* ---------- quote page ---------- */
  function parsePrice(v) {
    var t = String(v == null ? '' : v).replace(/[€\s]/g, '').replace(/EUR/i, '');
    if (!t) return null;
    var c = t.lastIndexOf(','), d = t.lastIndexOf('.');
    if (c > -1 && d > -1) t = c > d ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, '');
    else if (c > -1) t = t.replace(/\./g, '').replace(',', '.');
    else if (d > -1 && /^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
    var n = parseFloat(t);
    return isFinite(n) && n >= 0 ? n : null;
  }
  function fmtPrice(v) {
    var n = parsePrice(v);
    return n == null ? '' : n.toFixed(2).replace('.', ',');
  }
  function cleanCell(v) { return String(v == null ? '' : v).replace(/[\t\r\n]+/g, ' ').trim(); }
  function quoteRows(list) {
    return list.map(function (x, i) { return [String(i + 1), cleanCell(x.c), cleanCell(x.b), String(x.q || 1), fmtPrice(x.p)]; });
  }
  var QHEAD = ['No', 'Rulman Kodu', 'Marka', 'Adet', 'Hedef Fiyat (EUR)'];

  function u16(b, o) { return b[o] | (b[o + 1] << 8); }
  function u32(b, o) { return (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16)) + b[o + 3] * 16777216; }
  function unzip(buf) {
    var b = new Uint8Array(buf), e = -1;
    for (var i = b.length - 22; i >= Math.max(0, b.length - 66000); i--) { if (u32(b, i) === 0x06054b50) { e = i; break; } }
    if (e < 0) return Promise.reject(new Error('zip'));
    var n = u16(b, e + 10), o = u32(b, e + 16), files = {};
    for (var k = 0; k < n; k++) {
      var meth = u16(b, o + 10), csize = u32(b, o + 20), nl = u16(b, o + 28), xl = u16(b, o + 30), cl = u16(b, o + 32), lo = u32(b, o + 42);
      var name = new TextDecoder().decode(b.subarray(o + 46, o + 46 + nl));
      files[name] = { m: meth, s: csize, lo: lo };
      o += 46 + nl + xl + cl;
    }
    return Promise.resolve(function (name) {
      var f = files[name];
      if (!f) return Promise.resolve(null);
      var start = f.lo + 30 + u16(b, f.lo + 26) + u16(b, f.lo + 28), data = b.subarray(start, start + f.s);
      if (f.m === 0) return Promise.resolve(new TextDecoder().decode(data));
      if (typeof DecompressionStream === 'undefined') return Promise.reject(new Error('inflate'));
      var st = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
      return new Response(st).text();
    });
  }
  function colIndex(ref) {
    var m = /^([A-Z]+)/.exec(ref || ''), n = 0;
    if (!m) return -1;
    for (var i = 0; i < m[1].length; i++) n = n * 26 + (m[1].charCodeAt(i) - 64);
    return n - 1;
  }
  function readXlsx(buf) {
    return unzip(buf).then(function (get) {
      return Promise.all([get('xl/sharedStrings.xml'), get('xl/workbook.xml'), get('xl/_rels/workbook.xml.rels')]).then(function (r) {
        var dp = new DOMParser(), ss = [];
        if (r[0]) Array.prototype.forEach.call(dp.parseFromString(r[0], 'application/xml').getElementsByTagName('si'), function (si) {
          ss.push(Array.prototype.map.call(si.getElementsByTagName('t'), function (t) { return t.textContent; }).join(''));
        });
        var path = 'xl/worksheets/sheet1.xml';
        if (r[1] && r[2]) {
          var sh = dp.parseFromString(r[1], 'application/xml').getElementsByTagName('sheet')[0];
          var rid = sh && (sh.getAttribute('r:id') || sh.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id'));
          Array.prototype.forEach.call(dp.parseFromString(r[2], 'application/xml').getElementsByTagName('Relationship'), function (rel) {
            if (rel.getAttribute('Id') === rid) { var t = rel.getAttribute('Target').replace(/^\/?(xl\/)?/, ''); path = 'xl/' + t; }
          });
        }
        return get(path).then(function (xml) {
          if (!xml) return [];
          var rows = [];
          Array.prototype.forEach.call(dp.parseFromString(xml, 'application/xml').getElementsByTagName('row'), function (row) {
            var out = [];
            Array.prototype.forEach.call(row.getElementsByTagName('c'), function (c) {
              var ci = colIndex(c.getAttribute('r')), t = c.getAttribute('t'), v = c.getElementsByTagName('v')[0], val = '';
              if (t === 's' && v) val = ss[+v.textContent] || '';
              else if (t === 'inlineStr') val = Array.prototype.map.call(c.getElementsByTagName('t'), function (x) { return x.textContent; }).join('');
              else if (v) val = v.textContent;
              if (ci < 0) ci = out.length;
              out[ci] = val;
            });
            rows.push(out);
          });
          return rows;
        });
      });
    });
  }
  function readCsv(text) {
    var first = text.split(/\r?\n/)[0] || '', sep = ';';
    [';', '\t', ','].some(function (c) { if (first.indexOf(c) > -1) { sep = c; return true; } return false; });
    var rows = [], row = [], cur = '', q = false;
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      if (q) { if (ch === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; }
      else if (ch === '"') q = true;
      else if (ch === sep) { row.push(cur); cur = ''; }
      else if (ch === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; }
      else if (ch !== '\r') cur += ch;
    }
    if (cur || row.length) { row.push(cur); rows.push(row); }
    return rows;
  }
  function rowsToItems(rows) {
    rows = rows.filter(function (r) { return r && r.some(function (c) { return cleanCell(c); }); });
    if (!rows.length) return [];
    var col = { c: -1, b: -1, q: -1, p: -1 }, start = 0;
    var keys = { c: /(kod|code|urun|malzeme|part|rulman|tanim|referans)/, b: /(marka|brand|uretici)/, q: /(adet|miktar|qty|quantity|amount|sayi)/, p: /(fiyat|price|birim)/ };
    for (var h = 0; h < Math.min(rows.length, 6); h++) {
      var hit = 0, tmp = { c: -1, b: -1, q: -1, p: -1 };
      rows[h].forEach(function (cell, i) {
        var t = norm(cell).toLowerCase();
        Object.keys(keys).forEach(function (k) { if (tmp[k] < 0 && keys[k].test(t)) { tmp[k] = i; hit++; } });
      });
      if (tmp.c > -1 && hit >= 2) { col = tmp; start = h + 1; break; }
    }
    if (col.c < 0) {
      var w = rows[0].length;
      col.c = 0; col.q = w > 1 ? 1 : -1;
      if (w > 2 && /^\d+$/.test(cleanCell(rows[0][0]))) { col.c = 1; col.b = w > 3 ? 2 : -1; col.q = w > 3 ? 3 : 2; col.p = w > 4 ? 4 : -1; }
    }
    var items = [];
    rows.slice(start).forEach(function (r) {
      var code = cleanCell(r[col.c]);
      if (!code || code.length > 60) return;
      var q = col.q > -1 ? parseInt(String(r[col.q]).replace(/[^\d]/g, ''), 10) : 1;
      var p = col.p > -1 ? parsePrice(r[col.p]) : null;
      items.push({ s: '', c: code.toUpperCase(), b: col.b > -1 ? cleanCell(r[col.b]).toUpperCase() : '', q: q > 0 ? q : 1, p: p == null ? '' : fmtPrice(p) });
    });
    return items;
  }

  window.OzvQuoteInit = function () {
    if (!document.getElementById('qbody')) return;
    var files = [];
    function draw() {
      var list = load();
      var wrap = document.getElementById('qwrap');
      if (!list.length) { wrap.innerHTML = '<p class="empty">Teklif listeniz boş. Ürün sayfalarındaki "Teklif listesine ekle" düğmesiyle ürün ekleyin, aşağıdaki kutuya kodları yazın ya da kendi listenizi dosya olarak yükleyin.</p>'; return; }
      wrap.innerHTML = '<div class="scroll"><table class="t qt-t"><thead><tr><th class="num" style="width:44px">No</th><th>Ürün</th><th>Marka</th><th class="num">Adet</th><th class="num">Hedef fiyat</th><th></th></tr></thead><tbody>' + list.map(function (x, i) {
        return '<tr><td class="num muted">' + (i + 1) + '</td><td>' + (x.s ? '<a class="code" href="' + L.p(esc(x.s)) + '">' + esc(x.c) + '</a>' : '<span class="code">' + esc(x.c) + '</span>') + '</td><td>' + esc(x.b || '') + '</td>' +
          '<td class="num"><input class="qty" type="number" min="1" value="' + (x.q || 1) + '" data-i="' + i + '" aria-label="Adet"></td>' +
          '<td class="num"><span class="eur"><input class="price" type="text" inputmode="decimal" placeholder="0,00" value="' + esc(x.p || '') + '" data-pi="' + i + '" aria-label="Hedef birim fiyat, EUR"><i>€</i></span></td>' +
          '<td class="num"><button class="btn btn-o addq" data-del="' + i + '">Kaldır</button></td></tr>';
      }).join('') + '</tbody></table></div><p class="note" style="margin-top:8px">Hedef fiyat isteğe bağlıdır; adet başına euro (EUR) olarak yazın.</p>';
    }
    function drawFiles() {
      var box = document.getElementById('qfiles');
      if (!box) return;
      box.innerHTML = files.map(function (f, i) {
        return '<li><span class="code">' + esc(f.name) + '</span> <small class="muted">' + Math.max(1, Math.round(f.size / 1024)) + ' KB</small>' +
          (f.items && f.items.length ? ' <button class="btn btn-o addq" type="button" data-fimp="' + i + '">' + f.items.length + ' satırı listeye aktar</button>' : '') +
          ' <button class="btn btn-o addq" type="button" data-fdel="' + i + '">Kaldır</button></li>';
      }).join('');
    }
    draw();
    window._qdraw = draw;
    if (!window._qbound) { window._qbound = true;
    document.addEventListener('input', function (e) {
      if (e.target.matches('.qty[data-i]')) { var l = load(); l[+e.target.getAttribute('data-i')].q = Math.max(1, parseInt(e.target.value, 10) || 1); save(l); }
      if (e.target.matches('.price[data-pi]')) { var l2 = load(); l2[+e.target.getAttribute('data-pi')].p = e.target.value.replace(/[^\d.,]/g, ''); save(l2); }
    });
    document.addEventListener('change', function (e) {
      if (e.target.matches('.price[data-pi]')) { var v = fmtPrice(e.target.value); e.target.value = v; var l = load(); l[+e.target.getAttribute('data-pi')].p = v; save(l); }
    });
    document.addEventListener('click', function (e) {
      var d = e.target.closest('[data-del]');
      if (d) { var l = load(); l.splice(+d.getAttribute('data-del'), 1); save(l); window._qdraw(); }
    }); }
    document.getElementById('qbody').addEventListener('click', function (e) {
      var im = e.target.closest('[data-fimp]'), fd = e.target.closest('[data-fdel]');
      if (im) {
        var f = files[+im.getAttribute('data-fimp')], l = load();
        f.items.forEach(function (it) { l.push(it); });
        save(l); draw(); toast(f.items.length + ' ürün listeye aktarıldı');
        f.items = null; drawFiles();
      }
      if (fd) { files.splice(+fd.getAttribute('data-fdel'), 1); drawFiles(); }
    });
    var fin = document.getElementById('qfile');
    fin.addEventListener('change', function () {
      Array.prototype.forEach.call(fin.files, function (file) {
        if (file.size > 20 * 1024 * 1024) { toast(file.name + ' 20 MB sınırını aşıyor'); return; }
        var ent = { name: file.name, size: file.size, items: null, file: file };
        files.push(ent);
        var ext = (file.name.split('.').pop() || '').toLowerCase(), job = null;
        if (ext === 'xlsx') job = file.arrayBuffer().then(readXlsx);
        else if (ext === 'csv' || ext === 'txt') job = file.text().then(readCsv);
        if (job) job.then(function (rows) { ent.items = rowsToItems(rows); drawFiles(); }).catch(function () { drawFiles(); });
      });
      fin.value = '';
      drawFiles();
    });
    var addf = document.getElementById('qadd');
    addf.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = document.getElementById('qcode').value.trim();
      if (!v) return;
      var l = load();
      l.push({ s: '', c: v.toUpperCase(), b: '', q: Math.max(1, parseInt(document.getElementById('qn').value, 10) || 1), p: fmtPrice(document.getElementById('qp').value) });
      save(l);
      document.getElementById('qcode').value = ''; document.getElementById('qp').value = ''; draw();
    });
    var form = document.getElementById('qform');
    var plain = '', html = '', mailPlain = '', subject = '';
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var f = new FormData(form), list = load();
      if (!list.length && !files.length) { toast('Önce listeye ürün ekleyin ya da dosya yükleyin'); return; }
      var rows = quoteRows(list);
      var info = [['Ad Soyad', f.get('ad')], ['Firma', f.get('firma')], ['Telefon', f.get('tel')], ['E-posta', f.get('eposta')], ['Sevkiyat adresi', f.get('adres')], ['Not', f.get('not')]];
      var fileLine = files.length ? 'Ekli dosya: ' + files.map(function (x) { return x.name; }).join(', ') : '';
      plain = 'Teklif talebi\n\n' + (rows.length ? [QHEAD].concat(rows).map(function (r) { return r.join('\t'); }).join('\n') + '\n\n' : '') +
        info.map(function (x) { return x[0] + ': ' + cleanCell(x[1]); }).join('\n') + (fileLine ? '\n' + fileLine : '');
      var cs = 'border:1px solid #9aa0aa;padding:5px 12px;text-align:center;vertical-align:middle;font-family:Calibri,Arial,sans-serif;font-size:11pt';
      html = '<p style="font-family:Calibri,Arial,sans-serif">Teklif talebi</p>' + (rows.length ? '<table cellspacing="0" cellpadding="0" style="border-collapse:collapse"><tr>' + QHEAD.map(function (h) { return '<th style="' + cs + ';background:#e8eaf2;font-weight:bold">' + esc(h) + '</th>'; }).join('') + '</tr>' +
        rows.map(function (r) { return '<tr>' + r.map(function (c) { return '<td style="' + cs + '">' + esc(c) + '</td>'; }).join('') + '</tr>'; }).join('') + '</table>' : '') +
        '<p style="font-family:Calibri,Arial,sans-serif">' + info.map(function (x) { return esc(x[0]) + ': ' + esc(cleanCell(x[1])); }).join('<br>') + (fileLine ? '<br>' + esc(fileLine) : '') + '</p>';
      var out = document.getElementById('qout');
      out.hidden = false;
      out.querySelector('.out').innerHTML = (rows.length ? '<div class="scroll"><table class="t"><thead><tr>' + QHEAD.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' +
        rows.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + esc(c) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>' : '') +
        '<p style="margin:12px 0 0;white-space:pre-wrap">' + info.map(function (x) { return esc(x[0]) + ': ' + esc(cleanCell(x[1])); }).join('\n') + (fileLine ? '\n' + esc(fileLine) : '') + '</p>';
      var att = document.getElementById('qatt');
      att.hidden = true;
      att.innerHTML = '';
      subject = 'Teklif talebi - ' + cleanCell(f.get('firma') || f.get('ad'));
      var subj = 'mailto:support@ozevren.com?subject=' + encodeURIComponent(subject);
      mailPlain = subj + '&body=' + encodeURIComponent(plain);
      out.querySelector('a').href = mailPlain;
      out.scrollIntoView({ block: 'start' });
    });
    function b64utf8(t) {
      var bytes = new TextEncoder().encode(t), bin = '';
      for (var i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
      return btoa(bin);
    }
    function wrap76(b) { return b.replace(/.{1,76}/g, '$&\r\n'); }
    function hdr(t) { return /^[\x20-\x7e]*$/.test(t) ? t : '=?UTF-8?B?' + b64utf8(t) + '?='; }
    function fileB64(file) {
      return new Promise(function (res, rej) {
        var r = new FileReader();
        r.onload = function () { res(String(r.result).split(',')[1] || ''); };
        r.onerror = rej;
        r.readAsDataURL(file);
      });
    }
    function buildEml() {
      return Promise.all(files.map(function (x) { return fileB64(x.file); })).then(function (datas) {
        var mix = 'mix_' + Date.now().toString(36), alt = 'alt_' + Math.random().toString(36).slice(2);
        var nl = '\r\n', out = [
          'To: support@ozevren.com',
          'Subject: ' + hdr(subject),
          'X-Unsent: 1',
          'MIME-Version: 1.0',
          'Content-Type: multipart/mixed; boundary="' + mix + '"', '',
          '--' + mix,
          'Content-Type: multipart/alternative; boundary="' + alt + '"', '',
          '--' + alt,
          'Content-Type: text/plain; charset=UTF-8',
          'Content-Transfer-Encoding: base64', '',
          wrap76(b64utf8(plain)),
          '--' + alt,
          'Content-Type: text/html; charset=UTF-8',
          'Content-Transfer-Encoding: base64', '',
          wrap76(b64utf8('<!DOCTYPE html><html><head><meta charset="utf-8"></head><body>' + html + '</body></html>')),
          '--' + alt + '--', ''];
        files.forEach(function (x, i) {
          var type = x.file.type || 'application/octet-stream', nm = hdr(x.name);
          out.push('--' + mix, 'Content-Type: ' + type + '; name="' + nm + '"', 'Content-Transfer-Encoding: base64',
            'Content-Disposition: attachment; filename="' + nm + '"', '', wrap76(datas[i]));
        });
        out.push('--' + mix + '--', '');
        return new Blob([out.join(nl)], { type: 'message/rfc822' });
      });
    }
    function isPhone() { return window.matchMedia && matchMedia('(pointer:coarse)').matches && window.innerWidth < 900; }
    document.getElementById('qmail').addEventListener('click', function (e) {
      if (!files.length) return;
      e.preventDefault();
      var att = document.getElementById('qatt');
      var shareFiles = files.map(function (x) { return x.file; });
      if (isPhone() && navigator.canShare && navigator.canShare({ files: shareFiles })) {
        navigator.share({ files: shareFiles, title: subject, text: plain }).catch(function () {});
        att.hidden = false;
        att.innerHTML = 'Paylaşım menüsünden e-posta uygulamanızı seçin. Talep metni ve dosyanız hazır gelir; alıcı olarak <b>support@ozevren.com</b> adresini yazıp gönderin.';
        return;
      }
      buildEml().then(function (blob) {
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'Teklif talebi.eml';
        document.body.appendChild(a);
        a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
        att.hidden = false;
        att.innerHTML = '<b>Teklif talebi.eml</b> indirildi. Dosyayı açtığınızda e-posta programınızda (Outlook, Apple Mail) alıcısı, talep tablosu ve ekli dosyanız hazır bir e-posta açılır; Gönder\'e basmanız yeterlidir. ' +
          'Web tarayıcısından e-posta kullanıyorsanız <a href="' + mailPlain + '">buradan e-postayı açıp</a> dosyanızı ekleyin.';
      }, function () { window.location.href = mailPlain; });
    });
    function copyRich() {
      if (!(navigator.clipboard && window.ClipboardItem)) return Promise.reject(new Error('clipboard'));
      return navigator.clipboard.write([new ClipboardItem({ 'text/plain': new Blob([plain], { type: 'text/plain' }), 'text/html': new Blob([html], { type: 'text/html' }) })]);
    }
    document.getElementById('qcopy').addEventListener('click', function () {
      var ok = function () { toast('Talep kopyalandı; e-postaya ya da Excel\'e yapıştırabilirsiniz'); }, fail = function () { toast('Kopyalanamadı, metni seçip kopyalayın'); };
      copyRich().then(ok, function () { if (navigator.clipboard) navigator.clipboard.writeText(plain).then(ok, fail); else fail(); });
    });
  }
  if (document.getElementById('qbody') && !window.OzvLinks) window.OzvQuoteInit();
})();
document.addEventListener('click', function (e) {
  var b = e.target.closest('[data-rail]');
  if (!b) return;
  var r = document.getElementById(b.getAttribute('data-target') || 'rail');
  if (r) r.scrollBy({ left: (+b.getAttribute('data-rail')) * Math.max(260, r.clientWidth * 0.8), behavior: 'smooth' });
});
(function () {
  var CONV = {
    mm: function (v) { return [v / 25.4, 3, 'in']; },
    N: function (v) { return [v * 0.2248089, 0, 'lbf']; },
    kg: function (v) { return [v * 2.2046226, 3, 'lb']; },
    '°C': function (v) { return [v * 9 / 5 + 32, 0, '°F']; },
    '1/min': function (v) { return [v, 0, '1/min']; }
  };
  function num(v, dec) { return Number(v).toLocaleString('tr-TR', { minimumFractionDigits: 0, maximumFractionDigits: dec }); }
  function apply(root, mode) {
    root.querySelectorAll('.uv').forEach(function (el) {
      var v = parseFloat(el.getAttribute('data-v')), u = el.getAttribute('data-u');
      if (mode === 'i' && CONV[u]) { var c = CONV[u](v); el.textContent = num(c[0], c[1]) + ' ' + c[2]; }
      else el.textContent = num(v, 3) + ' ' + u;
    });
    root.querySelectorAll('[data-unit]').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-unit') === mode); });
  }
  window.OzvUnits = function (root) {
    var m = 'm';
    try { m = localStorage.getItem('ozv-unit') || 'm'; } catch (e) { }
    if (m !== 'm' && root) apply(root, m);
  };
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-unit]');
    if (!b) return;
    var root = b.closest('.pd-sec') || document;
    var m = b.getAttribute('data-unit');
    apply(root, m);
    try { localStorage.setItem('ozv-unit', m); } catch (er) { }
  });
  document.addEventListener('DOMContentLoaded', function () { var t = document.getElementById('teknik'); if (t) window.OzvUnits(t); });
})();
