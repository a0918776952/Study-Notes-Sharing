目標是建立一個**瀏覽器擴充功能 (Chrome Extension)**，且希望以「簡單使用」並能處理「大多數網頁文章」為主，我們將使用 **JavaScript** 來開發。

開發瀏覽器擴充功能是達成此需求最直覺的方式，因為它能直接存取你正在閱讀的網頁內容。

---

### 1. 解決方案重點介紹

這個擴充功能將由三個核心組件構成：

* **Readability.js**: 由 Mozilla 開發的函式庫，能自動辨識網頁中的「正文」，剔除廣告、選單等雜訊。
* **Turndown**: 將 HTML 轉換為 Markdown 格式的工具。
* **Browser Download API**: 負責將轉換後的文字儲存為 `.md` 檔案並處理圖片下載。

**限制說明**：

* **圖片下載**：瀏覽器出於安全性考量，通常會將檔案下載到你預設的「下載」資料夾中。
* **動態內容**：如果文章是透過複雜的 JavaScript 非同步載入，可能需要等待網頁完全載入後才能準確擷取。

---

### 2. 專案結構與步驟說明

請建立一個資料夾，並準備以下四個檔案：

#### 第一步：建立 `manifest.json` (擴充功能設定檔)

這是擴充功能的身份證，定義了權限與開啟的介面。

```json
{
  "manifest_version": 3,
  "name": "網頁文章轉 Markdown",
  "version": "1.0",
  "description": "一鍵擷取網頁正文並儲存為 Markdown",
  "permissions": ["scripting", "activeTab", "downloads"],
  "action": {
    "default_popup": "popup.html"
  }
}

```

#### 第二步：建立 `popup.html` (使用者介面)

這是一個簡單的彈出視窗，包含一個觸發按鈕。

```html
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body { width: 150px; padding: 10px; font-family: sans-serif; }
    button { width: 100%; cursor: pointer; padding: 8px; }
  </style>
</head>
<body>
  <button id="saveBtn">儲存為 Markdown</button>
  <script src="libs/Readability.js"></script>
  <script src="libs/turndown.js"></script>
  <script src="popup.js"></script>
</body>
</html>

```

#### 第三步：建立 `popup.js` (核心邏輯)

這段程式碼會抓取頁面內容、純化文章並執行下載。

```javascript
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

```

---

### 3. 邏輯驗證與常見錯誤預防

1. **函式庫缺失**：本程式碼依賴 `Readability.js` 和 `turndown.js`。你需要先到它們的 GitHub 下載原始碼並放入 `libs` 資料夾中，否則程式會報錯。
2. **檔名衝突**：文章標題可能含有作業系統不允許的字元（如 `:` 或 `?`），我已在程式碼中加入 `.replace()` 正規表達式來過濾這些非法字元。
3. **安全性限制**：`chrome.scripting` 需要在 `manifest.json` 加入權限，請確保已添加。
4. **路徑問題**：請檢查 `popup.html` 裡的 `<script src="libs/Readability.js"></script>` 路徑是否與你存放檔案的位置完全一致。
5. **權限報錯**：如果在控制台看到 `scripting` 相關錯誤，請檢查 `manifest.json` 是否有加入 `"permissions": ["scripting", "activeTab", "downloads"]`。

---
### 4. 取得函式庫檔案

#### **Readability.js**

這是由 Mozilla 開發，用於從雜亂的網頁中提取「乾淨正文」的工具。

* **下載連結：** [Readability.js (GitHub 原始碼)](https://www.google.com/search?q=https://raw.githubusercontent.com/mozilla/readability/master/Readability.js)
* **操作方式：** 點擊連結後，你會看到滿螢幕的程式碼。請點擊右鍵「**另存新檔**」，檔名設定為 `Readability.js`。

#### **Turndown.js**

這是將 HTML 轉換為 Markdown 格式最流行的工具。

* **下載連結：** [Turndown.js (CDN 版本)](https://www.google.com/search?q=https://unpkg.com/turndown/dist/turndown.js)
* **操作方式：** 同樣點擊連結後，按右鍵「**另存新檔**」，檔名設定為 `turndown.js`。

---

### 5. 如何導入 (安裝測試)

1. 打開 Chrome 瀏覽器，進入 `chrome://extensions/`。
2. 開啟右上角的「**開發者模式**」。
3. 點擊「**載入解壓縮擴充功能**」。
4. 選擇你剛才建立的資料夾。
5. 現在，你可以在瀏覽器工具列找到這個小圖示，點擊按鈕即可測試。
