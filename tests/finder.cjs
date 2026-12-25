const { JSDOM } = require('jsdom');
const { withGlobal } = require('@sinonjs/fake-timers');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const fromRoot = (file) => require('node:path').join(__dirname, '..', file);
const src = fs
  .readFileSync(fromRoot('CourseFinder.user.js'), 'utf8')
  .replace('frame.contentWindow.location.reload();', 'window.refreshes.push(frame);')
  .replaceAll('location.assign(url);', 'window.refreshes.push(url);')
  .replaceAll('location.reload();', "window.refreshes.push('top');");
const rows =
  '<table><thead><tr><th>数据结构</th></tr></thead><tbody>' +
  ['张老师', '王老师', '王老师']
    .map(
      (x, i) =>
        '<tr id="r' +
        i +
        '"><td>数据结构</td><td>' +
        x +
        '</td><td>CS-00' +
        i +
        '</td><td><button>选课</button></td></tr>'
    )
    .join('') +
  '</tbody></table>';
const key = 'gdufe-finder-v1',
  url = 'https://jwxt.gdufe.edu.cn/jsxsd/test';
const now = Date.parse('2026-12-25T12:29:58+08:00');
let clicks = 0;
function mock(w) {
  w.Element.prototype.getClientRects = function () {
    return this.hidden ? [] : [{}];
  };
  w.Element.prototype.scrollIntoView = function () {
    w.scrolled = this.id;
  };
  w.document.addEventListener('click', () => clicks++);
}
function page(html, marker, off = 0) {
  const dom = new JSDOM('<!DOCTYPE html><html><body>' + html + '</body></html>', {
    url,
    runScripts: 'outside-only',
  });
  const w = dom.window,
    d = w.document;
  mock(w);
  w.refreshes = [];
  const clock = withGlobal(w).install({
    now: now + off,
    toFake: ['Date', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'],
  });
  if (marker) w.sessionStorage.setItem(key, marker);
  w.eval(src);
  let root = d.getElementById(key).shadowRoot;
  let $ = (id) => root.getElementById(id);
  if (root.querySelector('main').hidden) $('toggle').click();
  return {
    w,
    d,
    clock,
    $,
    close: () => {
      clock.uninstall();
      w.close();
    },
  };
}
{
  const { w, d, clock, $, close } = page(rows);
  assert.equal($('now').textContent, '12:29:58');
  $('q').value = '数据结构  王老师';
  $('find').click();
  assert.equal(w.scrolled, 'r1');
  assert.equal(d.querySelectorAll('[data-gdufe-finder-match]').length, 2);
  $('next').click();
  assert.equal(w.scrolled, 'r2');
  $('q').value = 'CS-００１';
  $('find').click();
  assert.equal(w.scrolled, 'r1');
  $('go').click();
  clock.tick(1000);
  $('cancel').click();
  clock.tick(3000);
  assert.equal(w.refreshes.length, 0);
  $('go').click();
  assert.match($('msg').textContent, /未来/);
  close();
  console.log('PASS preview, teacher match, multiple results, full-width code, cancel, expired time');
}
let marker;
{
  const { w, d, clock, $, close } = page(rows);
  $('q').value = '数据结构 王老师';
  $('go').click();
  assert.ok($('cancel').hidden === false);
  clock.tick(1999);
  assert.equal(w.refreshes.length, 0);
  clock.tick(1);
  assert.deepEqual(w.refreshes, ['top']);
  clock.tick(100000);
  assert.equal(w.refreshes.length, 1);
  marker = w.sessionStorage.getItem(key);
  assert.ok(marker);
  close();
  console.log('PASS Beijing time and one refresh only');
}
{
  const { w, d, clock, $, close } = page('<div id="list"></div>', marker, 3000);
  assert.equal(w.sessionStorage.getItem(key), null);
  clock.tick(2000);
  d.getElementById('list').innerHTML = rows;
  clock.tick(300);
  assert.equal(w.scrolled, 'r1');
  clock.tick(120000);
  assert.equal(w.refreshes.length, 0);
  close();
  console.log('PASS resume with delayed rows, no refresh loop');
}
{
  const { w, d, clock, $, close } = page('<iframe></iframe>');
  const f = d.querySelector('iframe');
  f.src = url + '?sub=1';
  mock(f.contentWindow);
  f.contentDocument.write('<html><body>' + rows + '</body></html>');
  f.contentDocument.close();
  $('q').value = 'CS-002';
  $('find').click();
  assert.equal($('scope').value, '1');
  $('go').click();
  clock.tick(2000);
  assert.equal(w.refreshes[0], f);
  assert.match($('msg').textContent, /等待/);
  f.src = url + '?sub=1';
  mock(f.contentWindow);
  f.contentDocument.write('<html><body>' + rows + '</body></html>');
  f.contentDocument.close();
  clock.tick(300);
  assert.equal(f.contentWindow.scrolled, 'r2');
  assert.match($('msg').textContent, /已定位/);
  close();
  console.log('PASS frame refresh and search in replacement document');
}
{
  const { w, d, clock, $, close } = page(rows);
  $('q').value = '数据结构';
  $('go').click();
  w.history.replaceState(null, '', '/jsxsd/other');
  clock.tick(2500);
  assert.equal(w.refreshes.length, 0);
  assert.match($('msg').textContent, /已停止/);
  close();
  const z = page('', marker, 3000);
  z.clock.tick(60010);
  assert.match(z.$('msg').textContent, /未找到/);
  assert.equal(z.w.refreshes.length, 0);
  z.close();
  const v = page('<input type="password">');
  v.$('q').value = 'test';
  v.$('go').click();
  assert.match(v.$('msg').textContent, /登录/);
  v.close();
  console.log('PASS page switch, search timeout and login page');
}
const t = page(rows, null, 10000);
assert.equal(t.$('at').value, '2026-12-28T12:30');
t.d.querySelector('td button').click();
assert.equal(clicks, 1);
clicks = 0;
t.close();
assert.equal(clicks, 0);
console.log('PASS no course clicks');
const base = 'https://sec.gdufe.edu.cn/webvpn/ABC==/XYZ=/jsxsd/xsxk/';
const vpnURL = base + 'xsxk_index?demo=1';
const manifest = JSON.parse(fs.readFileSync(fromRoot('manifest.json'), 'utf8'));
const rule = manifest.content_scripts[0].matches.find((m) => m.startsWith('https://sec.'));
const re = new RegExp('^' + rule.replaceAll('.', '\\.').replaceAll('*', '.*') + '$');
assert(re.test(vpnURL));
assert(!re.test('https://sec.gdufe.edu.cn/webvpn/abc/other/'));
{
  const dom = new JSDOM(
    '<!DOCTYPE html><body><iframe name="mainFrame"></iframe><iframe name="kbFrame"></iframe></body>',
    { url: vpnURL, runScripts: 'outside-only' }
  );
  const w = dom.window,
    d = w.document;
  mock(w);
  w.refreshes = [];
  const clock = withGlobal(w).install({
    now,
    toFake: ['Date', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'],
  });
  const [main, kb] = d.querySelectorAll('iframe');
  function load(frame, end, content) {
    frame.src = base + end;
    mock(frame.contentWindow);
    frame.contentDocument.write('<html><body>' + content + '</body></html>');
    frame.contentDocument.close();
    frame.dispatchEvent(new w.Event('load'));
  }
  load(main, 'xsxk_tzsm', '选课说明');
  load(kb, 'xsxkkb', rows);
  let listener;
  w.chrome = {
    runtime: {
      id: 'ext',
      onMessage: {
        addListener(fn) {
          listener = fn;
        },
      },
    },
  };
  w.eval(src);
  const host = d.getElementById(key),
    root = host.shadowRoot;
  const $ = (id) => root.getElementById(id);
  assert(!root.querySelector('main').hidden);
  $('q').value = '数据结构';
  $('find').click();
  assert.match($('msg').textContent, /说明/);
  $('q').value = '';
  $('go').click();
  assert.equal($('cancel').hidden, false);
  $('cancel').click();
  $('toggle').click();
  host.remove();
  let response;
  listener({ type: 'show-finder' }, { id: 'ext' }, (result) => (response = result));
  assert(response.shown && response.vpn && host.isConnected && !root.querySelector('main').hidden);
  load(main, 'list', rows);
  $('q').value = '数据结构';
  $('find').click();
  assert.equal($('scope').value, '1');
  assert.equal($('scope').options.length, 2);
  assert.equal(kb.contentDocument.querySelectorAll('[data-gdufe-finder-match]').length, 0);
  assert.equal(main.contentWindow.scrolled, 'r0');
  $('go').click();
  clock.tick(2000);
  assert.equal(w.refreshes[0], 'top');
  assert.equal(JSON.parse(w.sessionStorage.getItem('gdufe-finder-return-13')).stage, 'home');
  assert.equal(w.refreshes.length, 1);
  clock.uninstall();
  w.close();
  console.log(
    'PASS WebVPN host, URL path, auto-open, popup restore, notice check, frames selection, post-reload locate'
  );
}
// Realistic legacy DataTables controls. Never contacts the teaching system.
function tableFixture(win, { at = 1, n = 218, targets = {}, hang = false, slow = 110 } = {}) {
  const doc = win.document,
    moves = [];
  let committed = 0;
  const end = Math.ceil(n / 15);
  doc.body.innerHTML =
    '<table id="dataView"><tbody></tbody></table><div id="dataView_info"></div><div id="dataView_paginate"></div>';
  const body = doc.querySelector('tbody'),
    bar = doc.getElementById('dataView_paginate');
  function draw(i) {
    const a = (i - 1) * 15 + 1,
      b = Math.min(i * 15, n);
    const classes = targets[i] || [];
    body.innerHTML = Array.from({ length: b - a + 1 }, (_, j) => {
      const hour = classes[j];
      const fields = hour
        ? ['101', '示例课程', '3', '陈老师', '佛山', hour, '楼A', '60', '5', '', '', '选课']
        : [
            '103',
            '物理',
            '3',
            '李老师',
            '广州',
            '周三',
            '楼B',
            '40',
            '0',
            '',
            '与已选课程示例课程 陈老师冲突',
            '选课',
          ];
      return (
        '<tr id="item' + i + '-' + j + '">' + fields.map((s) => '<td>' + s + '</td>').join('') + '</tr>'
      );
    }).join('');
    doc.getElementById('dataView_info').textContent =
      '当前显示 ' + a + ' 到 ' + b + ' 条，共 ' + n + ' 条记录';
    bar.replaceChildren();
    const make = (label, id, to) => {
      const el = doc.createElement('a');
      el.id = id;
      el.textContent = label;
      el.className =
        i === to ? (id ? 'paginate_button_disabled' : 'paginate_active') : 'waiting paginate_button';
      el.onclick = () => {
        moves.push(to);
        if (!hang) win.top.setTimeout(() => draw(to), slow);
      };
      bar.append(el);
    };
    make('首页', 'dataView_first', 1);
    make('上一页', 'dataView_previous', Math.max(1, i - 1));
    for (let j = Math.max(1, i - 2); j <= Math.min(end, i + 2); j++) make(String(j), '', j);
    make('下一页', 'dataView_next', Math.min(i + 1, end));
    make('末页', 'dataView_last', end);
  }
  body.onclick = () => {
    committed++;
  };
  draw(at);
  return { moves, draw, committed: () => committed };
}
function runPaged(config = {}, q = '示例课程，陈老师') {
  const z = page('');
  const mockTable = tableFixture(z.w, config);
  z.$('q').value = q;
  z.$('find').click();
  return { ...z, ...mockTable };
}
{
  const z = runPaged({ targets: { 7: ['单周', '双周'] } });
  z.clock.tick(9000);
  assert.equal(z.w.scrolled, 'item7-0');
  assert.deepEqual(z.moves, [2, 3, 4, 5, 6, 7]);
  assert.equal(z.committed(), 0);
  assert.match(z.$('msg').textContent, /第 7/);
  z.$('next').click();
  assert.equal(z.w.scrolled, 'item7-1');
  z.$('at').value = '2026-12-25T12:30:10';
  z.$('go').click();
  z.clock.tick(3000);
  assert.deepEqual(z.w.refreshes, ['top']);
  const saved = z.w.sessionStorage.getItem(key);
  z.close();
  const v = page('', saved, 13000);
  const t = tableFixture(v.w, { targets: { 3: ['单周'], 7: ['双周', '单周'] } });
  v.clock.tick(18000);
  assert.equal(v.w.scrolled, 'item7-0');
  assert.deepEqual(t.moves, [3, 5, 7]);
  assert.equal(v.w.refreshes.length, 0);
  v.close();
  const y = page('', saved, 13000);
  const t2 = tableFixture(y.w, { targets: { 7: ['单周'], 4: ['双周'] } });
  y.clock.tick(40000);
  assert.equal(y.w.scrolled, 'item4-0');
  assert.equal(t2.committed(), 0);
  y.close();
  console.log(
    'PASS multi-page search, conflict text ignored, one-shot restore, changed ordering and moved class'
  );
}
{
  const z = runPaged({ at: 14, targets: { 2: ['双周'], 8: ['单周'] } });
  z.clock.tick(6000);
  assert.deepEqual(z.moves, [15, 1, 2]);
  assert.equal(z.w.scrolled, 'item2-0');
  z.$('more').click();
  z.clock.tick(9000);
  assert.equal(z.w.scrolled, 'item8-0');
  z.close();
  const y = runPaged({ at: 7 });
  y.clock.tick(45000);
  assert.equal(y.moves.length, 14);
  assert.equal(new Set(y.moves).size, 14);
  assert.match(y.$('msg').textContent, /查完/);
  y.close();
  const v = runPaged({ hang: true });
  v.clock.tick(18000);
  assert.equal(v.moves.length, 1);
  assert.match(v.$('msg').textContent, /超时/);
  v.close();
  const a = runPaged({ slow: 2200 });
  a.clock.tick(2800);
  a.$('stop').click();
  const b = a.moves.length;
  a.clock.tick(50000);
  assert.equal(a.moves.length, b);
  a.close();
  const j = page('');
  const t = tableFixture(j.w);
  j.$('auto').checked = false;
  j.$('q').value = '示例课程';
  j.$('find').click();
  j.clock.tick(3000);
  assert.equal(t.moves.length, 0);
  j.close();
  console.log('PASS wrap, further matches, bounded no-match, timeout, stop, current page only');
}
{
  const z = page('<iframe name="mainFrame"></iframe>');
  const f = z.d.querySelector('iframe');
  function fill(options) {
    f.src = url + '?category=list';
    mock(f.contentWindow);
    f.contentDocument.write('<html><body></body></html>');
    f.contentDocument.close();
    const t = tableFixture(f.contentWindow, options);
    f.dispatchEvent(new z.w.Event('load'));
    return t;
  }
  fill({ at: 7, targets: { 7: ['双周'] } });
  z.$('q').value = '示例课程、陈老师 双周';
  z.$('find').click();
  assert.equal(f.contentWindow.scrolled, 'item7-0');
  f.dispatchEvent(new z.w.Event('load'));
  z.$('go').click();
  z.clock.tick(2000);
  assert.equal(z.w.refreshes[0], f);
  const t = fill({ targets: { 7: ['双周'] } });
  z.clock.tick(8000);
  assert.equal(f.contentWindow.scrolled, 'item7-0');
  assert.deepEqual(t.moves, [3, 5, 7]);
  assert.equal(t.committed(), 0);
  z.close();
  console.log('PASS timed frame reload 7 -> 1 -> 7, no course clicks');
}
const adapterSource = fs.readFileSync(fromRoot('table.js'), 'utf8');
function mockAdapter(win, fixture, server, localRows = []) {
  const table = win.document.getElementById('dataView');
  const jumps = [];
  const cfg = {
    nTable: table,
    oFeatures: { bServerSide: server },
    _iDisplayLength: 15,
    fnRecordsDisplay: () => 218,
    aiDisplay: localRows.map((_, i) => i),
    aoData: localRows.map((nTr) => ({ nTr })),
  };
  const jq = () => ({
    dataTable: () => ({
      fnPageChange(n) {
        jumps.push(n + 1);
        fixture.draw(n + 1);
      },
    }),
  });
  jq.fn = { dataTableSettings: [cfg], dataTable() {} };
  win.jQuery = jq;
  win.eval(adapterSource);
  return jumps;
}
{
  const z = page('');
  const t = tableFixture(z.w, { targets: { 7: ['双周'] } });
  const jumps = mockAdapter(z.w, t, true);
  z.$('index').click();
  z.clock.tick(5300);
  assert.equal(z.$('courses').querySelectorAll('.course').length, 218);
  assert.equal(jumps.length, 15);
  assert.equal(jumps.at(-1), 1);
  z.$('q').value = '示例课程，双周';
  z.$('q').dispatchEvent(new z.w.Event('input'));
  assert.equal(z.$('courses').querySelectorAll('.course').length, 1);
  z.$('courses').querySelector('.course').click();
  z.clock.tick(60);
  assert.equal(jumps.length, 16);
  assert.equal(jumps.at(-1), 7);
  assert.equal(z.w.scrolled, 'item7-0');
  assert.equal(t.committed(), 0);
  console.log(
    'PASS server-side catalog: 218 classes, 15 serialized jumps including return; one targeted jump'
  );
  z.close();
}
{
  const z = page('');
  const t = tableFixture(z.w, { targets: { 7: ['双周'] } });
  const all = [];
  for (let pg = 1; pg <= 15; pg++) {
    t.draw(pg);
    all.push(...z.d.querySelectorAll('tbody tr'));
  }
  t.draw(1);
  const jumps = mockAdapter(z.w, t, false, all);
  z.clock.tick(700);
  assert.equal(z.$('courses').querySelectorAll('.course').length, 218);
  assert.deepEqual(jumps, []);
  z.$('q').value = '示例课程';
  z.$('find').click();
  z.clock.tick(50);
  assert.deepEqual(jumps, [7]);
  assert.equal(z.w.scrolled, 'item7-0');
  assert.equal(t.committed(), 0);
  console.log('PASS client-side catalog: 218 classes, no navigation on load and one on click');
  z.close();
}
{
  const z = page('');
  const t = tableFixture(z.w, { targets: { 7: ['双周'] } });
  z.$('index').click();
  z.clock.tick(6500);
  assert.equal(z.$('courses').querySelectorAll('.course').length, 218);
  assert.equal(t.moves.at(-1), 1);
  z.$('courses').querySelector('[data-page="7"]').click();
  z.clock.tick(1100);
  assert.equal(z.w.scrolled, 'item7-0');
  assert.equal(t.committed(), 0);
  console.log('PASS no-adapter catalog and page button fallback');
  z.close();
}
const routeKey = 'gdufe-finder-return-13';
const roundUrl = base + 'xklc_list?demo=1';
function portal13(url, html, { record, from, offset = 0, init } = {}) {
  const dom = new JSDOM('<!DOCTYPE html><body>' + html + '</body>', {
    url,
    referrer: from,
    runScripts: 'outside-only',
  });
  const w = dom.window,
    d = w.document;
  mock(w);
  w.refreshes = [];
  const clock = withGlobal(w).install({
    now: now + offset,
    toFake: ['Date', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'],
  });
  if (record) w.sessionStorage.setItem(routeKey, record);
  if (init) init(w);
  w.eval(src);
  const r = d.getElementById(key).shadowRoot;
  return {
    w,
    d,
    clock,
    $: (x) => r.getElementById(x),
    take: () => w.sessionStorage.getItem(routeKey),
    close: () => {
      clock.uninstall();
      w.close();
    },
  };
}
const bodyHome =
  '<a target="mainFrame" href="' + base + 'comeInBxxk">基础课</a><iframe name="mainFrame"></iframe>';
function setMain(win, at) {
  const f = win.document.querySelector('iframe');
  f.src = base + 'comeInBxxk';
  mock(f.contentWindow);
  f.contentDocument.write('<html><body></body></html>');
  f.contentDocument.close();
  const fix = tableFixture(f.contentWindow, { at, targets: { 7: ['双周'] } });
  const jumps = mockAdapter(f.contentWindow, fix, true);
  return { fix, f, jumps };
}
{
  const old =
    '<tr><td>学期</td><td>上午</td><td>2026-12-25 08:30</td><td>2026-12-25 12:00</td><td><a href="' +
    base +
    'xsxk_index?expired">进入选课</a></td></tr>';
  const fresh =
    '<tr><td>学期</td><td>下午</td><td>2026-12-25 12:30</td><td>2026-12-26 08:00</td><td><a href="' +
    base +
    'xsxk_index?current">进入选课</a></td></tr>';
  const schedule = (s) => '<table id="tbKxkc">' + s + '</table>';
  const z = portal13(vpnURL, bodyHome, { from: roundUrl, init: (w) => setMain(w, 7) });
  z.$('q').value = '示例课程 陈老师 双周';
  z.$('find').click();
  z.$('half').click();
  assert.equal(z.$('method').value, 'enter');
  z.$('go').click();
  z.clock.tick(1999);
  assert.equal(z.w.refreshes.length, 0);
  z.clock.tick(1);
  assert.deepEqual(z.w.refreshes, [roundUrl]);
  const record = z.take();
  assert.equal(JSON.parse(record).hint.page, 7);
  z.close();
  for (const invalid of [
    old,
    fresh + fresh,
    fresh.replace(base, 'https://example.org/'),
    fresh.replace('进入选课', '选课'),
  ]) {
    const v = portal13(roundUrl, schedule(invalid), { record, offset: 2100 });
    assert.deepEqual(v.w.refreshes, []);
    assert.equal(v.take(), null);
    v.close();
  }
  const v = portal13(roundUrl, schedule(old + fresh), { record, offset: 2200 });
  assert.deepEqual(v.w.refreshes, [base + 'xsxk_index?current']);
  const back = v.take();
  v.close();
  let used = 0,
    fixture;
  const p = portal13(base + 'xsxk_index?current', bodyHome, {
    record: back,
    offset: 2600,
    init: (w) => {
      w.document.querySelector('a').onclick = (e) => {
        e.preventDefault();
        used++;
        w.setTimeout(() => {
          fixture = setMain(w, 1);
        }, 60);
      };
    },
  });
  p.clock.tick(600);
  assert.equal(used, 1);
  assert.deepEqual(fixture.jumps, [7]);
  assert.equal(fixture.f.contentWindow.scrolled, 'item7-0');
  assert.equal(fixture.fix.committed(), 0);
  assert.equal(p.take(), null);
  p.close();
  console.log(
    'PASS 12:29:58 to 12:30, closed/ambiguous/untrusted links rejected, fresh round -> category -> page 7, no selection'
  );
}
