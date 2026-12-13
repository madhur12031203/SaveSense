import { config } from './config.js';
import { SaveSenseCloud } from './supabase-client.js';

const key = 'savesense-cloud-session';
const restrictStorage = chrome.storage.local.setAccessLevel({ accessLevel: 'TRUSTED_CONTEXTS' });

export const cloud = new SaveSenseCloud(config, {
  read: async () => {
    await restrictStorage;
    return (await chrome.storage.local.get(key))[key] || null;
  },
  write: async session => {
    await restrictStorage;
    if (session) await chrome.storage.local.set({ [key]: session });
    else await chrome.storage.local.remove(key);
  },
});
