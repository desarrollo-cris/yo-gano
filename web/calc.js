(function (root) {
  const parse = input => {
    const s = String(input).trim().replace(/^\$\s*/, '');
    if (!/^(?:\d+|\d{1,3}(?:\.\d{3})+|\d{1,3}(?:[ \u00A0\u202F]\d{3})+)$/.test(s)) return null;
    const value = Number(s.replace(/[^0-9]/g, ''));
    return value <= 999999999999 ? value : null;
  };
  const digits = value => String(value).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const money = value => (value < 0 ? '−$' : '$') + digits(Math.abs(value));
  function compute(cobro, vat, expenses) {
    const iva = vat ? Math.round(cobro * 19 / 100) : 0;
    const other = expenses.reduce((sum, n) => sum + n, 0);
    return { iva, other, total: iva + other, profit: cobro - iva - other };
  }
  const api = { parse, digits, money, compute };
  if (typeof module !== 'undefined') module.exports = api;
  else root.YoGanoCalc = api;
})(globalThis);
