# Điều hành bán lẻ BIC

Dashboard theo dõi doanh thu bán lẻ cho BIC (bản demo). Một bộ mã nguồn, hai bản dựng:

| | Bản web (GitHub Pages) | Bản claude.ai (artifact) |
|---|---|---|
| Đăng nhập | Google hoặc link gửi qua email (Firebase) | Tài khoản claude.ai |
| Dữ liệu | Tải từ Firestore sau khi đăng nhập | Nhúng sẵn trong trang |
| Trợ lý AI | Không có | Có, cho chủ trang và tài khoản được cấp quyền |
| Nhật ký truy cập | Có (Quản trị → Nhật ký) | Không |
| Lệnh dựng | `python build.py web` | `python build.py artifact --data <tệp JSON>` |

**Dữ liệu BIC không bao giờ nằm trong repository.** Thư mục `data/` và mọi tệp `*.data.json` đã bị `.gitignore` chặn.

## Cấu trúc

```
src/            mã dashboard (template.html, *.js, *.css, font)
web/            cổng đăng nhập, nhật ký, bảng quản trị (auth.js, auth.css)
config.json     firebaseConfig + email chủ trang
firestore.rules.tmpl  quy tắc bảo mật Firestore (mẫu)
firestore.rules       sinh tự động từ mẫu + config.json khi chạy build.py web
build.py        dựng dist/index.html hoặc dist/bic-dieu-hanh.html
.github/workflows/pages.yml  mỗi lần push lên main: dựng và đăng GitHub Pages
```

## Phân quyền

| Vai trò | Ai | Được làm gì |
|---|---|---|
| Chủ trang | `owner` trong config.json | Xem, nạp dữ liệu, quản lý danh sách xem, xem nhật ký |
| Quản trị | Chủ trang thêm ở Quản trị → Quyền xem (tick "Cấp quyền quản trị") | Xem, quản lý danh sách xem, xem nhật ký |
| Người xem | Email hoặc tên miền thêm ở Quản trị → Quyền xem | Xem dashboard |
| Còn lại | Ai đăng nhập mà không có trong danh sách | Thấy thông báo chưa được cấp quyền; lượt thử được ghi ở Nhật ký → Bị từ chối |

Firestore rules là nơi chặn thật. Giao diện chỉ hiển thị theo kết quả rules trả về.

## Việc thường làm

**Cập nhật dữ liệu:** đăng nhập bằng email chủ trang → Quản trị → Dữ liệu → chọn tệp JSON → Nạp dữ liệu. Không cần sửa code.

**Thêm người xem:** Quản trị → Quyền xem → nhập email (ví dụ `ten@bic.vn`) hoặc `@bic.vn` để mở cho cả công ty.

**Thêm quản trị:** chủ trang vào Quản trị → Quyền xem → nhập email → tick Cấp quyền quản trị → Thêm. Danh sách quản trị nằm trên Firestore, không nằm trong repository công khai.

**Đổi email chủ trang:** sửa `config.json` → `python build.py web` → dán nội dung `firestore.rules` mới vào Firebase Console (Firestore → Rules → Publish), hoặc `firebase deploy --only firestore:rules` → commit và push.

**Sửa giao diện hoặc logic:** sửa trong `src/` hoặc `web/` → commit → push lên `main`. GitHub Actions tự dựng và đăng lại trong khoảng 1 phút.

**Dựng bản claude.ai:** `python build.py artifact --data đường/dẫn/tệp.json` rồi đăng `dist/bic-dieu-hanh.html` lên artifact hiện có.

## Thiết lập Firebase (một lần)

1. Authentication → Sign-in method: bật Google; bật Email/Password và mục Email link (passwordless sign-in).
2. Authentication → Settings → Authorized domains: thêm tên miền GitHub Pages (ví dụ `tranngockhoinguyen.github.io`).
3. Firestore Database → tạo ở chế độ Production → Rules: dán nội dung `firestore.rules` → Publish.
4. Dán `firebaseConfig` vào `config.json`, điền `owner`, push.

Gói Spark miễn phí đủ cho quy mô này. Firebase gửi email đăng nhập từ địa chỉ của dự án Firebase; giới hạn gửi theo ngày của gói miễn phí áp dụng.
