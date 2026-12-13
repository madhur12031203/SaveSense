import { capturePageText } from './page-capture.js';

const libraries = {
  local: 'http://127.0.0.1:8765',
  beta: 'http://127.0.0.1:8767',
};
const pending = new Set();
const badgeTimers = new Map();

function setFeedback(tabId, badge, title, color) {
  clearTimeout(badgeTimers.get(tabId));
  const update = () => Promise.all([
    chrome.action.setBadgeText({ tabId, text: badge }),
    chrome.action.setBadgeBackgroundColor({ tabId, color }),
    chrome.action.setTitle({ tabId, title }),
  ]).catch(() => {});
  badgeTimers.set(tabId, setTimeout(() => {
    badgeTimers.delete(tabId);
    chrome.action.setBadgeText({ tabId, text: '' }).catch(() => {});
  }, 5000));
  return update();
}

async function savePage(tab) {
  if (!Number.isInteger(tab.id) || pending.has(tab.id)) return;
  pending.add(tab.id);
  try {
    const { betaLibrary } = await chrome.storage.local.get('betaLibrary');
    const library = betaLibrary ? libraries.beta : libraries.local;
    if (!/^https?:\/\//i.test(tab.url || '') || tab.url.length > 2048) {
      throw new Error('Open a web page to save it to SaveSense.');
    }
    await setFeedback(tab.id, '…', 'Saving to SaveSense…', '#5131a3');
    const health = await fetch(library + '/api/health', {
      redirect: 'error', signal: AbortSignal.timeout(3500),
    }).then(response => response.ok ? response.json() : null).catch(() => null);
    if (health?.app !== 'SaveSense' || health.ready !== true) {
      throw new Error(betaLibrary ? 'Start the SaveSense private beta, then click again.' :
        'Start SaveSense on this PC first, then click again.');
    }
    const snapshot = await capturePageText(tab);
    const response = await fetch(library + '/api/capture/save', {
      method: 'POST',
      redirect: 'error',
      credentials: betaLibrary ? 'include' : 'omit',
      signal: AbortSignal.timeout(12000),
      headers: { 'Content-Type': 'application/json', 'X-SaveSense-Capture': '1' },
      body: JSON.stringify({
        request_id: crypto.randomUUID(), title: (tab.title || tab.url).slice(0, 500),
        url: tab.url, page_text: snapshot.text, page_text_truncated: snapshot.truncated,
        page_text_requested: true,
      }),
    });
    if (response.status === 401 && betaLibrary) {
      await chrome.tabs.create({ url: library + '/sign-in' });
      throw new Error('Sign in to the private beta, then click SaveSense on the page again.');
    }
    const result = await response.json();
    if (!response.ok || !result.id) throw new Error(result.error || 'SaveSense could not save this page.');
    await setFeedback(tab.id, '✓', result.page_text_saved ? 'Saved to SaveSense' : 'Link saved to SaveSense', '#23784e');
  } catch (error) {
    await setFeedback(tab.id, '!', error.message || 'Save failed. Try again.', '#a43856');
  } finally {
    pending.delete(tab.id);
  }
}

chrome.action.onClicked.addListener(savePage);

chrome.runtime.onInstalled.addListener(async () => {
  const { betaLibrary } = await chrome.storage.local.get('betaLibrary');
  await chrome.contextMenus.removeAll();
  chrome.contextMenus.create({
    id: 'beta-library',
    title: 'Save to private beta library',
    type: 'checkbox',
    checked: Boolean(betaLibrary),
    contexts: ['action'],
  });
});

chrome.contextMenus.onClicked.addListener(info => {
  if (info.menuItemId === 'beta-library') {
    chrome.storage.local.set({ betaLibrary: Boolean(info.checked) }).catch(() => {});
  }
});
