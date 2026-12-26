// Runs before the page paints, so there is no flash of the wrong theme.
try {
  var t = localStorage.getItem('mb_theme')
  document.documentElement.dataset.theme = t === 'dark' || t === 'light' ? t : matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
} catch (e) { document.documentElement.dataset.theme = 'light' }
