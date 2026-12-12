(function () {
  'use strict';
  const BUILD_VERSION = '20261118-headerright4';
  document.documentElement.classList.remove('media-loading');
  document.documentElement.classList.add('media-ready');
  document.documentElement.setAttribute('data-media-progress', '100');
  try {
    localStorage.setItem('agogoMediaReadyVersion', BUILD_VERSION);
  } catch (_) {}
})();
