import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, '..', 'data');
const HISTORY_FILE = path.join(DATA_DIR, 'history.json');

let writeQueue = Promise.resolve();

async function ensureFile() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    await fs.access(HISTORY_FILE);
  } catch {
    await fs.writeFile(HISTORY_FILE, '[]\n', 'utf8');
  }
}

export async function readHistory() {
  await ensureFile();
  const content = await fs.readFile(HISTORY_FILE, 'utf8');
  if (!content.trim()) {
    return [];
  }
  const parsed = JSON.parse(content);
  if (!Array.isArray(parsed)) {
    throw new Error('History file root must be an array');
  }
  return parsed;
}

export function appendHistory(record) {
  const nextTask = writeQueue.then(async () => {
    const items = await readHistory();
    items.unshift(record);
    await fs.writeFile(HISTORY_FILE, JSON.stringify(items, null, 2) + '\n', 'utf8');
    return record;
  });

  writeQueue = nextTask.catch(() => {});
  return nextTask;
}

export function clearHistory() {
  const nextTask = writeQueue.then(async () => {
    await ensureFile();
    await fs.writeFile(HISTORY_FILE, '[]\n', 'utf8');
  });

  writeQueue = nextTask.catch(() => {});
  return nextTask;
}