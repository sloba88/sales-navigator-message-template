// Background service worker for the Chrome extension

chrome.runtime.onInstalled.addListener(() => {
  console.log('LinkedIn Extension installed');
});

// Listen for messages from content scripts or popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log('Message received in background:', request);
  
  if (request.action === 'getData') {
    // Example: fetch or process data
    sendResponse({ success: true, data: 'Sample data from background' });
  }
  
  return true; // Keep the message channel open for async response
});

// Example: Listen for tab updates
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.url?.includes('linkedin.com')) {
    console.log('LinkedIn page loaded:', tab.url);
  }
});
