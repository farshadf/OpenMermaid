type List = 'favorites' | 'recent';
const keys = { favorites: 'open-mermaid:favorites:v1', recent: 'open-mermaid:recent:v1' };
const limit = { favorites: 100, recent: 12 };
const fallback = new Map<List, string[]>();

function read(key: List): string[] {
  const memory = fallback.get(key);
  if (memory) return memory.slice();
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(keys[key]) ?? '[]');
    if (Array.isArray(stored)) {
      const values: unknown[] = stored;
      return [
        ...new Set(
          values.filter(
            (v): v is string => typeof v === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/u.test(v),
          ),
        ),
      ].slice(0, limit[key]);
    }
  } catch {
    /* Preferences are optional. */
  }
  return [];
}

function save(key: List, list: string[]) {
  const values = list.slice(0, limit[key]);
  try {
    if (values.length) localStorage.setItem(keys[key], JSON.stringify(values));
    else localStorage.removeItem(keys[key]);
    fallback.delete(key);
  } catch {
    fallback.set(key, values);
  }
}

export function readLists() {
  return { favorites: read('favorites'), recent: read('recent') };
}
export function toggleFavorite(slug: string) {
  const favorites = read('favorites');
  save(
    'favorites',
    favorites.includes(slug) ? favorites.filter((item) => item !== slug) : [slug, ...favorites],
  );
}
export function rememberTemplate(slug: string) {
  save('recent', [slug, ...read('recent').filter((item) => item !== slug)]);
}
export function clearList(key: List) {
  save(key, []);
}
