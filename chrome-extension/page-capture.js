// Chrome serializes this function into the clicked tab's isolated world.
function extractPageText(expectedUrl, limit) {
  if (location.href !== expectedUrl) return { changed: true };
  if (!document.body) return { text: '', truncated: false };
  const exclude = [
    'script', 'style', 'noscript', 'template', 'nav', 'footer', 'aside', 'iframe', 'svg',
    'form', 'input', 'textarea', 'select', 'button', 'dialog', '[role="navigation"]',
    '[role="dialog"]', '[role="alertdialog"]', '[contenteditable]:not([contenteditable="false"])',
    '[hidden]', '[inert]', '[aria-hidden="true"]', '[data-nosnippet]',
  ].join(',');
  const blocks = /^(ARTICLE|BLOCKQUOTE|BR|DD|DIV|DL|DT|FIGCAPTION|H[1-6]|HR|LI|MAIN|P|PRE|SECTION|TABLE|TD|TH|TR)$/;
  const visible = element => {
    if (element.closest(exclude)) return false;
    const style = getComputedStyle(element);
    return style.display !== 'none' && style.visibility === 'visible' &&
      style.opacity !== '0' && style.contentVisibility !== 'hidden';
  };
  const primary = [...document.querySelectorAll('main,[role="main"],article')].find(element =>
    visible(element) && element.getClientRects().length
  );
  const collect = root => {
    const parts = [];
    const stack = [{ node: root }];
    let size = 0;
    let remaining = 40000;
    let omitted = false;
    while (stack.length && size <= limit && remaining-- > 0) {
      const { node, newline } = stack.pop();
      if (newline) {
        parts.push('\n');
      } else if (node.nodeType === Node.TEXT_NODE) {
        const text = node.nodeValue.replace(/\s+/g, ' ').slice(0, limit + 1);
        parts.push(text);
        size += text.length;
      } else if (node.nodeType === Node.ELEMENT_NODE && visible(node)) {
        if (blocks.test(node.tagName)) {
          parts.push('\n');
          stack.push({ newline: true });
        }
        const children = Math.min(node.childNodes.length, Math.max(1, remaining));
        omitted ||= children < node.childNodes.length;
        for (let index = children - 1; index >= 0; index--) {
          stack.push({ node: node.childNodes[index] });
        }
      }
    }
    const joined = parts.join('').replace(/[ \t]*\n[ \t]*/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
    const truncated = omitted || stack.length > 0 || joined.length > limit;
    return { text: joined.slice(0, limit).replace(/[\uD800-\uDBFF]$/, '').trim(), truncated };
  };
  const captured = collect(primary || document.body);
  return primary && !captured.text ? collect(document.body) : captured;
}

export async function capturePageText(tab) {
  let results;
  try {
    results = await chrome.scripting.executeScript({
      target: { tabId: tab.id }, world: 'ISOLATED',
      func: extractPageText, args: [tab.url, 50000],
    });
  } catch {
    return { text: '', truncated: false };
  }
  if (results[0]?.result?.changed) throw new Error('The tab changed. Try again on the page you want to save.');
  return results[0]?.result || { text: '', truncated: false };
}
