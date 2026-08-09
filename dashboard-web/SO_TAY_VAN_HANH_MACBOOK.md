# Sổ tay vận hành Dashboard Cô Thu Hương & Thầy Tạo

> Cập nhật: 07/08/2026
> Website đúng: <https://dashboardcunghotro.vercel.app/>
> Mã nguồn đúng: <https://github.com/hcmtranle/chatgpt/tree/main/dashboard-web>

## 1. Bản sao lưu bắt buộc trước khi nâng cấp

Trước khi chỉnh sửa đợt này, phiên bản đang chạy đã được xác minh tại commit:

```text
bb3043812c5d6fe3701576fc467cd14957aa4368
```

- GitHub: nhánh `backup/before-dashboard-upgrade-2026-08-07` trong kho `hcmtranle/chatgpt`.
- Google Drive: thư mục `ChatGPT/SAO_LUU_dashboardcunghotro_2026-08-07`.

Không sửa hoặc triển khai trực tiếp từ hai bản sao lưu này. Mọi thay đổi mới nằm trên nhánh làm việc riêng.

## 2. Kiến trúc hệ thống

```text
Google Sheets  ⇄┐
Google Calendar ⇄┼─ Apps Script Web App ⇄ Vercel API ⇄ Dashboard
Google Tasks   ⇄┤
Gmail labels   ⇄┘

Google News / Crossref / CoinGecko ── Vercel API ── Trung tâm thông tin
BingX Futures ── Vercel API ── MTF Score + SL/TP + quản trị vốn
SSI FastConnect Market Data ── Vercel API ── Bản đồ nhiệt và dòng tiền VN
TradingView widgets ── Dashboard ── Vàng, ngoại tệ và chứng khoán Mỹ
MT5 trên Windows ── cầu nối chỉ đọc dự kiến ── XAUUSD tại GTC
```

Tài khoản Google chung `hcmtranle@gmail.com` là tài khoản triển khai Apps Script. Hai tài khoản `huongtranq12@gmail.com` và `thanhtaole@gmail.com` có thể chia sẻ lịch vào tài khoản chung; giai đoạn này chưa tách giao diện theo từng người như thầy yêu cầu.

## 3. Những chức năng đã được nâng cấp trong mã nguồn

### Công việc và Google

- Thêm/cập nhật công việc trên Dashboard và ghi ngược vào Google Sheets.
- Thêm/xóa sự kiện Google Calendar; xem theo tuần hoặc danh sách.
- Thêm, hoàn thành và xóa Google Tasks.
- Gmail kết hợp thư chưa đọc, thư quan trọng và nhãn `Cần xử lý`.
- Nếu có `OPENAI_API_KEY`, AI xếp ưu tiên và gợi ý nhãn từ metadata cùng đoạn trích ngắn; không tự động thay đổi thư.
- Gắn/bỏ nhãn và đánh dấu thư đã xử lý ngay trên Dashboard.

### Trung tâm thông tin

- Giữ nguyên tên **TRUNG TÂM THÔNG TIN — Xu hướng, nguồn tham khảo & thị trường**.
- Lọc tin theo chủ đề, hiển thị tít, nguồn và phần đọc nhanh.
- Tin mạng xã hội lấy từ kết quả công khai mới thay vì chỉ đưa nút tìm kiếm.
- Facebook, YouTube, TikTok và Instagram được gộp vào một widget có rút tít và tóm tắt; bỏ widget video trùng lặp.
- Bài báo khoa học lấy metadata và abstract tiếng Anh từ Crossref; nếu đã cấu hình OpenAI, hệ thống tạo tóm tắt tiếng Việt khoảng 300 từ và giữ link bài gốc tiếng Anh.
- Chạm vào tin sẽ mở trình đọc trong Dashboard; nút **Mở bài gốc** giữ đường dẫn nguồn.

### Ứng dụng

Trung tâm ứng dụng gồm ChatGPT, Claude, NotebookLM, Gemini, Google Drive, Gmail, Calendar, Google AI Studio, Perplexity, Canva và YouTube Studio. Cửa sổ có nút **Trang chủ** và **Mở tab riêng**. Một số dịch vụ chủ động chặn iframe; đây là chính sách của dịch vụ, không phải lỗi Dashboard.

### Nguồn dữ liệu

