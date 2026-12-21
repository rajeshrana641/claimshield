// Stable production page namespace in the shared account. Existing cs-* events are explicitly named.
// Do not count preview-host page views as AtkaPaisa visitors.
window.goatcounter = window.goatcounter || {};
window.goatcounter.path = function (p) {
  if (!/^(www\.)?atkapaisa\.com$/i.test(location.hostname)) return null;
  return 'atkapaisa.com' + p;
};
