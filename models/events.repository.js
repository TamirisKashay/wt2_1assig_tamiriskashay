const fs = require('node:fs/promises');
const path = require('node:path');
const DATA_FILE = path.join(__dirname, '..', 'data', 'events.json');
let writeQueue = Promise.resolve();
function enqueueWrite(task) {
  const next = writeQueue.then(task, task);
  writeQueue = next.catch(() => {});
  return next;
}
async function readAll() {
  try {
    const raw = await fs.readFile(DATA_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    if (err.code === 'ENOENT') return [];
    throw err;
  }
}
async function writeAllInternal(items) {
  await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });
  const tmpFile = `${DATA_FILE}.tmp`;
  await fs.writeFile(tmpFile, JSON.stringify(items, null, 2), 'utf8');
  await fs.rename(tmpFile, DATA_FILE);
}
async function writeAll(items) { return enqueueWrite(() => writeAllInternal(items)); }
async function findById(id) { return (await readAll()).find((item) => item.id === id) || null; }
async function create(item) {
  return enqueueWrite(async () => { const items = await readAll(); items.push(item); await writeAllInternal(items); return item; });
}
async function update(id, patch) {
  return enqueueWrite(async () => {
    const items = await readAll();
    const index = items.findIndex((item) => item.id === id);
    if (index === -1) return null;
    const updated = { ...items[index], ...patch, id };
    items[index] = updated;
    await writeAllInternal(items);
    return updated;
  });
}
async function remove(id) {
  return enqueueWrite(async () => {
    const items = await readAll();
    const index = items.findIndex((item) => item.id === id);
    if (index === -1) return false;
    items.splice(index, 1);
    await writeAllInternal(items);
    return true;
  });
}
module.exports = { readAll, writeAll, findById, create, update, remove };
