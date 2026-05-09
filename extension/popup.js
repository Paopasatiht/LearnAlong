const toggle = document.getElementById('toggle');
const status = document.getElementById('status');
const modeVocab = document.getElementById('mode-vocab');
const modeRapper = document.getElementById('mode-rapper');
const modeLabel = document.getElementById('mode-label');

chrome.storage.local.get(['learnalong_active', 'learnalong_mode'], (data) => {
  toggle.checked = data.learnalong_active ?? false;
  updateStatus(toggle.checked);
  setMode(data.learnalong_mode ?? 'vocab');
});

toggle.addEventListener('change', () => {
  chrome.storage.local.set({ learnalong_active: toggle.checked });
  updateStatus(toggle.checked);
});

modeVocab.addEventListener('click', () => {
  chrome.storage.local.set({ learnalong_mode: 'vocab' });
  setMode('vocab');
});

modeRapper.addEventListener('click', () => {
  chrome.storage.local.set({ learnalong_mode: 'rapper' });
  setMode('rapper');
});

function setMode(mode) {
  modeVocab.classList.toggle('active', mode === 'vocab');
  modeRapper.classList.toggle('active', mode === 'rapper');
  modeLabel.textContent = mode === 'rapper'
    ? 'วิเคราะห์ rhyme scheme + สร้างบาร์ใหม่'
    : 'อธิบาย vocab + สรุปความหมาย';
}

function updateStatus(active) {
  status.textContent = active
    ? 'Active — pause video to analyze'
    : 'Inactive — toggle to enable';
  status.style.color = active ? '#F47920' : '#555';
}
