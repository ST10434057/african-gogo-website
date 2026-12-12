(function () {
  'use strict';
  const BUILD_VERSION = '20260930-prod1';
  try {
    if (sessionStorage.getItem('agogoMediaReadyVersion') === BUILD_VERSION) {
      document.documentElement.classList.add('media-ready');
    } else {
      document.documentElement.classList.add('media-loading');
    }
  } catch (_) {
    document.documentElement.classList.add('media-ready');
  }
})();
