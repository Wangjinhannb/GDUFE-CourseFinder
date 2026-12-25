// ==UserScript==
// @name         广财选课定位助手（非官方）
// @namespace    local.gdufe.finder
// @version      1.1.0
// @description  仅定时刷新一次、定位和高亮。手动选课。
// @match        *://jwxt.gdufe.edu.cn/jsxsd*
// @match        *://jwxt.gdufe.edu.cn/
// @match        https://sec.gdufe.edu.cn/webvpn/*/jsxsd/*
// @noframes
// @run-at       document-end
// @grant        none
// ==/UserScript==
(() => {
  'use strict';
  const id = 'gdufe-finder-v1';
  const direct = location.hostname === 'jwxt.gdufe.edu.cn';
  const vpn = location.origin === 'https://sec.gdufe.edu.cn' &&
    /^\/webvpn\/.+\/jsxsd\//.test(location.pathname);
  if (window !== top || (!direct && !vpn) || document.getElementById(id)) return;
  const host = document.createElement('div');
  host.id = id;
  host.style.cssText = 'all:initial!important;position:fixed!important;bottom:16px!important;right:16px!important;z-index:2147483647!important;display:block!important';
  document.documentElement.appendChild(host);
  const restore = () => {
    if (!host.isConnected) document.documentElement.appendChild(host);
  };
  new MutationObserver(restore).observe(document.documentElement,{childList:true});
  const root = host.attachShadow({mode:'open'});
  root.innerHTML = `
    <style>
      *{box-sizing:border-box} [hidden]{display:none!important}
      section{width:min(312px,94vw);background:white;color:#172b37;font:14px/1.55 "Microsoft YaHei",sans-serif;
        max-height:92vh;overflow:auto;border:1px solid #ccdcd9;border-radius:15px;box-shadow:0 6px 28px #142d4129}
      section.small{width:auto}header,.pair{display:flex;align-items:center;justify-content:space-between;gap:8px}
      header{background:#104c49;color:white;padding:8px 12px}b{font-size:15px}
      main{padding:12px 14px}input,button,select{font:inherit;border:0;border-radius:7px;color:inherit}
      input,select{border:1px solid #b8c9ce;display:block;margin:3px 0 9px;padding:6px;width:100%;background:white}
      input:focus,select:focus{outline:2px solid #128371}button{padding:7px 10px;background:#e1f2ef;color:#104c49;
        cursor:pointer;white-space:nowrap;font-weight:600}button:hover{filter:brightness(.93)}
      button:disabled{opacity:.55;cursor:default}header button{background:#ffffff21;color:white;padding:3px 8px}
      #go{flex:1;color:white;background:#087567}#cancel{background:#fff0e8;color:#9e430e;flex:1}
      small{display:block;color:#516771;font-size:12px}#msg{margin:10px 0 6px;font-size:13px;overflow-wrap:anywhere}
      #now{font-variant-numeric:tabular-nums;font-weight:600;font-size:13px}
    </style>
    <section class="small">
      <header><b id="title">选课定位</b><button id="toggle">展开</button></header>
      <main hidden>
        <label>课程名、课程代码或教学班号
          <input id="q" maxlength="120" placeholder="例：数据结构 王老师" autocomplete="off"></label>
        <div class="pair"><span>刷新时间（北京）</span><small id="now"></small></div>
        <input aria-label="北京时间" type="datetime-local" step="1" id="at">
        <select id="scope" aria-label="刷新范围"></select>
        <div class="pair">
          <button id="find">试定位</button><button id="next" hidden>下一条</button>
          <button id="go">启动定时</button><button id="cancel" hidden>取消定时</button>
        </div>
        <div role="status" id="msg">空格分隔多个条件，同一行需全部符合。</div>
        <small>只刷新一次，手动选课。请保持页面在前台，避免切换列表或休眠。</small>
      </main>
    </section>`;
  // Keep panel interactions separate from delegated handlers on the host page.
  for (const type of ['click','keydown','keyup','input','change'])
    root.addEventListener(type, e => e.stopPropagation());
  const $ = name => root.getElementById(name);
  const status = text => { $('msg').textContent = text; };
  const open = yes => {
    root.querySelector('main').hidden = !yes;
    root.querySelector('section').classList.toggle('small', !yes);
    $('toggle').textContent = yes ? '收起' : '展开';
  };
  const beijing = t => new Date(t + 28800000).toISOString().slice(0,19);
  const norm = s => s.normalize('NFKC').toLowerCase().replace(/\s+/g,'');
  const words = () => $('q').value.trim().split(/\s+/).map(norm).filter(Boolean);
  const visible = el => el.getClientRects().length > 0 &&
    el.ownerDocument.defaultView.getComputedStyle(el).visibility !== 'hidden';
  let hits = [], current = 0, countdown = 0, scanning = 0, plan = null, scopes = [];
  let run = 0, pendingScan = false;
  const mark = 'data-gdufe-finder-match';
  function isNotice(doc) {
    return /\/xsxk\/xsxk_tzsm\/?$/.test(doc.location.pathname);
  }
  function frames(doc = document, frame = null, all = []) {
    all.push({doc,frame});
    for (const child of doc.querySelectorAll('iframe,frame')) {
      try {
        if (child.name === 'kbFrame') continue;
        if (visible(child) && child.contentDocument && child.contentWindow.location.origin === location.origin)
          frames(child.contentDocument, child, all);
      } catch { /* Skip unrelated or cross-origin frames. */ }
    }
    return all;
  }
  function scopeOptions() {
    const sel = $('scope'), old = scopes[Number(sel.value)]?.doc;
    scopes = frames();
    sel.replaceChildren();
    scopes.forEach(({doc,frame}, i) => {
      const label = i ? '内页 ' + i + ' · ' + (doc.title || frame.name || doc.location.pathname.split('/').pop() || '课程列表').slice(0,24) : '刷新整个页面';
      const main = frame?.name === 'mainFrame';
      sel.add(new Option(main ? (isNotice(doc) ? '选课说明 · 请先选课程类别' : '选课列表 · mainFrame') : label, String(i)));
      if (old === doc) sel.value = String(i);
    });
    const mainIndex = scopes.findIndex(f => f.frame?.name === 'mainFrame');
    if (mainIndex > 0 && !scopes.some(f => f.doc === old)) sel.value = String(mainIndex);
  }
  document.addEventListener('load', e => {
    if (e.target?.name !== 'mainFrame' || plan || pendingScan) return;
    stopSearch(); clean(); scopeOptions();
    const main = scopes.findIndex(s => s.frame === e.target);
    if (main > 0) {
      $('scope').value = String(main);
      status(isNotice(scopes[main].doc) ? '请先点「专业选修课」或「通识课」等类别，再试定位。' : '课程内页已载入，请点「试定位」核对目标。');
    }
  }, true);
  function clean() {
    for (const row of hits) row.removeAttribute(mark);
    hits = []; current = 0; $('next').hidden = true;
  }
  function search(list) {
    const keys = words();
    if (!keys.length) return [];
    const found = [];
    for (const {doc} of list) {
      if (isNotice(doc)) continue;
      for (const row of doc.querySelectorAll('tr,[role="row"],.course-item,.course-card')) {
        if (row.closest('thead') || row.querySelector('tr,[role="row"]') ||
            !visible(row)) continue;
        const txt = norm(row.innerText ?? row.textContent);
        if (keys.every(k => txt.includes(k))) found.push(row);
      }
    }
    return found;
  }
  function show(rows, index = 0) {
    clean(); hits = rows;
    if (!hits.length) return;
    current = index % hits.length;
    for (const row of hits) {
      const doc = row.ownerDocument;
      if (!doc.getElementById(id + '-style')) {
        const style = doc.createElement('style');
        style.id = id + '-style';
        style.textContent = `
          [${mark}],[${mark}]>td,[${mark}]>[role=cell]{background-color:#fff0a8!important;color:#202a34!important}
          [${mark}="active"]{outline:3px solid #00856c!important;outline-offset:-3px}
          [${mark}="active"]>td{background-color:#baf3de!important}`;
        (doc.head || doc.documentElement).append(style);
      }
      row.setAttribute(mark,'other');
    }
    const target = hits[current];
    target.setAttribute(mark,'active');
    target.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
    $('next').hidden = hits.length < 2;
    status('已定位第 ' + (current+1) + ' / ' + hits.length + ' 条，请核对教学班并手动选课。');
  }
  function stopSearch() { clearTimeout(scanning); run++; pendingScan = false; }
  function locate(frame = null, previous = null) {
    stopSearch(); clean();
    pendingScan = true;
    const until = Date.now() + 60000, token = run;
    status('等待课程列表载入，最多 60 秒。不会再次刷新。');
    function scan() {
      if (token !== run) return;
      if (Date.now() >= until) {
        pendingScan = false;
        status('未找到目标。请检查登录状态、筛选条件和分页，再点「试定位」。');
        return;
      }
      let list = frames();
      if (frame) {
        const fresh = list.find(f => f.frame === frame && f.doc !== previous);
        list = fresh ? frames(fresh.doc, frame) : [];
      }
      const rows = search(list);
      if (rows.length) { pendingScan = false; scopeOptions(); show(rows); return; }
      scanning = setTimeout(scan, 250);
    }
    scan();
  }
  function preview() {
    stopSearch(); clean(); scopeOptions();
    if (!words().length) { status('请先输入课程名或代码。'); return; }
    if (scopes.some(f => f.frame?.name === 'mainFrame' && isNotice(f.doc)))
      return status('当前显示选课说明。请先打开「专业选修课」或「通识课」等类别。');
    const rows = search(scopes);
    if (!rows.length) {
      status('当前可见列表没有匹配项。请先检查筛选条件、分页或刷新范围。');
      return;
    }
    const owners = new Set(rows.map(row => row.ownerDocument));
    if (owners.size === 1 && !plan)
      $('scope').value = String(scopes.findIndex(f => f.doc === rows[0].ownerDocument));
    show(rows);
  }
  function lock(on) {
    for (const key of ['q','at','scope','find','next']) $(key).disabled = on;
    $('go').hidden = on; $('cancel').hidden = !on;
  }
  function cancel() {
    clearTimeout(countdown); plan = null; lock(false);
    $('title').textContent = '选课定位';
    status('定时已取消。');
  }
  function tick() {
    if (!plan) return;
    const left = plan.time - Date.now();
    if (left > 0) {
      const seconds = Math.ceil(left/1000);
      $('title').textContent = '距刷新 ' + Math.floor(seconds/3600) + ':' +
        String(Math.floor(seconds/60)%60).padStart(2,'0') + ':' + String(seconds%60).padStart(2,'0');
      countdown = setTimeout(tick, Math.min(1000,left));
      return;
    }
    const {frame,doc,url,outer} = plan;
    cancel(); open(true);
    try {
      if (left < -30000 || location.href !== outer || doc.location.href !== url ||
          (frame && (!frames().some(s => s.doc === doc && s.frame === frame)))) {
        status('页面已变化或计时延迟超过 30 秒，已停止，请手动刷新。'); return;
      }
      if (frame) {
        frame.contentWindow.location.reload();
        locate(frame,doc);
      } else {
        // A one-use search marker only. Never persist a refresh instruction.
        sessionStorage.setItem(id,JSON.stringify({q:$('q').value,at:$('at').value,
          path:location.pathname,expires:Date.now()+120000}));
        status('正在刷新页面…');
        location.reload();
      }
    } catch { status('无法刷新所选页面，请手动刷新并试定位。'); }
  }
  function arm() {
    if (plan) return;
    if (!$('at').value) return status('请选择未来的北京时间。');
    const time = Date.parse($('at').value + '+08:00');
    if (!words().length) return status('请先输入课程名或代码。');
    if (!Number.isFinite(time) || time <= Date.now()) return status('请选择未来的北京时间。');
    const chosen = scopes[Number($('scope').value)];
    if (!chosen || !frames().some(s => s.doc === chosen.doc && s.frame === chosen.frame))
      return status('列表已变化，请重新试定位。');
    const {doc,frame} = chosen;
    if (isNotice(doc) || frames().some(f => f.frame?.name === 'mainFrame' && isNotice(f.doc)))
      return status('请先从选课说明切换至课程列表，再启动定时。');
    if (doc.querySelector('input[type=password]')) return status('请登录后进入课程列表再启动。');
    if (!frame) {
      try {sessionStorage.setItem(id,''); sessionStorage.removeItem(id);}
      catch {return status('当前标签页禁止临时存储，无法在刷新后定位。');}
    }
    stopSearch();
    plan = {time,doc,frame,url:doc.location.href,outer:location.href};
    lock(true);
    status('已定时 · ' + beijing(time).replace('T',' ') + (frame ? ' 刷新内页。' : ' 刷新整个页面。'));
    tick();
  }
  $('toggle').onclick = () => {
    const expand = root.querySelector('main').hidden;
    if (expand && !plan) scopeOptions();
    open(expand);
  };
  $('q').oninput = () => {stopSearch();clean();status('空格分隔多个条件，同一行需全部符合。');};
  $('q').onkeydown = e => {if (e.key === 'Enter') {e.preventDefault();preview();}};
  $('find').onclick = preview;
  $('next').onclick = () => {
    if (hits.some(row => !row.isConnected || !visible(row))) preview();
    else if (hits.length) show(hits,current+1);
  };
  $('go').onclick = arm;
  $('cancel').onclick = cancel;
  window.addEventListener('pagehide', () => { if (plan) cancel(); stopSearch(); });
  if (typeof chrome !== 'undefined' && chrome.runtime?.id && chrome.runtime.onMessage) {
    chrome.runtime.onMessage.addListener((message, sender, reply) => {
      if (message?.type !== 'show-finder' || sender.id !== chrome.runtime.id) return;
      restore(); if (!plan) scopeOptions(); open(true);
      reply({shown: visible(host), vpn});
    });
  }
  const clock = () => { $('now').textContent = beijing(Date.now()).slice(11); };
  clock(); setInterval(clock,1000);
  // GDUFE undergraduate notice, 2026-12-16. This suggestion never starts a timer.
  const openings = [24,25,28,29,30].map(d => '2026-12-' + d + 'T12:30:00');
  const now = beijing(Date.now());
  const suggested = now >= '2026-12-21' && now < '2026-12-31'
    ? openings.find(t => t > now) : null;
  const today = now.slice(0,10) + 'T12:30:00';
  $('at').value = suggested || (now < today ? today : beijing(Date.parse(today+'+08:00') + 86400000));
  scopeOptions();
  if (vpn && location.pathname.includes('/xsxk/xsxk_index')) {
    open(true);
    status('已识别 WebVPN 入口。请打开课程类别，输入关键词后点「试定位」。');
  }
  let saved;
  try {
    saved = JSON.parse(sessionStorage.getItem(id));
    sessionStorage.removeItem(id);
  } catch { /* Disabled storage: manual preview still works. */ }
  if (saved && saved.expires > Date.now() && saved.path === location.pathname &&
      typeof saved.q === 'string' && saved.q.length <= 120) {
    $('q').value = saved.q; $('at').value = saved.at;
    open(true); locate();
  }
})();
