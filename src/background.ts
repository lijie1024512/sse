// Background service worker for SSE Timeline Extension

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'openViewer') {
    // 打开viewer页面
    chrome.tabs.create({
      url: chrome.runtime.getURL('viewer.html')
    });
  }
});

// 监听扩展安装
chrome.runtime.onInstalled.addListener(() => {
  console.log('SSE Timeline Extension installed');
});

