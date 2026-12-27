/**
 * ATK Gear - Direct Messages (DM) Manager (LocalStorage)
 * Nhắn tin trực tiếp giữa các tài khoản đã đăng ký / liên kết Auth (atk_users).
 * Lưu toàn bộ hội thoại tại localStorage["atk_dms"], đồng bộ thời gian thực giữa các tab.
 */
(function () {
    'use strict';

    const DMS_KEY = 'atk_dms';
    const SUPPORT_USER = {
        id: 'atk_support',
        name: 'ATK Gear Support',
        email: 'support@atkgear.vn',
        provider: 'official',
        isOfficial: true
    };

    function escapeHtml(str) {
        return String(str == null ? '' : str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function formatTime(iso) {
        try {
            const d = new Date(iso);
            const now = new Date();
            const sameDay = d.toDateString() === now.toDateString();
            if (sameDay) {
                return d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
            }
            return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' }) + ' ' +
                d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
        } catch (err) {
            return '';
        }
    }

    function makeAvatarUrl(name, isOfficial) {
        const bg = isOfficial ? 'd7263d' : '171717';
        return 'https://ui-avatars.com/api/?name=' + encodeURIComponent(name || 'ATK') +
            '&background=' + bg + '&color=fff&size=96&bold=true';
    }

    function readStore() {
        try {
            const parsed = JSON.parse(localStorage.getItem(DMS_KEY) || '{}');
            return (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) ? parsed : {};
        } catch (err) {
            return {};
        }
    }

    function writeStore(store) {
        try {
            localStorage.setItem(DMS_KEY, JSON.stringify(store));
        } catch (err) {
            /* ignore quota errors */
        }
    }

    function getThreadKey(idA, idB) {
        return [String(idA || ''), String(idB || '')].sort().join('__');
    }

    function ensureWelcomeMessage(currentUser) {
        if (!currentUser || currentUser.id === SUPPORT_USER.id) return;
        const store = readStore();
        const key = getThreadKey(currentUser.id, SUPPORT_USER.id);
        if (!Array.isArray(store[key])) {
            store[key] = [
                {
                    id: 'msg_welcome_' + Date.now(),
                    fromId: SUPPORT_USER.id,
                    toId: currentUser.id,
                    text: 'Chào ' + (currentUser.name || 'bạn') + '! 👋 Đây là kênh DM nội bộ giữa các tài khoản đã liên kết Auth trên ATK Gear. Bạn có thể chọn bất kỳ thành viên nào ở danh sách bên trái để nhắn tin.',
                    createdAt: new Date().toISOString(),
                    read: false
                }
            ];
            writeStore(store);
        }
    }

    function getDirectory(currentUser) {
        const allUsers = (window.ATKAuth && typeof window.ATKAuth.getUsers === 'function')
            ? window.ATKAuth.getUsers()
            : [];
        const myId = currentUser ? currentUser.id : null;
        const seen = new Set();
        const list = [];

        const pushUser = (u) => {
            if (!u || !u.id || u.id === myId || seen.has(u.id)) return;
            seen.add(u.id);
            list.push({
                id: u.id,
                name: u.name || u.email || 'Thành viên ATK',
                email: u.email || '',
                provider: u.provider || 'local',
                isOfficial: Boolean(u.isOfficial)
            });
        };

        pushUser(SUPPORT_USER);
        allUsers.forEach(pushUser);
        return list;
    }

    function getMessages(idA, idB) {
        if (!idA || !idB) return [];
        const store = readStore();
        const key = getThreadKey(idA, idB);
        return Array.isArray(store[key]) ? store[key].slice() : [];
    }

    function sendMessage(fromUser, toId, text) {
        const clean = String(text || '').trim();
        if (!fromUser || !fromUser.id || !toId || !clean) {
            return { success: false, message: 'Nội dung tin nhắn không hợp lệ.' };
        }
        const store = readStore();
        const key = getThreadKey(fromUser.id, toId);
        const list = Array.isArray(store[key]) ? store[key] : [];
        const msg = {
            id: 'msg_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
            fromId: fromUser.id,
            toId: String(toId),
            text: clean,
            createdAt: new Date().toISOString(),
            read: false
        };
        list.push(msg);
        store[key] = list;
        writeStore(store);
        return { success: true, msg };
    }

    function deleteMessage(idA, idB, msgId, requesterId) {
        const store = readStore();
        const key = getThreadKey(idA, idB);
        if (!Array.isArray(store[key])) return false;
        const idx = store[key].findIndex(m => m.id === msgId && m.fromId === requesterId);
        if (idx === -1) return false;
        store[key].splice(idx, 1);
        writeStore(store);
        return true;
    }

    function clearThread(idA, idB) {
        const store = readStore();
        const key = getThreadKey(idA, idB);
        store[key] = [];
        writeStore(store);
    }

    function markThreadRead(myId, peerId) {
        if (!myId || !peerId) return;
        const store = readStore();
        const key = getThreadKey(myId, peerId);
        if (!Array.isArray(store[key])) return;
        let changed = false;
        store[key].forEach(m => {
            if (m.toId === myId && !m.read) {
                m.read = true;
                changed = true;
            }
        });
        if (changed) writeStore(store);
    }

    function getUnreadCount(myId, peerId) {
        if (!myId) return 0;
        const store = readStore();
        if (peerId) {
            const list = store[getThreadKey(myId, peerId)];
            if (!Array.isArray(list)) return 0;
            return list.filter(m => m.toId === myId && !m.read).length;
        }
        let total = 0;
        Object.values(store).forEach(list => {
            if (Array.isArray(list)) {
                total += list.filter(m => m.toId === myId && !m.read).length;
            }
        });
        return total;
    }

    function providerBadgeLabel(provider) {
        const p = String(provider || 'local').toLowerCase();
        if (p === 'official') return 'Official';
        if (p === 'google') return 'Google Auth';
        if (p === 'facebook') return 'Facebook Auth';
        if (p === 'discord') return 'Discord Auth';
        return 'Auth User';
    }

    function initChatPage() {
        const authGate = document.getElementById('dmAuthGate');
        const shell = document.getElementById('dmShell');
        if (!authGate || !shell) return;

        const currentUser = window.ATKAuth ? window.ATKAuth.getCurrentUser() : null;
        if (!currentUser) {
            authGate.classList.remove('d-none');
            shell.classList.add('d-none');
            return;
        }

        authGate.classList.add('d-none');
        shell.classList.remove('d-none');
        ensureWelcomeMessage(currentUser);

        const meNameEl = document.getElementById('dmMeName');
        const meEmailEl = document.getElementById('dmMeEmail');
        const meAvatarEl = document.getElementById('dmMeAvatar');
        if (meNameEl) meNameEl.textContent = currentUser.name || currentUser.email;
        if (meEmailEl) meEmailEl.textContent = currentUser.email || '';
        if (meAvatarEl) meAvatarEl.src = makeAvatarUrl(currentUser.name || currentUser.email, false);

        const userListEl = document.getElementById('dmUserList');
        const searchInput = document.getElementById('dmSearchInput');
        const peerHeader = document.getElementById('dmPeerHeader');
        const peerAvatar = document.getElementById('dmPeerAvatar');
        const peerName = document.getElementById('dmPeerName');
        const peerMeta = document.getElementById('dmPeerMeta');
        const peerBadge = document.getElementById('dmPeerBadge');
        const messagesEl = document.getElementById('dmMessages');
        const composeForm = document.getElementById('dmComposeForm');
        const composeInput = document.getElementById('dmComposeInput');
        const clearBtn = document.getElementById('dmClearBtn');
        const emptyChatEl = document.getElementById('dmNoPeer');
        const activeChatEl = document.getElementById('dmActiveChat');
        const backBtn = document.getElementById('dmBackBtn');

        let directory = getDirectory(currentUser);
        const urlPeer = new URLSearchParams(window.location.search).get('to');
        let activePeerId = (urlPeer && directory.some(u => u.id === urlPeer))
            ? urlPeer
            : (directory[0] ? directory[0].id : null);

        function renderDirectory() {
            directory = getDirectory(currentUser);
            const q = (searchInput ? searchInput.value : '').trim().toLowerCase();
            const filtered = directory.filter(u =>
                !q ||
                u.name.toLowerCase().includes(q) ||
                u.email.toLowerCase().includes(q)
            );

            if (!filtered.length) {
                userListEl.innerHTML = `
                    <div class="text-center py-4 px-3 small" style="color: var(--atk-muted);">
                        Không tìm thấy thành viên nào khớp từ khóa.
                    </div>`;
                return;
            }

            userListEl.innerHTML = filtered.map(u => {
                const msgs = getMessages(currentUser.id, u.id);
                const last = msgs.length ? msgs[msgs.length - 1] : null;
                const unread = getUnreadCount(currentUser.id, u.id);
                const preview = last
                    ? ((last.fromId === currentUser.id ? 'Bạn: ' : '') + last.text)
                    : 'Chưa có tin nhắn nào';
                const time = last ? formatTime(last.createdAt) : '';
                const isActive = u.id === activePeerId;

                return `
                    <button type="button" class="atk-dm-user${isActive ? ' active' : ''}" data-peer-id="${escapeHtml(u.id)}">
                        <img src="${makeAvatarUrl(u.name, u.isOfficial)}" alt="${escapeHtml(u.name)}" class="atk-dm-avatar">
                        <div class="flex-grow-1 min-w-0 text-start">
                            <div class="d-flex justify-content-between align-items-center gap-2">
                                <span class="fw-semibold text-truncate small" style="color: var(--atk-ink);">${escapeHtml(u.name)}</span>
                                <span class="atk-dm-time flex-shrink-0">${escapeHtml(time)}</span>
                            </div>
                            <div class="d-flex justify-content-between align-items-center gap-2 mt-1">
                                <span class="atk-dm-preview text-truncate">${escapeHtml(preview)}</span>
                                ${unread > 0 ? `<span class="badge bg-danger rounded-pill" style="font-size:0.65rem;">${unread}</span>` : ''}
                            </div>
                        </div>
                    </button>
                `;
            }).join('');
        }

        function renderActiveThread() {
            const peer = directory.find(u => u.id === activePeerId);
            if (!peer) {
                if (emptyChatEl) emptyChatEl.classList.remove('d-none');
                if (activeChatEl) activeChatEl.classList.add('d-none');
                return;
            }

            if (emptyChatEl) emptyChatEl.classList.add('d-none');
            if (activeChatEl) activeChatEl.classList.remove('d-none');

            markThreadRead(currentUser.id, peer.id);
            if (peerAvatar) peerAvatar.src = makeAvatarUrl(peer.name, peer.isOfficial);
            if (peerName) peerName.textContent = peer.name;
            if (peerMeta) peerMeta.textContent = peer.email || 'Đã liên kết Auth';
            if (peerBadge) peerBadge.textContent = providerBadgeLabel(peer.provider);
            if (peerHeader) peerHeader.dataset.peerId = peer.id;

            const msgs = getMessages(currentUser.id, peer.id);
            if (!msgs.length) {
                messagesEl.innerHTML = `
                    <div class="text-center my-auto py-5 small" style="color: var(--atk-muted);">
                        <i class="bi bi-chat-dots fs-1 d-block mb-2 opacity-50"></i>
                        Hãy gửi lời chào đầu tiên tới <strong>${escapeHtml(peer.name)}</strong>!
                    </div>`;
                return;
            }

            messagesEl.innerHTML = msgs.map(m => {
                const mine = m.fromId === currentUser.id;
                return `
                    <div class="atk-dm-msg ${mine ? 'mine' : 'theirs'}" data-msg-id="${escapeHtml(m.id)}">
                        <div class="atk-dm-bubble">
                            <div class="atk-dm-text">${escapeHtml(m.text)}</div>
                            <div class="atk-dm-msg-meta">
                                <span>${escapeHtml(formatTime(m.createdAt))}</span>
                                ${mine ? `<button type="button" class="atk-dm-del-btn" data-msg-id="${escapeHtml(m.id)}" title="Xóa tin nhắn" aria-label="Xóa tin nhắn"><i class="bi bi-trash3"></i></button>` : ''}
                            </div>
                        </div>
                    </div>
                `;
            }).join('');

            messagesEl.scrollTop = messagesEl.scrollHeight;
        }

        function refreshAll() {
            directory = getDirectory(currentUser);
            renderActiveThread();
            renderDirectory();
        }

        userListEl.addEventListener('click', (e) => {
            const btn = e.target.closest('.atk-dm-user');
            if (!btn) return;
            activePeerId = btn.dataset.peerId;
            shell.classList.add('thread-open');
            refreshAll();
            if (composeInput) composeInput.focus();
        });

        if (backBtn) {
            backBtn.addEventListener('click', () => {
                shell.classList.remove('thread-open');
            });
        }

        if (searchInput) {
            searchInput.addEventListener('input', renderDirectory);
        }

        if (composeForm) {
            composeForm.addEventListener('submit', (e) => {
                e.preventDefault();
                if (!activePeerId) return;
                const text = composeInput.value.trim();
                if (!text) return;
                sendMessage(currentUser, activePeerId, text);
                composeInput.value = '';
                refreshAll();
                composeInput.focus();
            });
        }

        if (composeInput) {
            composeInput.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    composeForm.dispatchEvent(new Event('submit', { cancelable: true }));
                }
            });
        }

        messagesEl.addEventListener('click', (e) => {
            const delBtn = e.target.closest('.atk-dm-del-btn');
            if (!delBtn || !activePeerId) return;
            deleteMessage(currentUser.id, activePeerId, delBtn.dataset.msgId, currentUser.id);
            refreshAll();
        });

        if (clearBtn) {
            clearBtn.addEventListener('click', () => {
                if (!activePeerId) return;
                clearThread(currentUser.id, activePeerId);
                refreshAll();
            });
        }

        window.addEventListener('storage', (e) => {
            if (e.key === DMS_KEY || e.key === 'atk_users') {
                refreshAll();
            }
        });

        refreshAll();
    }

    document.addEventListener('DOMContentLoaded', initChatPage);

    window.ATKDM = {
        DMS_KEY,
        getDirectory,
        getMessages,
        sendMessage,
        deleteMessage,
        clearThread,
        markThreadRead,
        getUnreadCount
    };
})();
