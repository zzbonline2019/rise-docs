(function () {
  'use strict';

  var navSide = document.querySelector('.wy-nav-side');
  var contentWrap = document.querySelector('.wy-nav-content-wrap');
  var bodyMask = document.querySelector('.wy-body-mask');
  var menuButton = document.querySelector('[data-toggle="wy-nav-top"]');

  function setDrawer(open) {
    if (!navSide || !contentWrap) return;
    navSide.classList.toggle('shift', open);
    contentWrap.classList.toggle('shift', open);
    if (bodyMask) bodyMask.classList.toggle('on', open);
    if (menuButton) menuButton.setAttribute('aria-expanded', open ? 'true' : 'false');
  }

  if (menuButton) {
    menuButton.addEventListener('click', function () {
      setDrawer(!(navSide && navSide.classList.contains('shift')));
    });
  }

  if (bodyMask) {
    bodyMask.addEventListener('click', function () {
      setDrawer(false);
    });
  }

  document.querySelectorAll('.wy-nav-side a').forEach(function (link) {
    link.addEventListener('click', function () {
      if (window.innerWidth <= 768) setDrawer(false);
    });
  });

  /* 右下角 latest 版本徽标（复刻 RTD 原生交互） */
  var versionBox = document.querySelector('.rst-versions.rst-badge');
  var versionToggle = document.querySelector('.rst-current-version');

  function setVersions(open) {
    if (!versionBox || !versionToggle) return;
    versionBox.classList.toggle('shift-up', open);
    versionToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
  }

  if (versionToggle && versionBox) {
    versionToggle.addEventListener('click', function (e) {
      e.stopPropagation();
      setVersions(!versionBox.classList.contains('shift-up'));
    });
    versionToggle.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setVersions(!versionBox.classList.contains('shift-up'));
      }
    });
    document.addEventListener('click', function (e) {
      if (!versionBox.contains(e.target)) setVersions(false);
    });
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      setDrawer(false);
      setVersions(false);
    }
  });
})();
