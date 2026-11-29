// Logic kiểm tra lô cà phê Sơn La → Nhật Bản (minh họa). Không gọi máy chủ, không đo dư lượng.
(function () {
    const D = window.PC_JP;
    const SKU = 'SL-AR-GREEN-JP';
    const RULE_VERSION = 'JP-SPS-2026.11 · dữ liệu WTO ePing đến 28/08/2026';
    const THRESHOLD_PPM = 0.01;          // mức tham chiếu minh họa, CHƯA xác nhận hiệu lực
    const UNITS = { 'mg/kg': 1, 'µg/kg': 0.001 };
    const JPY_PER_DAY = 7200;            // bậc ngày 9–12, container khô 40ft (kịch bản minh họa)
    const MAX_DAYS = 4;
    const CHAIN = [
        ['HTX / cơ sở sơ chế', 'Nguồn gốc vùng trồng, nhật ký lô, COA từ phòng lab'],
        ['DN xuất nhập khẩu (bạn)', 'Đối chiếu lô, lưu báo cáo, giao việc cho từng bên'],
        ['Importer Nhật', 'Xác nhận thủ tục thị trường đích và đăng ký nhập khẩu'],
        ['Nhà máy / người mua', 'Yêu cầu quy cách và chứng từ theo hợp đồng'],
    ];
    const OWNERS = ['HTX', 'DN XNK', 'QA', 'Importer'];
    const CHECKLIST = [
        { text: 'Xác minh đúng SKU, mã lô và phương pháp lấy mẫu', owner: 'QA' },
        { text: 'Kiểm tra MRL hiện hành của Nhật (CAA) và yêu cầu người mua', owner: 'QA' },
        { text: 'Bổ sung COA hoặc hỏi phòng lab nếu còn thiếu hoặc khác biệt', owner: 'HTX' },
        { text: 'Chuyển QA và importer quyết định bước tiếp theo', owner: 'Importer' },
    ];

    const norm = s => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
    const fmtPpm = v => v.toLocaleString('vi-VN', { maximumFractionDigits: 6 });

    // Chứng cứ ngoài COA: người dùng xác nhận đã có hay chưa
    const EXTRA = [
        { key: 'hasLabel', name: 'Nhãn sản phẩm' },
        { key: 'hasLog', name: 'Nhật ký lô và nguồn gốc' },
        { key: 'hasShip', name: 'Chứng từ vận chuyển' },
    ];

    function evidence(x) {
        const lot = (x.lot || '').trim(), coaLot = (x.coaLot || '').trim();
        const coa = !x.hasCoa ? 'Thiếu' : coaLot !== lot ? 'Sai lô' : 'Đủ (chưa xác minh tính thật)';
        return [{ name: 'COA khớp lô', state: coa }].concat(EXTRA.map(e => ({ name: e.name, state: x[e.key] ? 'Đủ (chưa xác minh tính thật)' : 'Thiếu' })));
    }

    function evaluate(x) {
        if (x.sku !== SKU) return { kind: '', text: 'NGOÀI PHẠM VI', detail: 'Bản demo chỉ hỗ trợ một SKU cà phê nhân Arabica mẫu.', evidence: [] };
        const ev = evidence(x);
        const lot = (x.lot || '').trim(), coaLot = (x.coaLot || '').trim();
        if (!x.hasCoa || !lot || coaLot !== lot || !Number.isFinite(x.value) || x.value < 0) {
            return { kind: '', text: 'CHƯA ĐỦ CĂN CỨ', detail: 'Thiếu COA, mã lô trên COA không khớp mã lô thực tế, hoặc giá trị đo không hợp lệ. Không so sánh với ngưỡng.', evidence: ev };
        }
        const ppm = x.value * (UNITS[x.unit] || 1);
        if (ppm > THRESHOLD_PPM + 1e-12) {
            return { kind: 'high', text: 'CỜ RÀ SOÁT – CHUYỂN QA', detail: `${fmtPpm(ppm)} ppm cao hơn mức tham chiếu minh họa ${fmtPpm(THRESHOLD_PPM)} ppm. Cần xác minh MRL hiện hành, mẫu, phòng lab và hợp đồng trước khi xử lý.`, evidence: ev };
        }
        const missing = ev.filter(e => e.state === 'Thiếu').map(e => e.name);
        if (missing.length) {
            return { kind: '', text: 'CHƯA ĐỦ CĂN CỨ', detail: `COA đạt mức tham chiếu, nhưng còn thiếu: ${missing.join(', ')}. Bổ sung rồi rà soát lại.`, evidence: ev };
        }
        return { kind: 'info', text: 'CHUYỂN QA XEM XÉT', detail: `${fmtPpm(ppm)} ppm không vượt mức minh họa và đủ chứng cứ đã khai báo. Vẫn chưa đủ để kết luận tuân thủ; cần nguồn hiện hành và xác minh tài liệu.`, evidence: ev };
    }

    // Tìm thông báo theo chuỗi (không dấu), tùy chọn lọc năm và chỉ ứng viên HS 0901
    function matchNotices(query, opts) {
        opts = opts || {};
        const terms = norm(query).split(/\s+/).filter(Boolean);
        return D.notices.filter(n => {
            if (opts.year && String(n.year) !== String(opts.year)) return false;
            if (opts.candidateOnly && n.candidate !== 'HS0901_candidate' && n.candidate !== 'Review_coffee_keyword') return false;
            if (!terms.length) return true;
            const hay = norm([n.title, n.summary, n.products, n.hs, n.type].join(' '));
            return terms.every(t => hay.includes(t));
        }).sort((a, b) => b.date.localeCompare(a.date));
    }

    function cost(days) {
        const n = Number(days);
        if (!Number.isInteger(n) || n < 0 || n > MAX_DAYS) return { ok: false, text: 'Nhập số ngày từ 0 đến 4' };
        return { ok: true, value: n * JPY_PER_DAY, text: (n * JPY_PER_DAY).toLocaleString('vi-VN') + ' JPY' };
    }

    window.PCJ = { SKU, RULE_VERSION, THRESHOLD_PPM, UNITS, JPY_PER_DAY, MAX_DAYS, CHAIN, OWNERS, CHECKLIST, EXTRA, evaluate, matchNotices, cost, norm, fmtPpm };
})();
