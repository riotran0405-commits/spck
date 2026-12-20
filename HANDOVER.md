# ATK Gear Store — Bàn giao dự án

Trang web demo bán gear gaming (chuột & bàn phím), giao diện tiếng Việt, chạy hoàn toàn phía trình duyệt (localStorage), phong cách lấy cảm hứng từ [atk.store](https://www.atk.store/).

---

## 1. Cách chạy

> **Bắt buộc** chạy qua HTTP server, không mở trực tiếp bằng `file://` (nếu không `products.json` sẽ không fetch được và `/css/style.css` sẽ 404).

```bash
cd /Users/Rio/Documents/spck
python3 -m http.server 8765 --bind 127.0.0.1
```

Mở: **http://localhost:8765/html/index.html**

- Root server phải là `/Users/Rio/Documents/spck` (thư mục cha của `html/` và `css/`).
- Trang chủ: `html/index.html`.
- Nếu server cũ còn chạy, có thể dừng bằng `lsof -ti tcp:8765 | xargs kill`.

---

## 2. Cấu trúc thư mục

```
spck/
├── css/
│   ├── style.css        ← theme chính (toàn bộ site dùng file này)
│   └── styles.css       ← file cũ, KHÔNG còn được dùng
├── html/
│   ├── index.html       ← Trang chủ: hero slider, trust strip, sản phẩm nổi bật
│   ├── mice.html        ← Danh mục chuột + bộ lọc
│   ├── keyboards.html   ← Danh mục bàn phím + bộ lọc
│   ├── product-x1v2.html← Trang chi tiết sản phẩm (render từ localStorage)
│   ├── orders.html      ← Tra cứu / theo dõi đơn hàng
│   ├── profile.html     ← Hồ sơ người dùng
│   ├── login.html       ← Đăng nhập / đăng ký / quên mật khẩu
│   ├── affiliate.html   ← Đăng ký cộng tác viên
│   ├── support.html     ← Hỗ trợ / FAQ
│   ├── data/
│   │   └── products.json← NGUỒN DỮ LIỆU SẢN PHẨM (12 sản phẩm)
│   ├── js/
│   │   ├── products.js  ← Fetch products.json → localStorage (key atk_products)
│   │   ├── cart.js      ← Giỏ hàng, offcanvas, checkout
│   │   ├── auth.js      ← Đăng nhập / đăng ký / session
│   │   ├── orders.js    ← Tạo & theo dõi đơn hàng
│   │   └── chatbox.js   ← Widget chat nổi (inject CSS + markup)
│   └── images/          ← Ảnh sản phẩm & banner
└── HANDOVER.md          ← File này
```

Mỗi trang HTML tự chứa một khối `<style>` riêng cho layout đặc thù; `css/style.css` giữ theme chung (navbar, card, button, form, footer, toast, offcanvas…).

---

## 3. Luồng dữ liệu

### Sản phẩm
1. `products.js` fetch `data/products.json` (`cache: 'no-store'`).
2. Ghi vào `localStorage["atk_products"]` + `localStorage["atk_products_updated"]`.
3. Trang đọc qua `window.ATKProducts`:
   - `ATKProducts.all(category?)` — lấy danh sách (lọc `"mouse"` / `"keyboard"`).
   - `ATKProducts.get(id)` — lấy 1 sản phẩm.
   - `ATKProducts.save(list)` / `.reset()` — ghi/ xoá.
   - `ATKProducts.ready` — Promise, và event `atk:products-ready`.
4. Nếu fetch lỗi (mở `file://`, mất mạng), tự động fallback về bản đã cache trong localStorage.

### Giỏ hàng
- Key: `localStorage["cart"]` — mảng `{ id, name, price, img, qty }`.
- `.btn-add-cart` được bind trong `cart.js` khi `DOMContentLoaded`.
- Badge số lượng + tổng tiền cập nhật qua `cart.js`; offcanvas giỏ hàng nằm trong từng trang.

### Đăng nhập / đơn hàng
- `auth.js`: session người dùng trong localStorage.
- `orders.js`: tạo đơn, sinh mã đơn, lưu lịch sử, render stepper giao hàng ở `orders.html`.

### Các key localStorage đang dùng
| Key | Nội dung |
|---|---|
| `atk_products` | Danh sách sản phẩm |
| `atk_products_updated` | Timestamp lần đồng bộ cuối |
| `cart` | Giỏ hàng hiện tại |
| (auth) | Session đăng nhập — xem `js/auth.js` |
| (orders) | Lịch sử đơn — xem `js/orders.js` |

---

## 4. Theme / Design system

Lấy cảm hứng từ atk.store: nền sáng ấm, chữ serif cho tiêu đề, nút đen, viền mảnh, đỏ chỉ dùng làm điểm nhấn.

Các biến trong `css/style.css`:

```css
--atk-bg: #f6f5f2;        /* nền chính */
--atk-bg-alt: #efeeea;
--atk-surface: #ffffff;   /* card */
--atk-surface-2: #f2f1ed;
--atk-border: rgba(20,20,20,0.10);
--atk-ink: #171717;       /* chữ / nút đen */
--atk-muted: #6f6f6b;
--atk-red: #d7263d;       /* accent */
--atk-serif: 'Instrument Serif', serif;   /* H1/H2/display */
--atk-sans: 'Rubik', sans-serif;          /* body */
```

- Font load qua Google Fonts `@import` ở đầu `style.css`.
- Bootstrap utility (`text-white`, `text-secondary`, `border-secondary`…) đã được override vì các trang gốc dùng class này trên nền sáng.
- Ảnh sản phẩm dùng `mix-blend-mode: multiply` để hoà vào nền trắng.

---

## 5. Chức năng đã hoàn thành

- [x] Catalog 12 sản phẩm trong `products.json`, seed vào localStorage.
- [x] Trang chủ: hero slider, trust strip, lưới sản phẩm nổi bật.
- [x] Danh mục chuột / bàn phím có bộ lọc (loại, kết nối…).
- [x] Thêm vào giỏ hàng từ mọi card & trang chi tiết; badge + tổng tiền.
- [x] Offcanvas giỏ hàng, tăng/giảm/xoá, checkout demo.
- [x] Trang chi tiết `product-x1v2.html`: tên, giá, giá cũ, % giảm, mô tả, 6 thông số — render từ localStorage.
- [x] Đăng nhập / đăng ký / quên mật khẩu (demo, lưu localStorage).
- [x] Đơn hàng: tạo đơn, tra cứu, stepper trạng thái, timeline.
- [x] Hồ sơ, affiliate, support.
- [x] Chatbox nổi toàn site.
- [x] Restyle toàn bộ site sang theme sáng ATK.
- [x] Kiểm tra không có lỗi console trên tất cả các trang.

---

## 6. Đã kiểm thử

Đã chạy qua local server và xác nhận:

| Trang | Load | Console errors |
|---|---|---|
| index.html | 200 | 0 |
| mice.html | 200 | 0 |
| keyboards.html | 200 | 0 |
| product-x1v2.html | 200 | 0 |
| login.html | 200 | 0 |
| orders.html | 200 | 0 |
| profile.html | 200 | 0 |
| affiliate.html | 200 | 0 |
| support.html | 200 | 0 |

Thêm vào giỏ hoạt động: badge = 1, tổng `2.038.000đ`, trang chi tiết hiển thị 6 ô thông số.

---

## 7. Lưu ý / giới hạn

- Đây là **demo front-end**, không có backend. Dữ liệu mất khi xoá localStorage.
- Giỏ hàng trong `cart.js` đọc vào bộ nhớ lúc script chạy; nếu xoá localStorage giữa phiên cần **reload trang** mới phản ánh đúng.
- Không mở bằng `file://` ở lần đầu — dùng HTTP server như mục 1.
- `css/styles.css` là file cũ, có thể xoá nếu chắc chắn không dùng.
- Hero trang chủ vẫn dùng ảnh banner Halloween (`images/banner1-4.png`) — chưa thay vì chưa có yêu cầu.
- Ảnh sản phẩm phụ thuộc các file trong `html/images/`; thêm sản phẩm mới cần thêm ảnh tương ứng.

---

## 8. Việc có thể làm tiếp

1. Thay banner hero bằng ảnh mới đúng tinh thần atk.store.
2. Đồng bộ danh mục động từ `products.json` thay vì HTML hard-code (mice/keyboards đang render theo card tĩnh).
3. Thêm trang chi tiết cho các sản phẩm còn lại (hiện chỉ có `x1-v2-series`).
4. Chuẩn hoá breadcrumb + SEO meta cho từng trang.
5. Nếu cần triển khai thật: tách API backend, thay localStorage bằng fetch + session thực.
