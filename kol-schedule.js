// kol-schedule.js v1.0(2027-01-01)· STEP3 按一下排好發文 + 月曆同步
// 後台是 social-proxy(獨立的 Worker)。後台還沒上線時,這支什麼都不顯示,頁面跟原本一樣。
(function () {
  'use strict';
  const API = window.KOL_SOCIAL_URL || 'https://social-proxy.calm-sunset-6b66.workers.dev';
  const NAMES = { ig: 'IG', threads: '脆', fb: '臉書粉專' };
  const STATUS = { pending: '等時間到', working: '發送中', publishing: '發送中', done: '已發出', failed: '沒發成功', unknown: '請到平台確認' };
  let items = [];

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = n => String(n).padStart(2, '0');
  const dayKey = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const localInput = d => `${dayKey(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const hhmm = d => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const brandId = () => (window.S && window.S.currentBrandId) || '';
  const kolId = () => (typeof systemSelectedPersonaId !== 'undefined' ? systemSelectedPersonaId : '');
  const say = (m, t) => { if (typeof toast === 'function') toast(m, t); };

  async function call(action, extra) {
    let token = '';
    try { token = sessionStorage.getItem('bs_auth_token') || localStorage.getItem('bs_auth_token') || ''; } catch (_) {}
    const r = await fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.assign({ action, token, password: (typeof PASSWORD !== 'undefined' ? PASSWORD : ''), brandId: brandId() }, extra || {})),
    });
    return r.json();
  }

  function defaultTime() {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    d.setHours(20, 0, 0, 0);
    return d;
  }

  // 成品區裡的影片(有加字幕的話,字幕版在最後面)
  function videos() {
    const list = Array.from(document.querySelectorAll('#system-episode-task video'))
      .map(v => v.getAttribute('src')).filter(u => /^https:\/\//.test(u || ''));
    return Array.from(new Set(list));
  }

  // ─── 貼文下面那張卡 ─────────────────────────────────────
  async function mountCard() {
    const host = document.getElementById('system-social-posts');
    if (!host || !brandId()) return;
    const forBrand = brandId(), forKol = kolId();
    let cfg;
    try { cfg = await call('config'); } catch (_) { return; }   // 後台還沒上線 → 不顯示
    if (!cfg || forBrand !== brandId()) return;
    const old = document.getElementById('kol-schedule-card');
    if (old) old.remove();
    const card = document.createElement('div');
    card.id = 'kol-schedule-card';
    card.className = 'social-posts-card';
    card.style.marginTop = '10px';
    if (!cfg.ok) {
      card.innerHTML = `<div class="social-meta">排程發文:${esc(cfg.error)}</div>`;
      host.appendChild(card);
      return;
    }
    const acc = cfg.accounts;
    const row = k => `<label style="display:flex;gap:6px;align-items:center;font-size:12.5px;${acc[k].ok ? '' : 'opacity:.55'}">
        <input type="checkbox" data-pf="${k}" ${acc[k].ok ? 'checked' : 'disabled'}>
        ${NAMES[k]} <span class="social-meta">${esc(acc[k].ok ? acc[k].name : acc[k].why)}</span>
        ${k === 'threads' && !acc[k].ok && cfg.canConnectThreads ? '<button type="button" class="btn btn-ghost btn-sm" data-connect>去授權</button>' : ''}
      </label>`;
    card.innerHTML = `
      <div class="social-posts-header"><strong>排程發文</strong></div>
      ${['ig', 'threads', 'fb'].map(row).join('')}
      <label style="display:flex;gap:8px;align-items:center;font-size:12.5px">發文時間
        <input type="datetime-local" data-when value="${localInput(defaultTime())}" min="${localInput(new Date())}">
      </label>
      <div data-video class="social-meta"></div>
      <button type="button" class="btn btn-success" data-go>按一下排好發文</button>`;
    host.appendChild(card);

    const pickBox = card.querySelector('[data-video]');
    const showVideos = () => {
      const v = videos();
      if (pickBox.dataset.list === v.join('|')) return;
      pickBox.dataset.list = v.join('|');
      pickBox.innerHTML = !v.length ? '影片生好後這裡會出現'
        : v.length === 1 ? '會發上面那支影片'
        : '要發哪一支 <select data-pick>' + v.map((u, i) => `<option value="${esc(u)}" ${i === v.length - 1 ? 'selected' : ''}>第 ${i + 1} 支${i === v.length - 1 ? '(最新)' : ''}</option>`).join('') + '</select>';
    };
    showVideos();
    const timer = setInterval(() => { if (!card.isConnected) clearInterval(timer); else showVideos(); }, 2000);

    const connect = card.querySelector('[data-connect]');
    if (connect) connect.onclick = async e => {
      e.preventDefault();
      const r = await call('threads_connect');
      if (r.ok) window.open(r.url, '_blank'); else say(r.error, 'error');
    };

    const go = card.querySelector('[data-go]');
    go.onclick = async () => {
      if (forBrand !== brandId() || forKol !== kolId()) return say('你換了品牌或 KOL,請重新產生貼文', 'error');
      showVideos();
      const v = videos();
      if (!v.length) return say('影片還沒生好', 'error');
      const pick = card.querySelector('[data-pick]');
      const posts = {};
      card.querySelectorAll('[data-pf]:checked').forEach(c => {
        const ta = document.getElementById('social-' + c.dataset.pf + '-text');
        if (ta) posts[c.dataset.pf] = ta.value;
      });
      if (!Object.keys(posts).length) return say('至少勾一個平台', 'error');
      const when = new Date(card.querySelector('[data-when]').value);
      if (isNaN(when)) return say('請選時間', 'error');
      go.disabled = true;
      go.textContent = '排程中…';
      try {
        const kol = window.S.personas.find(x => x.persona_id === forKol);
        const r = await call('schedule', {
          brandId: forBrand, kolId: forKol, kolName: kol ? kol.persona_name : '',
          videoUrl: pick ? pick.value : v[v.length - 1], when: when.toISOString(), posts,
        });
        if (!r.ok) throw new Error(r.error);
        go.textContent = `已排好 ${when.getMonth() + 1}/${when.getDate()} ${hhmm(when)}`;
        say('排好了,月曆上看得到', 'success');
        if (typeof renderSystemCalendar === 'function') renderSystemCalendar();
      } catch (e) {
        go.disabled = false;
        go.textContent = '按一下排好發文';
        say(e.message || '排程失敗', 'error');
      }
    };
  }

  // ─── 月曆 ───────────────────────────────────────────────
  async function decorate() {
    const grid = document.getElementById('system-calendar-grid');
    if (!grid || !brandId()) return;
    const cells = grid.querySelectorAll('.cal-cell[data-date]');
    if (!cells.length) return;
    const from = new Date(cells[0].dataset.date + 'T00:00:00');
    const to = new Date(cells[cells.length - 1].dataset.date + 'T23:59:59');
    let r;
    try { r = await call('list', { kolId: kolId(), from: from.toISOString(), to: to.toISOString() }); } catch (_) { return; }
    if (!r || !r.ok || !grid.isConnected) return;
    items = r.items;
    grid.querySelectorAll('.ev-sch').forEach(e => e.remove());
    const byDay = {};
    items.forEach(it => { (byDay[dayKey(new Date(it.run_at))] = byDay[dayKey(new Date(it.run_at))] || []).push(it); });
    cells.forEach(cell => {
      const list = byDay[cell.dataset.date];
      delete cell.dataset.sch;
      if (!list) return;
      cell.dataset.sch = '1';
      cell.style.opacity = '1';
      const bad = list.some(x => x.status === 'failed' || x.status === 'unknown');
      const pf = Array.from(new Set(list.map(x => NAMES[x.platform])));
      const el = document.createElement('span');
      el.className = 'ev ev-sch';
      el.style.cssText = 'white-space:normal;color:' + (bad ? '#ff6b6b' : 'var(--accent3)');
      el.textContent = `${hhmm(new Date(list[0].run_at))} ${pf.map(n => n === '臉書粉專' ? 'FB' : n).join(' ')}${bad ? ' !' : ''}`;
      el.title = list.map(x => `${hhmm(new Date(x.run_at))} ${NAMES[x.platform]} · ${STATUS[x.status] || x.status}`).join('\n');
      cell.appendChild(el);
    });
  }

  function openDay(date) {
    const list = items.filter(x => dayKey(new Date(x.run_at)) === date);
    const groups = {};
    list.forEach(x => { (groups[x.group_id] = groups[x.group_id] || []).push(x); });
    const box = document.createElement('div');
    box.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.65);display:flex;align-items:center;justify-content:center;padding:16px';
    box.innerHTML = `<div style="background:var(--surface,#181822);color:var(--text,#eee);border:1px solid var(--border,#333);border-radius:12px;padding:16px;width:100%;max-width:420px;max-height:85vh;overflow:auto">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><strong>${esc(date)} 排程</strong><button type="button" class="btn btn-ghost btn-sm" data-close>關閉</button></div>
      ${Object.keys(groups).map(g => {
        const rows = groups[g];
        const canEdit = rows.some(x => x.status === 'pending');
        const canDrop = rows.some(x => x.status === 'pending' || x.status === 'failed');
        return `<div data-group="${esc(g)}" style="border-top:1px solid var(--border,#333);padding:10px 0">
          <div style="font-size:12px">${esc(rows[0].kol_name)}</div>
          ${rows.map(x => `<div style="font-size:12.5px;margin:4px 0">${NAMES[x.platform]} · ${STATUS[x.status] || esc(x.status)}
            ${/^https:\/\//.test(x.result_url || '') ? `<a href="${esc(x.result_url)}" target="_blank" rel="noopener">看貼文</a>` : ''}
            ${x.error ? `<div style="color:#ff6b6b;font-size:11.5px">${esc(x.error)}</div>` : ''}</div>`).join('')}
          <div style="font-size:11.5px;opacity:.7;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(rows[0].caption)}</div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">
            ${canEdit ? `<input type="datetime-local" data-when value="${localInput(new Date(rows[0].run_at))}"><button type="button" class="btn btn-success btn-sm" data-move>改時間</button>` : ''}
            ${canDrop ? '<button type="button" class="btn btn-ghost btn-sm" data-drop>取消排程</button>' : ''}
          </div>
        </div>`;
      }).join('')}
    </div>`;
    document.body.appendChild(box);
    box.onclick = async e => {
      if (e.target === box || e.target.closest('[data-close]')) return box.remove();
      const btn = e.target.closest('[data-move],[data-drop]');
      if (!btn) return;
      const wrap = btn.closest('[data-group]');
      const move = btn.hasAttribute('data-move');
      if (!move && !confirm('確定取消這筆排程?')) return;
      const extra = { group: wrap.dataset.group };
      if (move) {
        const d = new Date(wrap.querySelector('[data-when]').value);
        if (isNaN(d)) return say('請選時間', 'error');
        extra.when = d.toISOString();
      }
      btn.disabled = true;
      try {
        const r = await call(move ? 'reschedule' : 'cancel', extra);
        if (!r.ok) throw new Error(r.error);
        box.remove();
        say(move ? '時間改好了' : '已取消', 'success');
        if (typeof renderSystemCalendar === 'function') renderSystemCalendar();
      } catch (err) { btn.disabled = false; say(err.message || '沒改成功', 'error'); }
    };
  }

  // 有排程的格子:點了先看排程(沒排程的格子照舊帶入單集企劃)
  document.addEventListener('click', e => {
    const cell = e.target.closest && e.target.closest('#system-calendar-grid .cal-cell[data-sch]');
    if (!cell) return;
    e.stopPropagation();
    openDay(cell.dataset.date);
  }, true);

  // 貼文卡畫好之後接上排程卡
  const render = window.renderSocialPosts;
  if (typeof render === 'function') {
    window.renderSocialPosts = function (posts) { render.apply(this, arguments); mountCard(); };
  }

  window.KolSchedule = { decorate, mountCard, version: 'v1.0' };
  decorate();
})();
