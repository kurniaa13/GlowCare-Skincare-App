import * as SecureStore from 'expo-secure-store';

const CHUNK = 500; // characters; stays under ~2 KB even for multi-byte text
const OPTS = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };

async function removeItem(key) {
  const n = Number(await SecureStore.getItemAsync(`${key}.n`, OPTS)) || 0;
  await SecureStore.deleteItemAsync(`${key}.n`, OPTS);
  for (let i = 0; i < n; i++) {
    await SecureStore.deleteItemAsync(`${key}.${i}`, OPTS);
  }
}

async function setItem(key, value) {
  await removeItem(key);
  const n = Math.ceil(value.length / CHUNK);
  for (let i = 0; i < n; i++) {
    const part = value.slice(i * CHUNK, (i + 1) * CHUNK);
    await SecureStore.setItemAsync(`${key}.${i}`, part, OPTS);
  }
  // written last: an interrupted write is never read as a valid session
  await SecureStore.setItemAsync(`${key}.n`, String(n), OPTS);
}

async function getItem(key) {
  const n = Number(await SecureStore.getItemAsync(`${key}.n`, OPTS)) || 0;
  if (n === 0) return null;
  let value = '';
  for (let i = 0; i < n; i++) {
    const part = await SecureStore.getItemAsync(`${key}.${i}`, OPTS);
    if (part === null) { await removeItem(key); return null; }
    value += part;
  }
  return value;
}

export const secureSessionStorage = { getItem, setItem, removeItem };