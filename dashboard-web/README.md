# Dashboard Cô Thu Hương

Mã nguồn của [dashboardcunghotro.vercel.app](https://dashboardcunghotro.vercel.app/), triển khai từ thư mục `dashboard-web` trên Vercel.

## Tính năng chính

- Đồng bộ hai chiều Google Sheets, Calendar và Tasks; xử lý nhãn Gmail `Cần xử lý` và phân loại AI tùy chọn ngay trên Dashboard.
- Tab **Nguồn dữ liệu** mở đúng Google Sheet, dự án Apps Script đang đồng bộ và thư mục GitHub `hcmtranle/chatgpt/dashboard-web` để tránh nhầm dự án.
- Lịch tuần và danh sách lịch; thêm/xóa sự kiện Google Calendar.
- Mạng xã hội được gộp thành một luồng Facebook/YouTube/TikTok/Instagram có rút tít; bài báo khoa học có tóm tắt tiếng Việt khoảng 300 từ và liên kết bài gốc tiếng Anh.
- Cụm từ khóa thường dùng đổi nhanh toàn bộ chủ đề tin; widget coin có thêm tin tác động được rút tít và mở trong cửa sổ đọc của Dashboard.
- Nút **Mở Google Sheet** luôn có trên thanh đầu trang và tại bảng công việc; lịch tuần có lối tắt mở Google Calendar đầy đủ.
  - Tệp đã xác minh: [dashboard-cong-viec-co-thay](https://docs.google.com/spreadsheets/d/1VD-CqNxP4H4YrFR14ee8a2JTAkZvuU72I00zR3ubSic), trang `Công việc`.
- Trung tâm ứng dụng nhúng ChatGPT, Claude, NotebookLM, Gemini, Drive, Gmail, Calendar và các công cụ thường dùng.
- Phân tích BingX Futures 1–5 phút theo chỉ báo MTF của thầy, chỉ dùng nến đã đóng; có ADX, vùng vào, SL1–3, TP1–3 và máy tính quy mô lệnh.
- Bản đồ nhiệt, độ rộng và dòng tiền chứng khoán Việt Nam từ SSI FastConnect Market Data chỉ đọc.
- Tổng quan vàng, ngoại tệ và chứng khoán Mỹ bằng widget chính thức của TradingView.
- Biểu đồ đa thị trường chọn khung 1 phút, 5 phút, 15 phút, 1 giờ, 1 ngày, 1 tuần hoặc 1 tháng.

Dashboard không đặt lệnh và không nhận OTP giao dịch. Khóa API chỉ được lưu trong biến môi trường Vercel.

## Chạy kiểm thử

Yêu cầu Node.js 20+ và pnpm:

```bash
pnpm install --frozen-lockfile
pnpm test
pnpm check
```

## Cấu hình

Sao chép `.env.example` thành `.env.local` khi chạy cục bộ. Không commit `.env.local` hoặc bất kỳ khóa thật nào.

Các nhóm biến môi trường:

- Dashboard: `DASHBOARD_ACCESS_PASSWORD`, `DASHBOARD_SESSION_SECRET`, `DASHBOARD_API_URL`.
- BingX Market Data: `BINGX_API_KEY`, `BINGX_SECRET_KEY`.
- SSI FastConnect Market Data: `SSI_API_KEY`, `SSI_API_SECRET`; `SSI_CLIENT_ID` nếu tài khoản được cấp.
- Tuỳ chọn: `SSI_MARKET_INDEX`, `SSI_WATCHLIST`, `OPENAI_API_KEY`.

## Kết nối Google

1. Dán toàn bộ `google-apps-script-api.gs` vào Apps Script của Google Sheet nguồn.
2. Bật Advanced Google Service **Tasks API** trong dự án Apps Script.
3. Đặt Script Property `DASHBOARD_SESSION_SECRET` trùng với biến cùng tên trên Vercel.
4. Deploy Web app dưới tài khoản chung `hcmtranle@gmail.com`, cấp quyền Sheets, Calendar, Tasks và Gmail.
5. Đặt URL `/exec` vào `DASHBOARD_API_URL` trên Vercel rồi redeploy.

Chi tiết vận hành và giới hạn từng nguồn dữ liệu nằm trong `SO_TAY_VAN_HANH_MACBOOK.md`.
