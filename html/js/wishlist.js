/**
 * ATK Gear - Wishlist / Favorites Manager (LocalStorage)
 * Lưu danh sách sản phẩm yêu thích vào localStorage["atk_wishlist"].
 */
(function () {
    'use strict';

    const STORAGE_KEY = 'atk_wishlist';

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

    function readRaw() {
        try {
            const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
            return Array.isArray(parsed) ? parsed : [];
        } catch (err) {
            return [];
        }
    }

    function writeRaw(list) {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
        } catch (err) {
            /* localStorage bị chặn hoặc đầy */
        }
    }

    function getAll() {
        const raw = readRaw();
        return raw
            .map(entry => {
                const id = typeof entry === 'string' ? entry : (entry && entry.id);
                const latest = (window.ATKProducts && id) ? window.ATKProducts.get(id) : null;
                if (latest) {
                    return {
                        id: latest.id,
                        name: latest.name,
                        price: Number(latest.price) || 0,
                        oldPrice: latest.oldPrice ? Number(latest.oldPrice) : null,
                        img: latest.img,
                        cat: latest.cat || '',
                        category: latest.category || '',
                        addedAt: (entry && entry.addedAt) || new Date().toISOString()
                    };
                }
                if (entry && typeof entry === 'object' && entry.id && entry.name) {
                    return entry;
                }
                return null;
            })
            .filter(Boolean);
    }

    function has(id) {
        if (!id) return false;
        return readRaw().some(entry => (typeof entry === 'string' ? entry === id : entry && entry.id === id));
    }

    function showToast(msg) {
        if (typeof window.showCartToast === 'function') {
            window.showCartToast(msg);
            return;
        }
        let toast = document.getElementById('atkToast');
        let toastText = document.getElementById('atkToastText');
        if (!toast) {
            toast = document.createElement('div');
            toast.id = 'atkToast';
            toast.className = 'atk-toast';
            toast.innerHTML = '<i class="bi bi-check-circle-fill text-danger"></i><span id="atkToastText"></span>';
            document.body.appendChild(toast);
            toastText = document.getElementById('atkToastText');
        }
        if (toast && toastText) {
            toastText.textContent = msg;
            toast.classList.add('show');
            clearTimeout(window.__atkWishlistToastTimer);
            window.__atkWishlistToastTimer = setTimeout(() => toast.classList.remove('show'), 3200);
        }
    }

    function notifyUpdated() {
        updateWishlistBadges();
        syncButtons();
        renderOffcanvas();
        document.dispatchEvent(new CustomEvent('atk:wishlist-updated', { detail: { items: getAll() } }));
    }

    function toggle(productOrId) {
        const id = typeof productOrId === 'string' ? productOrId : (productOrId && productOrId.id);
        if (!id) return false;

        const list = readRaw();
        const idx = list.findIndex(entry => (typeof entry === 'string' ? entry === id : entry && entry.id === id));

        if (idx >= 0) {
            const removed = list[idx];
            const removedName = (typeof removed === 'object' && removed.name)
                || (window.ATKProducts && window.ATKProducts.get(id)?.name)
                || 'sản phẩm';
            list.splice(idx, 1);
            writeRaw(list);
            notifyUpdated();
            showToast(`Đã bỏ "${removedName}" khỏi danh sách yêu thích`);
            return false;
        }

        const fromCatalog = window.ATKProducts ? window.ATKProducts.get(id) : null;
        const src = fromCatalog || (typeof productOrId === 'object' ? productOrId : null);
        if (!src || !src.name) return false;

        list.unshift({
            id: src.id,
            name: src.name,
            price: Number(src.price) || 0,
            oldPrice: src.oldPrice ? Number(src.oldPrice) : null,
            img: src.img || '',
            cat: src.cat || '',
            category: src.category || '',
            addedAt: new Date().toISOString()
        });
        writeRaw(list);
        notifyUpdated();
        showToast(`Đã thêm "${src.name}" vào danh sách yêu thích`);
        return true;
    }

    function remove(id) {
        if (!id) return;
        const list = readRaw();
        const idx = list.findIndex(entry => (typeof entry === 'string' ? entry === id : entry && entry.id === id));
        if (idx === -1) return;
        const removed = list[idx];
        const removedName = (typeof removed === 'object' && removed.name) || 'sản phẩm';
        list.splice(idx, 1);
        writeRaw(list);
        notifyUpdated();
        showToast(`Đã xóa "${removedName}" khỏi yêu thích`);
    }

    function clear() {
        writeRaw([]);
        notifyUpdated();
        showToast('Đã xóa toàn bộ danh sách yêu thích');
    }

    function updateWishlistBadges() {
        const count = getAll().length;
        document.querySelectorAll('.wishlist-count').forEach(el => {
            el.textContent = count;
            el.style.display = count > 0 ? 'inline-block' : 'none';
        });
    }

    function syncButtons() {
        document.querySelectorAll('.btn-toggle-wishlist').forEach(btn => {
            const id = btn.dataset.id;
            const active = has(id);
            btn.classList.toggle('active', active);
            btn.setAttribute('aria-pressed', active ? 'true' : 'false');
            btn.setAttribute('title', active ? 'Bỏ khỏi yêu thích' : 'Thêm vào yêu thích');
            btn.setAttribute('aria-label', active ? 'Bỏ yêu thích' : 'Thêm vào yêu thích');

            const icon = btn.querySelector('i');
            if (icon) {
                icon.className = active ? 'bi bi-heart-fill' : 'bi bi-heart';
            }
            const label = btn.querySelector('.wishlist-btn-label');
            if (label) {
                label.textContent = active ? 'Đã Yêu Thích' : 'Yêu Thích';
            }
        });
    }

    function ensureNavbarButton() {
        if (document.querySelector('[data-bs-target="#wishlistOffcanvas"]')) return;
        const navList = document.querySelector('.atk-navbar .navbar-nav');
        if (!navList) return;

        const li = document.createElement('li');
        li.className = 'nav-item ms-lg-2 mt-2 mt-lg-0';
        li.innerHTML = `
            <button type="button" class="atk-cart-btn atk-wishlist-nav-btn position-relative" data-bs-toggle="offcanvas" data-bs-target="#wishlistOffcanvas" aria-label="Sản phẩm yêu thích" title="Sản phẩm yêu thích">
                <i class="bi bi-heart"></i>
                <span class="wishlist-count badge bg-danger rounded-pill position-absolute top-0 start-100 translate-middle" style="display:none;">0</span>
            </button>
        `;

        const cartBtn = navList.querySelector('[data-bs-target="#cartOffcanvas"]');
        if (cartBtn && cartBtn.closest('li')) {
            navList.insertBefore(li, cartBtn.closest('li'));
        } else {
            navList.appendChild(li);
        }
    }

    function ensureOffcanvas() {
        if (document.getElementById('wishlistOffcanvas')) return;
        const wrap = document.createElement('div');
        wrap.innerHTML = `
            <div class="offcanvas offcanvas-end atk-offcanvas" tabindex="-1" id="wishlistOffcanvas" aria-labelledby="wishlistOffcanvasLabel">
                <div class="offcanvas-header">
                    <h5 class="offcanvas-title fw-bold" id="wishlistOffcanvasLabel">
                        <i class="bi bi-heart-fill text-danger me-2"></i>Yêu Thích
                        <span id="wishlistHeaderCount" class="small fw-normal ms-1" style="color: var(--atk-muted);">(0)</span>
                    </h5>
                    <button type="button" class="btn-close" data-bs-dismiss="offcanvas" aria-label="Close"></button>
                </div>
                <div class="offcanvas-body d-flex flex-column">
                    <div id="wishlistEmpty" class="text-center py-5 my-auto" style="color: var(--atk-muted);">
                        <i class="bi bi-heart fs-1 d-block mb-2 opacity-50"></i>
                        <div class="mb-2">Chưa có sản phẩm yêu thích nào</div>
                        <div class="small">Nhấn biểu tượng trái tim trên sản phẩm để lưu lại.</div>
                    </div>
                    <div id="wishlistItems" class="flex-grow-1 overflow-auto"></div>
                    <div id="wishlistFooter" class="pt-3 mt-3 border-top border-secondary border-opacity-25 d-none">
                        <div class="d-grid gap-2">
                            <button type="button" id="wishlistAddAllBtn" class="atk-btn-primary w-100 py-2">
                                <i class="bi bi-cart-plus"></i> Thêm Tất Cả Vào Giỏ
                            </button>
                            <button type="button" id="wishlistClearBtn" class="atk-btn-ghost w-100 py-2">
                                <i class="bi bi-trash3"></i> Xóa Danh Sách Yêu Thích
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;
        document.body.appendChild(wrap.firstElementChild);

        document.getElementById('wishlistAddAllBtn').addEventListener('click', () => {
            const items = getAll();
            if (!items.length || typeof window.addToCart !== 'function') return;
            items.forEach(item => {
                window.addToCart({
                    id: item.id,
                    name: item.name,
                    price: item.price,
                    img: item.img,
                    category: item.category,
                    qty: 1
                }, undefined, undefined, 1, { openOffcanvas: false, silent: true });
            });
            showToast(`Đã thêm ${items.length} sản phẩm yêu thích vào giỏ hàng!`);
            const wlEl = document.getElementById('wishlistOffcanvas');
            const cartEl = document.getElementById('cartOffcanvas');
            if (wlEl && window.bootstrap) {
                const inst = bootstrap.Offcanvas.getInstance(wlEl);
                if (inst) inst.hide();
            }
            if (cartEl && window.bootstrap && !document.body.dataset.cartPage) {
                bootstrap.Offcanvas.getOrCreateInstance(cartEl).show();
            }
        });

        document.getElementById('wishlistClearBtn').addEventListener('click', () => {
            clear();
        });
    }

    function renderOffcanvas() {
        const listEl = document.getElementById('wishlistItems');
        const emptyEl = document.getElementById('wishlistEmpty');
        const footerEl = document.getElementById('wishlistFooter');
        const headerCount = document.getElementById('wishlistHeaderCount');
        if (!listEl) return;

        const items = getAll();
        if (headerCount) headerCount.textContent = `(${items.length})`;

        if (items.length === 0) {
            listEl.innerHTML = '';
            if (emptyEl) emptyEl.style.display = 'block';
            if (footerEl) footerEl.classList.add('d-none');
            return;
        }

        if (emptyEl) emptyEl.style.display = 'none';
        if (footerEl) footerEl.classList.remove('d-none');

        listEl.innerHTML = items.map(item => {
            const detailUrl = window.ATKProducts
                ? window.ATKProducts.getDetailUrl(item)
                : ('product-x1v2.html?id=' + encodeURIComponent(item.id));
            return `
                <div class="atk-cart-item">
                    <a href="${detailUrl}" class="flex-shrink-0">
                        <img src="${escapeHtml(item.img)}" alt="${escapeHtml(item.name)}" class="atk-cart-thumb">
                    </a>
                    <div class="flex-grow-1 min-w-0">
                        <a href="${detailUrl}" class="fw-semibold small text-white text-truncate d-block text-decoration-none">${escapeHtml(item.name)}</a>
                        <div class="fw-bold small mt-1" style="color: var(--atk-red);">${formatPrice(item.price)}</div>
                        <div class="d-flex align-items-center gap-2 mt-2">
                            <button type="button"
                                    class="atk-btn-primary py-1 px-2 btn-add-cart"
                                    style="font-size: 0.72rem;"
                                    data-id="${escapeHtml(item.id)}"
                                    data-name="${escapeHtml(item.name)}"
                                    data-price="${Number(item.price) || 0}"
                                    data-img="${escapeHtml(item.img)}"
                                    data-open-cart="false">
                                <i class="bi bi-cart-plus"></i> Thêm Giỏ
                            </button>
                            <button type="button"
                                    class="atk-qty-btn btn-remove-wishlist"
                                    data-id="${escapeHtml(item.id)}"
                                    title="Bỏ yêu thích"
                                    aria-label="Bỏ yêu thích"
                                    style="color: var(--atk-red);">
                                <i class="bi bi-trash3"></i>
                            </button>
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    }

    document.addEventListener('click', (e) => {
        const toggleBtn = e.target.closest('.btn-toggle-wishlist');
        if (toggleBtn) {
            e.preventDefault();
            const id = toggleBtn.dataset.id;
            toggle({
                id,
                name: toggleBtn.dataset.name,
                price: Number(toggleBtn.dataset.price) || 0,
                img: toggleBtn.dataset.img
            });
            return;
        }

        const removeBtn = e.target.closest('.btn-remove-wishlist');
        if (removeBtn) {
            e.preventDefault();
            remove(removeBtn.dataset.id);
        }
    });

    window.addEventListener('storage', (e) => {
        if (e.key === STORAGE_KEY || e.key === 'atk_products') {
            notifyUpdated();
        }
    });

    document.addEventListener('atk:products-ready', () => {
        notifyUpdated();
    });

    document.addEventListener('DOMContentLoaded', () => {
        ensureNavbarButton();
        ensureOffcanvas();
        updateWishlistBadges();
        syncButtons();
        renderOffcanvas();
    });

    window.ATKWishlist = {
        STORAGE_KEY,
        getAll,
        has,
        toggle,
        remove,
        clear,
        syncButtons,
        renderOffcanvas,
        updateWishlistBadges
    };
})();
