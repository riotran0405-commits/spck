/**
 * ATK Gear - Product Catalog (products.json -> localStorage)
 *
 * Luồng hoạt động:
 *   1. Kiểm tra dữ liệu sản phẩm trong localStorage ("atk_products").
 *   2. Nếu đã có dữ liệu hợp lệ (đúng phiên bản), đọc trực tiếp từ localStorage
 *      để mọi chỉnh sửa trên localStorage đều được phản ánh khi tải trang.
 *   3. Nếu chưa có dữ liệu (lần đầu mở hoặc đã reset), tải data/products.json
 *      (có fallback sẵn nếu mở file://) rồi lưu vào localStorage["atk_products"].
 *   4. Cung cấp hàm render card sản phẩm dùng chung cho Home, Mice, Keyboards, PDP, Cart.
 */
(function () {
    'use strict';

    const STORAGE_KEY = 'atk_products';
    const UPDATED_KEY = 'atk_products_updated';
    const VERSION_KEY = 'atk_products_version';
    const CATALOG_VERSION = '2';
    const SOURCE_URL = 'data/products.json';

    // Dữ liệu dự phòng khi chạy offline / file:// không fetch được JSON
    const FALLBACK_PRODUCTS = [
        {
            id: 'x1-v2-series',
            name: 'ATK Blazing Sky X1 V2 Series',
            category: 'mouse',
            type: 'ultralight',
            conn: 'wireless',
            cat: 'Chuột Gaming · Không dây',
            specs: 'Nhẹ 48g · PAW3955 Master · 50.000 DPI',
            price: 2038000,
            oldPrice: 2398000,
            img: 'images/x1-v2.jpg',
            badge: 'Bán Chạy',
            url: 'product-x1v2.html?id=x1-v2-series',
            order: 1,
            featured: true,
            description: 'Siêu phẩm chuột gaming không dây trọng lượng chỉ 48g, trang bị cảm biến PAW3955 Master cao cấp cho độ chính xác tuyệt đối lên đến 50.000 DPI.',
            details: {
                'Trọng lượng': '48g (Siêu nhẹ)',
                'Cảm biến': 'PAW3955 Master',
                'DPI tối đa': '50.000 DPI',
                'Tốc độ tối đa': '850 IPS',
                'Gia tốc': '75G',
                'Kết nối': 'Esports Wireless'
            }
        },
        {
            id: 'f1-extreme',
            name: 'ATK Blazing Sky F1 Extreme',
            category: 'mouse',
            type: 'ultralight',
            conn: 'wireless',
            cat: 'Ultra Lightweight · Carbon Fiber',
            specs: 'Siêu nhẹ 34g · Carbon Fiber · PAW3950 Ultra',
            price: 2490000,
            oldPrice: 2990000,
            img: 'images/f1-extreme.jpg',
            badge: 'Mới',
            url: 'product-x1v2.html?id=f1-extreme',
            order: 2,
            featured: true,
            description: 'Chuột gaming siêu nhẹ vỏ Carbon Fiber chỉ 34g, cảm biến PAW3950 Ultra hỗ trợ 8000Hz Polling Rate giúp phản xạ tức thì trong mọi pha đấu súng.',
            details: {
                'Trọng lượng': '34g (Carbon Fiber)',
                'Cảm biến': 'PAW3950 Ultra',
                'DPI tối đa': '42.000 DPI',
                'Polling Rate': '8000Hz Wireless',
                'Switch': 'Omron Optical',
                'Kết nối': '2.4GHz Wireless / USB-C'
            }
        },
        {
            id: 'x1',
            name: 'ATK Blazing Sky X1',
            category: 'mouse',
            type: 'ergonomic',
            conn: 'wireless',
            cat: 'Chuột Gaming · Không dây',
            specs: 'Ergonomic · Switch quang học 70M · 26.000 DPI',
            price: 1150000,
            oldPrice: null,
            img: 'images/x1.jpg',
            badge: null,
            url: 'product-x1v2.html?id=x1',
            order: 3,
            featured: true,
            description: 'Form công thái học ôm tay thoải mái cho các phiên leo rank kéo dài, trang bị switch quang học bền bỉ 70 triệu lần nhấn và kết nối không dây ổn định.',
            details: {
                'Trọng lượng': '54g',
                'Cảm biến': 'PAW3395',
                'DPI tối đa': '26.000 DPI',
                'Switch': 'Quang học 70M',
                'Thời lượng pin': '80 giờ',
                'Kết nối': '2.4GHz Wireless / USB-C'
            }
        },
        {
            id: 'z1',
            name: 'ATK Blazing Sky Z1',
            category: 'mouse',
            type: 'symmetrical',
            conn: 'wireless',
            cat: 'Chuột Gaming · Nhẹ 55g',
            specs: 'Wireless · PAW3370 · Thời lượng pin 70h',
            price: 990000,
            oldPrice: null,
            img: 'images/z1.jpg',
            badge: null,
            url: 'product-x1v2.html?id=z1',
            order: 4,
            featured: true,
            description: 'Chuột gaming đối xứng linh hoạt cho cả Claw Grip và Fingertip Grip, trọng lượng 55g cùng pin 70 giờ với mức giá dễ tiếp cận.',
            details: {
                'Trọng lượng': '55g',
                'Cảm biến': 'PAW3370',
                'DPI tối đa': '19.000 DPI',
                'Kiểu dáng': 'Đối xứng (Symmetrical)',
                'Thời lượng pin': '70 giờ',
                'Kết nối': '2.4GHz Wireless'
            }
        },
        {
            id: 'f1-v2',
            name: 'ATK Blazing Sky F1 V2',
            category: 'mouse',
            type: 'symmetrical',
            conn: 'wired',
            cat: 'Chuột Gaming · Esports',
            specs: 'PAW3950 · 8000Hz · Lớp phủ Nano',
            price: 1079000,
            oldPrice: null,
            img: 'images/f1-v2.jpg',
            badge: null,
            url: 'product-x1v2.html?id=f1-v2',
            order: 5,
            featured: true,
            description: 'Phiên bản Esports tối ưu độ ổn định tuyệt đối với cảm biến PAW3950, tần số quét 8000Hz và lớp phủ Nano chống bám mồ hôi vượt trội.',
            details: {
                'Trọng lượng': '49g',
                'Cảm biến': 'PAW3950',
                'Polling Rate': '8000Hz',
                'Lớp phủ': 'Nano Ice-Feel Coating',
                'Kiểu dáng': 'Đối xứng (Symmetrical)',
                'Kết nối': 'Có dây Paracord siêu mềm'
            }
        },
        {
            id: 'z1-v2',
            name: 'ATK Blazing Sky Z1 V2',
            category: 'mouse',
            type: 'ergonomic',
            conn: 'wireless',
            cat: 'Ergonomic · Wireless',
            specs: 'Ergonomic · PAW3950 · Pin 500h · Trọng lượng 53g',
            price: 1559000,
            oldPrice: null,
            img: 'images/z1-v2.jpg',
            badge: null,
            url: 'product-x1v2.html?id=z1-v2',
            order: 6,
            featured: false,
            description: 'Nâng cấp toàn diện với cảm biến PAW3950 và viên pin dung lượng lớn cho thời lượng sử dụng lên đến 500 giờ cùng form công thái học siêu nhẹ 53g.',
            details: {
                'Trọng lượng': '53g',
                'Cảm biến': 'PAW3950',
                'DPI tối đa': '30.000 DPI',
                'Thời lượng pin': 'Lên đến 500 giờ',
                'Kiểu dáng': 'Công thái học (Ergonomic)',
                'Kết nối': 'Tri-mode Wireless'
            }
        },
        {
            id: 'rs7-pro',
            name: 'ATK RS7 Pro',
            category: 'keyboard',
            layout: '75',
            conn: 'wired',
            switch: 'magnetic',
            cat: 'Bàn phím cơ · Layout 75%',
            specs: '81 phím · Hot-swap · RGB Per-key',
            price: 1890000,
            oldPrice: 2290000,
            img: 'images/rs7.jpg',
            badge: 'Bán Chạy',
            url: 'product-x1v2.html?id=rs7-pro',
            order: 1,
            featured: true,
            description: 'Bàn phím từ tính Magnetic Switch Layout 75% bán chạy nhất của ATK Gear, hỗ trợ Rapid Trigger siêu nhạy và đèn nền RGB Per-key tùy biến qua ATK V HUB.',
            details: {
                'Layout': '75% (81 phím)',
                'Switch': 'Magnetic Hall Effect',
                'Rapid Trigger': '0.02mm - 3.3mm',
                'Hot-swap': 'Có (Magnetic)',
                'Đèn nền': 'RGB Per-key 16.8M màu',
                'Kết nối': 'USB-C có dây tháo rời'
            }
        },
        {
            id: 'rs7-ultra',
            name: 'ATK RS7 Ultra',
            category: 'keyboard',
            layout: '75',
            conn: 'trimode',
            switch: 'magnetic',
            cat: 'Layout 75% · Switch HE 8000Hz',
            specs: '75% · Tri-mode · Switch HE · 8000Hz Polling',
            price: 2990000,
            oldPrice: null,
            img: 'images/rs7-ultra.jpg',
            badge: 'Mới',
            url: 'product-x1v2.html?id=rs7-ultra',
            order: 2,
            featured: true,
            description: 'Flagship bàn phím Hall Effect với tốc độ phản hồi 8000Hz, kết nối Tri-mode đa thiết bị và khung vỏ gia công cao cấp dành riêng cho game thủ FPS.',
            details: {
                'Layout': '75% (81 phím)',
                'Switch': 'Magnetic HE Pro',
                'Polling Rate': '8000Hz',
                'Độ chính xác RT': '0.01mm Rapid Trigger',
                'Keycap': 'PBT Doubleshot Cherry',
                'Kết nối': 'Tri-mode (2.4G / BT / USB-C)'
            }
        },
        {
            id: 'rs6',
            name: 'ATK RS6',
            category: 'keyboard',
            layout: '65',
            conn: 'wired',
            switch: 'mechanical',
            cat: 'Bàn phím cơ · Compact 65%',
            specs: 'Keycap PBT Doubleshot · Hot-swap · RGB',
            price: 1450000,
            oldPrice: null,
            img: 'images/rs6.jpg',
            badge: null,
            url: 'product-x1v2.html?id=rs6',
            order: 3,
            featured: true,
            description: 'Bàn phím cơ gọn gàng 65% tiết kiệm diện tích di chuột, tích hợp mạch Hot-swap 5-pin, foam tiêu âm nhiều lớp và keycap PBT Doubleshot bền bỉ.',
            details: {
                'Layout': '65% Compact (68 phím)',
                'Switch': 'Mechanical Linear Pre-lubed',
                'Hot-swap': 'Mạch 5-pin Hot-swap',
                'Keycap': 'PBT Doubleshot',
                'Cấu trúc': 'Gasket Mount + 5 lớp foam',
                'Kết nối': 'USB-C có dây'
            }
        },
        {
            id: 'rs8-tkl',
            name: 'ATK RS8 TKL',
            category: 'keyboard',
            layout: 'tkl',
            conn: 'wireless',
            switch: 'mechanical',
            cat: 'TKL 87 Phím · Wireless',
            specs: 'TKL 87 phím · Wireless · Keycap PBT cao cấp',
            price: 1690000,
            oldPrice: null,
            img: 'images/rs8.jpg',
            badge: null,
            url: 'product-x1v2.html?id=rs8-tkl',
            order: 4,
            featured: false,
            description: 'Layout TKL 87 phím tiêu chuẩn kết hợp kết nối không dây độ trễ thấp, mang lại trải nghiệm gõ đầm tay cho cả chơi game lẫn làm việc hằng ngày.',
            details: {
                'Layout': 'TKL (87 phím)',
                'Switch': 'ATK Mechanical Switch',
                'Keycap': 'PBT cao cấp chống bóng',
                'Dung lượng pin': '4000mAh',
                'Đèn nền': 'RGB nhiều chế độ',
                'Kết nối': '2.4GHz Wireless / USB-C'
            }
        },
        {
            id: 'rs5-lite',
            name: 'ATK RS5 Lite',
            category: 'keyboard',
            layout: '65',
            conn: 'wired',
            switch: 'mechanical',
            cat: 'Layout 65% · Entry-level',
            specs: '65% · Có dây · RGB rực rỡ · Nhỏ gọn',
            price: 749000,
            oldPrice: 999000,
            img: 'images/rs5.jpg',
            badge: 'Giảm Giá',
            url: 'product-x1v2.html?id=rs5-lite',
            order: 5,
            featured: false,
            description: 'Lựa chọn bàn phím cơ tối ưu ngân sách với thiết kế 65% nhỏ gọn, đèn nền RGB rực rỡ và cảm giác gõ mượt mà ngay khi mở hộp.',
            details: {
                'Layout': '65% (68 phím)',
                'Switch': 'Mechanical Red / Brown',
                'Keycap': 'ABS Doubleshot xuyên LED',
                'Đèn nền': 'RGB 18 hiệu ứng',
                'Trọng lượng': '620g',
                'Kết nối': 'USB-C có dây'
            }
        },
        {
            id: 'rs6-plus',
            name: 'ATK RS6+',
            category: 'keyboard',
            layout: '65',
            conn: 'wired',
            switch: 'magnetic',
            cat: 'Aluminum CNC · Magnetic Switch',
            specs: 'Vỏ nhôm CNC · Magnetic Switch · Hot-swap · RGB',
            price: 2690000,
            oldPrice: null,
            img: 'images/rs6-plus.jpg',
            badge: null,
            url: 'product-x1v2.html?id=rs6-plus',
            order: 6,
            featured: false,
            description: 'Khung vỏ nhôm CNC nguyên khối siêu chắc chắn kết hợp switch từ tính Hall Effect tốc độ cao, tạo nên trải nghiệm gõ cao cấp và chuẩn xác tuyệt đối.',
            details: {
                'Layout': '65% (68 phím)',
                'Chất liệu vỏ': 'Nhôm CNC nguyên khối',
                'Switch': 'Magnetic Switch HE',
                'Rapid Trigger': '0.02mm tùy chỉnh',
                'Hot-swap': 'Có',
                'Kết nối': 'USB-C 8000Hz'
            }
        }
    ];

    function escapeHtml(str) {
        return String(str == null ? '' : str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function formatPrice(value) {
        return (Number(value) || 0).toLocaleString('vi-VN') + 'đ';
    }

    function readLocal() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            const list = raw ? JSON.parse(raw) : [];
            return Array.isArray(list) ? list : [];
        } catch (err) {
            return [];
        }
    }

    function writeLocal(list) {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
            localStorage.setItem(UPDATED_KEY, String(Date.now()));
            localStorage.setItem(VERSION_KEY, CATALOG_VERSION);
        } catch (err) {
            /* localStorage đầy hoặc bị chặn - bỏ qua */
        }
    }

    function isValid(list) {
        return Array.isArray(list) && list.length > 0 && list.every(p => p && p.id && p.name);
    }

    function syncFromJson(silent) {
        return fetch(SOURCE_URL, { cache: 'no-store' })
            .then(res => {
                if (!res.ok) throw new Error('HTTP ' + res.status);
                return res.json();
            })
            .then(list => {
                if (!isValid(list)) throw new Error('products.json không hợp lệ');
                writeLocal(list);
                if (!silent) {
                    document.dispatchEvent(new CustomEvent('atk:products-ready', { detail: { products: list } }));
                }
                return list;
            })
            .catch(() => {
                const cached = readLocal();
                if (isValid(cached)) return cached;
                writeLocal(FALLBACK_PRODUCTS);
                if (!silent) {
                    document.dispatchEvent(new CustomEvent('atk:products-ready', { detail: { products: FALLBACK_PRODUCTS } }));
                }
                return FALLBACK_PRODUCTS;
            });
    }

    function initCatalog() {
        const existing = readLocal();
        let savedVersion = null;
        try {
            savedVersion = localStorage.getItem(VERSION_KEY);
        } catch (err) {
            savedVersion = null;
        }

        // Ưu tiên đọc trực tiếp từ localStorage nếu đã có dữ liệu hợp lệ cùng phiên bản
        if (isValid(existing) && savedVersion === CATALOG_VERSION) {
            return Promise.resolve(existing);
        }

        return syncFromJson(true);
    }

    const ready = initCatalog();

    function all(category) {
        const list = readLocal();
        const filtered = category ? list.filter(p => p.category === category) : list;
        return filtered.slice().sort((a, b) => (Number(a.order) || 999) - (Number(b.order) || 999));
    }

    function get(id) {
        if (!id) return null;
        const list = readLocal();
        return list.find(p => p.id === id) || list.find(p => p.name === id) || null;
    }

    function getDetailUrl(product) {
        if (!product) return 'product-x1v2.html';
        return 'product-x1v2.html?id=' + encodeURIComponent(product.id);
    }

    function getBadgeClass(badge) {
        const normalized = String(badge || '').toLowerCase();
        if (normalized.includes('giảm') || normalized.includes('sale')) return 'badge-sale';
        if (normalized.includes('mới') || normalized.includes('new')) return 'badge-new';
        return '';
    }

    function renderCard(product, options) {
        const opts = options || {};
        const detailUrl = getDetailUrl(product);
        const isFav = Boolean(window.ATKWishlist && window.ATKWishlist.has(product.id));
        const badgeHtml = product.badge
            ? `<span class="atk-product-badge ${getBadgeClass(product.badge)}">${escapeHtml(product.badge)}</span>`
            : '';
        const oldPriceHtml = product.oldPrice && Number(product.oldPrice) > Number(product.price)
            ? `<span class="atk-price-old">${formatPrice(product.oldPrice)}</span>`
            : '';
        const cardExtraClass = opts.cardClass ? ' ' + opts.cardClass : '';
        const titleTag = opts.titleTag || 'h3';
        const showAddLabel = opts.showAddLabel !== false;
        const openCartAttr = opts.openCartOnAdd === false ? ' data-open-cart="false"' : '';

        return `
            <div class="atk-product-card${cardExtraClass}" data-product-id="${escapeHtml(product.id)}" data-cat="${escapeHtml(product.category || '')}">
                ${badgeHtml}
                <button type="button"
                        class="atk-wishlist-btn btn-toggle-wishlist${isFav ? ' active' : ''}"
                        data-id="${escapeHtml(product.id)}"
                        aria-label="${isFav ? 'Bỏ yêu thích' : 'Thêm vào yêu thích'}"
                        aria-pressed="${isFav ? 'true' : 'false'}"
                        title="${isFav ? 'Bỏ khỏi yêu thích' : 'Thêm vào yêu thích'}">
                    <i class="bi ${isFav ? 'bi-heart-fill' : 'bi-heart'}"></i>
                </button>
                <div class="atk-product-media">
                    <img src="${escapeHtml(product.img)}" alt="${escapeHtml(product.name)}" loading="lazy">
                    <div class="atk-product-overlay">
                        <a href="${detailUrl}" class="atk-quick-btn">Xem Chi Tiết</a>
                    </div>
                </div>
                <div class="atk-product-body">
                    <div class="atk-product-cat">${escapeHtml(product.cat || '')}</div>
                    <${titleTag} class="atk-product-name">
                        <a href="${detailUrl}" class="atk-product-title-link">${escapeHtml(product.name)}</a>
                    </${titleTag}>
                    <p class="atk-product-specs">${escapeHtml(product.specs || '')}</p>
                    <div class="atk-price-row">
                        <span class="atk-price">${formatPrice(product.price)}</span>
                        ${oldPriceHtml}
                    </div>
                    <div class="d-flex gap-2">
                        <button type="button"
                                class="atk-btn-ghost ${showAddLabel ? 'flex-grow-1' : ''} btn-add-cart"
                                data-id="${escapeHtml(product.id)}"
                                data-name="${escapeHtml(product.name)}"
                                data-price="${Number(product.price) || 0}"
                                data-img="${escapeHtml(product.img)}"${openCartAttr}
                                title="Thêm vào giỏ hàng">
                            <i class="bi bi-cart-plus"></i>${showAddLabel ? ' Thêm Giỏ' : ''}
                        </button>
                        <button type="button"
                                class="atk-btn-primary flex-grow-1 btn-add-cart"
                                data-id="${escapeHtml(product.id)}"
                                data-name="${escapeHtml(product.name)}"
                                data-price="${Number(product.price) || 0}"
                                data-img="${escapeHtml(product.img)}"
                                data-open-cart="true">
                            Mua Ngay
                        </button>
                    </div>
                </div>
            </div>
        `;
    }

    function save(list) {
        if (isValid(list)) writeLocal(list);
        const updated = all();
        document.dispatchEvent(new CustomEvent('atk:products-ready', { detail: { products: updated } }));
        return updated;
    }

    function reset() {
        try {
            localStorage.removeItem(STORAGE_KEY);
            localStorage.removeItem(UPDATED_KEY);
            localStorage.removeItem(VERSION_KEY);
        } catch (err) { /* ignore */ }
        return syncFromJson(false);
    }

    window.ATKProducts = {
        all,
        get,
        save,
        reset,
        syncFromJson,
        ready,
        formatPrice,
        getDetailUrl,
        renderCard,
        escapeHtml,
        STORAGE_KEY
    };

    ready.then(list => {
        if (list.length) {
            document.dispatchEvent(new CustomEvent('atk:products-ready', { detail: { products: list } }));
        }
    });
})();
