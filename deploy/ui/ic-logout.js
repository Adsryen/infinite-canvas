
(function () {
  function add() {
    if (document.getElementById('ic-logout-btn')) return;
    var a = document.createElement('a');
    a.id = 'ic-logout-btn';
    a.href = '/logout';
    a.title = '退出登录';
    a.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex:none"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg><span>退出登录</span>';
    a.style.cssText = 'position:fixed;left:14px;bottom:14px;z-index:9999;display:inline-flex;align-items:center;gap:6px;padding:8px 12px;border-radius:8px;background:rgba(22,26,32,.92);border:1px solid #2b323d;color:#aab1bd;font-size:13px;line-height:1;text-decoration:none;box-shadow:0 4px 16px rgba(0,0,0,.35);backdrop-filter:blur(6px);cursor:pointer';
    a.onmouseenter = function () { a.style.color = '#ffffff'; a.style.borderColor = '#4a5568'; };
    a.onmouseleave = function () { a.style.color = '#aab1bd'; a.style.borderColor = '#2b323d'; };
    document.body.appendChild(a);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', add); else add();
})();
