BÁNH BAO LỚN KHÔN - HƯỚNG DẪN

MỞ TRÊN TRÌNH DUYỆT
https://ldt2304.github.io/banhbao-app/
(Bật một lần: kho banhbao-app > Settings > Pages > Deploy from a branch > main / (root) > Save)

CÀI LÊN MÁY
- Windows: Edge/Chrome > biểu tượng cài đặt trên thanh địa chỉ.
- Android: cài BanhBao.apk, hoặc Chrome > menu > Cài đặt ứng dụng.
- iPhone/iPad: Safari > Chia sẻ > Thêm vào MH chính.

ĐỒNG BỘ (kho ldt2304/banhbao-data, để PRIVATE)
1. GitHub > Settings > Developer settings > Fine-grained tokens.
   Chỉ chọn kho banhbao-data, quyền Contents: Read and write
   (máy "chỉ xem": Read-only). Nên tạo mỗi máy một token.
2. MÁY CHÍNH: đăng nhập, dán token, thấy "Đã đồng bộ".
3. MÁY KHÁC: nhập tên, mật khẩu của tài khoản đã tạo trên máy chính và dán token.
Dữ liệu tự cập nhật sau khi lưu, khi mở lại app và mỗi 30 giây.
Bấm vào dòng trạng thái dưới tên bé để đồng bộ ngay.

LỖI THƯỜNG GẶP
- "token sai hoặc đã hết hạn": tạo token mới rồi dán lại.
- "token không mở được kho": token chưa chọn kho banhbao-data.
- "lỗi ghi 403": token thiếu quyền Read and write.
