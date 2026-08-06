# Dashboard cô & thầy

Website tĩnh tương tác, ưu tiên triển khai trên Vercel.

## Chạy thử

Mở `index.html` bằng trình duyệt. Dữ liệu nhập trên web được lưu cục bộ theo trình duyệt; dùng nút Xuất/Nhập dữ liệu để sao lưu.

## Kết nối Google Sheets

1. Dán nội dung `google-apps-script-api.gs` vào dự án Apps Script của Google Sheet.
2. Deploy > New deployment > Web app. Chọn quyền truy cập phù hợp với dữ liệu của thầy cô.
3. Trong Vercel, thêm biến môi trường `DASHBOARD_API_URL` bằng URL Web app, sau đó redeploy.

Không đặt URL Apps Script trực tiếp trong trình duyệt: Vercel sẽ gọi URL này ở phía máy chủ, giúp tránh vấn đề CORS và không lộ cấu hình.
