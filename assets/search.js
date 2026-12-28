(function () {
  'use strict';

  var isEn = (document.documentElement.getAttribute('lang') || '').toLowerCase().indexOf('en') === 0;
  var params = new URLSearchParams(window.location.search);
  var query = (params.get('q') || '').trim();
  var input = document.getElementById('search-page-input');
  var summary = document.getElementById('search-summary');
  var resultsEl = document.getElementById('search-results');

  if (input) input.value = query;
  if (!resultsEl || !summary) return;

  var L = isEn ? {
    prompt: 'Enter keywords to search the RISE documentation (e.g. GP, HDF5, logits, 1240K, MAF).',
    found: function (q, n) { return 'Found ' + n + ' matching section' + (n === 1 ? '' : 's') + ' for "' + q + '".'; },
    none: 'No matching sections found. Try shorter keywords such as GP, HDF5, 1240K, MAF, or logits.'
  } : {
    prompt: '请输入关键词搜索 RISE 文档（例如：GP、HDF5、logits、1240K、MAF）。',
    found: function (q, n) { return '关键词 “' + q + '” 共找到 ' + n + ' 个相关段落。'; },
    none: '没有找到匹配的内容。请尝试更短的关键词，例如 GP、HDF5、1240K、MAF、logits。'
  };

  function escapeHtml(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function escapeReg(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function highlight(text, terms) {
    var out = escapeHtml(text);
    terms.forEach(function (t) {
      if (!t) return;
      out = out.replace(new RegExp('(' + escapeReg(escapeHtml(t)) + ')', 'gi'), '<mark class="search-hit">$1</mark>');
    });
    return out;
  }

  if (!query) {
    summary.textContent = L.prompt;
    return;
  }

  var terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  var index = Array.isArray(window.RISE_SEARCH_INDEX) ? window.RISE_SEARCH_INDEX : [];
  var matches = [];

  index.forEach(function (item) {
    var hay = (item.title + ' ' + item.pageTitle + ' ' + item.text).toLowerCase();
    if (!terms.every(function (t) { return hay.indexOf(t) !== -1; })) return;

    var lowerText = item.text.toLowerCase();
    var pos = -1;
    for (var i = 0; i < terms.length; i++) {
      var found = lowerText.indexOf(terms[i]);
      if (found !== -1 && (pos === -1 || found < pos)) pos = found;
    }
    var start = Math.max(0, pos - 50);
    var end = Math.min(item.text.length, (pos === -1 ? 0 : pos) + 170);
    var excerpt = (start > 0 ? '…' : '') + item.text.slice(start, end) + (end < item.text.length ? '…' : '');

    var title = item.title === item.pageTitle ? item.title : item.pageTitle + (isEn ? ' › ' : ' › ') + item.title;
    matches.push({ item: item, title: title, excerpt: excerpt });
  });

  summary.textContent = L.found(query, matches.length);

  if (!matches.length) {
    resultsEl.innerHTML = '<p>' + escapeHtml(L.none) + '</p>';
    return;
  }

  var html = '<ul class="search-results-list">';
  matches.forEach(function (m) {
    html += '<li><a class="search-result-title" href="' + escapeHtml(m.item.url) + '">'
      + highlight(m.title, terms) + '</a><p class="search-context">'
      + highlight(m.excerpt, terms) + '</p></li>';
  });
  html += '</ul>';
  resultsEl.innerHTML = html;
})();
