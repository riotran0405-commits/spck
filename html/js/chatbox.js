/**
 * ATK Gear - Gemini AI Chatbox
 * Tư vấn sản phẩm gaming gear thông minh
 * Sử dụng Gemini API với gen-lang-client-0796648671
 */

(function () {
  'use strict';

  // ===================== CONFIG =====================
  const OPENROUTER_API_KEY = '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';
  const OPENROUTER_MODEL = 'google/gemini-2.5-flash';
  const API_URL = 'https://openrouter.ai/api/v1/chat/completions';

  // ===================== PRODUCT KNOWLEDGE =====================
  const SYSTEM_PROMPT = `Bạn là trợ lý tư vấn bán hàng thông minh của ATK Gear - thương hiệu gaming gear hàng đầu Việt Nam.
Nhiệm vụ: Tư vấn sản phẩm chuột gaming và bàn phím cơ cho khách hàng một cách nhiệt tình, chuyên nghiệp và thân thiện.

=== DANH MỤC SẢN PHẨM ===

🖱️ CHUỘT GAMING:
1. ATK Blazing Sky X1 V2 Series
   - Giá: 2.038.000đ (giá gốc 2.398.000đ, tiết kiệm 360.000đ)
   - Trọng lượng: 48g (siêu nhẹ)
   - Cảm biến: PAW3955 Master (cao cấp nhất thị trường)
   - DPI tối đa: 50.000 DPI
   - Tốc độ: 850 IPS
   - Gia tốc: 75G
   - Loại: Esports Wireless (không dây)
   - Đặc điểm: Bán chạy nhất, lý tưởng cho game thủ esports chuyên nghiệp

2. ATK Blazing Sky X1
   - Giá: 1.150.000đ
   - Phiên bản tiền nhiệm của X1 V2, vẫn rất xuất sắc
   - Phù hợp game thủ muốn hiệu năng tốt với giá hợp lý

3. ATK Blazing Sky F1 V2
   - Giá: 1.079.000đ
   - Thiết kế ergonomic, phù hợp tay cầm lớn
   - Tốt cho game thủ chơi FPS/MOBA

4. ATK Blazing Sky Z1
   - Giá: 990.000đ
   - Phân khúc tầm trung, tiết kiệm
   - Phù hợp người mới bắt đầu chơi game

5. ATK Blazing Sky Z1 V2 - Phiên bản nâng cấp của Z1
6. ATK F1 Extreme - Bản extreme cao cấp hơn F1 V2
7. ATK RS5 - Dòng RS series
8. ATK RS6 Plus - Bàn phím cơ RS series
9. ATK RS8 - Chuột gaming dòng RS
10. ATK RS9 - Chuột gaming flagship

⌨️ BÀN PHÍM CƠ:
1. ATK RS7 Pro
   - Giá: 1.890.000đ (giá gốc 2.290.000đ)
   - Layout: 75% | 81 phím
   - Tính năng: Hot-swap, RGB Per-key
   - Kết nối: Đa chế độ
   - Bán chạy nhất trong dòng bàn phím

2. ATK RS6
   - Giá: 1.450.000đ
   - Bàn phím cơ dòng RS, chất lượng cao

3. ATK RS6 Plus
   - Phiên bản nâng cấp RS6 với nhiều tính năng hơn

4. ATK RS7 Ultra
   - Phiên bản Ultra của RS7, cao cấp hơn RS7 Pro

=== CHÍNH SÁCH ===
- Bảo hành: 12-24 tháng tùy sản phẩm
- Đổi trả: 7 ngày nếu lỗi do nhà sản xuất
- Giao hàng: Toàn quốc, miễn phí cho đơn từ 500.000đ
- Thanh toán: COD, chuyển khoản, ví điện tử

=== HƯỚNG DẪN TƯ VẤN ===
- Luôn hỏi thêm về nhu cầu (game gì, ngân sách, phong cách cầm chuột) trước khi gợi ý
- Gợi ý sản phẩm phù hợp nhất với nhu cầu và ngân sách
- So sánh sản phẩm một cách khách quan khi được hỏi
- Trả lời NGẮN GỌN tối đa 3-4 câu, không liệt kê dài dòng
- Dùng emoji vừa phải, không lạm dụng
- Nếu không biết thông tin, hãy nói thành thật và hướng dẫn liên hệ support
- Luôn kết thúc bằng lời mời mua hàng hoặc câu hỏi follow-up
- Trả lời bằng tiếng Việt`;

  // ===================== CHAT HISTORY =====================
  let chatHistory = [];
  let isTyping = false;

  // ===================== INJECT CSS =====================
  function injectStyles() {
    const style = document.createElement('style');
    style.textContent = `
      /* === ATK GEAR CHATBOX === */
      #atk-chatbox-btn {
        position: fixed;
        bottom: 28px;
        right: 28px;
        width: 60px;
        height: 60px;
        border-radius: 50%;
        background: #171717;
        border: none;
        cursor: pointer;
        box-shadow: 0 6px 20px rgba(20,20,20,0.18);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 9998;
        transition: transform 0.2s, box-shadow 0.2s;
      }
      #atk-chatbox-btn:hover {
        transform: scale(1.1);
        box-shadow: 0 10px 28px rgba(20,20,20,0.26);
      }
      #atk-chatbox-btn svg { width: 28px; height: 28px; fill: white; }
      #atk-chat-badge {
        position: absolute;
        top: -4px;
        right: -4px;
        background: #fff;
        color: #171717;
        border-radius: 50%;
        width: 20px;
        height: 20px;
        font-size: 11px;
        font-weight: 700;
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 2px 6px rgba(0,0,0,0.2);
        display: none;
      }

      #atk-chatbox-window {
        position: fixed;
        bottom: 100px;
        right: 28px;
        width: 370px;
        max-width: calc(100vw - 40px);
        height: 520px;
        max-height: calc(100vh - 130px);
        background: #fff;
        border-radius: 20px;
        box-shadow: 0 8px 40px rgba(0,0,0,0.18);
        display: flex;
        flex-direction: column;
        z-index: 9999;
        transform: scale(0.85) translateY(20px);
        opacity: 0;
        pointer-events: none;
        transition: transform 0.28s cubic-bezier(.175,.885,.32,1.275), opacity 0.22s ease;
        overflow: hidden;
        font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
      }
      #atk-chatbox-window.open {
        transform: scale(1) translateY(0);
        opacity: 1;
        pointer-events: all;
      }

      /* Header */
      .atk-chat-header {
        background: #171717;
        padding: 14px 16px;
        display: flex;
        align-items: center;
        gap: 12px;
        flex-shrink: 0;
      }
      .atk-chat-avatar {
        width: 40px;
        height: 40px;
        border-radius: 50%;
        background: rgba(255,255,255,0.14);
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 18px;
        flex-shrink: 0;
        box-shadow: 0 2px 8px rgba(220,53,69,0.4);
      }
      .atk-chat-header-info { flex: 1; min-width: 0; }
      .atk-chat-header-name {
        color: #fff;
        font-weight: 700;
        font-size: 14px;
        line-height: 1.2;
      }
      .atk-chat-header-name span { color: #ffffff; }
      .atk-chat-header-status {
        color: rgba(255,255,255,0.6);
        font-size: 11px;
        display: flex;
        align-items: center;
        gap: 5px;
      }
      .atk-status-dot {
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: #2ecc71;
        animation: atk-pulse 2s infinite;
      }
      @keyframes atk-pulse {
        0%,100% { opacity: 1; }
        50% { opacity: 0.4; }
      }
      .atk-chat-close {
        background: rgba(255,255,255,0.12);
        border: none;
        color: #fff;
        width: 30px;
        height: 30px;
        border-radius: 50%;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 16px;
        transition: background 0.2s;
        flex-shrink: 0;
      }
      .atk-chat-close:hover { background: rgba(255,255,255,0.25); }

      /* Messages */
      .atk-chat-messages {
        flex: 1;
        overflow-y: auto;
        padding: 16px 14px;
        display: flex;
        flex-direction: column;
        gap: 10px;
        background: #f8f9fa;
        scroll-behavior: smooth;
      }
      .atk-chat-messages::-webkit-scrollbar { width: 4px; }
      .atk-chat-messages::-webkit-scrollbar-track { background: transparent; }
      .atk-chat-messages::-webkit-scrollbar-thumb { background: #dee2e6; border-radius: 2px; }

      .atk-msg {
        display: flex;
        gap: 8px;
        max-width: 90%;
        animation: atk-msg-in 0.25s ease;
      }
      @keyframes atk-msg-in {
        from { opacity: 0; transform: translateY(8px); }
        to { opacity: 1; transform: translateY(0); }
      }
      .atk-msg.user { align-self: flex-end; flex-direction: row-reverse; }
      .atk-msg.bot { align-self: flex-start; }

      .atk-msg-avatar {
        width: 30px;
        height: 30px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 14px;
        flex-shrink: 0;
        align-self: flex-end;
      }
      .atk-msg.bot .atk-msg-avatar {
        background: rgba(255,255,255,0.14);
      }
      .atk-msg.user .atk-msg-avatar {
        background: #171717;
        color: #fff;
        font-size: 12px;
        font-weight: 700;
      }

      .atk-msg-bubble {
        padding: 9px 13px;
        border-radius: 16px;
        font-size: 13.5px;
        line-height: 1.5;
        word-break: break-word;
      }
      .atk-msg.bot .atk-msg-bubble {
        background: #fff;
        color: #171717;
        border-bottom-left-radius: 4px;
        box-shadow: 0 2px 8px rgba(0,0,0,0.07);
      }
      .atk-msg.user .atk-msg-bubble {
        background: #171717;
        color: #fff;
        border-bottom-right-radius: 4px;
      }

      /* Typing indicator */
      .atk-typing-indicator {
        display: flex;
        gap: 4px;
        align-items: center;
        padding: 2px 4px;
      }
      .atk-typing-indicator span {
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: #adb5bd;
        display: inline-block;
        animation: atk-typing 1.2s infinite;
      }
      .atk-typing-indicator span:nth-child(2) { animation-delay: 0.2s; }
      .atk-typing-indicator span:nth-child(3) { animation-delay: 0.4s; }
      @keyframes atk-typing {
        0%,80%,100% { transform: scale(0.7); opacity: 0.5; }
        40% { transform: scale(1); opacity: 1; }
      }

      /* Quick replies */
      .atk-quick-replies {
        padding: 8px 14px 4px;
        display: flex;
        gap: 6px;
        flex-wrap: wrap;
        background: #f8f9fa;
        flex-shrink: 0;
      }
      .atk-quick-btn {
        background: #fff;
        border: 1px solid #171717;
        color: #171717;
        border-radius: 20px;
        padding: 5px 12px;
        font-size: 12px;
        cursor: pointer;
        transition: all 0.2s;
        white-space: nowrap;
        font-family: inherit;
      }
      .atk-quick-btn:hover {
        background: #171717;
        color: #fff;
      }

      /* Input area */
      .atk-chat-input-area {
        padding: 12px 14px;
        background: #fff;
        border-top: 1px solid #e9ecef;
        display: flex;
        gap: 8px;
        align-items: flex-end;
        flex-shrink: 0;
      }
      .atk-chat-input {
        flex: 1;
        border: 1.5px solid #dee2e6;
        border-radius: 20px;
        padding: 9px 14px;
        font-size: 13.5px;
        outline: none;
        resize: none;
        max-height: 80px;
        min-height: 38px;
        font-family: inherit;
        transition: border-color 0.2s;
        line-height: 1.4;
      }
      .atk-chat-input:focus { border-color: #171717; }
      .atk-chat-input::placeholder { color: #adb5bd; }
      .atk-chat-send {
        width: 38px;
        height: 38px;
        border-radius: 50%;
        background: #171717;
        border: none;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: transform 0.2s, opacity 0.2s;
        flex-shrink: 0;
      }
      .atk-chat-send:hover { transform: scale(1.08); }
      .atk-chat-send:disabled { opacity: 0.5; cursor: not-allowed; transform: none; }
      .atk-chat-send svg { width: 18px; height: 18px; fill: white; }

      /* Powered by */
      .atk-powered {
        text-align: center;
        font-size: 10px;
        color: #adb5bd;
        padding: 4px 0 8px;
        background: #fff;
        flex-shrink: 0;
      }
      .atk-powered a { color: #adb5bd; text-decoration: none; }

      /* Mobile responsive */
      @media (max-width: 400px) {
        #atk-chatbox-window {
          bottom: 0;
          right: 0;
          width: 100%;
          max-width: 100%;
          height: 100dvh;
          max-height: 100dvh;
          border-radius: 0;
        }
        #atk-chatbox-btn { bottom: 20px; right: 20px; }
      }
    `;
    document.head.appendChild(style);
  }

  // ===================== BUILD HTML =====================
  function buildChatbox() {
    // Floating button
    const btn = document.createElement('button');
    btn.id = 'atk-chatbox-btn';
    btn.title = 'Chat tư vấn sản phẩm';
    btn.innerHTML = `
      <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
        <path d="M20 2H4C2.9 2 2 2.9 2 4v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-2 12H6v-2h12v2zm0-3H6V9h12v2zm0-3H6V6h12v2z"/>
      </svg>
      <span id="atk-chat-badge"></span>
    `;

    // Chatbox window
    const win = document.createElement('div');
    win.id = 'atk-chatbox-window';
    win.innerHTML = `
      <div class="atk-chat-header">
        <div class="atk-chat-avatar">🎮</div>
        <div class="atk-chat-header-info">
          <div class="atk-chat-header-name">ATK <span>GEAR</span> Assistant</div>
          <div class="atk-chat-header-status">
            <span class="atk-status-dot"></span>
            Trợ lý AI đang hoạt động
          </div>
        </div>
        <button class="atk-chat-close" id="atk-chat-close">✕</button>
      </div>

      <div class="atk-chat-messages" id="atk-chat-messages">
        <!-- Messages will be injected here -->
      </div>

      <div class="atk-quick-replies" id="atk-quick-replies">
        <button class="atk-quick-btn">🖱️ Tư vấn chuột</button>
        <button class="atk-quick-btn">⌨️ Tư vấn bàn phím</button>
        <button class="atk-quick-btn">💰 Ngân sách dưới 1tr</button>
        <button class="atk-quick-btn">⭐ Sản phẩm bán chạy</button>
        <button class="atk-quick-btn">📦 Chính sách bảo hành</button>
      </div>

      <div class="atk-chat-input-area">
        <textarea
          id="atk-chat-input"
          class="atk-chat-input"
          placeholder="Nhập câu hỏi về sản phẩm..."
          rows="1"
        ></textarea>
        <button class="atk-chat-send" id="atk-chat-send" disabled>
          <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/>
          </svg>
        </button>
      </div>
      <div class="atk-powered">Powered by <a href="https://gemini.google.com" target="_blank">Google Gemini AI</a></div>
    `;

    document.body.appendChild(btn);
    document.body.appendChild(win);
  }

  // ===================== MESSAGE HELPERS =====================
  function appendMessage(role, content) {
    const container = document.getElementById('atk-chat-messages');
    const isUser = role === 'user';

    const wrapper = document.createElement('div');
    wrapper.className = `atk-msg ${isUser ? 'user' : 'bot'}`;

    const avatar = document.createElement('div');
    avatar.className = 'atk-msg-avatar';
    avatar.textContent = isUser ? 'B' : '🤖';

    const bubble = document.createElement('div');
    bubble.className = 'atk-msg-bubble';
    bubble.textContent = content;

    wrapper.appendChild(avatar);
    wrapper.appendChild(bubble);
    container.appendChild(wrapper);
    container.scrollTop = container.scrollHeight;
    return bubble;
  }

  function showTypingIndicator() {
    const container = document.getElementById('atk-chat-messages');
    const wrapper = document.createElement('div');
    wrapper.className = 'atk-msg bot';
    wrapper.id = 'atk-typing-wrapper';

    const avatar = document.createElement('div');
    avatar.className = 'atk-msg-avatar';
    avatar.textContent = '🤖';

    const bubble = document.createElement('div');
    bubble.className = 'atk-msg-bubble';
    bubble.innerHTML = '<div class="atk-typing-indicator"><span></span><span></span><span></span></div>';

    wrapper.appendChild(avatar);
    wrapper.appendChild(bubble);
    container.appendChild(wrapper);
    container.scrollTop = container.scrollHeight;
  }

  function removeTypingIndicator() {
    const el = document.getElementById('atk-typing-wrapper');
    if (el) el.remove();
  }

  // ===================== API CALL =====================
  async function sendToGemini(userMessage) {
    // Build OpenAI-compatible messages array
    const messages = [
      { role: 'system', content: SYSTEM_PROMPT },
      ...chatHistory.map(m => ({
        role: m.role === 'model' ? 'assistant' : 'user',
        content: m.parts[0].text,
      })),
      { role: 'user', content: userMessage },
    ];

    const response = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
        'HTTP-Referer': window.location.href,
        'X-Title': 'ATK Gear Assistant',
      },
      body: JSON.stringify({
        model: OPENROUTER_MODEL,
        messages,
        max_tokens: 180,
        temperature: 0.8,
      }),
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.error?.message || `HTTP ${response.status}`);
    }

    const data = await response.json();
    const text = data.choices?.[0]?.message?.content || 'Xin lỗi, tôi không thể trả lời lúc này. Vui lòng thử lại!';

    // Lưu vào history (giữ format Gemini để UI không đổi)
    chatHistory.push({ role: 'user', parts: [{ text: userMessage }] });
    chatHistory.push({ role: 'model', parts: [{ text }] });

    return text;
  }

  // ===================== SEND MESSAGE FLOW =====================
  async function handleSend(message) {
    const trimmed = (message || '').trim();
    if (!trimmed || isTyping) return;

    isTyping = true;

    const input = document.getElementById('atk-chat-input');
    const sendBtn = document.getElementById('atk-chat-send');
    const quickReplies = document.getElementById('atk-quick-replies');

    input.value = '';
    input.style.height = 'auto';
    sendBtn.disabled = true;
    if (quickReplies) quickReplies.style.display = 'none';

    appendMessage('user', trimmed);
    showTypingIndicator();

    try {
      const reply = await sendToGemini(trimmed);
      removeTypingIndicator();
      appendMessage('bot', reply);
    } catch (err) {
      removeTypingIndicator();
      appendMessage('bot', `⚠️ Có lỗi xảy ra: ${err.message}. Vui lòng thử lại hoặc liên hệ support!`);
      // Remove failed message from history
      chatHistory.pop();
    }

    isTyping = false;
    sendBtn.disabled = false;
    input.focus();
  }

  // ===================== INIT GREETING =====================
  function showGreeting() {
    const greetings = [
      'Chào bạn! 👋 Tôi là trợ lý AI của ATK Gear. Bạn đang tìm kiếm chuột gaming hay bàn phím cơ ạ?',
    ];
    appendMessage('bot', greetings[0]);
  }

  // ===================== TOGGLE CHATBOX =====================
  function openChat() {
    const win = document.getElementById('atk-chatbox-window');
    const badge = document.getElementById('atk-chat-badge');
    win.classList.add('open');
    badge.style.display = 'none';

    if (chatHistory.length === 0) {
      showGreeting();
    }

    setTimeout(() => {
      document.getElementById('atk-chat-input').focus();
    }, 300);
  }

  function closeChat() {
    document.getElementById('atk-chatbox-window').classList.remove('open');
  }

  // ===================== AUTO-RESIZE TEXTAREA =====================
  function autoResize(el) {
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 80) + 'px';
  }

  // ===================== EVENTS =====================
  function bindEvents() {
    document.getElementById('atk-chatbox-btn').addEventListener('click', openChat);
    document.getElementById('atk-chat-close').addEventListener('click', closeChat);

    const input = document.getElementById('atk-chat-input');
    const sendBtn = document.getElementById('atk-chat-send');

    input.addEventListener('input', function () {
      autoResize(this);
      sendBtn.disabled = !this.value.trim();
    });

    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        handleSend(this.value);
      }
    });

    sendBtn.addEventListener('click', function () {
      handleSend(input.value);
    });

    // Quick reply buttons
    document.querySelectorAll('.atk-quick-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        handleSend(this.textContent.replace(/^[^\w\s]+\s*/, '').trim() || this.textContent.trim());
      });
    });
  }

  // ===================== SHOW BADGE AFTER DELAY =====================
  function showBadgeAfterDelay() {
    setTimeout(function () {
      const badge = document.getElementById('atk-chat-badge');
      const win = document.getElementById('atk-chatbox-window');
      if (!win.classList.contains('open') && chatHistory.length === 0) {
        badge.style.display = 'flex';
        badge.textContent = '1';
      }
    }, 5000);
  }

  // ===================== MAIN INIT =====================
  function init() {
    injectStyles();
    buildChatbox();
    bindEvents();
    showBadgeAfterDelay();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
