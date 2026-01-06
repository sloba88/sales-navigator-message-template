// Popup script for managing message templates

document.addEventListener('DOMContentLoaded', async () => {
  const subjectInput = document.getElementById('subject') as HTMLInputElement;
  const messageTextarea = document.getElementById('message') as HTMLTextAreaElement;
  const saveBtn = document.getElementById('saveBtn') as HTMLButtonElement;

  // Load saved template
  const result = await chrome.storage.sync.get(['messageTemplate']);
  if (result.messageTemplate) {
    subjectInput.value = result.messageTemplate.subject || '';
    messageTextarea.value = result.messageTemplate.message || '';
  }

  // Save template
  saveBtn.addEventListener('click', async () => {
    const template = {
      subject: subjectInput.value,
      message: messageTextarea.value
    };

    await chrome.storage.sync.set({ messageTemplate: template });
    showStatus('Template saved successfully!', 'success');
  });
});

function showStatus(message: string, type: 'success') {
  const statusDiv = document.getElementById('status') as HTMLDivElement;
  statusDiv.textContent = message;
  statusDiv.className = type;
  statusDiv.style.display = 'block';
  
  setTimeout(() => {
    statusDiv.style.display = 'none';
  }, 2000);
}
