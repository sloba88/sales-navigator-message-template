// Popup script for managing message and invitation templates

document.addEventListener('DOMContentLoaded', async () => {
  // Tab switching
  const tabs = document.querySelectorAll('.tab');
  const tabContents = document.querySelectorAll('.tab-content');
  
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const tabName = tab.getAttribute('data-tab');
      
      // Update active tab
      tabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      
      // Update active content
      tabContents.forEach(content => content.classList.remove('active'));
      document.getElementById(`${tabName}-tab`)?.classList.add('active');
    });
  });

  // Message template elements
  const subjectInput = document.getElementById('subject') as HTMLInputElement;
  const messageTextarea = document.getElementById('message') as HTMLTextAreaElement;
  const saveMessageBtn = document.getElementById('saveMessageBtn') as HTMLButtonElement;

  // Invitation template elements
  const invitationTextarea = document.getElementById('invitation') as HTMLTextAreaElement;
  const saveInvitationBtn = document.getElementById('saveInvitationBtn') as HTMLButtonElement;

  // Load saved templates
  const result = await chrome.storage.sync.get(['messageTemplate', 'invitationTemplate']);
  
  if (result.messageTemplate) {
    subjectInput.value = result.messageTemplate.subject || '';
    messageTextarea.value = result.messageTemplate.message || '';
  }
  
  if (result.invitationTemplate) {
    invitationTextarea.value = result.invitationTemplate.message || '';
  }

  // Save message template
  saveMessageBtn.addEventListener('click', async () => {
    const template = {
      subject: subjectInput.value,
      message: messageTextarea.value
    };

    await chrome.storage.sync.set({ messageTemplate: template });
    showStatus('status', 'Message template saved successfully!', 'success');
  });

  // Save invitation template
  saveInvitationBtn.addEventListener('click', async () => {
    const template = {
      message: invitationTextarea.value
    };

    await chrome.storage.sync.set({ invitationTemplate: template });
    showStatus('status-invitation', 'Invitation template saved successfully!', 'success');
  });
});

function showStatus(elementId: string, message: string, type: 'success') {
  const statusDiv = document.getElementById(elementId) as HTMLDivElement;
  statusDiv.textContent = message;
  statusDiv.className = type;
  statusDiv.style.display = 'block';
  
  setTimeout(() => {
    statusDiv.style.display = 'none';
  }, 2000);
}
