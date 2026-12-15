import { q } from '@/lib/db';
import { DEFAULT_SETTINGS, merge } from '@/lib/defaults';
import defaultImages from '@/data/default-images.json';

export async function getSettings() {
  const r = await q('select data from settings where id=1');
  const saved = r[0]?.data || {};
  const s = merge(DEFAULT_SETTINGS, saved);
  s.images = { ...defaultImages, ...(saved.images || {}) };
  return s;
}
export async function saveSettings(body) {
  const data = { ...body, images: { ...(body.images || {}) } };
  for (const k of Object.keys(data.images)) if (!data.images[k] || data.images[k] === defaultImages[k]) delete data.images[k];
  await q('insert into settings(id,data) values(1,$1::jsonb) on conflict(id) do update set data=$1::jsonb', [JSON.stringify(data)]);
}
