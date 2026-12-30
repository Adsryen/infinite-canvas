(function () {
  var KEY = 'infinite-canvas-v1:prompt_source_store';
  var DONE = 'infinite-canvas-v1:ic_seed_oldsd_presets_done_v2';
  var SRC = {
    id: 'oldsd-workbench-presets',
    name: '图生图工作台预设',
    url: 'http://localhost:17371/ic-prompts/oldsd-workbench-presets.json',
    homepage: '',
    enabled: true,
    builtIn: false
  };
  var BUILTIN_IDS = [
    'banana-prompt-quicker',
    'davidwu-gpt-image2-prompts',
    'freestylefly-gpt-image-2',
    'awesome-gpt-image',
    'awesome-gpt4o-image-prompts',
    'youmind-gpt-image-2',
    'youmind-nano-banana-pro'
  ];
  try {
    if (localStorage.getItem(DONE)) return;
    var raw = localStorage.getItem(KEY);
    var obj = raw ? JSON.parse(raw) : { state: {}, version: 0 };
    if (!obj || typeof obj !== 'object') obj = { state: {}, version: 0 };
    if (!obj.state || typeof obj.state !== 'object') obj.state = {};
    if (!Array.isArray(obj.state.sources)) obj.state.sources = [];
    if (!obj.state.schedule || typeof obj.state.schedule !== 'object') {
      obj.state.schedule = { intervalMinutes: 30, lastFetchedAt: '' };
    }
    var sources = obj.state.sources;
    var seen = {};
    for (var i = 0; i < sources.length; i++) {
      var s = sources[i];
      if (!s || !s.id) continue;
      seen[s.id] = true;
      if (BUILTIN_IDS.indexOf(s.id) >= 0) s.enabled = false;
    }
    for (var j = 0; j < BUILTIN_IDS.length; j++) {
      if (!seen[BUILTIN_IDS[j]]) {
        sources.push({ id: BUILTIN_IDS[j], name: '', url: '', homepage: '', enabled: false, builtIn: true });
      }
    }
    if (!seen[SRC.id]) sources.push(SRC);
    localStorage.setItem(KEY, JSON.stringify(obj));
    localStorage.setItem(DONE, '1');
    location.reload();
  } catch (e) {}
})();
