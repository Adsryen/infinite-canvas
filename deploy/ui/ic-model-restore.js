(function () {
  try {
    var DONE = 'infinite-canvas-v1:ic_model_1214_restore_done';
    if (localStorage.getItem(DONE)) return;
    var KEY = 'infinite-canvas-v1:ai_config_store';
    var raw = localStorage.getItem(KEY);
    if (!raw) { localStorage.setItem(DONE, '1'); return; }
    var data = JSON.parse(raw);
    var config = data && data.state && data.state.config;
    if (!config || typeof config.textModel !== 'string') { localStorage.setItem(DONE, '1'); return; }
    var oldValue = '3BGHhYcOVwziyAsdglBcw::deepseek-v4.1-flash';
    if (config.textModel === oldValue) {
      config.textModel = oldValue + '-1214';
      localStorage.setItem(KEY, JSON.stringify(data));
      localStorage.setItem(DONE, '1');
      location.reload();
      return;
    }
    localStorage.setItem(DONE, '1');
  } catch (e) {}
})();
