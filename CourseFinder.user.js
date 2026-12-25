// ==UserScript==
// @name         广财选课定位助手（非官方）
// @namespace    local.gdufe.finder
// @version      1.3.0
// @description  课程目录、跨页直达、定时重新进入选课并定位。手动选课。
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
  const vpn =
    location.origin === 'https://sec.gdufe.edu.cn' && /^\/webvpn\/.+\/jsxsd\//.test(location.pathname);
  if (window !== top || (!direct && !vpn) || document.getElementById(id)) return;
  const host = document.createElement('div');
  host.id = id;
  host.style.cssText =
    'all:initial!important;position:fixed!important;bottom:16px!important;right:16px!important;z-index:2147483647!important;display:block!important';
  document.documentElement.appendChild(host);
  const restore = () => {
    if (!host.isConnected) document.documentElement.appendChild(host);
  };
  new MutationObserver(restore).observe(document.documentElement, { childList: true });
  const root = host.attachShadow({ mode: 'open' });
  const paths = {
    compass: 'M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20ZM16.5 7.5l-3 6-6 3 3-6z',
    search: 'M10.5 3a7.5 7.5 0 1 0 0 15 7.5 7.5 0 1 0 0-15ZM16 16l5 5',
    clock: 'M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20ZM12 6v6l4 2',
    move: 'M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4',
    down: 'M6 9l6 6 6-6',
    right: 'M9 5l7 7-7 7',
    book: 'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
    stop: 'M6 6h12v12H6z',
  };
  const icon = (key) =>
    `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[key]}"/></svg>`;
  root.innerHTML = `
    <style>
      *{box-sizing:border-box} [hidden]{display:none!important}
      section{--paper:#fffcf0;--ink:#100f0f;--muted:#65635d;--line:#dad8ce;--rust:#a84410;--soft:#f2f0e5;
        width:min(348px,calc(100vw - 32px));background:var(--paper);color:var(--ink);font:14px/1.5 system-ui,"Microsoft YaHei",sans-serif;
        max-height:calc(100vh - 32px);overflow:auto;border:1px solid #100f0f27;border-radius:19px;box-shadow:0 18px 52px -12px #221d1640,0 2px 6px #100f0f14}
      header,.row,button,.field,.switch,.brand{display:flex;align-items:center;gap:8px}
      header,.row{justify-content:space-between}header{padding:14px 16px 12px;cursor:pointer}
      .small{width:fit-content;border-radius:32px}.small header{padding:9px 14px}.small #move,.small #tag{display:none}
      svg{width:18px;height:18px;flex:none}.brand svg{color:var(--rust);width:26px;height:26px}
      #title{font-size:16px;letter-spacing:-.25px;font-variant-numeric:tabular-nums}
      #tag{font:600 10px/1.4 ui-monospace,monospace;color:var(--muted);letter-spacing:1.2px}
      main{padding:0 16px 15px}button,input,select{font:inherit;color:inherit;border:0;min-width:0}
      button{background:transparent;cursor:pointer;justify-content:center;white-space:nowrap;font-weight:600;border-radius:10px;min-height:32px;padding:5px 8px;transition:background .15s,transform .15s}
      header button{padding:5px;color:var(--muted)}#toggle svg{transition:transform .18s}.small #toggle svg{transform:rotate(180deg)}
      header button:hover,#next:hover,#more:hover{background:var(--soft)}
      button:active{transform:scale(.97)}button:disabled,input:disabled,select:disabled{opacity:.55;cursor:default}
      :focus-visible{outline:2px solid var(--rust);outline-offset:2px}
      .field,input[type=datetime-local],select{background:#fffef8;border:1px solid var(--line);border-radius:10px;width:100%;padding:9px 10px}
      .field{color:var(--muted);margin-bottom:9px}.field:focus-within{border-color:var(--rust);box-shadow:0 0 0 3px #bc521518}
      #q{flex:1;background:transparent;outline:none;color:var(--ink);padding:0;font-size:15px}
      #q::placeholder{color:#77746c}.switch{cursor:pointer;font-size:13px;font-weight:550;gap:6px}
      #auto{appearance:none;position:relative;background:#b7b5ac;border-radius:20px;width:30px;height:18px;margin:0;cursor:pointer}
      #auto:checked{background:var(--rust)}#auto:before{content:'';position:absolute;top:3px;left:3px;width:12px;height:12px;background:var(--paper);border-radius:50%;transition:transform .18s}
      #auto:checked:before{transform:translateX(12px)}
      .solid{background:var(--ink);color:var(--paper);padding:8px 17px}.solid:hover{background:#393835}
      .cancel{background:#ffe1d5;color:#9b2924}#msg{font-size:13px;color:#484640;overflow-wrap:anywhere}
      .result{margin:12px 0;padding:10px 12px;border-radius:10px;background:var(--soft)}
      #result{font-weight:650;font-size:14px;overflow-wrap:anywhere;margin-bottom:3px}
      #next,#more{font-size:12px;color:var(--rust);padding:3px 0;min-height:26px}#next svg,#more svg{width:14px}
      progress{display:block;width:100%;height:4px;accent-color:var(--rust);border:none;margin:8px 0 2px}
      progress::-webkit-progress-bar{background:var(--line);border-radius:3px}progress::-webkit-progress-value{background:var(--rust);border-radius:3px}
      details{border-top:1px solid var(--line);padding-top:10px}summary{cursor:pointer;list-style:none;font-weight:600;font-size:13px}
      summary::-webkit-details-marker{display:none}details[open] summary .chev{transform:rotate(180deg)}
      .label{display:flex;align-items:center;gap:6px}#now{font:500 13px ui-monospace,monospace;color:var(--muted);margin-left:auto}
      input[type=datetime-local],select{display:block;margin-top:9px;padding:7px 10px;font-size:13px}
      #go,#cancel{width:100%;margin-top:10px}#go{background:var(--rust);color:var(--paper);padding:9px}#go:hover{background:#90370b}
      small{display:block;color:var(--muted);font-size:12px;margin-top:8px;text-align:center}
      @media(prefers-reduced-motion:reduce){*{transition:none!important}}
      #library{margin:10px 0;border-top:1px solid var(--line);padding-top:6px}
      #library b{font-size:13px}#count{font-size:11px;color:var(--muted);font-variant-numeric:tabular-nums}
      #library .row{gap:4px}#index,#clear{font-size:12px;color:var(--rust);padding:3px 5px}#index:hover,#clear:hover{background:var(--soft)}
      #courses{max-height:clamp(135px,31vh,340px);overflow:auto;overscroll-behavior:contain;scrollbar-width:thin}
      #courses p{font-size:12px;color:var(--muted);margin:7px 0}
      #courses .course{width:100%;display:grid;grid-template-columns:minmax(0,1fr) 45px;text-align:left;gap:3px 6px;padding:8px;border-radius:8px;font-weight:450}
      .course:hover{background:var(--soft)}.course[aria-current=true]{background:#fed3af;box-shadow:inset 3px 0 var(--rust)}
      .course b,.course span{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
      .course span,.course i,.course em{font:12px/1.45 system-ui;color:var(--muted)}
      .course em,.course i{text-align:right;font-variant-numeric:tabular-nums}.course i{color:#8d3c11}
      #half{font-size:12px;min-height:26px;padding:2px 4px;color:var(--rust)}
      #timer[open] + #library #courses{max-height:24vh}
    </style>
    <section class="small">
      <header>
        <div class="brand">${icon('compass')}<b id="title">选课定位</b><span id="tag">GDUFE</span></div>
        <div class="row">
          <button id="move" title="左右换位" aria-label="左右换位">${icon('move')}</button>
          <button id="toggle" aria-label="展开" aria-expanded="false">${icon('down')}</button>
        </div>
      </header>
      <main hidden>
        <label class="field">${icon('search')}<input id="q" type="search" maxlength="120" placeholder="课程名、教师或课程号" aria-label="搜索课程" autocomplete="off"></label>
        <div class="row">
          <label class="switch"><input id="auto" type="checkbox" role="switch" checked>自动翻页</label>
          <button id="find" class="solid">查找课程 ${icon('right')}</button>
          <button id="stop" class="cancel" hidden>${icon('stop')}停止查找</button>
        </div>
        <div class="result">
          <div id="result" hidden></div>
          <button id="retryRound" class="solid" hidden>重新检查轮次</button>
          <div id="msg" role="status">用空格或逗号分隔条件，如「操作系统，双周」。</div>
          <progress id="progress" aria-label="翻页进度" hidden></progress>
          <div class="row">
            <button id="next" hidden>下一条 ${icon('right')}</button>
            <button id="more" hidden>继续找其他页 ${icon('book')}</button>
          </div>
        </div>
        <details id="timer">
          <summary class="row"><span class="label">${icon('clock')}定时刷新</span><span style="margin-left:auto;color:var(--muted);font-size:12px">北京 <span id="now"></span></span><span class="label chev">${icon('down')}</span></summary>
          <input aria-label="刷新时间（北京时间）" type="datetime-local" step="1" id="at">
          <div class="row"><span style="font-size:12px;color:var(--muted)">到点操作</span><button id="half">设为下一次 :30</button></div>
          <select id="method" aria-label="到点操作" hidden>
            <option value="enter">重新进入有效轮次（推荐）</option>
            <option value="full">整页刷新并恢复课程类别</option>
            <option value="round">刷新轮次页并进入有效轮次</option>
          </select>
          <select id="scope" aria-label="刷新范围"></select>
          <button id="go">启动定时</button><button id="cancel" class="cancel" hidden>取消定时</button>
          <small>按北京时间执行一次。建议提前定位，手动选课。</small>
        </details>
        <div id="library">
          <div class="row"><b>课程目录</b><span id="count">等待列表</span>
            <button id="clear">清空筛选</button><button id="index">载入全部</button>
          </div>
          <div id="courses"><p>进入具体课程类别后载入目录。</p></div>
          <small>目录余量为载入时的快照，点击课程核对原表。</small>
        </div>

      </main>
    </section>`;
  // Keep panel interactions separate from delegated handlers on the host page.
  for (const type of ['click', 'keydown', 'keyup', 'input', 'change'])
    root.addEventListener(type, (e) => e.stopPropagation());
  const $ = (name) => root.getElementById(name);
  const status = (text) => {
    $('msg').textContent = text;
  };
  const open = (yes) => {
    root.querySelector('main').hidden = !yes;
    root.querySelector('section').classList.toggle('small', !yes);
    $('toggle').setAttribute('aria-label', yes ? '收起' : '展开');
    $('toggle').setAttribute('aria-expanded', String(yes));
  };
  const beijing = (t) => new Date(t + 28800000).toISOString().slice(0, 19);
  const norm = (s) => s.normalize('NFKC').toLowerCase().replace(/\s+/g, '');
  const words = () =>
    $('q')
      .value.trim()
      .split(/[\s,，、]+/)
      .map(norm)
      .filter(Boolean);
  const visible = (el) =>
    el.getClientRects().length > 0 &&
    el.ownerDocument.defaultView.getComputedStyle(el).visibility !== 'hidden';
  let hits = [],
    current = 0,
    countdown = 0,
    scanning = 0,
    plan = null,
    scopes = [];
  let run = 0,
    pendingScan = false;
  const mark = 'data-gdufe-finder-match';
  // In-memory directory, scoped to one course list. No personal timetable or action URLs.
  let directory = null,
    highlighted = '',
    building = false,
    lastRender = '';
  function adapter(table, op, page) {
    let result = null;
    const receive = (e) => {
      try {
        result = JSON.parse(e.detail);
      } catch {}
    };
    table.addEventListener('gdufe:result', receive, { once: true });
    try {
      table.dispatchEvent(
        new CustomEvent('gdufe:table', { bubbles: true, detail: JSON.stringify({ op, page }) })
      );
    } finally {
      table.removeEventListener('gdufe:result', receive);
    }
    return result;
  }
  const fields = (row) =>
    Array.from(row.cells)
      .slice(0, 9)
      .map((c) => c.textContent.trim());
  const keyOf = (values) => values.slice(0, 7).map(norm).join('|');
  const entries = () =>
    directory
      ? [...directory.pages.keys()].sort((a, b) => a - b).flatMap((page) => directory.pages.get(page))
      : [];
  function catalog(p, readAll = false) {
    if (!p) return;
    if (
      !directory ||
      directory.doc !== p.doc ||
      directory.table !== p.table ||
      directory.n !== p.n ||
      directory.total !== p.total
    ) {
      directory = { doc: p.doc, table: p.table, n: p.n, total: p.total, pages: new Map(), full: false };
      lastRender = '';
      highlighted = '';
      readAll = true;
    }
    const rows = Array.from(p.table.querySelectorAll('tbody tr')).filter((r) => r.cells.length >= 10);
    if (rows.length !== p.b - p.a + 1) return;
    const make = (v, page, i) => ({ v, page, i, key: keyOf(v) });
    if (readAll && !directory.full) {
      const all = adapter(p.table, 'read');
      if (
        all &&
        Array.isArray(all.rows) &&
        all.rows.length === p.n &&
        Number.isSafeInteger(all.size) &&
        all.size > 0 &&
        Math.ceil(p.n / all.size) === p.total &&
        all.rows.every(
          (v) => Array.isArray(v) && v.length === 9 && v.every((x) => typeof x === 'string')
        ) &&
        rows.every((r, i) => keyOf(fields(r)) === keyOf(all.rows[p.a - 1 + i]))
      ) {
        for (let i = 0; i < p.total; i++) {
          const pg = i + 1;
          directory.pages.set(
            pg,
            all.rows.slice(i * all.size, pg * all.size).map((v, j) => make(v, pg, j))
          );
        }
        directory.full = true;
      }
    }
    const pageRows = rows.map((r, i) => make(fields(r), p.page, i));
    const prior = directory.pages.get(p.page);
    if (prior && prior.some((r, i) => r.key !== pageRows[i]?.key)) {
      directory.pages.clear();
      directory.full = false;
    }
    directory.pages.set(p.page, pageRows);
    directory.current = p.page;
    renderDirectory();
  }
  function renderDirectory() {
    const data = entries(),
      keys = words();
    const matched = keys.length ? data.filter((r) => keys.every((k) => r.key.includes(k))) : data;
    $('count').textContent = directory
      ? (keys.length ? '匹配 ' + matched.length + ' · ' : '') + data.length + ' / ' + directory.n + ' 班'
      : '等待列表';
    $('index').textContent = data.length && data.length === directory?.n ? '重建目录' : '载入全部';
    const id = [
      highlighted,
      keys.join(' '),
      ...matched.map((e) => e.page + ':' + e.i + '/' + e.key + '/' + e.v[8]),
    ].join('\n');
    if (id === lastRender) return;
    lastRender = id;
    const container = $('courses'),
      saved = container.scrollTop,
      fragment = document.createDocumentFragment();
    for (const item of matched) {
      const { v, page, key } = item;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'course';
      button.dataset.page = String(page);
      const on = highlighted === key;
      if (on) button.setAttribute('aria-current', 'true');
      const time = v[5].replace(/\s+/g, ' ');
      const slots = [...new Set(time.match(/星期[一二三四五六日天]\s*[^节]{1,12}节/g) || [])]
        .join(' / ')
        .replaceAll('星期', '周');
      button.title = [v[0], v[1], v[3], v[4], time, v[6], '第 ' + page + ' 页'].join(' · ');
      const label = (tag, text) => {
        const el = document.createElement(tag);
        el.textContent = text;
        button.append(el);
      };
      label('b', v[1] + ' · ' + v[3]);
      label('em', 'P' + page);
      label('span', v[4] + ' · ' + (slots || time));
      label('i', /^\d+$/.test(v[8]) ? '余 ' + v[8] : '查看');
      button.onclick = () => jumpTo(item);
      fragment.append(button);
    }
    if (!matched.length) {
      const info = document.createElement('p');
      info.textContent = !data.length
        ? '进入具体课程类别后载入目录。'
        : data.length === directory.n
          ? '没有匹配项，试试缩短关键词。'
          : '已载入的页没有匹配项，点「查找课程」可继续。';
      fragment.append(info);
    }
    container.replaceChildren(fragment);
    container.scrollTop = saved;
  }
  function refreshDirectory() {
    if (plan || pendingScan || root.querySelector('main').hidden) return;
    const all = frames();
    const chosen =
      all.find((x) => x.frame?.name === 'mainFrame') || all.find((x) => x.doc.getElementById('dataView'));
    if (directory && directory.doc !== chosen?.doc) {
      directory = null;
      highlighted = '';
      renderDirectory();
    }
    if (!chosen || isNotice(chosen.doc)) return;
    const p = pagination(chosen.doc);
    if (!p) return;
    const busy = chosen.doc.getElementById('dataView_processing');
    if (busy && visible(busy)) return;
    if (
      directory?.doc === p.doc &&
      directory?.current === p.page &&
      directory.table === p.table &&
      directory.first === p.table.querySelector('tbody tr') &&
      directory.n === p.n
    )
      return;
    catalog(p, true);
    if (directory) directory.first = p.table.querySelector('tbody tr');
  }
  function jumpTo(item) {
    if (plan || !directory) return;
    if (!frames().some((s) => s.doc === directory.doc)) return status('课程类别已更换，请重新载入目录。');
    if (pendingScan && !building) return;
    if (building) {
      stopSearch();
      const active = directory.doc.getElementById('dataView_processing');
      if (active && visible(active)) {
        status('等待当前页完成后直达目标…');
        const started = Date.now(),
          generation = run;
        const wait = () => {
          if (generation !== run || plan || pendingScan) return;
          if (!visible(active)) return jumpTo(item);
          if (Date.now() - started > 15000) return status('当前页响应超时，请重试。');
          setTimeout(wait, 50);
        };
        wait();
        return;
      }
    }
    $('auto').checked = true;
    if (!words().length || !words().every((k) => item.key.includes(k)))
      $('q').value = item.v[0] + ' ' + item.v[3];
    highlighted = item.key;
    locate(null, null, { page: item.page, key: item.key, slot: item.i, direct: true });
  }
  $('index').onclick = () => {
    if (plan || pendingScan) return;
    const list = frames();
    const chosen =
      list.find((x) => x.frame?.name === 'mainFrame') || list.find((x) => x.doc.getElementById('dataView'));
    const p = chosen && pagination(chosen.doc);
    if (!p) return status('请先进入带分页的课程列表。');
    directory = null;
    catalog(p, true);
    if (!directory?.pages.size) return status('请等待课程表载入完成，或检查课程列表格式。');
    if (directory?.pages.size === p.total) return status('已读取全部 ' + p.n + ' 个教学班。');
    locate(null, null, { build: true, page: p.page });
  };
  $('clear').onclick = () => {
    if (plan || pendingScan) return;
    $('q').value = '';
    renderDirectory();
    $('q').focus();
  };
  setInterval(refreshDirectory, 650);
  // Re-enter through a fresh, visible "进入选课" link. Never reuse an old round identifier.
  const atHome = () => /\/jsxsd\/xsxk\/xsxk_index\/?$/.test(location.pathname);
  const atRounds = () => /\/jsxsd\/xsxk\/xklc_list\/?$/.test(location.pathname);
  const isPortal = () => atHome() || atRounds();
  const navigationKey = 'gdufe-finder-return-13';
  const allowedCategories = new Set([
    'comeInBxxk',
    'comeInXxxk',
    'comeInGgxxkxk',
    'comeInKnjxk',
    'comeInBxqjhxk',
  ]);
  function portalLink(raw, name) {
    try {
      const url = new URL(raw, location.href);
      if (url.origin !== location.origin || url.username || url.password) return null;
      const path = url.pathname.replace(/\/$/, '');
      if (!path.endsWith('/jsxsd/xsxk/' + name)) return null;
      if (path.split('/jsxsd/')[0] !== location.pathname.split('/jsxsd/')[0]) return null;
      return url.href;
    } catch {
      return null;
    }
  }
  function roundsURL() {
    if (atRounds()) return location.href;
    if (!atHome()) return null;
    try {
      const from = portalLink(window.opener?.location.href, 'xklc_list');
      if (from) return from;
    } catch {}
    return portalLink(document.referrer, 'xklc_list');
  }
  function categoryOf(doc) {
    try {
      const name = doc.location.pathname.split('/').filter(Boolean).pop();
      if (allowedCategories.has(name)) return name;
    } catch {}
    return '';
  }
  function prepareModes() {
    const active = atHome() && !!roundsURL();
    $('method').hidden = !isPortal();
    $('method').options[0].disabled = !active;
    $('method').value = atRounds() ? 'round' : active ? 'enter' : 'full';
    $('method').options[2].hidden = !atRounds();
    $('method').options[1].hidden = atRounds();
    $('method').options[0].hidden = atRounds();
    if (isPortal()) $('scope').hidden = true;
    if (atRounds()) {
      $('library').hidden = true;
      $('q').closest('label').hidden = true;
      $('auto').closest('.row').hidden = true;
    }
  }
  function keepReturn(data) {
    sessionStorage.setItem(navigationKey, JSON.stringify(data));
  }
  function travel(stage, data, url) {
    if (stage === 'rounds' && !portalLink(url, 'xklc_list'))
      return status('未能确认轮次页，请手动重新进入。');
    keepReturn({ ...data, stage });
    if (url === location.href) location.reload();
    else location.assign(url);
  }
  function restoreNavigation(data) {
    open(true);
    $('q').value = data.q || '';
    $('at').value = data.at || '';
    $('auto').checked = true;
    if (data.stage === 'rounds' && atRounds()) {
      const now = Date.now();
      const options = [];
      for (const link of document.querySelectorAll('table#tbKxkc a')) {
        if (!visible(link) || link.textContent.trim() !== '进入选课') continue;
        const href = portalLink(link.href, 'xsxk_index');
        const cells = link.closest('tr')?.cells;
        if (!href || !cells || cells.length < 4) continue;
        const parse = (t) => {
          const m = t.trim().match(/^(\d{4}-\d\d-\d\d)\s+(\d\d:\d\d(?::\d\d)?)$/);
          return m ? Date.parse(m[1] + 'T' + m[2] + '+08:00') : NaN;
        };
        if (parse(cells[2].textContent) <= now && now < parse(cells[3].textContent)) options.push(href);
      }
      if (options.length !== 1) {
        if (!options.length) {
          $('retryRound').hidden = false;
          $('retryRound').onclick = () => {
            if (plan || pendingScan) return;
            try {
              travel('rounds', { ...data, expires: Date.now() + 120000 }, location.href);
            } catch {
              status('无法保存定位状态，请手动刷新轮次页。');
            }
          };
        }
        return status(
          options.length
            ? '有多个有效轮次，请手动选择入口。'
            : '没有当前有效入口。请核对时间，开放后可点「重新检查轮次」。'
        );
      }
      status('已核对开放时间，正在重新进入选课…');
      travel('home', data, options[0]);
      return;
    }
    if (data.stage !== 'home' || !atHome()) return status('入口已变更，请手动检查轮次。');
    if (!data.category) return status('已重新进入，请选择课程类别。');
    if (!allowedCategories.has(data.category)) return status('未识别课程类别，请手动选择。');
    const menu = Array.from(document.querySelectorAll('a[target="mainFrame"]')).filter(
      (a) => visible(a) && portalLink(a.href, data.category)
    );
    const frame = document.querySelector('iframe[name="mainFrame"],frame[name="mainFrame"]');
    if (menu.length !== 1 || !frame) return status('未找到原课程类别，请手动选择。');
    const previous = frame.contentDocument;
    if (categoryOf(previous) !== data.category) menu[0].click();
    if (!data.q) return status('已打开目标类别，请手动核对。');
    locate(frame, categoryOf(previous) === data.category ? null : previous, {
      ...data.hint,
      category: data.category,
    });
  }
  function resumeNavigation() {
    let saved;
    try {
      saved = JSON.parse(sessionStorage.getItem(navigationKey));
      sessionStorage.removeItem(navigationKey);
    } catch {
      return false;
    }
    if (
      !saved ||
      !isPortal() ||
      saved.expires <= Date.now() ||
      !Number.isFinite(saved.expires) ||
      typeof saved.q !== 'string' ||
      saved.q.length > 120
    )
      return false;
    try {
      restoreNavigation(saved);
    } catch {
      status('恢复定位失败，请手动检查轮次和类别。');
    }
    return true;
  }
  function isNotice(doc) {
    return /\/xsxk\/xsxk_tzsm\/?$/.test(doc.location.pathname);
  }
  function frames(doc = document, frame = null, all = []) {
    all.push({ doc, frame });
    for (const child of doc.querySelectorAll('iframe,frame')) {
      try {
        if (child.name === 'kbFrame') continue;
        if (
          visible(child) &&
          child.contentDocument &&
          child.contentWindow.location.origin === location.origin
        )
          frames(child.contentDocument, child, all);
      } catch {
        /* Skip unrelated or cross-origin frames. */
      }
    }
    return all;
  }
  function scopeOptions() {
    const sel = $('scope'),
      old = scopes[Number(sel.value)]?.doc;
    scopes = frames();
    sel.replaceChildren();
    scopes.forEach(({ doc, frame }, i) => {
      const label = i
        ? '内页 ' +
          i +
          ' · ' +
          (doc.title || frame.name || doc.location.pathname.split('/').pop() || '课程列表').slice(0, 24)
        : '刷新整个页面';
      const main = frame?.name === 'mainFrame';
      sel.add(
        new Option(
          main ? (isNotice(doc) ? '选课说明 · 请先选课程类别' : '选课列表（推荐）') : label,
          String(i)
        )
      );
      if (old === doc) sel.value = String(i);
    });
    const mainIndex = scopes.findIndex((f) => f.frame?.name === 'mainFrame');
    if (mainIndex > 0) {
      sel.options[0].disabled = true;
      if (!scopes.some((f) => f.doc === old) || sel.value === '0') sel.value = String(mainIndex);
    }
  }
  document.addEventListener(
    'load',
    (e) => {
      if (e.target?.name !== 'mainFrame' || plan || pendingScan) return;
      if (hits[current]?.isConnected && hits[current].ownerDocument === e.target.contentDocument) return;
      stopSearch();
      clean();
      scopeOptions();
      const main = scopes.findIndex((s) => s.frame === e.target);
      if (main > 0) {
        $('scope').value = String(main);
        status(
          isNotice(scopes[main].doc)
            ? '请先点「专业选修课」或「通识课」等类别，再查找。'
            : '课程内页已载入，输入课程名或教师姓名即可查找。'
        );
      }
    },
    true
  );
  function clean() {
    for (const row of hits) row.removeAttribute(mark);
    hits = [];
    current = 0;
    $('next').hidden = $('more').hidden = $('result').hidden = true;
  }
  function identity(row) {
    const cells = Array.from(row?.cells || []);
    // Keep identifying fields, excluding capacity, availability, notes and conflicts.
    if (cells.length >= 10 && row.closest('#dataView')) return keyOf(fields(row));
    return '';
  }
  function search(list) {
    const keys = words(),
      found = [];
    if (!keys.length) return found;
    for (const { doc } of list) {
      if (isNotice(doc)) continue;
      const table = doc.getElementById('dataView');
      const rows = table
        ? table.querySelectorAll('tbody tr')
        : doc.querySelectorAll('tr,[role="row"],.course-item,.course-card');
      for (const row of rows) {
        if (row.closest('thead,tfoot') || row.querySelector('tr,[role="row"]') || !visible(row)) continue;
        if (table && (!row.cells?.length || row.querySelector('.dataTables_empty'))) continue;
        const text = identity(row) || norm(row.innerText ?? row.textContent);
        if (keys.every((k) => text.includes(k))) found.push(row);
      }
    }
    return found;
  }
  function show(rows, index = 0) {
    clean();
    hits = rows;
    if (!hits.length) return;
    current = index % hits.length;
    for (const row of hits) {
      const doc = row.ownerDocument;
      if (!doc.getElementById(id + '-style')) {
        const style = doc.createElement('style');
        style.id = id + '-style';
        style.textContent = `
          [${mark}],[${mark}]>td,[${mark}]>[role=cell]{background-color:#faeec6!important;color:#25231e!important}
          [${mark}="active"]{outline:2px solid #bc5215!important;outline-offset:-2px}
          [${mark}="active"]>td{background-color:#fed3af!important}
          [${mark}="active"]>td:first-child{box-shadow:inset 5px 0 #bc5215!important}`;
        (doc.head || doc.documentElement).append(style);
      }
      row.setAttribute(mark, 'other');
    }
    const target = hits[current],
      p = pagination(target.ownerDocument);
    target.setAttribute(mark, 'active');
    highlighted = identity(target);
    if (p) catalog(p);
    renderDirectory();
    const card = $('courses').querySelector('[aria-current=true]');
    if (card)
      $('courses').scrollTop +=
        card.getBoundingClientRect().top - $('courses').getBoundingClientRect().top - 25;
    target.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
    $('next').hidden = hits.length < 2;
    $('more').hidden = !p || p.total < 2 || !$('auto').checked;
    const cells = target.cells;
    if (identity(target)) {
      const value = (i) => (cells[i].innerText ?? cells[i].textContent).trim();
      $('result').textContent = [value(1), value(3), value(4)].filter(Boolean).join(' · ');
      $('result').hidden = false;
    }
    status(
      (p ? '第 ' + p.page + ' / ' + p.total + ' 页 · ' : '') +
        '已定位第 ' +
        (current + 1) +
        ' / ' +
        hits.length +
        ' 条' +
        (identity(target) && cells.length === 12 ? ' · 余量 ' + cells[8].textContent.trim() : '') +
        '。'
    );
  }
  function pagination(doc) {
    const bar = doc?.getElementById('dataView_paginate');
    const info = doc?.getElementById('dataView_info');
    const table = doc?.getElementById('dataView');
    if (!table || !info) return null;
    if (!bar || !visible(bar) || !bar.querySelector('a.paginate_active')) {
      const n = table.querySelectorAll('tbody tr').length;
      const total = Number(info.textContent.replace(/[,，]/g, '').match(/共\s*(\d+)/)?.[1]);
      return n > 0 && n === total ? { doc, table, bar, page: 1, total: 1, a: 1, b: n, n } : null;
    }
    const active = Array.from(bar.querySelectorAll('a.paginate_active')).find((el) =>
      /^\d+$/.test(el.textContent.trim())
    );
    const page = Number(active?.textContent.trim());
    const text = info.textContent.replace(/[,，]/g, '');
    const parts = text.match(/显示\s*(\d+)\s*(?:到|至|-)\s*(\d+)[\s\S]*?共\s*(\d+)/);
    if (!parts || !Number.isSafeInteger(page) || page < 1) return null;
    const [, a, b, n] = parts.map(Number);
    const size = page > 1 ? (a - 1) / (page - 1) : b;
    if (
      !Number.isSafeInteger(n) ||
      !Number.isInteger(size) ||
      size <= 0 ||
      a > b ||
      b > n ||
      !n ||
      b !== Math.min(page * size, n)
    )
      return null;
    return { doc, bar, table, page, total: Math.ceil(n / size), a, b, n };
  }
  // Only accept numbered links and known navigation controls inside this pager.
  function pageLink(p, goal) {
    const candidates = [];
    for (const a of p.bar.querySelectorAll('a.paginate_button')) {
      if (!visible(a) || a.matches('.paginate_button_disabled,.disabled,[aria-disabled=true]')) continue;
      const label = a.textContent.trim();
      const target =
        {
          dataView_first: 1,
          dataView_last: p.total,
          dataView_next: p.page + 1,
          dataView_previous: p.page - 1,
        }[a.id] ?? (/^\d+$/.test(label) ? Number(label) : NaN);
      if (target >= 1 && target <= p.total && Math.abs(target - goal) < Math.abs(p.page - goal))
        candidates.push({ a, target });
    }
    return candidates.sort((x, y) => Math.abs(x.target - goal) - Math.abs(y.target - goal))[0];
  }
  function stopSearch() {
    clearTimeout(scanning);
    run++;
    pendingScan = false;
    building = false;
    $('progress').hidden = true;
    $('stop').hidden = true;
    $('find').hidden = false;
    lock(!!plan);
  }
  function locate(frame = null, previous = null, hint = null, skipCurrent = false) {
    stopSearch();
    clean();
    const token = run,
      outerUrl = location.href,
      initial = Date.now(),
      afterRefresh = !!previous || !!(hint && !hint.direct && !hint.build);
    building = !!hint?.build;
    const auto = building || $('auto').checked,
      seen = new Set();
    let context = null,
      waiting = null,
      aim = hint?.page || 0,
      count = 0,
      lastMove = 0;
    let limit = 0,
      deferred = null,
      startPage = 0;
    pendingScan = true;
    lock(true);
    $('cancel').hidden = true;
    $('find').hidden = true;
    $('stop').hidden = false;
    status('等待课程列表载入…');
    const finish = (text) => {
      stopSearch();
      status(text);
    };
    const later = (delay = 45) => {
      scanning = setTimeout(scan, delay);
    };
    const found = (rows, index = 0) => {
      stopSearch();
      scopeOptions();
      const at = scopes.findIndex((item) => item.doc === rows[index].ownerDocument);
      if (at >= 0) $('scope').value = String(at);
      show(rows, index);
    };
    function scan() {
      if (token !== run) return;
      try {
        step();
      } catch {
        finish('页面已切换或无法读取，请打开课程列表后重新查找。');
      }
    }
    function step() {
      const now = Date.now();
      if (now - initial >= 180000) return finish('查找已超时，已停止翻页。');
      const list = frames();
      if (location.href !== outerUrl) return finish('页面已切换，已停止翻页。');
      if (context && !list.some((f) => f.doc === context.doc && f.frame === context.frame))
        return finish('课程类别已切换，已停止翻页。');
      if (!context) {
        const main = list.find((f) => f.frame?.name === 'mainFrame');
        const chosen = frame
          ? list.find((f) => f.frame === frame && f.doc !== previous)
          : main || list.find((f) => f.doc.getElementById('dataView')) || list[0];
        if (hint?.category && (!chosen || categoryOf(chosen.doc) !== hint.category)) {
          if (now - initial < 15000) return later(60);
          return finish('未能恢复课程类别，请手动选择。');
        }
        if (chosen && isNotice(chosen.doc)) return finish('当前为选课说明，请打开课程类别后再查找。');
        const group = chosen ? (frame || main ? [chosen] : list) : [];
        if (chosen?.doc.querySelector('input[type=password]')) return finish('请登录后再查找。');
        const pager = chosen && pagination(chosen.doc);
        if (!pager) {
          const matches = search(group);
          if (
            auto &&
            afterRefresh &&
            chosen?.doc.getElementById('dataView') &&
            !chosen.doc.getElementById('dataView_info') &&
            now - initial < 1500
          )
            return later();
          if (matches.length) {
            const preferred = hint?.key ? matches.findIndex((r) => identity(r) === hint.key) : 0;
            found(matches, Math.max(0, preferred));
            if (preferred < 0) status('当前页有其他匹配，未确认原教学班，请核对。');
            return;
          }
          const loading = chosen?.doc.getElementById('dataView_processing');
          if ((afterRefresh || (loading && visible(loading))) && now - initial < 60000) return later(80);
          return finish(
            auto ? '未找到目标或未识别分页。请确认课程类别和列表已加载。' : '当前页未找到目标。'
          );
        }
        context = chosen;
        startPage = pager.page;
        limit = Math.min(250, pager.total * 3 + 6);
      }
      const p = pagination(context.doc);
      const busy = context.doc.getElementById('dataView_processing');
      if (waiting && now - waiting.time > 15000) return finish('翻页超时，已停止。请检查网络或登录状态。');
      if (!p || (busy && visible(busy)) || p.table.querySelectorAll('tbody tr').length < p.b - p.a + 1) {
        if (!waiting && now - initial > 60000) return finish('列表未能载入，已停止。');
        return later();
      }
      if (waiting) {
        if (p.page === waiting.from) return later();
        if (p.page !== waiting.to) return finish('检测到手动翻页，自动查找已停止。');
        if (
          waiting.first === p.table.querySelector('tbody tr') &&
          waiting.text === p.table.tBodies[0]?.textContent &&
          now - waiting.time < 220
        )
          return later();
        waiting = null;
      }
      if (aim > p.total || p.page === aim) aim = 0;
      catalog(p);
      const rows = building ? [] : search([context]);
      let exact = hint?.key ? rows.findIndex((r) => identity(r) === hint.key) : -1;
      if (exact >= 0 && hint?.page === p.page && Number.isInteger(hint.slot)) {
        const same = rows.findIndex((r) => r.sectionRowIndex === hint.slot && identity(r) === hint.key);
        if (same >= 0) exact = same;
      }
      const skip = skipCurrent && p.page === startPage;
      if (
        !skip &&
        rows.length &&
        (!hint?.key || exact >= 0 || !auto) &&
        !(hint?.direct && aim && !seen.has(aim))
      ) {
        found(rows, Math.max(0, exact));
        if (hint?.key && exact < 0) status('仅找到其他匹配，请核对原教学班。');
        return;
      }
      if (!auto) return finish('当前页未找到目标。打开自动翻页可查找其他页。');
      if (!skip && rows.length && !deferred) deferred = p.page;
      seen.add(p.page);
      $('progress').hidden = false;
      $('progress').max = p.total;
      $('progress').value = Math.min(seen.size, p.total);
      if (building) {
        const missing = Array.from({ length: p.total }, (_, i) => ((p.page + i) % p.total) + 1).find(
          (pg) => !directory.pages.has(pg)
        );
        if (!missing) {
          if (p.page === startPage) return finish('已载入 ' + p.n + ' 个教学班。点击任意一行直达。');
          aim = startPage;
        } else aim = missing;
      } else if (!aim && auto && !hint?.key && directory) {
        const terms = words();
        const match = entries().find((e) => !seen.has(e.page) && terms.every((k) => e.key.includes(k)));
        if (match) aim = match.page;
        else if (directory.full && !deferred) return finish('目录中没有其他匹配的课程。');
      }
      if (!aim) {
        for (let offset = 1; offset <= p.total; offset++) {
          const next = ((p.page + offset - 1) % p.total) + 1;
          if (!seen.has(next)) {
            aim = next;
            break;
          }
        }
      }
      if (!aim) {
        if (deferred) return finish('未找到原教学班。第 ' + deferred + ' 页有其他匹配，请核对后重新查找。');
        return finish(
          skipCurrent ? '其他页没有匹配的课程。' : '已查完 ' + p.total + ' 页，未找到目标课程。'
        );
      }
      if (count >= limit) return finish('已达到单次翻页上限，请缩小筛选范围。');
      status('正在查找 · 第 ' + p.page + ' / ' + p.total + ' 页，前往第 ' + aim + ' 页');
      // Keep one navigation in flight. No artificial wait for a local table.
      const interval = directory?.full ? 0 : 330;
      if (count && now - lastMove < interval) return later(interval - (now - lastMove));
      const link = pageLink(p, aim);
      const first = p.table.querySelector('tbody tr');
      const text = p.table.tBodies[0]?.textContent;
      const direct = adapter(p.table, 'jump', aim) === true;
      if (!direct && !link) return finish('无法直达，请手动翻页。');
      waiting = { from: p.page, to: direct ? aim : link.target, time: now, first, text };
      lastMove = now;
      count++;
      if (!direct) link.a.click();
      later(direct ? 10 : 45);
    }
    scan();
  }
  function preview(skipCurrent = false) {
    if (plan || pendingScan) return;
    if (!words().length) return status('请先输入课程名或代码。');
    scopeOptions();
    locate(null, null, null, skipCurrent);
  }
  function lock(on) {
    for (const key of [
      'q',
      'auto',
      'at',
      'scope',
      'find',
      'next',
      'more',
      'method',
      'index',
      'half',
      'clear',
    ])
      $(key).disabled = on;
    $('courses').inert = on && !building;
    $('go').hidden = on;
    $('cancel').hidden = !on;
  }
  function cancel() {
    clearTimeout(countdown);
    plan = null;
    lock(false);
    $('title').textContent = '选课定位';
    status('定时已取消。');
  }
  function tick() {
    if (!plan) return;
    const left = plan.time - Date.now();
    if (left > 0) {
      const seconds = Math.ceil(left / 1000);
      $('title').textContent =
        '距刷新 ' +
        Math.floor(seconds / 3600) +
        ':' +
        String(Math.floor(seconds / 60) % 60).padStart(2, '0') +
        ':' +
        String(seconds % 60).padStart(2, '0');
      countdown = setTimeout(tick, Math.min(1000, left));
      return;
    }
    const { frame, doc, url, outer, hint, method, entry, category } = plan;
    cancel();
    open(true);
    try {
      if (
        left < -30000 ||
        location.href !== outer ||
        doc.location.href !== url ||
        (frame && !frames().some((s) => s.doc === doc && s.frame === frame))
      ) {
        status('页面已变化或计时延迟超过 30 秒，已停止，请手动刷新。');
        return;
      }
      if (isPortal()) {
        const data = { expires: Date.now() + 120000, q: $('q').value, at: $('at').value, hint, category };
        status('正在重新加载选课入口…');
        if (method === 'enter' || method === 'round') travel('rounds', data, entry);
        else travel('home', data, location.href);
        return;
      }
      if (frame) {
        frame.contentWindow.location.reload();
        locate(frame, doc, hint);
      } else {
        // A one-use search marker only. Never persist a refresh instruction.
        sessionStorage.setItem(
          id,
          JSON.stringify({
            q: $('q').value,
            at: $('at').value,
            path: location.pathname,
            expires: Date.now() + 120000,
            hint,
            auto: $('auto').checked,
          })
        );
        status('正在刷新页面…');
        location.reload();
      }
    } catch {
      status('无法刷新所选页面，请手动刷新并试定位。');
    }
  }
  function arm() {
    if (pendingScan || plan) return;
    if (!$('at').value) return status('请选择未来的北京时间。');
    const time = Date.parse($('at').value + '+08:00');
    if (!words().length && !isPortal()) return status('请先输入课程名或代码。');
    if (!Number.isFinite(time) || time <= Date.now()) return status('请选择未来的北京时间。');
    const chosen = scopes[Number($('scope').value)];
    if (!chosen || !frames().some((s) => s.doc === chosen.doc && s.frame === chosen.frame))
      return status('列表已变化，请重新试定位。');
    const { doc, frame } = chosen;
    if (
      !isPortal() &&
      (isNotice(doc) || frames().some((f) => f.frame?.name === 'mainFrame' && isNotice(f.doc)))
    )
      return status('请先从选课说明切换至课程列表，再启动定时。');
    if (doc.querySelector('input[type=password]')) return status('请登录后进入课程列表再启动。');
    if (!isPortal() && !frame && frames().some((f) => f.frame?.name === 'mainFrame')) {
      return status('请选择「选课列表（推荐）」，整页刷新会丢失课程类别。');
    }
    if (!frame || isPortal()) {
      try {
        sessionStorage.setItem(id, '');
        sessionStorage.removeItem(id);
      } catch {
        return status('当前标签页禁止临时存储，无法在刷新后定位。');
      }
    }
    stopSearch();
    const row = hits[current];
    const valid =
      row?.isConnected && row.ownerDocument === doc && visible(row) && search([chosen]).includes(row);
    const cached =
      directory?.doc === doc && words().length
        ? entries().filter((e) => words().every((k) => e.key.includes(k)))
        : [];
    const unique = cached.length === 1 && directory.pages.size === directory.total ? cached[0] : null;
    const hint = {
      page: valid ? pagination(doc)?.page || 0 : unique?.page || 0,
      key: valid ? identity(row) : unique?.key || '',
      slot: valid ? row.sectionRowIndex : unique?.i,
    };
    const method = $('method').value,
      entry = roundsURL(),
      category = categoryOf(doc);
    if (isPortal() && method === 'enter' && !entry)
      return status('无法确认轮次页。请选择整页刷新，或从轮次页重新进入。');
    plan = {
      time,
      doc,
      frame,
      url: doc.location.href,
      outer: location.href,
      hint,
      method,
      entry,
      category,
    };
    lock(true);
    status(
      beijing(time).replace('T', ' ') +
        (isPortal()
          ? method === 'full'
            ? ' 刷新整页'
            : ' 重新进入有效轮次'
          : frame
            ? ' 刷新内页'
            : ' 刷新整页') +
        (hint.page && $('auto').checked ? '，优先核对第 ' + hint.page + ' 页。' : '。')
    );
    tick();
  }
  $('move').onclick = (e) => {
    e.stopPropagation();
    const left = host.style.left !== '16px';
    host.style.setProperty('left', left ? '16px' : 'auto', 'important');
    host.style.setProperty('right', left ? 'auto' : '16px', 'important');
  };
  root.querySelector('header').onclick = () => {
    const expand = root.querySelector('main').hidden;
    if (expand && !plan && !pendingScan) scopeOptions();
    open(expand);
  };
  $('q').oninput = () => {
    stopSearch();
    clean();
    highlighted = '';
    renderDirectory();
    $('courses').scrollTop = 0;
    status('用空格或逗号分隔条件，同一行需全部符合。');
  };
  $('q').onkeydown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      preview();
    }
  };
  $('find').onclick = () => preview();
  $('more').onclick = () => preview(true);
  $('auto').onchange = () => {
    $('more').hidden = !$('auto').checked || !(pagination(hits[current]?.ownerDocument)?.total > 1);
  };
  $('stop').onclick = () => {
    stopSearch();
    status('已停止查找。');
  };
  $('next').onclick = () => {
    if (hits.some((row) => !row.isConnected || !visible(row))) preview();
    else if (hits.length) show(hits, current + 1);
  };
  $('half').onclick = () => {
    const now = Date.now(),
      half = Math.floor(now / 3600000) * 3600000 + 1800000;
    $('at').value = beijing(half > now ? half : half + 3600000);
    status('已设为 ' + $('at').value.replace('T', ' ') + '，请点击启动定时。');
  };
  $('go').onclick = arm;
  $('timer').ontoggle = () => {
    if ($('timer').open && !pendingScan && !plan) scopeOptions();
  };
  $('cancel').onclick = cancel;
  window.addEventListener('pagehide', () => {
    if (plan) cancel();
    stopSearch();
  });
  if (typeof chrome !== 'undefined' && chrome.runtime?.id && chrome.runtime.onMessage) {
    chrome.runtime.onMessage.addListener((message, sender, reply) => {
      if (message?.type !== 'show-finder' || sender.id !== chrome.runtime.id) return;
      restore();
      if (!plan && !pendingScan) scopeOptions();
      open(true);
      reply({ shown: visible(host), vpn });
    });
  }
  const clock = () => {
    $('now').textContent = beijing(Date.now()).slice(11);
  };
  clock();
  setInterval(clock, 1000);
  // GDUFE undergraduate notice, 2026-12-16. This suggestion never starts a timer.
  const openings = [24, 25, 28, 29, 30].map((d) => '2026-12-' + d + 'T12:30:00');
  const now = beijing(Date.now());
  const suggested = now >= '2026-12-21' && now < '2026-12-31' ? openings.find((t) => t > now) : null;
  const today = now.slice(0, 10) + 'T12:30:00';
  $('at').value = suggested || (now < today ? today : beijing(Date.parse(today + '+08:00') + 86400000));
  scopeOptions();
  prepareModes();
  if (resumeNavigation()) return;
  if (isPortal()) {
    open(true);
    status(
      atRounds()
        ? '可定时刷新轮次页并进入唯一有效轮次。'
        : roundsURL()
          ? '已识别轮次入口。先定位课程，再启动定时。'
          : '未确认轮次页来源，定时将刷新整个选课页。'
    );
    if (atRounds()) $('timer').open = true;
    refreshDirectory();
  }
  let saved;
  try {
    saved = JSON.parse(sessionStorage.getItem(id));
    sessionStorage.removeItem(id);
  } catch {
    /* Disabled storage: manual preview still works. */
  }
  if (
    saved &&
    saved.expires > Date.now() &&
    saved.path === location.pathname &&
    typeof saved.q === 'string' &&
    saved.q.length <= 120
  ) {
    $('q').value = saved.q;
    $('at').value = saved.at;
    $('auto').checked = saved.auto !== false;
    open(true);
    locate(null, null, saved.hint || {});
  }
})();
