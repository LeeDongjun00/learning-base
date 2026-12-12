(() => {
  const root = document.documentElement;
  const child = document.currentScript.hasAttribute('data-reader');
  if (child) {
    if (window.parent === window || !window.parent.LearningTheme) return;
    // Embedded CBTs also restore their standalone preference during navigation.
    // Keep the library selection authoritative without changing their saved data.
    root.classList.add('library-embedded');
    function sync() {
      const tone = window.parent.LearningTheme.tone;
      if (root.dataset.theme !== tone) root.dataset.theme = tone;
      root.style.colorScheme = tone;
    }
    new MutationObserver(sync).observe(root, {attributes:true, attributeFilter:['data-theme']});
    window.addEventListener('library-theme-change', sync);
    sync();
    return;
  }
  const key = 'learning-base:appearance';
  const valid = value => ['light', 'dark', 'system'].includes(value);
  const media = matchMedia('(prefers-color-scheme: dark)');
  let mode = 'system';
  function restore() {
    try {
      const value = localStorage.getItem(key);
      mode = valid(value) ? value : 'system';
    } catch { /* Retain this page's selection when storage is unavailable. */ }
    refresh();
  }
  function refresh() {
    const systemDark = window.LibraryAppearance?.systemDark() ?? media.matches;
    const tone = mode === 'system' ? (systemDark ? 'dark' : 'light') : mode;
    root.dataset.theme = tone;
    root.style.colorScheme = tone;
    const color = tone === 'dark' ? '#151d1b' : '#f8f7f2';
    document.querySelector('meta[name="theme-color"]').content = color;
    window.LibraryAppearance?.setDark(tone === 'dark');
    const select = document.getElementById('global-theme');
    if (select) select.value = mode;
    document.querySelector('iframe')?.contentWindow?.dispatchEvent(new Event('library-theme-change'));
  }
  window.LearningTheme = {
    get tone() { return root.dataset.theme; },
    select(value) {
      if (!valid(value)) return;
      mode = value;
      try { localStorage.setItem(key, mode); } catch { /* Applies in memory. */ }
      refresh();
    },
    refresh
  };
  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) restore();
  });
  window.addEventListener('pageshow', restore);
  media.addEventListener('change', refresh);
  restore();
})();
