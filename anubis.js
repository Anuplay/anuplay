/* Anubis — مساعد Anuplay الآلي (prototype) */
(function () {
  var WORKER = 'https://anubis-chat.anubisyt79.workers.dev/chat';
  var WA = '01090988127';
  if (window.__anubisLoaded) return;
  window.__anubisLoaded = true;

  var host = document.createElement('div');
  host.id = 'anubis-root';
  document.body.appendChild(host);
  var root = host.attachShadow({ mode: 'open' });

  var css = `
  :host{all:initial}
  *{box-sizing:border-box;font-family:system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif}
  .btn{position:fixed;right:16px;bottom:96px;width:58px;height:58px;border-radius:50%;border:0;cursor:pointer;
    background:linear-gradient(135deg,#ff5a30,#c81b0d);box-shadow:0 10px 28px rgba(200,27,13,.45);z-index:2147483000;
    display:flex;align-items:center;justify-content:center;padding:0}
  .btn img{width:34px;height:34px;border-radius:50%;display:block}
  .btn:active{transform:scale(.96)}
  .panel{position:fixed;right:12px;bottom:164px;width:min(92vw,360px);height:min(70vh,520px);z-index:2147483001;
    background:linear-gradient(160deg,#120707,#1d0a08 60%,#0b0404);border:1px solid rgba(255,110,70,.35);
    border-radius:18px;display:none;flex-direction:column;overflow:hidden;box-shadow:0 24px 60px rgba(0,0,0,.6)}
  .panel.open{display:flex}
  .head{display:flex;align-items:center;gap:10px;padding:12px 14px;background:linear-gradient(135deg,rgba(255,80,45,.22),rgba(255,80,45,.06));
    border-bottom:1px solid rgba(255,110,70,.22)}
  .head img{width:34px;height:34px;border-radius:50%}
  .h1{color:#fff;font-weight:900;font-size:15px;line-height:1.2}
  .h2{color:#ffb9a2;font-weight:700;font-size:11px;margin-top:2px}
  .close{margin-inline-start:auto;background:transparent;border:0;color:#ffb9a2;font-size:20px;cursor:pointer;padding:0 4px}
  .msgs{flex:1;overflow-y:auto;padding:12px;display:flex;flex-direction:column;gap:8px}
  .m{max-width:85%;padding:9px 12px;border-radius:14px;font-size:13px;line-height:1.6;white-space:pre-wrap;word-break:break-word}
  .m.bot{align-self:flex-start;background:rgba(255,80,45,.14);border:1px solid rgba(255,110,70,.28);color:#ffe6dc}
  .m.me{align-self:flex-end;background:#ff5a30;color:#1a0603;font-weight:700}
  .chips{display:flex;flex-wrap:wrap;gap:6px;padding:0 12px 8px}
  .chip{background:rgba(255,80,45,.10);border:1px solid rgba(255,110,70,.3);color:#ffcdb9;border-radius:999px;
    padding:6px 10px;font-size:11px;font-weight:700;cursor:pointer}
  .foot{display:flex;gap:8px;padding:10px;border-top:1px solid rgba(255,110,70,.22);align-items:center}
  .inp{flex:1;background:#1b0b08;border:1px solid rgba(255,110,70,.3);border-radius:12px;color:#fff;
    padding:10px 12px;font-size:13px;outline:none}
  .send{background:linear-gradient(135deg,#ff5a30,#c81b0d);border:0;color:#fff;font-weight:900;border-radius:12px;
    padding:10px 14px;font-size:13px;cursor:pointer}
  .note{color:#c99;font-size:10px;text-align:center;padding:0 12px 8px}
  .note a{color:#7ddc7d;text-decoration:none;font-weight:800}
  `;

  var html = `
  <button class="btn" id="abBtn" aria-label="Anubis مساعد Anuplay"><img src="./icon-192.png" alt="Anubis"></button>
  <div class="panel" id="abPanel" role="dialog" aria-label="Anubis chat">
    <div class="head">
      <img src="./icon-192.png" alt="">
      <div><div class="h1">Anubis</div><div class="h2">مساعد آلي • الرد فوري</div></div>
      <button class="close" id="abClose" aria-label="إغلاق">×</button>
    </div>
    <div class="msgs" id="abMsgs"></div>
    <div class="chips" id="abChips"></div>
    <div class="foot">
      <input class="inp" id="abInp" placeholder="اكتب سؤالك…" autocomplete="off">
      <button class="send" id="abSend">إرسال</button>
    </div>
    <div class="note">مساعد آلي — الطلب النهائي والدفع على واتساب <a href="https://wa.me/201090988127" target="_blank" rel="noopener">${WA}</a></div>
  </div>`;

  var style = document.createElement('style');
  style.textContent = css;
  root.appendChild(style);
  var wrap = document.createElement('div');
  wrap.innerHTML = html;
  while (wrap.firstChild) root.appendChild(wrap.firstChild);

  var panel = root.getElementById('abPanel');
  var msgs = root.getElementById('abMsgs');
  var inp = root.getElementById('abInp');
  var chips = root.getElementById('abChips');
  var history = [];
  var busy = false;

  function bubble(text, who) {
    var d = document.createElement('div');
    d.className = 'm ' + who;
    d.textContent = text;
    msgs.appendChild(d);
    msgs.scrollTop = msgs.scrollHeight;
    return d;
  }

  function rich(el, text) {
    el.textContent = '';
    var re = /\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, m, last = 0;
    while ((m = re.exec(text))) {
      if (m.index > last) el.appendChild(document.createTextNode(text.slice(last, m.index)));
      var a = document.createElement('a');
      a.href = m[2]; a.textContent = m[1]; a.target = '_blank'; a.rel = 'noopener';
      a.style.cssText = 'display:inline-block;margin:4px 0;color:#7ddc7d;font-weight:800;text-decoration:none;border-bottom:1px solid rgba(125,220,125,.45)';
      el.appendChild(a);
      el.appendChild(document.createElement('br'));
      last = m.index + m[0].length;
    }
    if (last < text.length) el.appendChild(document.createTextNode(text.slice(last)));
    msgs.scrollTop = msgs.scrollHeight;
  }

  function addChips(list) {
    chips.innerHTML = '';
    list.forEach(function (t) {
      var c = document.createElement('button');
      c.className = 'chip';
      c.textContent = t;
      c.onclick = function () { ask(t); };
      chips.appendChild(c);
    });
  }

  function ask(text) {
    text = (text || '').trim();
    if (!text || busy) return;
    bubble(text, 'me');
    history.push({ role: 'user', content: text });
    inp.value = '';
    busy = true;
    var t = bubble('…', 'bot');
    fetch(WORKER, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ q: text, history: history.slice(-6) })
    }).then(function (r) { return r.json(); }).then(function (d) {
      var a = (d && d.answer) || ('مش قادر أرد دلوقتي — كلمنا على واتساب ' + WA);
      rich(t, a);
      history.push({ role: 'assistant', content: a });
    }).catch(function () {
      t.textContent = 'مش قادر أوصل للسيرفر دلوقتي — كلمنا على واتساب ' + WA;
    }).then(function () { busy = false; msgs.scrollTop = msgs.scrollHeight; });
  }

  root.getElementById('abBtn').onclick = function () {
    panel.classList.toggle('open');
    if (panel.classList.contains('open') && !msgs.childElementCount) {
      bubble('أهلاً 👋 أنا Anubis، مساعد Anuplay. اسألني عن أي باقة أو سعر، ولو محتاج تأكيد أو تحب تطلب، كلمنا على واتساب ' + WA + '.', 'bot');
      addChips(['سعر باقات ميكسات اتصالات', 'أسعار شحن فري فاير', 'ChatGPT Go بكام؟', 'إزاي أطلب؟']);
    }
  };
  root.getElementById('abClose').onclick = function () { panel.classList.remove('open'); };
  root.getElementById('abSend').onclick = function () { ask(inp.value); };
  inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') ask(inp.value); });
})();