Tab **Nguồn dữ liệu** ở thanh bên trái tập hợp ba liên kết đúng của dự án: Google Sheet công việc, Apps Script đồng bộ và thư mục `dashboard-web` trên GitHub. Liên kết Sheet và Apps Script được Apps Script tự nhận diện từ dự án đang chạy, không ghi tay; vì vậy thầy chỉ cần bấm **Đồng bộ** rồi mở nguồn cần kiểm tra.

Nút **Mở Google Sheet** trong phần **Quản lý công việc** có liên kết dự phòng đã xác minh tới tệp `dashboard-cong-viec-co-thay`, trang `Công việc`: <https://docs.google.com/spreadsheets/d/1VD-CqNxP4H4YrFR14ee8a2JTAkZvuU72I00zR3ubSic>. Khi Apps Script đồng bộ thành công, Dashboard ưu tiên URL do chính nguồn đang chạy trả về.

### Tài chính

- BingX Futures: BTC, ETH, SOL, XRP; khung thao tác 1 phút và 5 phút.
- Lõi chỉ báo giữ đúng Pine Script thầy gửi: EMA 9/21, EMA 50, RSI 14, MACD histogram; tổng hợp M5/M15/M30/H1; ADX M15 tối thiểu 18; điểm tín hiệu 70/100 và điểm đối nghịch không quá 40.
- Chỉ đọc nến đã đóng; không phát tín hiệu từ nến đang chạy.
- Bổ sung vùng vào tham khảo, SL1–3 theo ATR M5/M15/H1 và swing gần nhất, TP1–3 theo 1R/2R/3R.
- Máy tính quy mô lệnh mặc định rủi ro 0,5% vốn; đòn bẩy x20 không đồng nghĩa với rủi ro 20 lần vốn.
- SSI FastConnect: VN100/VN30, độ rộng thị trường, bản đồ nhiệt, dòng tiền ngành và dòng tiền chủ động vào/ra.
- TradingView: tổng quan vàng, ngoại tệ, chỉ số và cổ phiếu Mỹ.
- Biểu đồ đa thị trường cho phép đổi mã và khung từ 1 phút đến 1 tháng; cổ phiếu ưu tiên ngày/tuần/tháng, crypto ưu tiên 1–5 phút.

Dashboard chỉ phân tích và cảnh báo, không đặt lệnh tại BingX, GTC/MT5 hoặc công ty chứng khoán.

## 4. Cập nhật Apps Script để bật đồng bộ hai chiều

1. Mở Google Sheet nguồn bằng `hcmtranle@gmail.com`.
2. Chọn **Tiện ích mở rộng → Apps Script**.
3. Thay toàn bộ tệp API cũ bằng nội dung `google-apps-script-api.gs` của phiên bản mới.
4. Trong **Services**, bật Advanced Google Service **Tasks API**.
5. Trong **Project Settings → Script properties**, đặt:

```text
DASHBOARD_SESSION_SECRET = cùng giá trị trên Vercel
```

6. Chọn **Deploy → Manage deployments → Edit → New version → Deploy**.
7. Cấp quyền Sheets, Calendar, Tasks và Gmail cho tài khoản chung.
8. Giữ URL kết thúc bằng `/exec` và lưu URL đó trong `DASHBOARD_API_URL` trên Vercel.

Nếu dùng nhiều lịch, hãy chia sẻ các lịch cần xem với `hcmtranle@gmail.com`; Apps Script sẽ đọc các lịch mà tài khoản triển khai có quyền truy cập.

## 5. Biến môi trường Vercel

Các biến bắt buộc cho phần Google:

```text
DASHBOARD_ACCESS_PASSWORD
DASHBOARD_SESSION_SECRET
DASHBOARD_API_URL
```

Cho phân tích BingX:

```text
BINGX_API_KEY
BINGX_SECRET_KEY
```

Chỉ tạo API key có quyền đọc dữ liệu cần thiết. Không bật quyền rút tiền và không đưa khóa thật vào GitHub hoặc chat.

Cho dữ liệu chứng khoán Việt Nam:

```text
SSI_CLIENT_ID        # điền nếu SSI cấp
SSI_API_KEY
SSI_API_SECRET
SSI_MARKET_INDEX=VN100
SSI_WATCHLIST=VNM,VCB,FPT,ACB,MBB,SSI,VIX,HCM
```

Đăng ký FastConnect tại SSI Developer Portal. Dashboard gọi xác thực không có OTP, vì vậy token chỉ có quyền Market Data. Không nhập OTP giao dịch vào Vercel.

Sau khi thêm hoặc đổi biến môi trường, phải redeploy Vercel để phiên bản mới nhận cấu hình.

