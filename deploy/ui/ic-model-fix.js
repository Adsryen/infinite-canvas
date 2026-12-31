(function () {
  try {
    var KEY = 'infinite-canvas-v1:ai_config_store';
    var raw = localStorage.getItem(KEY);
    if (!raw) return;
    var data = JSON.parse(raw);
    var config = data && data.state && data.state.config;
    if (!config || typeof config.textModel !== 'string') return;
    var fixed = config.textModel.replace(/::deepseek-v4\.1-flash-1214$/, '::deepseek-v4.1-flash');
    if (fixed === config.textModel) return;
    config.textModel = fixed;
    localStorage.setItem(KEY, JSON.stringify(data));
    location.reload();
  } catch (e) {}
})();
