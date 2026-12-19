// Prefix every page view with the domain, so AtkaPaisa and VisaPhotoBooth
// stay separate in the shared GoatCounter account (e.g. "atkapaisa.com/guides/").
window.goatcounter = window.goatcounter || {};
window.goatcounter.path = function (p) { return location.host + p; };
