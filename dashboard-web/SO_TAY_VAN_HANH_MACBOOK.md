# Sổ tay vận hành Dashboard Cô Thu Hương & Thầy Tạo

> Cập nhật: 06/08/2026  
> Mã nguồn: <https://github.com/hcmtranle/chatgpt/tree/main/dashboard-web>

## 1. Hệ thống đang vận hành như thế nào

```text
Google Sheets ─┐
Google Calendar ─┼─> Apps Script Web App ─> Vercel API ─> Dashboard bảo mật
Google Tasks ──┤
Gmail ─────────┘

Google News / Crossref / CoinGecko ─> Vercel API Insights ─> Widget thông tin
```

- **Google Sheets** là nguồn chính cho bảng công việc.
- **Google Calendar** cung cấp lịch 14 ngày tới.
- **Google Tasks** cung cấp các nhiệm vụ chưa hoàn thành.
- **Gmail** sẽ cung cấp số thư chưa đọc và danh sách thư cần xử lý sau khi hoàn tất bước Apps Script còn lại.
- **GitHub** lưu mã nguồn, lịch sử thay đổi và sổ tay này.
- **Vercel** chạy website. Mỗi lần đẩy mã lên nhánh `main`, Vercel tự triển khai lại.

## 2. Các phần đã hoàn thành

### Dashboard nghiệp vụ

- Tên hiển thị: **Dashboard Cô Thu Hương & Thầy Tạo**.
- Tổng quan: tổng việc, việc đến hạn, quá hạn, tiến độ, ưu tiên, phân công và mục tiêu tháng.
- Bộ lọc theo tên việc, người phụ trách và trạng thái.
- Xuất/Nhập dữ liệu JSON và thêm công việc cục bộ.
- Lịch tuần, khu vực Google Tasks và khu vực Gmail công việc.
- Footer: `© Thu Huong & ChatGPT · ☎ +84903662768 · ✉ hcmtranle@gmail.com`.

### Các widget thông tin ở cuối trang

- **Xu hướng nội dung**: tin công khai theo chủ đề đã chọn.
- **Video & bài viết nổi bật**: gợi ý nguồn có liên kết mở bài/video.
- **Đề xuất bài báo khoa học**: lấy metadata từ Crossref và mở DOI/bài gốc.
- **Mạng xã hội**: nút tìm nội dung trên Facebook, YouTube, TikTok và Instagram.
- **Coin theo dõi**: BTC, ETH, SOL; giá USD/VND và biến động 24 giờ từ CoinGecko.
- **Chứng khoán Việt Nam**: nút mở dữ liệu/biểu đồ sống tại TradingView, HOSE, CafeF và FireAnt.

> Các widget luôn hiển thị liên kết để thầy cô tự mở nguồn hoặc tiếp tục xử lý. Bản hiện tại tạo **tít gợi ý từ tiêu đề nguồn**. Muốn tóm tắt toàn văn bằng AI cần thêm khóa OpenAI API ở bước sau.

## 3. Bảo mật đã thêm

Dashboard dùng hai biến môi trường ở Vercel Production:

- `DASHBOARD_ACCESS_PASSWORD`: mật khẩu vào Dashboard.
- `DASHBOARD_SESSION_SECRET`: chuỗi bí mật cho phiên đăng nhập và kết nối Apps Script.
- `DASHBOARD_API_URL`: URL `/exec` của Apps Script.

Không ghi giá trị của bất kỳ mật khẩu/khóa nào vào GitHub, Google Sheets hoặc tệp này.

Dashboard sẽ hỏi mật khẩu khi bấm **Đồng bộ**. Vercel API không trả dữ liệu Google nếu chưa có phiên đăng nhập hợp lệ.

## 4. Việc cần làm tiếp theo: kích hoạt Gmail an toàn

Phần giao diện và mã Gmail đã có trên GitHub, nhưng Apps Script cần được cập nhật lần cuối để đọc Gmail và khóa URL nguồn.

### Bước A — Cập nhật `api.gs`

1. Mở Google Sheet nguồn → **Tiện ích mở rộng → Apps Script**.
2. Mở tệp `api.gs`.
3. Sao chép toàn bộ mã từ tệp GitHub sau và thay thế toàn bộ mã trong `api.gs`:
   <https://github.com/hcmtranle/chatgpt/blob/main/dashboard-web/google-apps-script-api.gs>
4. Bấm **Lưu**.

### Bước B — Thêm Script Property

1. Trong Apps Script, bấm biểu tượng **Cài đặt dự án** (bánh răng).
2. Tìm **Thuộc tính tập lệnh / Script properties**.
3. Thêm một thuộc tính:

```text
Tên: DASHBOARD_SESSION_SECRET
Giá trị: đúng bằng giá trị DASHBOARD_SESSION_SECRET đã lưu trên Vercel
```

4. Lưu. Không gửi giá trị bí mật qua chat.

