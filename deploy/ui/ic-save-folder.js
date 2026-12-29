(function () {
  if (window.__icFolderChoice) return;
  window.__icFolderChoice = true;
  var DEFAULT = 'default';
  var skip = false;

  function getState() {
    return fetch('/api/storage/library/state', { credentials: 'include' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (rec) { return (rec && rec.value) ? rec.value : { state: { assets: [], folders: [] }, version: 0 }; });
  }
  function putState(lib) {
    return fetch('/api/storage/library/state', {
      method: 'PUT', credentials: 'include', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ value: lib, clientId: 'ic-folder-' + Math.random().toString(36).slice(2) })
    }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); });
  }
  function folderPath(folders, id) {
    var map = {};
    (folders || []).forEach(function (f) { map[f.id] = f; });
    var names = [], cur = id, guard = 0;
    while (cur && cur !== DEFAULT && map[cur] && guard++ < 20) { names.unshift(map[cur].name); cur = map[cur].parentId; }
    return names.length ? names.join(' / ') : '默认素材';
  }
  function toast(msg, ok) {
    var d = document.createElement('div');
    d.textContent = msg;
    d.style.cssText = 'position:fixed;left:50%;bottom:80px;transform:translateX(-50%);z-index:10001;padding:9px 14px;border-radius:8px;font:13px/1.5 "Noto Sans SC",system-ui,sans-serif;color:#fff;background:' + (ok === true ? '#1f5f3a' : ok === 'warn' ? '#6b4a1a' : '#5b2430') + ';box-shadow:0 8px 24px rgba(0,0,0,.4);';
    document.body.appendChild(d);
    setTimeout(function () { d.remove(); }, 2600);
  }
  function closeModal() { var m = document.getElementById('ic-folder-modal'); if (m) m.remove(); }

  function proceed(btn, preIds, folderId, newName) {
    skip = true;
    try { btn.click(); } finally { skip = false; }
    var started = Date.now();
    var timer = setInterval(function () {
      getState().then(function (lib) {
        var assets = (lib.state && lib.state.assets) || [];
        var fresh = null;
        for (var i = 0; i < assets.length; i++) if (!preIds[assets[i].id]) { fresh = assets[i]; break; }
        if (fresh) {
          clearInterval(timer);
          var now = new Date().toISOString();
          if (newName) {
            var folder = { id: 'folder-' + Math.random().toString(36).slice(2, 12), name: newName, parentId: null, createdAt: now, updatedAt: now };
            lib.state.folders = (lib.state.folders || []).concat([folder]);
            fresh.folderId = folder.id;
          } else {
            fresh.folderId = folderId;
          }
          fresh.updatedAt = now;
          var label = newName || folderPath(lib.state.folders || [], fresh.folderId);
          putState(lib).then(function () {
            toast('已保存到「' + label + '」', true);
            setTimeout(function () { location.reload(); }, 700);
          }).catch(function (e) { toast('移动到文件夹失败：' + e.message, false); });
        } else if (Date.now() - started > 6000) {
          clearInterval(timer);
          toast('未检测到新资产（这张图可能已在资产库中）', false);
        }
      }).catch(function () {});
    }, 300);
  }

  function buildModal(lib, btn, preIds) {
    closeModal();
    var folders = (lib.state && lib.state.folders) || [];
    var overlay = document.createElement('div');
    overlay.id = 'ic-folder-modal';
    overlay.style.cssText = 'position:fixed;inset:0;z-index:10000;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:20px;';
    var card = document.createElement('div');
    card.style.cssText = 'width:min(92vw,380px);max-height:70vh;overflow:auto;background:#161a20;border:1px solid #2b323d;border-radius:14px;padding:18px;color:#e7e8ea;font:14px/1.6 "Noto Sans SC","Microsoft YaHei",system-ui,sans-serif;box-shadow:0 24px 64px rgba(0,0,0,.5);';
    var h = document.createElement('div');
    h.textContent = '保存到哪个资产文件夹？';
    h.style.cssText = 'font-size:15px;font-weight:700;margin-bottom:12px;';
    card.appendChild(h);
    var list = document.createElement('div');
    list.style.cssText = 'display:flex;flex-direction:column;gap:6px;';
    function makeRow(label, onClick) {
      var b = document.createElement('button');
      b.type = 'button'; b.textContent = label;
      b.style.cssText = 'text-align:left;width:100%;padding:9px 12px;border-radius:8px;border:1px solid #2c3440;background:#1b212a;color:#dfe3e8;font:inherit;cursor:pointer;';
      b.onmouseenter = function () { b.style.borderColor = '#5b6b85'; };
      b.onmouseleave = function () { b.style.borderColor = '#2c3440'; };
      b.onclick = onClick;
      return b;
    }
    list.appendChild(makeRow('默认素材', function () { closeModal(); proceed(btn, preIds, DEFAULT, null); }));
    folders.forEach(function (f) {
      list.appendChild(makeRow(folderPath(folders, f.id), function () { closeModal(); proceed(btn, preIds, f.id, null); }));
    });
    card.appendChild(list);
    var sep = document.createElement('div');
    sep.textContent = '或新建文件夹';
    sep.style.cssText = 'margin:14px 0 6px;color:#8b93a1;font-size:12px;';
    card.appendChild(sep);
    var row = document.createElement('div');
    row.style.cssText = 'display:flex;gap:8px;';
    var inp = document.createElement('input');
    inp.type = 'text'; inp.placeholder = '文件夹名称';
    inp.style.cssText = 'flex:1;min-width:0;height:36px;border-radius:8px;border:1px solid #2c3440;background:#0f1319;color:#e7e8ea;padding:0 10px;font:inherit;outline:none;';
    var okBtn = document.createElement('button');
    okBtn.type = 'button'; okBtn.textContent = '新建并保存';
    okBtn.style.cssText = 'height:36px;padding:0 12px;border-radius:8px;border:0;background:#e7e8ea;color:#101318;font:inherit;font-weight:600;cursor:pointer;white-space:nowrap;';
    okBtn.onclick = function () {
      var name = inp.value.trim();
      if (!name) { inp.focus(); return; }
      closeModal();
      proceed(btn, preIds, null, name);
    };
    row.appendChild(inp); row.appendChild(okBtn); card.appendChild(row);
    var cancel = document.createElement('button');
    cancel.type = 'button'; cancel.textContent = '取消';
    cancel.style.cssText = 'margin-top:12px;width:100%;height:34px;border-radius:8px;border:1px solid #2c3440;background:transparent;color:#9aa0a8;font:inherit;cursor:pointer;';
    cancel.onclick = closeModal; card.appendChild(cancel);
    overlay.appendChild(card);
    overlay.addEventListener('click', function (e) { if (e.target === overlay) closeModal(); });
    document.body.appendChild(overlay);
    inp.focus();
  }

  function getClickedImageKey(btn) {
    try {
      var k = Object.keys(btn).find(function (n) { return n.indexOf('__reactFiber$') === 0 || n.indexOf('__reactInternalInstance$') === 0; });
      if (!k) return null;
      var f = btn[k], depth = 0;
      while (f && depth++ < 25) {
        var p = f.memoizedProps || f.pendingProps;
        if (p && p.image && typeof p.image.storageKey === 'string') return p.image.storageKey;
        f = f.return;
      }
    } catch (e) {}
    return null;
  }
  document.addEventListener('click', function (e) {
    if (skip) return;
    var t = e.target;
    var btn = t && t.closest ? t.closest('button') : null;
    if (!btn) return;
    if ((btn.textContent || '').trim() !== '加入资产') return;
    e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
    var imageKey = getClickedImageKey(btn);
    getState().then(function (lib) {
      var assets = (lib.state && lib.state.assets) || [];
      if (imageKey) {
        var dup = null;
        for (var i = 0; i < assets.length; i++) {
          if (assets[i].data && assets[i].data.storageKey === imageKey) { dup = assets[i]; break; }
        }
        if (dup) {
          toast('这张图已经在资产库中（' + folderPath(lib.state.folders || [], dup.folderId) + '），无需重复添加', 'warn');
          return;
        }
      }
      var preIds = {};
      assets.forEach(function (a) { preIds[a.id] = true; });
      buildModal(lib, btn, preIds);
    }).catch(function (err) { toast('读取资产库失败：' + err.message, false); });
  }, true);
})();
