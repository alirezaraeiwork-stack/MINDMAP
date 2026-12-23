(function () {
  var d = document.documentElement;
  try {
    var p = JSON.parse(localStorage.getItem('mm_prefs'));
    if (p && (p.language === 'fa' || p.language === 'en')) {
      d.lang = p.language;
      d.dir = p.language === 'fa' ? 'rtl' : 'ltr';
      d.dataset.theme = ['light', 'dark', 'system'].indexOf(p.theme) >= 0 ? p.theme : 'system';
      return;
    }
  } catch (e) { /* ignore broken storage */ }
  var fa = /^fa/i.test(navigator.language || '');
  d.lang = fa ? 'fa' : 'en';
  d.dir = fa ? 'rtl' : 'ltr';
})();
