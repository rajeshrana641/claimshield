// Keep the legacy path prefix for comparisons across dashboards.
(function () {
  var gc = window.goatcounter = window.goatcounter || {};
  var testing = location.hash === '#analytics-test';
  try {
    if (testing) sessionStorage.setItem('analytics-test','1');
    if (location.hash === '#analytics-resume') sessionStorage.removeItem('analytics-test');
    testing = testing || sessionStorage.getItem('analytics-test') === '1';
  } catch (_) {}
  if (testing || !/^(www\.)?atkapaisa\.com$/i.test(location.hostname)) {
    return;
  }
  gc.path = function (p) { return 'atkapaisa.com' + p; };
  var script = document.createElement('script');
  script.async = true;
  script.setAttribute('data-goatcounter','https://atkapaisa.goatcounter.com/count');
  script.src = 'https://gc.zgo.at/count.js';
  document.head.appendChild(script);
})();
