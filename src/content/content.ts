// Content script for LinkedIn Sales Navigator auto-fill

console.log('LinkedIn Sales Navigator auto-fill extension loaded');

let isProcessing = false;
let justSent = false;
let lastFilledPersonName: string | null = null;
let isClearing = false;
let lastFilledInvitationName: string | null = null;

// Watch for message compose forms to appear
const observer = new MutationObserver((mutations) => {
  if (isProcessing || justSent || isClearing) return;
  
  // Check for invitation textarea with a small delay to ensure modal is fully rendered
  const invitationField = document.getElementById('connect-cta-form__invitation') as HTMLTextAreaElement;
  if (invitationField) {
    console.log('Invitation field detected, value:', invitationField.value, 'isProcessing:', isProcessing);
    if (!invitationField.value && !isProcessing) {
      // Add a small delay to ensure the modal and name are fully loaded
      setTimeout(() => {
        fillInvitationField();
      }, 100);
    }
    return;
  }
  
  // Look for the subject and message fields using stable attributes
  const subjectField = document.querySelector('input[aria-label="Subject (required)"]') as HTMLInputElement;
  const messageField = document.querySelector('textarea[name="message"]') as HTMLTextAreaElement;
  
  if (subjectField && messageField) {
    // Check if this is a "New InMail" form (appears after sending)
    const composeForm = document.querySelector('form[data-x-conversation-widget="compose-form"]');
    const newInMailIndicator = composeForm?.querySelector('span.t-bold.mrA');
    
    if (newInMailIndicator && newInMailIndicator.textContent?.trim().includes('New InMail')) {
      // This is a fresh form after sending - clear it once and don't auto-fill
      if (subjectField.value || messageField.value) {
        isClearing = true;
        console.log('New InMail detected - clearing form');
        subjectField.value = '';
        messageField.value = '';
        subjectField.dispatchEvent(new Event('input', { bubbles: true }));
        messageField.dispatchEvent(new Event('input', { bubbles: true }));
        setTimeout(() => {
          isClearing = false;
        }, 500);
      }
      return;
    }
    
    // Normal auto-fill logic for new recipient
    if (!subjectField.value && !messageField.value) {
      fillMessageFields();
    }
  }
  
  // Watch for Send button to reset processing flag
  const sendButton = document.querySelector('button[aria-label="Send"]');
  if (sendButton && !sendButton.hasAttribute('data-autofill-listener')) {
    sendButton.setAttribute('data-autofill-listener', 'true');
    sendButton.addEventListener('click', () => {
      justSent = true;
      isClearing = true;
      
      // Clear the fields immediately
      const subjectField = document.querySelector('input[aria-label="Subject (required)"]') as HTMLInputElement;
      const messageField = document.querySelector('textarea[name="message"]') as HTMLTextAreaElement;
      
      if (subjectField) {
        subjectField.value = '';
        subjectField.dispatchEvent(new Event('input', { bubbles: true }));
      }
      if (messageField) {
        messageField.value = '';
        messageField.dispatchEvent(new Event('input', { bubbles: true }));
      }
      
      console.log('Send clicked - fields cleared for:', lastFilledPersonName);
      
      // Reset flags after delay but keep lastFilledPersonName to prevent re-fill
      setTimeout(() => {
        isProcessing = false;
        justSent = false;
        isClearing = false;
        console.log('Ready for next message');
      }, 2000);
    });
  }
});

// Start observing
observer.observe(document.body, {
  childList: true,
  subtree: true
});

