// Only the DataTables adapter runs in the page's JavaScript world.
// No extension permissions, enrolment operations or direct network calls.
(() => {
  'use strict';
  document.addEventListener('gdufe:table', (event) => {
    const table = event.target;
    if (table !== document.getElementById('dataView') || table?.tagName !== 'TABLE') return;
    const reply = (value) =>
      table.dispatchEvent(new CustomEvent('gdufe:result', { detail: JSON.stringify(value) }));
    try {
      const jq = window.jQuery;
      const settings = jq?.fn?.dataTableSettings || jq?.fn?.dataTable?.settings;
      const cfg = Array.from(settings || []).find((s) => s.nTable === table);
      if (!cfg || !jq?.fn?.dataTable) return;
      const { op, page } = JSON.parse(event.detail);
      const server = !!cfg.oFeatures?.bServerSide;
      const size = Number(cfg._iDisplayLength);
      if (!(size > 0)) return;
      if (op === 'jump') {
        const end = Math.ceil(Number(cfg.fnRecordsDisplay?.() ?? cfg.aiDisplay?.length) / size);
        if (!Number.isSafeInteger(page) || page < 1 || page > end || !Number.isFinite(end)) return;
        const grid = jq(table).dataTable();
        if (typeof grid.fnPageChange === 'function') grid.fnPageChange(page - 1, true);
        else if (grid.api)
          grid
            .api()
            .page(page - 1)
            .draw('page');
        else return;
        reply(true);
      } else if (op === 'read' && !server && cfg.aiDisplay?.length && cfg.aiDisplay.length <= 5000) {
        const rows = [];
        for (const idx of cfg.aiDisplay) {
          const node = cfg.aoData?.[idx]?.nTr;
          if (!node?.cells || node.cells.length < 10) return;
          rows.push(
            Array.from(node.cells)
              .slice(0, 9)
              .map((c) => c.textContent.trim())
          );
        }
        reply({ size, rows });
      }
    } catch {
      /* Unknown version: retain the visible pagination controls. */
    }
  });
})();
