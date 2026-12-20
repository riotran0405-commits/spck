/**
 * ATK Gear - Cart & Checkout Delivery Integration (LocalStorage)
 * Lưu trữ giỏ hàng trong localStorage["cart"] với đầy đủ CRUD:
 * Thêm, hiển thị đúng sản phẩm đã thêm, sửa số lượng (+/- hoặc nhập trực tiếp), xóa từng món / xóa tất cả.
 */
(function () {
    'use strict';

    const CART_KEY = 'cart';
    const FREE_SHIP_THRESHOLD = 1000000;
    const SHIPPING_FEE = 30000;
    const MAX_QTY = 99;

    function escapeCartHtml(str) {
        return String(str == null ? '' : str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function formatPrice(value) {
        return (Number(value) || 0).toLocaleString('vi-VN') + 'đ';
    }

    function normalizeItem(raw) {
        if (!raw || typeof raw !== 'object') return null;
        const catalogMatch = window.ATKProducts
            ? (window.ATKProducts.get(raw.id) || window.ATKProducts.get(raw.name))
            : null;
        const id = raw.id || (catalogMatch ? catalogMatch.id : String(raw.name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-'));
        const name = raw.name || (catalogMatch ? catalogMatch.name : '');
        const price = Number(raw.price) || (catalogMatch ? Number(catalogMatch.price) : 0);
        const img = raw.img || (catalogMatch ? catalogMatch.img : '');
        const category = raw.category || (catalogMatch ? catalogMatch.category : '');
        const qty = Math.min(MAX_QTY, Math.max(1, parseInt(raw.qty, 10) || 1));
        if (!name || price <= 0) return null;
        return { id, name, price, img, category, qty };
    }

    function loadCart() {
        try {
            const parsed = JSON.parse(localStorage.getItem(CART_KEY) || '[]');
            if (!Array.isArray(parsed)) return [];
            return parsed.map(normalizeItem).filter(Boolean);
        } catch (err) {
            return [];
        }
    }

    let cart = loadCart();

    function saveCart() {
        try {
            localStorage.setItem(CART_KEY, JSON.stringify(cart));
        } catch (err) {
            /* ignore quota errors */
        }
    }

    function getCart() {
        cart = loadCart();
        return cart.slice();
    }

    function getSummary() {
        const items = getCart();
        const itemCount = items.reduce((sum, item) => sum + (Number(item.qty) || 0), 0);
        const subtotal = items.reduce((sum, item) => sum + (Number(item.price) || 0) * (Number(item.qty) || 0), 0);
        const shippingFee = subtotal === 0 ? 0 : (subtotal >= FREE_SHIP_THRESHOLD ? 0 : SHIPPING_FEE);
        const total = subtotal + shippingFee;
        const freeShipRemaining = Math.max(0, FREE_SHIP_THRESHOLD - subtotal);
        return { items, itemCount, subtotal, shippingFee, total, freeShipRemaining };
    }

    function ensureToast() {
        let toast = document.getElementById('atkToast');
        if (!toast) {
            toast = document.createElement('div');
            toast.id = 'atkToast';
            toast.className = 'atk-toast';
            toast.innerHTML = '<i class="bi bi-check-circle-fill text-danger"></i><span id="atkToastText"></span>';
            document.body.appendChild(toast);
        }
        return toast;
    }

    function showCartToast(msg) {
        const toast = ensureToast();
        const toastText = document.getElementById('atkToastText');
        if (toast && toastText) {
            toastText.textContent = msg;
            toast.classList.add('show');
            clearTimeout(window.__atkCartToastTimer);
            window.__atkCartToastTimer = setTimeout(() => toast.classList.remove('show'), 3200);
        }
    }

    function updateCartCount() {
        const count = cart.reduce((sum, item) => sum + (Number(item.qty) || 0), 0);
        document.querySelectorAll('.cart-count').forEach(el => {
            el.textContent = count;
            el.style.display = count > 0 ? 'inline-block' : 'none';
        });
    }

    function notifyCartUpdated() {
        updateCartCount();
        renderCart();
        document.dispatchEvent(new CustomEvent('atk:cart-updated', { detail: getSummary() }));
    }

    function ensureNavbarCartButton() {
        if (document.querySelector('[data-bs-target="#cartOffcanvas"]')) return;
        const navList = document.querySelector('.atk-navbar .navbar-nav');
        if (!navList) return;

        const li = document.createElement('li');
        li.className = 'nav-item ms-lg-2 mt-2 mt-lg-0';
        li.innerHTML = `
            <button type="button" class="atk-cart-btn position-relative" data-bs-toggle="offcanvas" data-bs-target="#cartOffcanvas" aria-label="Giỏ hàng" title="Giỏ hàng">
                <i class="bi bi-cart3"></i>
                <span class="cart-count badge bg-danger rounded-pill position-absolute top-0 start-100 translate-middle" style="display:none;">0</span>
            </button>
        `;
        navList.appendChild(li);
    }

    function ensureCartOffcanvas() {
        if (document.getElementById('cartOffcanvas')) return;
        const wrap = document.createElement('div');
        wrap.innerHTML = `
            <div class="offcanvas offcanvas-end atk-offcanvas" tabindex="-1" id="cartOffcanvas" aria-labelledby="cartOffcanvasLabel">
                <div class="offcanvas-header">
                    <h5 class="offcanvas-title fw-bold" id="cartOffcanvasLabel">
                        <i class="bi bi-cart3 text-danger me-2"></i>Giỏ Hàng
                    </h5>
                    <button type="button" class="btn-close" data-bs-dismiss="offcanvas" aria-label="Close"></button>
                </div>
                <div class="offcanvas-body d-flex flex-column">
                    <div id="cartEmpty" class="text-center py-5 my-auto" style="color: var(--atk-muted);">
                        <i class="bi bi-cart3 fs-1 d-block mb-2 opacity-50"></i>
                        Giỏ hàng của bạn đang trống
                    </div>
                    <div id="cartItems" class="flex-grow-1 overflow-auto"></div>
                    <div class="pt-3 mt-3 border-top border-secondary border-opacity-25">
                        <div class="d-flex justify-content-between align-items-center mb-3">
                            <span style="color: var(--atk-muted);">Tổng cộng:</span>
                            <span id="cartTotal" class="fw-bold fs-5" style="color: var(--atk-ink);">0đ</span>
                        </div>
                        <button id="cartCheckoutBtn" class="atk-btn-primary w-100 py-2">Thanh Toán Ngay</button>
                    </div>
                </div>
            </div>
        `;
        document.body.appendChild(wrap.firstElementChild);
    }

    function ensureOffcanvasExtras() {
        const checkoutBtn = document.getElementById('cartCheckoutBtn');
        if (checkoutBtn && !document.getElementById('cartViewFullLink')) {
            const viewLink = document.createElement('a');
            viewLink.id = 'cartViewFullLink';
            viewLink.href = 'cart.html';
            viewLink.className = 'atk-btn-ghost w-100 py-2 mb-2';
            viewLink.innerHTML = '<i class="bi bi-bag"></i> Xem Giỏ Hàng Chi Tiết';
            checkoutBtn.parentNode.insertBefore(viewLink, checkoutBtn);
        }

        const itemsEl = document.getElementById('cartItems');
        if (itemsEl && !document.getElementById('cartToolbar')) {
            const toolbar = document.createElement('div');
            toolbar.id = 'cartToolbar';
            toolbar.className = 'd-none justify-content-between align-items-center pb-2 mb-1 border-bottom border-secondary border-opacity-25';
            toolbar.innerHTML = `
                <span class="small" style="color: var(--atk-muted);">Đã chọn <strong id="cartItemCountLabel" class="text-white">0</strong> sản phẩm</span>
                <button type="button" class="btn btn-link btn-sm p-0 text-decoration-none atk-cart-clear" style="color: var(--atk-red); font-size: 0.78rem;">
                    <i class="bi bi-trash3"></i> Xóa tất cả
                </button>
            `;
            itemsEl.parentNode.insertBefore(toolbar, itemsEl);
        }
    }

    function renderCart() {
        const list = document.getElementById('cartItems');
        const total = document.getElementById('cartTotal');
        const empty = document.getElementById('cartEmpty');
        const toolbar = document.getElementById('cartToolbar');
        const countLabel = document.getElementById('cartItemCountLabel');
        const checkoutPanel = document.getElementById('cartCheckoutFormWrap');
        const checkoutBtn = document.getElementById('cartCheckoutBtn');
        if (!list) return;

        cart = loadCart();
        list.innerHTML = '';

        if (cart.length === 0) {
            if (empty) empty.style.display = 'block';
            if (toolbar) {
                toolbar.classList.add('d-none');
                toolbar.classList.remove('d-flex');
            }
            if (total) total.textContent = '0đ';
            if (checkoutPanel) checkoutPanel.classList.add('d-none');
            if (checkoutBtn) checkoutBtn.classList.remove('d-none');
            return;
        }

        if (empty) empty.style.display = 'none';
        if (toolbar) {
            toolbar.classList.remove('d-none');
            toolbar.classList.add('d-flex');
        }

        const summary = getSummary();
        if (countLabel) countLabel.textContent = String(summary.itemCount);

        list.innerHTML = cart.map((item, index) => {
            const price = Number(item.price) || 0;
            const qty = Number(item.qty) || 1;
            const detailUrl = window.ATKProducts
                ? window.ATKProducts.getDetailUrl(item)
                : ('product-x1v2.html?id=' + encodeURIComponent(item.id || ''));
            return `
                <div class="atk-cart-item" data-cart-index="${index}" data-product-id="${escapeCartHtml(item.id)}">
                    <a href="${detailUrl}" class="flex-shrink-0">
                        <img src="${escapeCartHtml(item.img)}" alt="${escapeCartHtml(item.name)}" class="atk-cart-thumb">
                    </a>
                    <div class="flex-grow-1 min-w-0">
                        <a href="${detailUrl}" class="fw-semibold small text-white text-truncate d-block text-decoration-none">${escapeCartHtml(item.name)}</a>
                        <div class="atk-cart-item-unit">${formatPrice(price)} / sp</div>
                        <div class="fw-bold small mt-1" style="color: var(--atk-red);">${formatPrice(price * qty)}</div>
                        <div class="atk-qty-group mt-2">
                            <button type="button" class="atk-qty-btn atk-cart-qty-dec" data-index="${index}" aria-label="Giảm số lượng">−</button>
                            <input type="number" class="atk-qty-input atk-cart-qty-input" data-index="${index}" min="1" max="${MAX_QTY}" value="${qty}" aria-label="Số lượng">
                            <button type="button" class="atk-qty-btn atk-cart-qty-inc" data-index="${index}" aria-label="Tăng số lượng">+</button>
                        </div>
                    </div>
                    <button type="button" class="atk-qty-btn atk-cart-remove" data-index="${index}" title="Xóa sản phẩm" aria-label="Xóa sản phẩm" style="color: var(--atk-red);">
                        <i class="bi bi-trash3"></i>
                    </button>
                </div>
            `;
        }).join('');

        if (total) total.textContent = formatPrice(summary.subtotal);
    }

    function resolveProductInput(productOrName, price, img, qty) {
        let candidate = null;
        if (productOrName && typeof productOrName === 'object') {
            candidate = Object.assign({}, productOrName);
        } else if (typeof productOrName === 'string') {
            const fromCatalog = window.ATKProducts ? window.ATKProducts.get(productOrName) : null;
            if (fromCatalog && price === undefined) {
                candidate = Object.assign({}, fromCatalog);
            } else {
                candidate = {
                    id: fromCatalog ? fromCatalog.id : undefined,
                    name: productOrName,
                    price: parseInt(price, 10) || (fromCatalog ? fromCatalog.price : 0),
                    img: img || (fromCatalog ? fromCatalog.img : ''),
                    category: fromCatalog ? fromCatalog.category : ''
                };
            }
        }
        if (!candidate) return null;

        const catalogItem = window.ATKProducts
            ? (window.ATKProducts.get(candidate.id) || window.ATKProducts.get(candidate.name))
            : null;
        const resolvedQty = Math.min(MAX_QTY, Math.max(1, parseInt(candidate.qty || qty, 10) || 1));

        return normalizeItem({
            id: (catalogItem && catalogItem.id) || candidate.id,
            name: (catalogItem && catalogItem.name) || candidate.name,
            price: (catalogItem && catalogItem.price) || candidate.price,
            img: (catalogItem && catalogItem.img) || candidate.img,
            category: (catalogItem && catalogItem.category) || candidate.category || '',
            qty: resolvedQty
        });
    }

    function addToCart(productOrName, price, img, qty, options) {
        const opts = options || {};
        const item = resolveProductInput(productOrName, price, img, qty);
        if (!item) return false;

        cart = loadCart();
        const found = cart.find(entry => (entry.id && item.id && entry.id === item.id) || entry.name === item.name);
        if (found) {
            found.qty = Math.min(MAX_QTY, (Number(found.qty) || 1) + item.qty);
            found.id = item.id;
            found.price = item.price;
            found.img = item.img || found.img;
            found.category = item.category || found.category;
        } else {
            cart.push(item);
        }

        saveCart();
        notifyCartUpdated();

        const successBox = document.getElementById('cartOrderSuccess');
        if (successBox) successBox.classList.add('d-none');

        if (!opts.silent) {
            showCartToast(`Đã thêm "${item.name}" (x${item.qty}) vào giỏ hàng`);
        }

        const shouldOpen = opts.openOffcanvas !== false && !document.body.dataset.cartPage;
        if (shouldOpen) {
            const offcanvasEl = document.getElementById('cartOffcanvas');
            if (offcanvasEl && window.bootstrap) {
                bootstrap.Offcanvas.getOrCreateInstance(offcanvasEl).show();
            }
        }
        return true;
    }

    function changeQty(index, delta) {
        cart = loadCart();
        const idx = Number(index);
        if (!cart[idx]) return;
        const targetName = cart[idx].name;
        const nextQty = (Number(cart[idx].qty) || 1) + Number(delta || 0);
        if (nextQty <= 0) {
            cart.splice(idx, 1);
            saveCart();
            notifyCartUpdated();
            showCartToast(`Đã xóa "${targetName}" khỏi giỏ hàng`);
            return;
        }
        cart[idx].qty = Math.min(MAX_QTY, nextQty);
        saveCart();
        notifyCartUpdated();
    }

    function setQty(index, rawValue) {
        cart = loadCart();
        const idx = Number(index);
        if (!cart[idx]) return;
        const parsed = parseInt(rawValue, 10);
        if (isNaN(parsed)) {
            notifyCartUpdated();
            return;
        }
        if (parsed <= 0) {
            const targetName = cart[idx].name;
            cart.splice(idx, 1);
            saveCart();
            notifyCartUpdated();
            showCartToast(`Đã xóa "${targetName}" khỏi giỏ hàng`);
            return;
        }
        cart[idx].qty = Math.min(MAX_QTY, parsed);
        saveCart();
        notifyCartUpdated();
    }

    function removeItem(index) {
        cart = loadCart();
        const idx = Number(index);
        if (!cart[idx]) return;
        const targetName = cart[idx].name;
        cart.splice(idx, 1);
        saveCart();
        notifyCartUpdated();
        showCartToast(`Đã xóa "${targetName}" khỏi giỏ hàng`);
    }

    function clearCart() {
        cart = [];
        saveCart();
        notifyCartUpdated();
        showCartToast('Đã xóa toàn bộ sản phẩm trong giỏ hàng');
    }

    function ensureCheckoutUI() {
        const offcanvasBody = document.querySelector('#cartOffcanvas .offcanvas-body');
        const checkoutBtn = document.getElementById('cartCheckoutBtn');
        if (!offcanvasBody || !checkoutBtn || document.getElementById('cartCheckoutFormWrap')) return;

        const wrap = document.createElement('div');
        wrap.id = 'cartCheckoutFormWrap';
        wrap.className = 'd-none mt-3 pt-3 border-top border-secondary border-opacity-25';
        wrap.innerHTML = `
            <div class="d-flex justify-content-between align-items-center mb-2">
                <span class="fw-bold small text-white"><i class="bi bi-truck text-danger me-1"></i>Thông Tin Giao Hàng</span>
                <button type="button" class="btn btn-link btn-sm text-secondary p-0 text-decoration-none" id="cartCancelCheckout">Đóng</button>
            </div>
            <div id="cartCheckoutError" class="small mb-2 d-none" style="color:#ff6b78;"></div>
            <form id="cartCheckoutForm" novalidate>
                <div class="mb-2">
                    <input type="text" id="chkName" class="atk-input" style="height:40px;padding:0 12px;font-size:0.84rem;" placeholder="Họ và tên người nhận" required>
                </div>
                <div class="mb-2">
                    <input type="tel" id="chkPhone" class="atk-input" style="height:40px;padding:0 12px;font-size:0.84rem;" placeholder="Số điện thoại" required>
                </div>
                <div class="mb-2">
                    <input type="text" id="chkAddress" class="atk-input" style="height:40px;padding:0 12px;font-size:0.84rem;" placeholder="Địa chỉ nhận hàng (Số nhà, Quận, Tỉnh/TP)" required>
                </div>
                <div class="mb-3">
                    <select id="chkPayment" class="form-select atk-select w-100" style="border-radius:12px !important;font-size:0.84rem;">
                        <option value="COD (Thanh toán khi nhận hàng)">Thanh toán khi nhận hàng (COD)</option>
                        <option value="Chuyển khoản QR">Chuyển khoản ngân hàng (QR)</option>
                    </select>
                </div>
                <button type="submit" class="atk-btn-primary w-100 py-2">
                    <i class="bi bi-check2-circle"></i> Xác Nhận Đặt Hàng
                </button>
            </form>
        `;

        const successBox = document.createElement('div');
        successBox.id = 'cartOrderSuccess';
        successBox.className = 'd-none p-3 rounded-4 mt-3 text-center';
        successBox.style.cssText = 'background:rgba(34,197,94,0.1);border:1px solid rgba(34,197,94,0.35);';
        successBox.innerHTML = `
            <i class="bi bi-check-circle-fill fs-2 d-block mb-1" style="color:#15803d;"></i>
            <div class="fw-bold text-white small">Đặt Hàng Thành Công!</div>
            <div class="small mt-1 mb-3" style="color:var(--atk-muted);">Mã đơn: <strong id="cartSuccessCode" class="text-white"></strong></div>
            <a href="orders.html" class="atk-btn-primary w-100 py-2" style="font-size:0.82rem;">
                <i class="bi bi-truck"></i> Theo Dõi Giao Hàng
            </a>
        `;

        const footerBlock = checkoutBtn.closest('div');
        footerBlock.parentNode.insertBefore(wrap, footerBlock);
        footerBlock.parentNode.insertBefore(successBox, footerBlock);

        document.getElementById('cartCancelCheckout').addEventListener('click', () => {
            wrap.classList.add('d-none');
            checkoutBtn.classList.remove('d-none');
        });

        document.getElementById('cartCheckoutForm').addEventListener('submit', (e) => {
            e.preventDefault();
            const errEl = document.getElementById('cartCheckoutError');
            errEl.classList.add('d-none');

            cart = loadCart();
            const user = window.ATKAuth ? window.ATKAuth.getCurrentUser() : null;
            const payload = {
                customerName: document.getElementById('chkName').value,
                email: user ? user.email : '',
                phone: document.getElementById('chkPhone').value,
                address: document.getElementById('chkAddress').value,
                paymentMethod: document.getElementById('chkPayment').value,
                items: cart
            };

            if (window.ATKOrders) {
                const res = window.ATKOrders.createOrder(payload);
                if (!res.success) {
                    errEl.textContent = res.message;
                    errEl.classList.remove('d-none');
                    return;
                }
                cart = [];
                saveCart();
                notifyCartUpdated();
                wrap.classList.add('d-none');
                checkoutBtn.classList.remove('d-none');
                document.getElementById('cartSuccessCode').textContent = res.order.id;
                successBox.classList.remove('d-none');
                showCartToast(`Đặt hàng thành công! Mã đơn ${res.order.id}`);
            } else {
                cart = [];
                saveCart();
                notifyCartUpdated();
                wrap.classList.add('d-none');
                checkoutBtn.classList.remove('d-none');
                showCartToast('Đặt hàng thành công!');
            }
        });
    }

    function checkoutCart() {
        cart = loadCart();
        if (cart.length === 0) {
            showCartToast('Giỏ hàng của bạn đang trống!');
            return;
        }

        ensureCheckoutUI();
        const wrap = document.getElementById('cartCheckoutFormWrap');
        const checkoutBtn = document.getElementById('cartCheckoutBtn');
        const successBox = document.getElementById('cartOrderSuccess');

        if (successBox) successBox.classList.add('d-none');
        if (wrap && checkoutBtn) {
            const user = window.ATKAuth ? window.ATKAuth.getCurrentUser() : null;
            const nameEl = document.getElementById('chkName');
            const phoneEl = document.getElementById('chkPhone');
            if (user) {
                if (nameEl && !nameEl.value) nameEl.value = user.name || '';
                if (phoneEl && !phoneEl.value) phoneEl.value = user.phone || '';
            }
            wrap.classList.remove('d-none');
            checkoutBtn.classList.add('d-none');
        }
    }

    // Event delegation toàn trang cho mọi nút giỏ hàng (kể cả phần tử render động)
    document.addEventListener('click', (e) => {
        const addBtn = e.target.closest('.btn-add-cart');
        if (addBtn) {
            e.preventDefault();
            const qty = parseInt(addBtn.dataset.qty, 10) || 1;
            const openOffcanvas = addBtn.dataset.openCart !== 'false';
            addToCart({
                id: addBtn.dataset.id,
                name: addBtn.dataset.name,
                price: parseInt(addBtn.dataset.price, 10) || 0,
                img: addBtn.dataset.img,
                qty
            }, undefined, undefined, qty, { openOffcanvas });
            return;
        }

        const decBtn = e.target.closest('.atk-cart-qty-dec');
        if (decBtn) {
            e.preventDefault();
            changeQty(decBtn.dataset.index, -1);
            return;
        }

        const incBtn = e.target.closest('.atk-cart-qty-inc');
        if (incBtn) {
            e.preventDefault();
            changeQty(incBtn.dataset.index, 1);
            return;
        }

        const removeBtn = e.target.closest('.atk-cart-remove');
        if (removeBtn) {
            e.preventDefault();
            removeItem(removeBtn.dataset.index);
            return;
        }

        const clearBtn = e.target.closest('.atk-cart-clear');
        if (clearBtn) {
            e.preventDefault();
            clearCart();
        }
    });

    document.addEventListener('change', (e) => {
        const qtyInput = e.target.closest('.atk-cart-qty-input');
        if (qtyInput) {
            setQty(qtyInput.dataset.index, qtyInput.value);
        }
    });

    window.addEventListener('storage', (e) => {
        if (e.key === CART_KEY) {
            cart = loadCart();
            notifyCartUpdated();
        }
    });

    document.addEventListener('DOMContentLoaded', () => {
        ensureNavbarCartButton();
        ensureCartOffcanvas();
        ensureOffcanvasExtras();
        ensureCheckoutUI();
        updateCartCount();
        renderCart();

        const checkoutBtn = document.getElementById('cartCheckoutBtn');
        if (checkoutBtn) {
            checkoutBtn.addEventListener('click', checkoutCart);
        }
    });

    // Giữ tương thích toàn cục + cung cấp namespace ATKCart
    window.addToCart = addToCart;
    window.changeQty = changeQty;
    window.setQty = setQty;
    window.removeItem = removeItem;
    window.clearCart = clearCart;
    window.renderCart = renderCart;
    window.updateCartCount = updateCartCount;
    window.showCartToast = showCartToast;
    window.checkoutCart = checkoutCart;

    window.ATKCart = {
        CART_KEY,
        FREE_SHIP_THRESHOLD,
        SHIPPING_FEE,
        MAX_QTY,
        getCart,
        getSummary,
        addToCart,
        changeQty,
        setQty,
        removeItem,
        clearCart,
        renderCart,
        updateCartCount,
        showToast: showCartToast,
        formatPrice
    };
})();