async function fillInvitationField() {
  if (isProcessing) {
    console.log('Already processing, skipping invitation fill');
    return;
  }
  
  isProcessing = true;
  console.log('fillInvitationField called');
  
  try {
    // Get the invitation template from storage
    const result = await chrome.storage.sync.get(['invitationTemplate']);
    if (!result.invitationTemplate || !result.invitationTemplate.message) {
      console.log('No invitation template found');
      isProcessing = false;
      return;
    }

    const template = result.invitationTemplate;
    console.log('Invitation template loaded:', template);
    
    // Extract the person's name from the invitation modal - try multiple selectors
    let nameElement = document.querySelector('.artdeco-entity-lockup__title[data-anonymize="person-name"]');
    if (!nameElement) {
      nameElement = document.querySelector('[data-anonymize="person-name"]');
    }
    
    const personName = nameElement?.textContent?.trim() || null;
    
    console.log('Person name extracted:', personName, 'nameElement found:', !!nameElement);
    
    // Only fill if the person name has changed from the last fill
    if (!personName || personName === lastFilledInvitationName || personName.startsWith('🧙‍♂️')) {
      console.log('Same person, own name, or no name found - skipping invitation auto-fill. Current:', personName, 'Last:', lastFilledInvitationName);
      isProcessing = false;
      return;
    }
    
    // Replace {name} placeholder with the first name
    let message = template.message || '';
    
    if (personName) {
      const firstName = personName.split(' ')[0];
      message = message.replace(/{name}/gi, firstName);
    }
    
    console.log('Final invitation message:', message);
    
    // Fill in the invitation field
    const invitationField = document.getElementById('connect-cta-form__invitation') as HTMLTextAreaElement;
    
    console.log('Invitation field found:', !!invitationField);
    
    if (invitationField) {
      console.log('Setting invitation field value to:', message);
      invitationField.value = message;
      invitationField.dispatchEvent(new Event('input', { bubbles: true }));
      invitationField.dispatchEvent(new Event('change', { bubbles: true }));
      invitationField.focus();
      
      // Remember this person's name
      lastFilledInvitationName = personName;
      
      console.log('Invitation field auto-filled successfully for:', personName);
    } else {
      console.log('Invitation field not found!');
    }
  } catch (error) {
    console.error('Error auto-filling invitation:', error);
  } finally {
    setTimeout(() => {
      isProcessing = false;
      console.log('isProcessing reset to false');
    }, 1000);
  }
}

async function fillMessageFields() {
  isProcessing = true;
  
  try {
    // Get the template from storage
    const result = await chrome.storage.sync.get(['messageTemplate']);
    if (!result.messageTemplate) {
      console.log('No template found');
      isProcessing = false;
      return;
    }

    const template = result.messageTemplate;
    
    // Extract the person's name
    const personName = extractPersonName();
    
    // Ignore if it's your own name (starts with emoticon) or if it matches the last filled name
    if (!personName || personName.startsWith('🧙‍♂️') || personName === lastFilledPersonName) {
      console.log('Same person, own name, or no name found - skipping auto-fill. Current:', personName, 'Last:', lastFilledPersonName);
      isProcessing = false;
      return;
    }
    
    // Replace {name} placeholder with the first name
    let subject = template.subject || '';
    let message = template.message || '';
    
    if (personName) {
      const firstName = personName.split(' ')[0];
      subject = subject.replace(/{name}/gi, firstName);
      message = message.replace(/{name}/gi, firstName);
    }
    
    // Fill in the fields using stable attributes
    const subjectField = document.querySelector('input[aria-label="Subject (required)"]') as HTMLInputElement;
    const messageField = document.querySelector('textarea[name="message"]') as HTMLTextAreaElement;
    
    if (subjectField && messageField) {
      // Set values
      subjectField.value = subject;
      messageField.value = message;
      
      // Trigger input events so LinkedIn recognizes the changes
      subjectField.dispatchEvent(new Event('input', { bubbles: true }));
      messageField.dispatchEvent(new Event('input', { bubbles: true }));
      
      // Remember this person's name
      lastFilledPersonName = personName;
      
      console.log('Message fields auto-filled successfully for:', personName);
    }
  } catch (error) {
    console.error('Error auto-filling message:', error);
  } finally {
    // Reset processing flag after a short delay
    setTimeout(() => {
      isProcessing = false;
    }, 2000);
  }
}

function extractPersonName(): string | null {
  // Look for the person's name within the compose form modal
  const composeForm = document.querySelector('form[data-x-conversation-widget="compose-form"]');
  
  if (!composeForm) {
    console.log('No compose form found');
    return null;
  }
  
  // Look for the recipient's name in the header section
  // Try to find it in the link with title attribute containing "View" and "profile"
  const nameLink = composeForm.querySelector('a[title*="View"][title*="profile"]');
  if (nameLink) {
    const nameSpan = nameLink.querySelector('[data-anonymize="person-name"]');
    if (nameSpan && nameSpan.textContent) {
      const name = nameSpan.textContent.trim();
      console.log('Found recipient name:', name);
      return name;
    }
  }
  
  // Fallback: look for any name element within the form
  const nameElement = composeForm.querySelector('[data-anonymize="person-name"]');
  if (nameElement && nameElement.textContent) {
    const name = nameElement.textContent.trim();
    console.log('Found name (fallback):', name);
    return name;
  }
  
  console.log('No recipient name found in form');
  return null;
}

// Initial check when page loads
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    setTimeout(fillMessageFields, 1000);
  });
} else {
  setTimeout(fillMessageFields, 1000);
}
