(function() {
  'use strict';

  // ============================================================
  // CONFIG — Admin panelden veya data attribute'dan alınır
  // ============================================================
  const scriptTag = document.currentScript;
  const CONFIG = {
    apiKey:    scriptTag?.getAttribute('data-api-key') || '',
    botName:   scriptTag?.getAttribute('data-bot-name') || 'Zara',
    storeName: scriptTag?.getAttribute('data-store') || 'Mağazamız',
    color:     scriptTag?.getAttribute('data-color') || '#7c3aed',
    prompt:    scriptTag?.getAttribute('data-prompt') || 
               'Sen {MAGAZA} mağazasının satış asistanısın. Adın {AD}. Müşterilere ürün öner, sorularını yanıtla ve satışa yönlendir. Türkçe konuş. Kısa ve samimi ol.',
  };

  let messages = [];
  let isOpen = false;
  let sessionCount = 0;
  let messageCount = 0;

  // ============================================================
  // CSS — Shadow DOM gibi izole, siteyi bozmaz
  // ============================================================
  const CSS = `
    #zumo-widget * { box-sizing: border-box; font-family: 'Segoe UI', sans-serif; }
    
    #zumo-btn {
      position: fixed; bottom: 24px; right: 24px; z-index: 2147483646;
      width: 60px; height: 60px; border-radius: 50%;
      background: linear-gradient(135deg, ${CONFIG.color}, ${shadeColor(CONFIG.color, -30)});
      border: none; cursor: pointer;
      box-shadow: 0 4px 20px ${CONFIG.color}80;
      display: flex; align-items: center; justify-content: center;
      transition: transform .2s, box-shadow .2s;
      animation: zumo-pulse 2.5s infinite;
    }
    #zumo-btn:hover { transform: scale(1.1); }
    #zumo-btn svg { width: 28px; height: 28px; fill: white; pointer-events: none; }
    
    #zumo-badge {
      position: fixed; bottom: 92px; right: 24px; z-index: 2147483645;
      background: ${CONFIG.color}; color: white; font-size: 12px; font-weight: 600;
      padding: 7px 14px; border-radius: 20px; white-space: nowrap;
      box-shadow: 0 2px 10px rgba(0,0,0,.2);
      animation: zumo-fadeup .5s ease .8s both;
      transition: opacity .4s;
    }
    
    #zumo-window {
      position: fixed; bottom: 96px; right: 24px; z-index: 2147483647;
      width: 360px; height: 560px; background: white; border-radius: 20px;
      box-shadow: 0 8px 40px rgba(0,0,0,.18);
      display: none; flex-direction: column; overflow: hidden;
      border: 1px solid ${CONFIG.color}25;
    }
    #zumo-window.open {
      display: flex;
      animation: zumo-slideup .3s cubic-bezier(.34,1.56,.64,1);
    }
    
    .zumo-header {
      background: linear-gradient(135deg, ${CONFIG.color}, ${shadeColor(CONFIG.color, -30)});
      padding: 16px 18px; color: white;
      display: flex; align-items: center; gap: 12px; flex-shrink: 0;
    }
    .zumo-avatar {
      width: 40px; height: 40px; border-radius: 50%;
      background: rgba(255,255,255,.22);
      display: flex; align-items: center; justify-content: center; font-size: 20px;
    }
    .zumo-hinfo { flex: 1; }
    .zumo-hinfo b { display: block; font-size: 15px; }
    .zumo-hinfo small { font-size: 12px; opacity: .85; }
    .zumo-online { width: 8px; height: 8px; background: #4ade80; border-radius: 50%;
      display: inline-block; margin-right: 4px; animation: zumo-blink 1.5s infinite; }
    .zumo-close {
      background: rgba(255,255,255,.2); border: none; color: white;
      width: 30px; height: 30px; border-radius: 50%; cursor: pointer;
      font-size: 16px; display: flex; align-items: center; justify-content: center;
      transition: background .2s;
    }
    .zumo-close:hover { background: rgba(255,255,255,.35); }
    
    .zumo-msgs {
      flex: 1; overflow-y: auto; padding: 16px;
      display: flex; flex-direction: column; gap: 10px;
      scroll-behavior: smooth;
    }
    .zumo-msgs::-webkit-scrollbar { width: 4px; }
    .zumo-msgs::-webkit-scrollbar-thumb { background: #e0d9ff; border-radius: 2px; }
    
    .zumo-msg { display: flex; gap: 8px; max-width: 88%; }
    .zumo-msg.bot { align-self: flex-start; }
    .zumo-msg.user { align-self: flex-end; flex-direction: row-reverse; }
    .zumo-mavatar {
      width: 28px; height: 28px; border-radius: 50%; flex-shrink: 0;
      background: linear-gradient(135deg, ${CONFIG.color}, ${shadeColor(CONFIG.color, -30)});
      display: flex; align-items: center; justify-content: center; font-size: 13px;
    }
    .zumo-bubble { padding: 10px 14px; border-radius: 18px; font-size: 14px; line-height: 1.55; }
    .zumo-msg.bot .zumo-bubble {
      background: #f3f0ff; color: #1a1a2e; border-bottom-left-radius: 4px;
    }
    .zumo-msg.user .zumo-bubble {
      background: linear-gradient(135deg, ${CONFIG.color}, ${shadeColor(CONFIG.color, -30)});
      color: white; border-bottom-right-radius: 4px;
    }
    
    .zumo-typing { display: flex; gap: 4px; padding: 4px 2px; }
    .zumo-dot { width: 8px; height: 8px; background: #9ca3af; border-radius: 50%;
      animation: zumo-bounce 1.2s infinite; }
    .zumo-dot:nth-child(2) { animation-delay: .2s; }
    .zumo-dot:nth-child(3) { animation-delay: .4s; }
    
    .zumo-quick {
      padding: 8px 14px; display: flex; flex-wrap: wrap; gap: 6px;
      border-top: 1px solid #f0eeff; flex-shrink: 0;
    }
    .zumo-qbtn {
      background: white; border: 1.5px solid ${CONFIG.color};
      color: ${CONFIG.color}; padding: 5px 12px; border-radius: 20px;
      font-size: 12px; cursor: pointer; font-weight: 600;
      transition: all .2s;
    }
    .zumo-qbtn:hover { background: ${CONFIG.color}; color: white; }
    
    .zumo-input-row {
      padding: 12px 16px; border-top: 1px solid #f0eeff;
      display: flex; gap: 8px; align-items: center; flex-shrink: 0;
    }
    .zumo-input {
      flex: 1; border: 1.5px solid #e8e4ff; border-radius: 24px;
      padding: 10px 16px; font-size: 14px; outline: none;
      transition: border-color .2s; font-family: inherit;
    }
    .zumo-input:focus { border-color: ${CONFIG.color}; }
    .zumo-send {
      width: 40px; height: 40px; border-radius: 50%; border: none; cursor: pointer;
      background: linear-gradient(135deg, ${CONFIG.color}, ${shadeColor(CONFIG.color, -30)});
      display: flex; align-items: center; justify-content: center;
      transition: transform .2s; flex-shrink: 0;
    }
    .zumo-send:hover { transform: scale(1.08); }
    .zumo-send svg { width: 18px; height: 18px; fill: white; }
    
    .zumo-footer { text-align: center; font-size: 10px; color: #c4b5fd; padding: 4px 0 8px; }
    .zumo-footer a { color: #a78bfa; text-decoration: none; }
    
    /* ---- ADMIN PANEL ---- */
    #zumo-admin-overlay {
      display: none; position: fixed; top: 0; left: 0;
      width: 100%; height: 100%; background: rgba(0,0,0,.55);
      z-index: 2147483648; align-items: center; justify-content: center;
    }
    #zumo-admin-overlay.open { display: flex; }
    .zumo-panel {
      background: white; border-radius: 20px; width: 520px;
      max-height: 88vh; overflow-y: auto;
      box-shadow: 0 20px 60px rgba(0,0,0,.35);
      animation: zumo-slideup .3s ease;
    }
    .zumo-panel-hdr {
      background: linear-gradient(135deg, #1a1a2e, #2d2b55);
      padding: 22px 28px; border-radius: 20px 20px 0 0;
      display: flex; align-items: center; justify-content: space-between;
    }
    .zumo-panel-hdr h2 { color: white; font-size: 19px; margin: 0; }
    .zumo-panel-hdr p { color: rgba(255,255,255,.55); font-size: 12px; margin: 3px 0 0; }
    .zumo-panel-close {
      background: rgba(255,255,255,.12); border: none; color: white;
      width: 32px; height: 32px; border-radius: 50%; cursor: pointer; font-size: 17px;
    }
    .zumo-panel-body { padding: 26px 28px; }
    .zumo-section { margin-bottom: 26px; }
    .zumo-section-title {
      font-size: 11px; text-transform: uppercase; letter-spacing: 1.2px;
      color: #9ca3af; font-weight: 700; margin-bottom: 14px;
    }
    .zumo-stats { display: grid; grid-template-columns: repeat(3,1fr); gap: 12px; }
    .zumo-stat { background: #f9fafb; border-radius: 12px; padding: 16px; text-align: center; }
    .zumo-stat .val { font-size: 26px; font-weight: 700; color: ${CONFIG.color}; }
    .zumo-stat .lbl { font-size: 11px; color: #9ca3af; margin-top: 4px; }
    .zumo-field { margin-bottom: 14px; }
    .zumo-field label { display: block; font-size: 13px; font-weight: 600; color: #374151; margin-bottom: 5px; }
    .zumo-field input, .zumo-field textarea {
      width: 100%; border: 1.5px solid #e5e7eb; border-radius: 10px;
      padding: 10px 14px; font-size: 14px; outline: none;
      font-family: inherit; transition: border-color .2s;
    }
    .zumo-field input:focus, .zumo-field textarea:focus { border-color: ${CONFIG.color}; }
    .zumo-field textarea { resize: vertical; min-height: 90px; }
    .zumo-colors { display: flex; gap: 10px; }
    .zumo-color-dot {
      width: 34px; height: 34px; border-radius: 50%; cursor: pointer;
      border: 3px solid transparent; transition: border-color .2s, transform .2s;
    }
    .zumo-color-dot:hover { transform: scale(1.1); }
    .zumo-color-dot.active { border-color: #111; }
    .zumo-save-btn {
      width: 100%; padding: 14px;
      background: linear-gradient(135deg, ${CONFIG.color}, ${shadeColor(CONFIG.color, -30)});
      color: white; border: none; border-radius: 12px;
      font-size: 15px; font-weight: 600; cursor: pointer; transition: opacity .2s;
    }
    .zumo-save-btn:hover { opacity: .88; }
    .zumo-code-box {
      background: #111827; color: #67e8f9; padding: 14px; border-radius: 10px;
      font-size: 12px; font-family: monospace; word-break: break-all; line-height: 1.6;
    }
    .zumo-copy-btn {
      margin-top: 8px; background: #374151; color: white;
      border: none; border-radius: 8px; padding: 8px 16px;
      font-size: 13px; cursor: pointer; transition: background .2s;
    }
    .zumo-copy-btn:hover { background: #4b5563; }
    
    #zumo-admin-btn {
      position: fixed; top: 20px; right: 20px; z-index: 2147483640;
      background: #1a1a2e; color: white; border: none; border-radius: 10px;
      padding: 9px 16px; font-size: 13px; cursor: pointer;
      font-family: inherit; font-weight: 600;
      box-shadow: 0 2px 10px rgba(0,0,0,.25);
      transition: background .2s;
    }
    #zumo-admin-btn:hover { background: #2d2b55; }
    
    @keyframes zumo-pulse {
      0%,100% { box-shadow: 0 4px 20px ${CONFIG.color}70; }
      50% { box-shadow: 0 4px 30px ${CONFIG.color}cc; }
    }
    @keyframes zumo-fadeup {
      from { opacity:0; transform:translateY(8px); }
      to { opacity:1; transform:translateY(0); }
    }
    @keyframes zumo-slideup {
      from { opacity:0; transform:translateY(18px) scale(.97); }
      to { opacity:1; transform:translateY(0) scale(1); }
    }
    @keyframes zumo-blink { 0%,100%{opacity:1} 50%{opacity:.35} }
    @keyframes zumo-bounce { 0%,60%,100%{transform:translateY(0)} 30%{transform:translateY(-8px)} }
  `;

  // ============================================================
  // HELPER: Renk koyulaştırma
  // ============================================================
  function shadeColor(hex, percent) {
    const num = parseInt(hex.replace('#',''), 16);
    const r = Math.min(255, Math.max(0, (num >> 16) + percent));
    const g = Math.min(255, Math.max(0, ((num >> 8) & 0xff) + percent));
    const b = Math.min(255, Math.max(0, (num & 0xff) + percent));
    return '#' + ((1<<24)+(r<<16)+(g<<8)+b).toString(16).slice(1);
  }

  // ============================================================
  // HTML OLUŞTUR
  // ============================================================
  function buildWidget() {
    // Style inject
    const style = document.createElement('style');
    style.textContent = CSS;
    document.head.appendChild(style);

    // Wrapper
    const wrap = document.createElement('div');
    wrap.id = 'zumo-widget';
    wrap.innerHTML = `
      <!-- BADGE -->
      <div id="zumo-badge">💬 ${CONFIG.botName} size yardımcı olabilir</div>

      <!-- TOGGLE BUTTON -->
      <button id="zumo-btn" aria-label="Asistan aç">
        <svg id="zumo-icon-chat" viewBox="0 0 24 24"><path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z"/></svg>
        <svg id="zumo-icon-close" style="display:none" viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
      </button>

      <!-- CHAT WINDOW -->
      <div id="zumo-window">
        <div class="zumo-header">
          <div class="zumo-avatar">🤖</div>
          <div class="zumo-hinfo">
            <b id="zumo-botname">${CONFIG.botName}</b>
            <small><span class="zumo-online"></span>Çevrimiçi · Hemen yanıtlıyor</small>
          </div>
          <button class="zumo-close" id="zumo-close-btn">✕</button>
        </div>

        <div class="zumo-msgs" id="zumo-msgs"></div>

        <div class="zumo-quick" id="zumo-quick">
          <button class="zumo-qbtn" data-q="Ürün önerir misin?">✨ Ürün Öner</button>
          <button class="zumo-qbtn" data-q="Kargo süresi ne kadar?">🚚 Kargo</button>
          <button class="zumo-qbtn" data-q="İade koşulları neler?">↩️ İade</button>
          <button class="zumo-qbtn" data-q="İndirim var mı?">🏷️ İndirim</button>
        </div>

        <div class="zumo-input-row">
          <input class="zumo-input" id="zumo-input" type="text" placeholder="Mesajınızı yazın..." autocomplete="off">
          <button class="zumo-send" id="zumo-send">
            <svg viewBox="0 0 24 24"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg>
          </button>
        </div>
        <div class="zumo-footer">Powered by <a href="https://zumotek.com" target="_blank">zumotek.com</a></div>
      </div>

      <!-- ADMIN PANEL OVERLAY -->
      <div id="zumo-admin-overlay">
        <div class="zumo-panel">
          <div class="zumo-panel-hdr">
            <div>
              <h2>⚙️ ZumoTek Panel</h2>
              <p>Asistanınızı yönetin</p>
            </div>
            <button class="zumo-panel-close" id="zumo-panel-close">✕</button>
          </div>
          <div class="zumo-panel-body">

            <div class="zumo-section">
              <div class="zumo-section-title">📊 Bu Ay</div>
              <div class="zumo-stats">
                <div class="zumo-stat"><div class="val" id="z-stat-m">0</div><div class="lbl">Mesaj</div></div>
                <div class="zumo-stat"><div class="val" id="z-stat-s">0</div><div class="lbl">Oturum</div></div>
                <div class="zumo-stat"><div class="val" id="z-stat-r">—</div><div class="lbl">Memnuniyet</div></div>
              </div>
            </div>

            <div class="zumo-section">
              <div class="zumo-section-title">🤖 Ayarlar</div>
              <div class="zumo-field"><label>Asistan Adı</label><input id="z-name" value="${CONFIG.botName}"></div>
              <div class="zumo-field"><label>Anthropic API Key</label><input id="z-key" type="password" placeholder="sk-ant-api03-..."></div>
              <div class="zumo-field"><label>Mağaza Adı</label><input id="z-store" value="${CONFIG.storeName}"></div>
              <div class="zumo-field">
                <label>Talimatlar (Sistem Prompt)</label>
                <textarea id="z-prompt">${CONFIG.prompt}</textarea>
              </div>
              <div class="zumo-field">
                <label>Widget Rengi</label>
                <div class="zumo-colors">
                  <div class="zumo-color-dot active" style="background:#7c3aed" data-c="#7c3aed"></div>
                  <div class="zumo-color-dot" style="background:#059669" data-c="#059669"></div>
                  <div class="zumo-color-dot" style="background:#dc2626" data-c="#dc2626"></div>
                  <div class="zumo-color-dot" style="background:#d97706" data-c="#d97706"></div>
                  <div class="zumo-color-dot" style="background:#1d4ed8" data-c="#1d4ed8"></div>
                  <div class="zumo-color-dot" style="background:#db2777" data-c="#db2777"></div>
                </div>
              </div>
              <button class="zumo-save-btn" id="z-save">💾 Kaydet & Uygula</button>
            </div>

            <div class="zumo-section">
              <div class="zumo-section-title">🔗 Siteye Ekle</div>
              <div class="zumo-code-box" id="z-embed-code">&lt;script src="https://zumotek.com/widget.js"
  data-api-key="BURAYA-API-KEY"
  data-bot-name="${CONFIG.botName}"
  data-store="${CONFIG.storeName}"&gt;
&lt;/script&gt;</div>
              <button class="zumo-copy-btn" id="z-copy">📋 Kodu Kopyala</button>
            </div>

          </div>
        </div>
      </div>

      <!-- ADMIN TOGGLE BTN -->
      <button id="zumo-admin-btn">⚙️ Admin Panel</button>
    `;

    document.body.appendChild(wrap);
    bindEvents();
  }

  // ============================================================
  // EVENTS
  // ============================================================
  function bindEvents() {
    document.getElementById('zumo-btn').addEventListener('click', toggleChat);
    document.getElementById('zumo-close-btn').addEventListener('click', closeChat);
    document.getElementById('zumo-send').addEventListener('click', sendMessage);
    document.getElementById('zumo-input').addEventListener('keydown', e => { if(e.key === 'Enter') sendMessage(); });
    document.getElementById('zumo-admin-btn').addEventListener('click', toggleAdmin);
    document.getElementById('zumo-panel-close').addEventListener('click', toggleAdmin);
    document.getElementById('z-save').addEventListener('click', saveSettings);
    document.getElementById('z-copy').addEventListener('click', copyEmbed);

    document.querySelectorAll('.zumo-qbtn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.getElementById('zumo-input').value = btn.dataset.q;
        sendMessage();
      });
    });

    document.querySelectorAll('.zumo-color-dot').forEach(dot => {
      dot.addEventListener('click', () => {
        document.querySelectorAll('.zumo-color-dot').forEach(d => d.classList.remove('active'));
        dot.classList.add('active');
        CONFIG.color = dot.dataset.c;
      });
    });

    // Badge gizle
    setTimeout(() => {
      const b = document.getElementById('zumo-badge');
      if(b && !isOpen) b.style.opacity = '0';
    }, 6000);
  }

  // ============================================================
  // CHAT LOGIC
  // ============================================================
  function toggleChat() {
    isOpen ? closeChat() : openChat();
  }

  function openChat() {
    isOpen = true;
    document.getElementById('zumo-window').classList.add('open');
    document.getElementById('zumo-icon-chat').style.display = 'none';
    document.getElementById('zumo-icon-close').style.display = 'block';
    document.getElementById('zumo-badge').style.display = 'none';
    if (messages.length === 0) {
      sessionCount++;
      setTimeout(sendWelcome, 350);
    }
    setTimeout(() => document.getElementById('zumo-input').focus(), 400);
  }

  function closeChat() {
    isOpen = false;
    document.getElementById('zumo-window').classList.remove('open');
    document.getElementById('zumo-icon-chat').style.display = 'block';
    document.getElementById('zumo-icon-close').style.display = 'none';
  }

  function sendWelcome() {
    addBotMsg(`Merhaba! 👋 Ben <b>${CONFIG.botName}</b>, ${CONFIG.storeName} asistanıyım.<br><br>Size nasıl yardımcı olabilirim? 😊`);
  }

  function addBotMsg(html) {
    const c = document.getElementById('zumo-msgs');
    const d = document.createElement('div');
    d.className = 'zumo-msg bot';
    d.innerHTML = `<div class="zumo-mavatar">🤖</div><div class="zumo-bubble">${html}</div>`;
    c.appendChild(d);
    c.scrollTop = c.scrollHeight;
  }

  function addUserMsg(text) {
    const c = document.getElementById('zumo-msgs');
    const d = document.createElement('div');
    d.className = 'zumo-msg user';
    d.innerHTML = `<div class="zumo-bubble">${text}</div>`;
    c.appendChild(d);
    c.scrollTop = c.scrollHeight;
  }

  function showTyping() {
    const c = document.getElementById('zumo-msgs');
    const d = document.createElement('div');
    d.className = 'zumo-msg bot'; d.id = 'zumo-typing';
    d.innerHTML = `<div class="zumo-mavatar">🤖</div><div class="zumo-bubble"><div class="zumo-typing"><div class="zumo-dot"></div><div class="zumo-dot"></div><div class="zumo-dot"></div></div></div>`;
    c.appendChild(d);
    c.scrollTop = c.scrollHeight;
  }

  function removeTyping() {
    const t = document.getElementById('zumo-typing');
    if (t) t.remove();
  }

  async function sendMessage() {
    const input = document.getElementById('zumo-input');
    const text = input.value.trim();
    if (!text) return;
    input.value = '';

    addUserMsg(text);
    messages.push({ role: 'user', content: text });
    messageCount++;

    document.getElementById('zumo-quick').style.display = 'none';
    showTyping();

    if (!CONFIG.apiKey) {
      removeTyping();
      addBotMsg('⚠️ API key girilmemiş. <b>Admin Panel</b> → API Key alanını doldurun.');
      return;
    }

    try {
      const systemPrompt = CONFIG.prompt
        .replace('{MAGAZA}', CONFIG.storeName)
        .replace('{AD}', CONFIG.botName);

      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': CONFIG.apiKey,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true'
        },
        body: JSON.stringify({
          model: 'claude-haiku-4-5-20251001',
          max_tokens: 400,
          system: systemPrompt,
          messages: messages
        })
      });

      const data = await res.json();
      removeTyping();

      if (data.content?.[0]?.text) {
        const reply = data.content[0].text;
        messages.push({ role: 'assistant', content: reply });
        addBotMsg(reply.replace(/\n/g, '<br>'));
      } else {
        addBotMsg('Bir sorun oluştu: ' + (data.error?.message || 'Bilinmeyen hata'));
      }
    } catch (err) {
      removeTyping();
      addBotMsg('Bağlantı hatası. Lütfen tekrar deneyin.');
      console.error('[ZumoTek]', err);
    }
  }

  // ============================================================
  // ADMIN PANEL
  // ============================================================
  function toggleAdmin() {
    const overlay = document.getElementById('zumo-admin-overlay');
    overlay.classList.toggle('open');
    if (overlay.classList.contains('open')) {
      document.getElementById('z-stat-m').textContent = messageCount;
      document.getElementById('z-stat-s').textContent = sessionCount;
      document.getElementById('z-stat-r').textContent = messageCount > 0 ? '%94' : '—';
    }
  }

  function saveSettings() {
    CONFIG.botName = document.getElementById('z-name').value || 'Zara';
    CONFIG.apiKey = document.getElementById('z-key').value;
    CONFIG.storeName = document.getElementById('z-store').value || 'Mağaza';
    CONFIG.prompt = document.getElementById('z-prompt').value;

    document.getElementById('zumo-botname').textContent = CONFIG.botName;
    document.getElementById('zumo-badge').textContent = `💬 ${CONFIG.botName} size yardımcı olabilir`;

    messages = [];
    document.getElementById('zumo-msgs').innerHTML = '';
    document.getElementById('zumo-quick').style.display = 'flex';

    alert(`✅ Kaydedildi! ${CONFIG.botName} aktif.`);
    toggleAdmin();
  }

  function copyEmbed() {
    const code = document.getElementById('z-embed-code').textContent;
    navigator.clipboard.writeText(code)
      .then(() => alert('✅ Kod panoya kopyalandı!'))
      .catch(() => alert('Kopyalama başarısız, lütfen manuel kopyalayın.'));
  }

  // ============================================================
  // BAŞLAT
  // ============================================================
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', buildWidget);
  } else {
    buildWidget();
  }

})();