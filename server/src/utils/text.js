const removeAccents = (str = '') => {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D');
};

const normalize = (str = '') =>
  removeAccents(String(str))
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

const matches = (haystack, needle) => {
  const n = normalize(needle);
  if (!n) return true;
  return normalize(haystack).includes(n);
};

module.exports = { removeAccents, normalize, matches };
