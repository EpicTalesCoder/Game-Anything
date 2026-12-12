// Bilingual locale loader & runtime switcher for Sustained! (Vietnamese default + English).
const SUPPORTED = ['vi', 'en'];

export function resolveLang(requested = new URLSearchParams(location.search).get('lang')) {
  return requested === 'en' ? 'en' : 'vi';
}

export async function loadLocaleTable(lang) {
  const safe = SUPPORTED.includes(lang) ? lang : 'vi';
  const url = new URL(`./i18n/${safe}.json`, import.meta.url);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Cannot load locale ${safe}: HTTP ${res.status}`);
  return res.json();
}

export async function initI18n() {
  const initial = resolveLang();
  const [viTable, enTable] = await Promise.all([loadLocaleTable('vi'), loadLocaleTable('en')]);
  const tables = { vi: viTable, en: enTable };
  let current = initial;
  document.documentElement.lang = current;

  function format(text, vars = {}) {
    return String(text).replace(/\{(\w+)\}/g, (_, key) => String(vars[key] ?? `{${key}}`));
  }

  function applyStaticCopy() {
    const L = tables[current];
    document.documentElement.lang = current;
    document.title = L.title;
    for (const el of document.querySelectorAll('[data-copy]')) {
      const key = el.dataset.copy;
      if (Object.hasOwn(L, key)) el.textContent = L[key];
    }
    for (const el of document.querySelectorAll('[data-copy-label]')) {
      const key = el.dataset.copyLabel;
      if (Object.hasOwn(L, key)) el.setAttribute('aria-label', L[key]);
    }
  }

  return {
    get lang() { return current; },
    get L() { return tables[current]; },
    get other() { return current === 'vi' ? 'en' : 'vi'; },
    table(lang = current) { return tables[lang] ?? tables.vi; },
    setLang(next) {
      if (!SUPPORTED.includes(next)) return current;
      current = next;
      applyStaticCopy();
      return current;
    },
    format,
    applyStaticCopy,
  };
}