### Bước C — Triển khai lại và cấp quyền

1. Bấm **Triển khai → Quản lý các lượt triển khai**.
2. Bấm bút chì của Web app.
3. Chọn **Phiên bản mới** → **Triển khai**.
4. Google sẽ yêu cầu quyền Gmail; chọn `hcmtranle@gmail.com` → **Cho phép**.
5. Giữ nguyên URL `/exec`; không cần sửa `DASHBOARD_API_URL` trên Vercel.

Sau đó mở Dashboard, đăng nhập và bấm **Đồng bộ**. Widget Gmail sẽ hiển thị số thư chưa đọc, thư chưa đọc hoặc quan trọng trong 30 ngày; bấm vào từng dòng để mở thư bên trong Gmail.

## 5. Dùng Dashboard hằng ngày

1. Cập nhật công việc ở trang **Công việc** của Google Sheets.
2. Tạo/điều chỉnh lịch trong Google Calendar và nhiệm vụ trong Google Tasks.
3. Mở Dashboard → bấm **Đồng bộ** → nhập mật khẩu nếu được yêu cầu.
4. Chọn chủ đề trong **Trung tâm thông tin** → bấm **↻ Cập nhật**.
5. Bấm liên kết của bài báo, tin, video, mạng xã hội, Coin hoặc chứng khoán để xem nguồn gốc.

## 6. Làm tiếp trên MacBook

### Cách đơn giản

Không cần cài gì để sử dụng: mở URL Dashboard đã triển khai, đăng nhập và bấm Đồng bộ.

### Khi cần xem/sửa mã nguồn

Mở Terminal trên MacBook và chạy:

```bash
git clone https://github.com/hcmtranle/chatgpt.git
cd chatgpt/dashboard-web
open .
```

Nếu đã tải mã trước đó, cập nhật bản mới:

```bash
cd ~/chatgpt
git pull origin main
```

Mở thư mục bằng VS Code nếu có:

```bash
code ~/chatgpt/dashboard-web
```

Sau khi thay đổi mã, chỉ đưa những tệp mình sửa lên GitHub:

```bash
cd ~/chatgpt
git add dashboard-web/<ten-tep>
git commit -m "Mo ta thay doi"
git push origin main
```

Vercel sẽ tự cập nhật website sau khi `git push` thành công.

## 7. Các tệp quan trọng

| Tệp | Công dụng |
| --- | --- |
| `dashboard-web/index.html` | Bố cục Dashboard |
| `dashboard-web/styles.css` | Màu sắc và giao diện |
| `dashboard-web/app.js` | Tương tác, đồng bộ, bộ lọc và widget |
| `dashboard-web/api/dashboard.js` | Cầu nối an toàn Vercel → Apps Script |
| `dashboard-web/api/auth.js` | Kiểm tra phiên đăng nhập |
| `dashboard-web/api/login.js` | Đăng nhập bằng mật khẩu Dashboard |
| `dashboard-web/api/insights.js` | Tin/xu hướng, Crossref, CoinGecko, liên kết thị trường |
| `dashboard-web/google-apps-script-api.gs` | Mã Apps Script cần dán vào `api.gs` |
| `dashboard-web/SO_TAY_VAN_HANH_MACBOOK.md` | Sổ tay này |

## 8. Giới hạn hiện tại và hướng nâng cấp

- Nút **+ Thêm công việc** trên website hiện lưu trong trình duyệt; nguồn chính thức vẫn là Google Sheets.
- Để website ghi ngược công việc vào Google Sheets cần bổ sung cơ chế ghi có xác thực riêng.
- Facebook/YouTube/TikTok/Instagram hiện là tìm kiếm nội dung công khai, không truy cập tài khoản cá nhân.
- Bảng chứng khoán Việt Nam hiện là cổng mở dữ liệu sống; muốn có giá từng mã ngay trong Dashboard cần chọn một API dữ liệu chứng khoán được cấp phép.
- Tóm tắt toàn văn bằng AI cần thêm `OPENAI_API_KEY` trên Vercel và giới hạn chi phí/lượt chạy trước khi bật.

## 9. Lịch sử các cập nhật chính

- `37b339d` — Nâng cấp thiết kế và insight Dashboard.
- `5cf3db3` — Kết nối Google Calendar và Google Tasks.
- `83dfc58` — Hiển thị Google Tasks riêng trên Dashboard.
- `63933de` — Thêm khu vực Gmail công việc.
- `136b415` — Thêm đăng nhập và bảo vệ dữ liệu Gmail.
- `7c828cd` — Thêm widget xu hướng, bài báo khoa học, mạng xã hội, Coin và chứng khoán.

---

Khi cần thay đổi thêm, thầy chỉ cần nhắn nội dung mong muốn trong Dashboard; mã nguồn, Google Sheets và Vercel sẽ được điều chỉnh theo cùng quy trình trên.
