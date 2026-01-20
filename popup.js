document.getElementById('saveBtn').addEventListener('click', async () => {
  let [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  // 同時注入函式庫檔案與執行腳本
  chrome.scripting.executeScript({
    target: { tabId: tab.id },
    files: ['libs/Readability.js'] // 先注入函式庫
  }, () => {
    chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => {
        // 在目標頁面執行擷取
        const reader = new Readability(document.cloneNode(true));
        const article = reader.parse();
        return article;
      }
    }, (results) => {
      const article = results[0].result;
      if (article) {
        // 在彈出視窗內進行 Markdown 轉換（此處需確認 popup.html 已載入 turndown.js）
        const turndownService = new TurndownService();
        const markdown = `# ${article.title}\n\n${turndownService.turndown(article.content)}`;
        
        // 下載邏輯...
        const blob = new Blob([markdown], { type: 'text/markdown' });
        const url = URL.createObjectURL(blob);
        chrome.downloads.download({
          url: url,
          filename: `${article.title.replace(/[\\/:*?"<>|]/g, '')}.md`
        });
      }
    });
  });
});