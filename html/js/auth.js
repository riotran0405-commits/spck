/**
 * ATK Gear - LocalStorage Authentication Manager
 * Quản lý đăng ký, đăng nhập, phiên người dùng và đồng bộ giao diện Navbar.
 */
(function () {
    'use strict';

    const KEYS = {
        USERS: 'atk_users',
        CURRENT_USER: 'atk_current_user',
        REMEMBERED_EMAIL: 'atk_remembered_email'
    };

    const DEFAULT_USERS = [
        {
            id: 'atk_demo_1',
            name: 'ATK Gamer',
            email: 'demo@atkgear.vn',
            phone: '0901 234 567',
            password: '123456',
            createdAt: new Date().toISOString()
        }
    ];

    function initUsers() {
        try {
            const raw = localStorage.getItem(KEYS.USERS);
            if (!raw) {
                localStorage.setItem(KEYS.USERS, JSON.stringify(DEFAULT_USERS));
                return [...DEFAULT_USERS];
            }
            const parsed = JSON.parse(raw);
            if (!Array.isArray(parsed) || parsed.length === 0) {
                localStorage.setItem(KEYS.USERS, JSON.stringify(DEFAULT_USERS));
                return [...DEFAULT_USERS];
            }
            return parsed;
        } catch (err) {
            localStorage.setItem(KEYS.USERS, JSON.stringify(DEFAULT_USERS));
            return [...DEFAULT_USERS];
        }
    }

    function getUsers() {
        return initUsers();
    }

    function saveUsers(users) {
        localStorage.setItem(KEYS.USERS, JSON.stringify(users));
    }

    function normalizeEmail(email) {
        return String(email || '').trim().toLowerCase();
    }

    function isValidEmail(email) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizeEmail(email));
    }

    function sanitizeSession(user) {
        return {
            id: user.id,
            name: user.name,
            email: user.email,
            phone: user.phone || '',
            provider: user.provider || 'local',
            loginAt: new Date().toISOString()
        };
    }

    function saveSession(user, rememberMe = true) {
        const session = sanitizeSession(user);
        localStorage.removeItem(KEYS.CURRENT_USER);
        sessionStorage.removeItem(KEYS.CURRENT_USER);

        if (rememberMe) {
            localStorage.setItem(KEYS.CURRENT_USER, JSON.stringify(session));
            localStorage.setItem(KEYS.REMEMBERED_EMAIL, user.email);
        } else {
            sessionStorage.setItem(KEYS.CURRENT_USER, JSON.stringify(session));
            localStorage.removeItem(KEYS.REMEMBERED_EMAIL);
        }
        return session;
    }

    function getCurrentUser() {
        try {
            const raw = localStorage.getItem(KEYS.CURRENT_USER) || sessionStorage.getItem(KEYS.CURRENT_USER);
            return raw ? JSON.parse(raw) : null;
        } catch (err) {
            return null;
        }
    }

    function getRememberedEmail() {
        return localStorage.getItem(KEYS.REMEMBERED_EMAIL) || '';
    }

    function register({ name, email, password, phone = '' }) {
        const cleanName = String(name || '').trim();
        const cleanEmail = normalizeEmail(email);
        const cleanPass = String(password || '');

        if (cleanName.length < 2) {
            return { success: false, field: 'name', message: 'Họ và tên phải có ít nhất 2 ký tự.' };
        }
        if (!isValidEmail(cleanEmail)) {
            return { success: false, field: 'email', message: 'Địa chỉ email không hợp lệ.' };
        }
        if (cleanPass.length < 6) {
            return { success: false, field: 'password', message: 'Mật khẩu phải có ít nhất 6 ký tự.' };
        }

        const users = getUsers();
        const exists = users.some(u => normalizeEmail(u.email) === cleanEmail);
        if (exists) {
            return {
                success: false,
                field: 'email',
                message: 'Email này đã được đăng ký. Vui lòng đăng nhập hoặc dùng email khác.'
            };
        }

        const newUser = {
            id: 'atk_' + Date.now(),
            name: cleanName,
            email: cleanEmail,
            phone: String(phone || '').trim(),
            password: cleanPass,
            createdAt: new Date().toISOString()
        };

        users.push(newUser);
        saveUsers(users);

        return {
            success: true,
            user: sanitizeSession(newUser),
            message: 'Tạo tài khoản thành công! Vui lòng đăng nhập.'
        };
    }

    function login({ email, password, rememberMe = true }) {
        const cleanEmail = normalizeEmail(email);
        const cleanPass = String(password || '');

        if (!isValidEmail(cleanEmail)) {
            return { success: false, field: 'email', message: 'Vui lòng nhập địa chỉ email hợp lệ.' };
        }
        if (!cleanPass) {
            return { success: false, field: 'password', message: 'Vui lòng nhập mật khẩu.' };
        }

        const users = getUsers();
        const found = users.find(u => normalizeEmail(u.email) === cleanEmail);

        if (!found) {
            return {
                success: false,
                field: 'email',
                message: 'Email chưa được đăng ký. Vui lòng kiểm tra lại hoặc tạo tài khoản mới.'
            };
        }

        if (found.password !== cleanPass) {
            return {
                success: false,
                field: 'password',
                message: 'Mật khẩu không chính xác. Vui lòng thử lại.'
            };
        }

        const session = saveSession(found, rememberMe);
        return {
            success: true,
            user: session,
            message: `Chào mừng ${found.name} quay trở lại!`
        };
    }

    function socialLogin(provider) {
        const cleanProvider = String(provider || 'Social').trim();
        const email = `${cleanProvider.toLowerCase()}.user@atkgear.vn`;
        const users = getUsers();
        let user = users.find(u => normalizeEmail(u.email) === email);

        if (!user) {
            user = {
                id: 'atk_social_' + Date.now(),
                name: `${cleanProvider} Gamer`,
                email,
                phone: '',
                password: '',
                provider: cleanProvider.toLowerCase(),
                createdAt: new Date().toISOString()
            };
            users.push(user);
            saveUsers(users);
        }

        const session = saveSession(user, true);
        return {
            success: true,
            user: session,
            message: `Đã đăng nhập bằng ${cleanProvider}!`
        };
    }

    function resetPassword(email, newPassword) {
        const cleanEmail = normalizeEmail(email);
        const cleanPass = String(newPassword || '');

        if (!isValidEmail(cleanEmail)) {
            return { success: false, message: 'Vui lòng nhập địa chỉ email hợp lệ.' };
        }
        if (cleanPass.length < 6) {
            return { success: false, message: 'Mật khẩu mới phải có ít nhất 6 ký tự.' };
        }

        const users = getUsers();
        const idx = users.findIndex(u => normalizeEmail(u.email) === cleanEmail);
        if (idx === -1) {
            return { success: false, message: 'Không tìm thấy tài khoản với email này.' };
        }

        users[idx].password = cleanPass;
        saveUsers(users);
        return { success: true, message: 'Đặt lại mật khẩu thành công! Bạn có thể đăng nhập ngay.' };
    }

    function updateProfile({ name, email, phone }) {
        const current = getCurrentUser();
        if (!current) {
            return { success: false, message: 'Bạn chưa đăng nhập.' };
        }

        const cleanName = String(name || current.name).trim();
        const cleanEmail = normalizeEmail(email || current.email);
        const cleanPhone = String(phone || '').trim();

        if (cleanName.length < 2) {
            return { success: false, message: 'Họ và tên phải có ít nhất 2 ký tự.' };
        }
        if (!isValidEmail(cleanEmail)) {
            return { success: false, message: 'Email không hợp lệ.' };
        }

        const users = getUsers();
        const conflict = users.some(
            u => u.id !== current.id && normalizeEmail(u.email) === cleanEmail
        );
        if (conflict) {
            return { success: false, message: 'Email này đã được sử dụng bởi tài khoản khác.' };
        }

        const idx = users.findIndex(u => u.id === current.id || normalizeEmail(u.email) === normalizeEmail(current.email));
        const updatedUser = {
            ...(idx >= 0 ? users[idx] : current),
            name: cleanName,
            email: cleanEmail,
            phone: cleanPhone
        };

        if (idx >= 0) {
            users[idx] = updatedUser;
            saveUsers(users);
        }

        const remember = Boolean(localStorage.getItem(KEYS.CURRENT_USER));
        const session = saveSession(updatedUser, remember);
        return { success: true, user: session, message: 'Cập nhật hồ sơ thành công!' };
    }

    function logout(redirectUrl) {
        localStorage.removeItem(KEYS.CURRENT_USER);
        sessionStorage.removeItem(KEYS.CURRENT_USER);
        if (redirectUrl) {
            window.location.href = redirectUrl;
        }
    }

    function escapeHtml(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function syncNavbar() {
        const user = getCurrentUser();
        let authSlot = document.querySelector('[data-atk-auth-slot="true"]');
        if (!authSlot) {
            const loginLink = document.querySelector('.navbar a.btn[href="login.html"]');
            if (loginLink) {
                authSlot = loginLink.closest('li');
                if (authSlot) authSlot.setAttribute('data-atk-auth-slot', 'true');
            }
        }
        if (!authSlot) return;

        if (!user) {
            authSlot.innerHTML = `<a href="login.html" class="btn btn-danger atk-nav-cta rounded-pill px-3 py-1">Đăng Nhập</a>`;
            return;
        }

        authSlot.innerHTML = `
            <div class="d-flex align-items-center gap-2">
                <a href="chat.html" class="btn btn-outline-dark btn-sm rounded-pill px-2 py-1 d-inline-flex align-items-center" title="Tin nhắn DM">
                    <i class="bi bi-chat-dots"></i>
                </a>
                <a href="profile.html" class="btn btn-outline-dark btn-sm rounded-pill px-3 py-1 d-inline-flex align-items-center gap-1" title="Hồ sơ của bạn">
                    <i class="bi bi-person-circle text-danger"></i>
                    <span class="atk-nav-username">${escapeHtml(user.name)}</span>
                </a>
                <button type="button" class="btn btn-danger btn-sm rounded-pill px-3 py-1" id="atkNavLogoutBtn" title="Đăng xuất">
                    <i class="bi bi-box-arrow-right"></i>
                </button>
            </div>
        `;

        const logoutBtn = document.getElementById('atkNavLogoutBtn');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', () => logout('login.html'));
        }
    }

    // Khởi tạo dữ liệu mặc định và tự động cập nhật Navbar
    initUsers();
    document.addEventListener('DOMContentLoaded', syncNavbar);

    window.ATKAuth = {
        KEYS,
        getUsers,
        getCurrentUser,
        getRememberedEmail,
        register,
        login,
        socialLogin,
        resetPassword,
        updateProfile,
        logout,
        syncNavbar
    };
})();
