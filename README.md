# PRECHECK · Cà phê Sơn La → Nhật Bản (bản trình diễn)

## Cấu trúc
- `index.html`: trang chủ (Nhật Bản).
- `dashboard.html`: khu vực khách hàng (doanh nghiệp SME): kiểm tra lô, báo cáo, thông báo SPS, chi phí.
- `login.html`: đăng nhập và đăng ký demo, có ô đồng ý điều khoản không tích sẵn.
- `terms.html`: điều khoản sử dụng.
- `assets/js/data-japan.js`: 198 bản ghi thông báo SPS từ WTO ePing (file Excel đã nhập). Trường `legal_status` luôn là chưa xác minh.
- `assets/js/jp-check.js`: quy tắc đối chiếu mã lô và COA, tìm thông báo, chi phí container.
- `assets/js/jp-dashboard.js`: giao diện dashboard.
- `api/consent.js`: ghi nhật ký đồng ý vào Supabase (nếu đã cấu hình).
- `api/news.js`, `api/news-sync.js`: tin tức (hiện chưa có nguồn RSS nào).
- `sql/`: `consent_table.sql`, `news_table.sql`.

## Đã bỏ trong bản này
- Dữ liệu và bộ máy chấm điểm FDA.
- Chatbot (tạm tắt).
- Phần vai trò Host, Admin/QA, CTV: chưa làm, sẽ bàn sau.

## Cấu hình
- `SUPABASE_URL`, `SUPABASE_SERVICE_KEY`, `CONSENT_SALT`: nhật ký đồng ý.
- `NEWS_FEEDS`, `SYNC_TOKEN`: đồng bộ tin tức, khi đã có nguồn RSS Nhật Bản.
- Chưa có khóa AI nào được dùng.

## Lưu ý
- Mức tham chiếu 0,01 ppm là ví dụ minh họa, chưa được xác nhận hiệu lực.
- Số liệu chi phí 7.200 JPY/ngày là kịch bản minh họa.
- Thanh toán chỉ mô phỏng bằng mã QR giả, không thu tiền.


## Hai thị trường

- Đăng ký chọn thị trường: **Nhật Bản** (`dashboard.html`, dữ liệu WTO ePing/MHLW/CAA) hoặc **Hoa Kỳ** (`us-dashboard.html`, hồ sơ FDA).
- Tài khoản cũ không có thị trường được coi là Nhật Bản.
- Mỗi bảng điều khiển tự chuyển sang trang đúng nếu tài khoản thuộc thị trường khác.
- Trang chủ: `index.html` (Nhật Bản), `us-index.html` (Hoa Kỳ). Thuật toán FDA dùng `assets/js/us-engine.js` (lịch sử + khoảng trống hồ sơ).
