(function () {
  'use strict';
  const BUILD_VERSION = '20261118-multilang2';
  try {
    if (localStorage.getItem('agogoMediaReadyVersion') === BUILD_VERSION) {
      document.documentElement.classList.add('media-ready');
    } else {
      document.documentElement.classList.add('media-loading');
    }
  } catch (_) {
    document.documentElement.classList.add('media-loading');
  }
})();
