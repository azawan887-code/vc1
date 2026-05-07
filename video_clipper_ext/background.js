chrome.action.onClicked.addListener((tab) => {
    // Send message to content script to toggle recording
    chrome.tabs.sendMessage(tab.id, { action: "toggle_recording" })
        .catch(err => {
            // If content script isn't loaded yet, inject it
            chrome.scripting.executeScript({
                target: { tabId: tab.id },
                files: ["content.js"]
            }).then(() => {
                chrome.tabs.sendMessage(tab.id, { action: "toggle_recording" });
            });
        });
});
