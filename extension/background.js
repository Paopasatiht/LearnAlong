chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type !== 'ANALYZE') return;

  fetch('http://localhost:8765/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(message.payload),
  })
    .then((res) => res.json())
    .then((data) => sendResponse({ ok: true, data }))
    .catch((err) => sendResponse({ ok: false, error: err.message }));

  return true; // keep message channel open for async response
});
