/* Anuplay deep links: #p<productId> or #c<categoryId> opens that card */
(function () {
  var hash = String(location.hash || '').replace('#', '');
  if (!/^[pc]\d+$/.test(hash)) return;
  var wantP = hash[0] === 'p' ? hash.slice(1) : null;
  var wantC = hash[0] === 'c' ? hash.slice(1) : null;

  function findArray(js, marker) {
    var start = js.indexOf(marker); if (start < 0) return null;
    start += marker.length - 1;
    var depth = 0, inStr = false, q = '', esc = false;
    for (var i = start; i < js.length; i++) {
      var ch = js[i];
      if (inStr) { if (esc) { esc = false; } else if (ch === '\\') { esc = true; } else if (ch === q) { inStr = false; } continue; }
      if (ch === '"' || ch === "'" || ch === '`') { inStr = true; q = ch; continue; }
      if (ch === '[' || ch === '{') depth++;
      else if (ch === ']' || ch === '}') { depth--; if (depth === 0) return js.slice(start, i + 1); }
    }
    return null;
  }
  function splitTop(t) {
    var inner = t.slice(1, -1), out = [], d = 0, inStr = false, q = '', esc = false, start = 0;
    for (var i = 0; i < inner.length; i++) {
      var ch = inner[i];
      if (inStr) { if (esc) { esc = false; } else if (ch === '\\') { esc = true; } else if (ch === q) { inStr = false; } continue; }
      if (ch === '"' || ch === "'" || ch === '`') { inStr = true; q = ch; continue; }
      if (ch === '{' || ch === '[') d++;
      else if (ch === '}' || ch === ']') d--;
      else if (ch === ',' && d === 0) { out.push(inner.slice(start, i)); start = i + 1; }
    }
    var tail = inner.slice(start).trim(); if (tail) out.push(tail);
    return out;
  }
  function unesc(s) { return s.replace(/\\u([0-9a-fA-F]{4})/g, function (m, h) { return String.fromCharCode(parseInt(h, 16)); }).replace(/\\n/g, ' ').replace(/\\"/g, '"'); }

  function waitFor(fn, cb, tries) {
    tries = tries == null ? 40 : tries;
    var el = fn();
    if (el) return cb(el);
    if (tries <= 0) return;
    setTimeout(function () { waitFor(fn, cb, tries - 1); }, 250);
  }
  function byText(sel, text) {
    var list = document.querySelectorAll(sel);
    for (var i = 0; i < list.length; i++) {
      var t = (list[i].innerText || '').replace(/\s+/g, ' ');
      if (t.indexOf(text) >= 0) return list[i];
    }
    return null;
  }
  function flash(el) {
    try {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      var old = el.style.boxShadow;
      el.style.transition = 'box-shadow .35s';
      el.style.boxShadow = '0 0 0 3px #ff5a30, 0 0 28px rgba(255,90,48,.6)';
      setTimeout(function () { el.style.boxShadow = old || ''; }, 2600);
    } catch (e) {}
  }

  if (wantC) {
    fetch('./app.js', { cache: 'force-cache' }).then(function (r) { return r.text(); }).then(function (js) {
      var catsTxt = findArray(js, 'cats:['), name = null;
      if (catsTxt) splitTop(catsTxt).forEach(function (c) {
        var id = /\{id:(\d+)/.exec(c); if (id && id[1] === wantC) { var n = /n:"((?:[^"\\]|\\.)*)"/.exec(c); if (n) name = unesc(n[1]); }
      });
      if (!name) return;
      waitFor(function () { return byText('.an-ccard', name); }, function (el) { el.click(); });
    });
    return;
  }

  fetch('./app.js', { cache: 'force-cache' }).then(function (r) { return r.text(); }).then(function (js) {
    var prodsTxt = findArray(js, 'prods:['), catsTxt = findArray(js, 'cats:[');
    if (!prodsTxt) return;
    var prod = null;
    splitTop(prodsTxt).forEach(function (c) {
      var id = /\{id:(\d+)/.exec(c);
      if (id && id[1] === wantP) {
        var n = /,n:"((?:[^"\\]|\\.)*)"/.exec(c);
        var cat = /,c:\[(\d+)/.exec(c);
        if (n) prod = { n: unesc(n[1]), cat: cat ? cat[1] : null };
      }
    });
    if (!prod) return;
    var catName = null;
    if (catsTxt && prod.cat) splitTop(catsTxt).forEach(function (c) {
      var id = /\{id:(\d+)/.exec(c);
      if (id && id[1] === prod.cat) { var n = /n:"((?:[^"\\]|\\.)*)"/.exec(c); if (n) catName = unesc(n[1]); }
    });
    function openCard() {
      waitFor(function () { return byText('.an-pcard', prod.n); }, function (card) {
        card.click();
        setTimeout(function () { flash(card); }, 900);
      });
    }
    if (catName) {
      waitFor(function () { return byText('.an-ccard', catName); }, function (el) {
        el.click();
        setTimeout(openCard, 900);
      });
    } else {
      openCard();
    }
  });
})();
