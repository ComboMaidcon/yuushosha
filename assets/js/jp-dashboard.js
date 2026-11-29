// Giao diện dashboard cho khách hàng (doanh nghiệp SME) - cà phê Sơn La → Nhật Bản.
document.addEventListener('DOMContentLoaded', () => {
    const $ = id => document.getElementById(id);
    const J = window.PCJ, D = window.PC_JP;
    const SESSION_KEY = 'precheck_current_user', RKEY = 'precheck_jp_reports';
    const FEE_SINGLE = 199000;
    const h = (tag, attrs, ...kids) => {
        const e = document.createElement(tag);
        for (const k in attrs || {}) {
            if (k === 'class') e.className = attrs[k];
            else if (k.startsWith('on')) e[k] = attrs[k];
            else e.setAttribute(k, attrs[k]);
        }
        for (const c of kids.flat()) if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(c));
        return e;
    };
    const fmtVnd = n => Math.round(n).toLocaleString('vi-VN') + 'đ';
    const fmtDate = s => { const d = new Date(s); return isNaN(d) ? s : d.toLocaleDateString('vi-VN'); };

    // ---- Tài khoản ----
    let user = null;
    try { user = JSON.parse(localStorage.getItem(SESSION_KEY)); } catch (e) { user = null; }
    if (user && user.market === 'us') { window.location.replace('us-dashboard.html' + location.hash); return; }
    if (user && $('userAuthArea')) {
        $('userAuthArea').replaceChildren(
            h('div', { class: 'user-pill', title: user.companyName }, h('span', {}, user.companyName || 'Tài khoản')),
            h('button', { class: 'btn-logout', type: 'button', onclick: () => { localStorage.removeItem(SESSION_KEY); window.location.reload(); } }, 'Đăng xuất'));
    }

    // ---- Hộp thoại ----
    const modal = $('dashModal');
    function openModal(title, body) {
        $('dashModalTitle').textContent = title;
        const b = $('dashModalBody'); b.replaceChildren();
        b.append(typeof body === 'string' ? h('p', {}, body) : body);
        if (!modal.open) modal.showModal();
    }
    $('closeDashModal').addEventListener('click', () => modal.close());

    // ---- Điều hướng ----
    const TABS = { overview: 'Tổng quan', check: 'Kiểm tra lô', reports: 'Báo cáo của tôi', notices: 'Thông báo SPS Nhật Bản', cost: 'Ước tính chi phí', services: 'Gói dịch vụ', guide: 'Hướng dẫn' };
    const navItems = [...document.querySelectorAll('.nav-item')];
    function showTab(name) {
        if (!TABS[name]) name = 'overview';
        document.querySelectorAll('.tab-pane').forEach(p => p.classList.toggle('active', p.id === 'tab-' + name));
        navItems.forEach(a => { const on = a.dataset.tab === name; a.classList.toggle('active', on); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
        $('dashTitleGroup').querySelector('h1').textContent = TABS[name];
        if (name === 'reports') renderReports();
    }
    window.addEventListener('hashchange', () => showTab(location.hash.slice(1)));
    showTab(location.hash.slice(1));
    const menu = $('dashMenu'), nav = $('dashNav');
    menu.hidden = false;
    menu.addEventListener('click', () => { const open = !nav.classList.contains('is-open'); nav.classList.toggle('is-open', open); menu.setAttribute('aria-expanded', String(open)); });

    // ---- Tổng quan & chuỗi trách nhiệm ----
    $('ruleVersion').textContent = 'Phiên bản quy tắc: ' + J.RULE_VERSION;
    $('chain').replaceChildren(...J.CHAIN.map(([who, what]) => h('li', {}, h('strong', {}, who), h('span', {}, what))));
    function renderStats() {
        const mine = myReports().length;
        $('jpStats').replaceChildren(
            h('div', { class: 'jp-card jp-stat' }, h('span', {}, 'Thông báo SPS trong dữ liệu'), h('strong', {}, String(D.meta.rows))),
            h('div', { class: 'jp-card jp-stat' }, h('span', {}, 'Thông báo năm 2026'), h('strong', {}, String(D.meta.rows2026))),
            h('div', { class: 'jp-card jp-stat' }, h('span', {}, 'Báo cáo đã lưu'), h('strong', {}, user ? String(mine) : '—')));
    }

    // ---- Lưu trữ báo cáo ----
    function readReports() { try { const r = JSON.parse(localStorage.getItem(RKEY)) ?? []; return Array.isArray(r) ? r : []; } catch (e) { return []; } }
    function writeReports(all) { try { localStorage.setItem(RKEY, JSON.stringify(all)); return true; } catch (e) { return false; } }
    function myReports() { return user ? readReports().filter(r => r.owner === user.email) : []; }

    // ---- Kiểm tra lô ----
    let last = null;
    let tasks = J.CHECKLIST.map(t => ({ text: t.text, owner: t.owner, due: '', done: false }));
    function readForm() {
        return {
            sku: $('cSku').value.trim(), lot: $('cLot').value, hasCoa: $('cHasCoa').checked,
            coaLot: $('cCoaLot').value, value: $('cValue').value.trim() === '' ? NaN : Number($('cValue').value),
            unit: $('cUnit').value, hasLabel: $('cHasLabel').checked, hasLog: $('cHasLog').checked, hasShip: $('cHasShip').checked,
            ingredient: $('cIngredient').value.trim()
        };
    }
    function renderTasks(list, onChange) {
        return list.map((t, i) => {
            const row = h('div', { class: 'jp-task' + (t.done ? ' done' : '') },
                h('input', { type: 'checkbox', 'aria-label': 'Đã xong: ' + t.text, ...(t.done ? { checked: 'checked' } : {}), onchange: e => { t.done = e.target.checked; onChange && onChange(); } }),
                h('span', {}, t.text),
                h('select', { 'aria-label': 'Người phụ trách', onchange: e => { t.owner = e.target.value; onChange && onChange(); } },
                    ...J.OWNERS.map(o => h('option', { value: o, ...(o === t.owner ? { selected: 'selected' } : {}) }, o))),
                h('input', { type: 'date', 'aria-label': 'Hạn xử lý', value: t.due || '', onchange: e => { t.due = e.target.value; onChange && onChange(); } }));
            return row;
        });
    }
    function renderNoticesFor(ingredient) {
        const box = $('resNotices');
        if (!ingredient) { box.replaceChildren(h('p', { class: 'jp-muted' }, 'Nhập hoạt chất để tìm thông báo.')); return 0; }
        const list = J.matchNotices(ingredient).slice(0, 5);
        if (!list.length) {
            box.replaceChildren(h('p', { class: 'jp-muted' }, 'Không có thông báo SPS nào trong dữ liệu chứa "' + ingredient + '". Điều này không có nghĩa hoạt chất đó được phép: cần kiểm tra MRL hiện hành của CAA.'));
            return 0;
        }
        box.replaceChildren(...list.map(n => h('div', { class: 'jp-notice' },
            h('strong', {}, fmtDate(n.date) + ' · ' + n.type), h('br'),
            n.title.length > 160 ? n.title.slice(0, 160) + '…' : n.title, h('br'),
            n.attachment ? h('a', { href: n.attachment, target: '_blank', rel: 'noopener' }, 'Mở tài liệu gốc') : h('span', { class: 'jp-muted' }, 'Không có link tài liệu'))));
        if (list.length >= 5) box.append(h('p', { class: 'jp-muted' }, 'Hiển thị 5 bản ghi gần nhất. Xem đầy đủ ở mục Thông báo SPS.'));
        return list.length;
    }
    function runCheck() {
        const input = readForm();
        const r = J.evaluate(input);
        last = { input, result: r, at: new Date().toISOString(), notices: renderNoticesFor(input.ingredient) };
        $('resStatus').textContent = r.text;
        $('resStatus').className = 'jp-status ' + (r.kind === 'high' ? 'high' : r.kind === 'info' ? 'info' : '');
        $('resDetail').textContent = r.detail;
        $('resEvidence').replaceChildren(...r.evidence.map(e => h('li', {}, h('span', {}, e.name),
            h('span', { class: e.state.startsWith('Đủ') ? 'st-ok' : 'st-miss' }, e.state))));
        $('resChecklist').replaceChildren(...renderTasks(tasks, () => {}));
        $('saveNote').textContent = user ? '' : 'Đăng nhập để lưu báo cáo vào tài khoản của bạn.';
    }
    $('runCheck').addEventListener('click', runCheck);
    ['cLot', 'cCoaLot', 'cValue', 'cUnit', 'cHasCoa', 'cHasLabel', 'cHasLog', 'cHasShip', 'cIngredient'].forEach(id => $(id).addEventListener('change', () => { if (last) runCheck(); }));

    function showPayment(onPaid) {
        const area = h('div', { style: 'min-height:200px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;text-align:center' });
        const start = h('button', { type: 'button', class: 'jp-btn', id: 'payStart' }, 'Thanh toán');
        openModal('Thanh toán báo cáo lẻ', h('div', {},
            h('p', {}, h('strong', {}, 'Số tiền: '), fmtVnd(FEE_SINGLE)),
            h('div', { style: 'display:flex;gap:16px;margin-bottom:12px' },
                h('label', { style: 'display:flex;gap:6px;align-items:center' }, h('input', { type: 'radio', name: 'payMethod', value: 'transfer', checked: 'checked' }), 'Chuyển khoản QR'),
                h('label', { style: 'display:flex;gap:6px;align-items:center' }, h('input', { type: 'radio', name: 'payMethod', value: 'card' }), 'Thẻ ngân hàng')),
            area, h('div', { style: 'margin-top:12px' }, start),
            h('p', { class: 'jp-muted' }, 'Bản trình diễn: không có giao dịch thật và không thu tiền.')));
        const isCard = () => (document.querySelector('input[name="payMethod"]:checked') || {}).value === 'card';
        const draw = () => {
            area.replaceChildren();
            if (isCard()) { area.append(h('p', { class: 'jp-muted' }, 'Thẻ sẽ được xác nhận qua cổng thanh toán (mô phỏng).')); return; }
            area.append(h('img', { src: 'assets/img/qr-demo.svg', alt: 'Mã QR chuyển khoản (mô phỏng)', width: 180, height: 180, style: 'border-radius:8px;background:#fff;padding:8px' }),
                h('p', { class: 'jp-muted' }, 'Quét mã bằng ứng dụng ngân hàng để chuyển khoản.'));
        };
        document.querySelectorAll('input[name="payMethod"]').forEach(x => x.addEventListener('change', () => { if (!start.disabled) draw(); }));
        draw();
        start.addEventListener('click', () => {
            start.disabled = true; start.textContent = 'Đang xử lý...';
            document.querySelectorAll('input[name="payMethod"]').forEach(x => x.disabled = true);
            area.replaceChildren(h('p', { class: 'jp-muted' }, isCard() ? 'Đang xác nhận thẻ...' : 'Đang chờ xác nhận chuyển khoản...'));
            setTimeout(() => {
                if (!modal.open) return;
                area.replaceChildren(h('p', { style: 'font-weight:600;color:#0b5b40' }, 'Đã nhận thanh toán (mô phỏng)'));
                setTimeout(() => { if (!modal.open) return; modal.close(); onPaid(); }, 900);
            }, isCard() ? 1800 : 3200);
        });
    }

    $('saveReport').addEventListener('click', () => {
        if (!last) { $('saveNote').textContent = 'Hãy rà soát lô trước khi lưu.'; return; }
        if (!user) { openModal('Đăng nhập để lưu', h('div', {}, h('p', {}, 'Báo cáo chỉ lưu được khi đã đăng nhập tài khoản demo.'), h('a', { class: 'dash-primary', href: 'login.html?next=check' }, 'Đăng nhập'))); return; }
        showPayment(() => {
            const r = {
                id: 'PC-JP-' + Date.now().toString(36).toUpperCase().slice(-7), owner: user.email, createdAt: last.at,
                rule: J.RULE_VERSION, sku: last.input.sku, lot: last.input.lot, coaLot: last.input.coaLot, value: last.input.value, unit: last.input.unit,
                ingredient: last.input.ingredient, status: last.result.text, detail: last.result.detail,
                evidence: last.result.evidence, noticeCount: last.notices, tasks: tasks.map(t => ({ ...t })), fee: FEE_SINGLE
            };
            if (!writeReports(readReports().concat([r]))) { openModal('Không lưu được', 'Trình duyệt không lưu được báo cáo. Kiểm tra quyền lưu trữ hoặc dung lượng.'); return; }
            $('saveNote').textContent = 'Đã lưu báo cáo ' + r.id + ' vào "Báo cáo của tôi".';
            tasks = J.CHECKLIST.map(t => ({ text: t.text, owner: t.owner, due: '', done: false }));
            renderStats();
        });
    });

    // ---- Báo cáo của tôi ----
    function renderReports() {
        const list = myReports().slice().reverse();
        $('reportsNote').textContent = user ? (list.length ? 'Có ' + list.length + ' báo cáo đã lưu trên trình duyệt này.' : 'Chưa có báo cáo nào. Hãy rà soát lô và lưu kết quả.') : 'Đăng nhập để xem báo cáo đã lưu.';
        $('reportsList').replaceChildren(...list.map(r => h('button', { type: 'button', class: 'jp-row', onclick: () => showReport(r.id) },
            h('strong', {}, r.id + ' · ' + r.lot + ' · ' + (r.ingredient || '')), h('span', {}, r.status + ' · ' + fmtDate(r.createdAt)))));
        $('reportDetail').hidden = true;
    }
    function showReport(id) {
        const r = readReports().find(x => x.id === id && user && x.owner === user.email);
        if (!r) return;
        const box = $('reportDetail'); box.hidden = false;
        const saveTasks = () => { const all = readReports(); const i = all.findIndex(x => x.id === id); if (i >= 0) { all[i].tasks = r.tasks; writeReports(all); updateProgress(); } };
        const progress = h('p', { class: 'jp-muted', id: 'taskProgress' });
        function updateProgress() { const d = r.tasks.filter(t => t.done).length; progress.textContent = 'Đã xong ' + d + '/' + r.tasks.length + ' việc'; }
        box.replaceChildren(
            h('h2', {}, 'Báo cáo ' + r.id),
            h('p', {}, h('strong', {}, 'Lô: '), r.lot + ' · Mã lô trên COA: ' + r.coaLot + ' · Hoạt chất: ' + (r.ingredient || '—')),
            h('p', { class: 'jp-muted' }, 'Quy tắc: ' + (r.rule || '—')),
            h('div', { class: 'jp-status ' + (r.status.includes('CỜ') ? 'high' : '') }, r.status),
            h('p', { class: 'jp-muted' }, r.detail),
            h('h3', {}, 'Chứng cứ'), h('ul', { class: 'jp-evidence' }, ...(r.evidence || []).map(e => h('li', {}, h('span', {}, e.name), h('span', { class: e.state.startsWith('Đủ') ? 'st-ok' : 'st-miss' }, e.state)))),
            h('p', { class: 'jp-muted' }, 'Thông báo SPS liên quan: ' + (r.noticeCount || 0) + ' bản ghi.'),
            h('h3', {}, 'Việc cần làm'), progress,
            h('div', {}, ...renderTasks(r.tasks, saveTasks)),
            h('p', { class: 'jp-muted' }, 'Báo cáo chỉ là căn cứ tham khảo nội bộ. Không xác nhận lô đạt chuẩn.'),
            h('button', { type: 'button', class: 'jp-btn jp-ghost', onclick: () => { box.hidden = true; } }, 'Đóng'));
        updateProgress();
        box.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    // ---- Thông báo SPS ----
    const yearSel = $('nYear');
    for (let y = D.meta.years[1]; y >= D.meta.years[0]; y--) yearSel.append(h('option', { value: String(y) }, String(y)));
    let shown = 0;
    function renderNotices(reset) {
        const q = $('nQuery').value, year = yearSel.value;
        const all = J.matchNotices(q, { year: year || null, candidateOnly: true });
        if (reset) shown = 0;
        const step = 25, slice = all.slice(0, shown + step);
        shown = slice.length;
        $('nCount').textContent = all.length + ' bản ghi khớp · hiển thị ' + slice.length;
        $('nRows').replaceChildren(...slice.map(n => h('tr', {},
            h('td', {}, n.date),
            h('td', {}, n.type),
            h('td', {}, h('strong', {}, n.title.length > 140 ? n.title.slice(0, 140) + '…' : n.title), h('br'), h('span', { class: 'jp-muted' }, n.summary)),
            h('td', {}, n.attachment ? h('a', { href: n.attachment, target: '_blank', rel: 'noopener' }, 'Mở tài liệu') : h('span', { class: 'jp-muted' }, 'Không có')))));
        $('nMore').hidden = slice.length >= all.length;
    }
    $('nQuery').addEventListener('input', () => renderNotices(true));
    yearSel.addEventListener('change', () => renderNotices(true));
    $('nMore').addEventListener('click', () => renderNotices(false));

    // ---- Chi phí ----
    function costUpdate() { $('costOut').textContent = J.cost($('days').value).text; }
    $('days').addEventListener('input', costUpdate);

    renderStats();
    renderNotices(true);
    costUpdate();
});