Cho lớp phân loại Gmail bằng AI:

```text
OPENAI_API_KEY
OPENAI_GMAIL_MODEL=gpt-5-mini
OPENAI_PAPER_MODEL=gpt-5-mini
```

Mỗi lần đồng bộ, hệ thống chỉ gửi người gửi, tiêu đề, trạng thái và tối đa 420 ký tự đoạn trích của 15 thư gần nhất; yêu cầu API đặt `store=false`. Không gửi toàn văn thư và AI chỉ gợi ý, không tự động gắn nhãn hay xóa thư.

## 6. Vàng GTC qua MT5

Vercel không thể đọc trực tiếp terminal MT5 của GTC. Để dùng đúng giá tài khoản thầy, cần một máy Windows luôn mở MT5 và chạy cầu nối chỉ đọc:

1. MT5 đăng nhập bình thường trên máy Windows của thầy.
2. Cầu nối đọc nến XAUUSD M1/M5/M15/M30/H1 từ terminal cục bộ.
3. Cầu nối gửi snapshot đã ký lên một kho dữ liệu trung gian bảo mật.
4. Dashboard chỉ đọc snapshot để chạy cùng bộ MTF Score và SL/TP.

Giai đoạn hiện tại Dashboard hiển thị vàng/FX qua TradingView và ghi rõ nguồn. Chưa triển khai cầu nối lên máy Windows và chưa gửi lệnh qua MT5.

## 7. Ý nghĩa các biểu đồ dòng tiền

- **Bản đồ nhiệt**: màu thể hiện tăng/giảm; diện tích tương đối theo giá trị khớp lệnh.
- **Dòng tiền ngành**: giá trị giao dịch và biến động có trọng số theo ngành ICB từ SSI.
- **Dòng tiền chủ động**: chênh lệch khối lượng mua/bán chủ động theo dữ liệu tổng hợp SSI.
- **Khối ngoại**: chưa được suy diễn từ dòng tiền chủ động. Muốn có biểu đồ mua ròng khối ngoại chính xác cần bộ thu kênh SSI WebSocket `room` hoạt động liên tục.

## 8. Kiểm thử trước khi triển khai

Trong thư mục `dashboard-web`:

```bash
pnpm install --frozen-lockfile
pnpm test
pnpm check
git diff --check
```

Các kiểm thử hiện kiểm tra:

- công thức MTF cho xu hướng tăng/giảm;
- ba mức SL/TP và trạng thái đứng ngoài;
- mọi `id` mà JavaScript sử dụng đều tồn tại và không trùng;
- cú pháp Apps Script và các API Vercel;
- tổng hợp dữ liệu SSI theo phiên, ngành, dòng tiền vào/ra.

## 9. Quy trình đưa lên GitHub và Vercel

1. Chỉ làm việc trên nhánh riêng, không sửa nhánh sao lưu.
2. Chạy toàn bộ kiểm thử.
3. Kiểm tra diff để chắc chắn không có `.env`, mật khẩu, API key hoặc dữ liệu cá nhân.
4. Commit và push nhánh.
5. Tạo Draft Pull Request để thầy xem trước.
6. Xem Vercel Preview trên điện thoại, iPad, MacBook và Windows.
7. Chỉ merge vào `main` sau khi Preview đạt yêu cầu; Vercel Production sẽ triển khai từ `main`.

## 10. Giới hạn còn lại

- Phân loại Gmail bằng AI chỉ hoạt động khi đã cấu hình `OPENAI_API_KEY`; nếu API lỗi, Dashboard tự quay về nhãn + trạng thái quan trọng/chưa đọc.
- Tóm tắt bài báo chỉ dựa trên abstract công khai do Crossref cung cấp; bài không có abstract sẽ không được đề xuất để tránh AI suy diễn nội dung.
- Khối ngoại SSI và XAUUSD GTC cần dịch vụ thu dữ liệu chạy liên tục bên ngoài Vercel.
- API của TCBS, VPS, Yuanta và MBS chưa được dùng để đặt lệnh hoặc đọc danh mục. Giai đoạn hiện tại dùng SSI làm nguồn dữ liệu thị trường Việt Nam chính thức và chỉ đọc.

Mọi bước sau tiếp tục tuân thủ nguyên tắc: sao lưu trước, không đưa bí mật vào mã nguồn, không tự động đặt lệnh và luôn thử trên Vercel Preview trước Production.
