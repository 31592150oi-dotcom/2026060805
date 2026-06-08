# 倉鼠避障大冒險 - 手勢偵測遊戲

一個受 Google 恐龍遊戲啟發的像素風格遊戲，支援手勢控制與鍵盤操作。

## 🎮 遊戲特色

- **黑灰白像素風格**：經典 Google 恐龍遊戲美學
- **模式選擇界面**：啟動時可選擇手勢或鍵盤模式
- **手勢控制**：使用 MediaPipe 進行實時手勢識別
  - ✊ 握拳：倉鼠蹲下
  - ✋ 張掌：倉鼠跳躍
- **鍵盤備選**：Space/W 跳躍、S 蹲下
- **動態難度**：障礙物不斷增加
- **計分系統**：記錄最高分
- **便利控制**：重新開始按鈕和切換模式按鈕

## 🚀 快速開始

### 方式 1：使用 VSCode Live Server（推薦）

1. **安裝 Live Server 擴充**
   - 在 VSCode 中開啟擴充功能市場
   - 搜尋 "Live Server"
   - 點擊安裝（由 Ritwick Dey 開發）

2. **運行遊戲**
   - 右鍵點擊 `index.html`
   - 選擇 "Open with Live Server"
   - 瀏覽器會自動開啟遊戲

3. **選擇遊戲模式**
   - 首次運行時，會顯示模式選擇界面
   - 選擇 **🎥 手勢控制** 或 **⌨️ 鍵盤控制**
   - 如果選擇手勢控制，瀏覽器會詢問是否允許存取攝影機

### 方式 2：使用 Python 簡單伺服器

```bash
# Python 3
python -m http.server 8000

# Python 2
python -m SimpleHTTPServer 8000
```

然後在瀏覽器中訪問 `http://localhost:8000`

### 方式 3：直接開啟

在 VSCode 中使用 "Open with Live Server" 或直接在瀏覽器中開啟 `index.html`（某些功能可能受限）

## 📁 文件結構

```
hamster-game-vscode/
├── index.html      # 主 HTML 文件（包含模式選擇界面）
├── style.css       # 遊戲樣式
├── sketch.js       # 遊戲邏輯與 MediaPipe 整合
└── README.md       # 本文件
```

## 🎯 遊戲玩法

### 1. 啟動遊戲
頁面加載後會顯示模式選擇界面

### 2. 選擇模式

**🎥 手勢控制模式**
- 需要攝影機
- 握拳蹲下避開低空障礙物
- 張掌跳躍避開地面障礙物
- 實時顯示手勢識別狀態

**⌨️ 鍵盤控制模式**
- 按 Space 或 W 鍵跳躍
- 按 S 鍵蹲下
- 無需攝影機

### 3. 遊戲進行
- 每秒 +1 分，避開障礙物得分
- 倉鼠碰到障礙物時遊戲結束
- 顯示最終分數和最高分

### 4. 遊戲控制
- **🔄 重新開始**：重新開始當前遊戲
- **🔀 切換模式**：返回模式選擇界面，選擇不同模式

## 🛠 技術棧

- **HTML5 Canvas**：遊戲渲染
- **MediaPipe Hands**：手勢識別
- **Vanilla JavaScript**：遊戲邏輯
- **CSS3**：樣式設計

## 📋 系統需求

- 現代瀏覽器（Chrome、Firefox、Safari、Edge）
- 攝影機（用於手勢控制，可選）
- 網路連接（用於載入 MediaPipe 庫）

## ⚙️ 配置

### 修改遊戲難度

在 `sketch.js` 中修改以下常數：

```javascript
const GAME_SPEED = 6;              // 遊戲速度（數值越大越快）
const OBSTACLE_SPAWN_RATE = 0.015; // 障礙物生成率（0-1）
const GRAVITY = 0.6;               // 重力加速度
const JUMP_STRENGTH = -12;         // 跳躍力度
```

### 修改遊戲尺寸

```javascript
const CANVAS_WIDTH = 800;   // 畫布寬度
const CANVAS_HEIGHT = 400;  // 畫布高度
```

## 🐛 故障排除

### 模式選擇界面無法顯示
- 清除瀏覽器快取
- 重新載入頁面（Ctrl+F5 或 Cmd+Shift+R）

### 攝影機無法存取
- 檢查瀏覽器是否有攝影機權限
- 確認沒有其他應用程式佔用攝影機
- 嘗試使用鍵盤模式

### 手勢識別不準確
- 確保光線充足
- 將手放在攝影機正前方
- 避免快速移動
- 調整攝影機角度

### 遊戲運行緩慢
- 關閉其他應用程式以釋放系統資源
- 在全屏模式下運行
- 檢查網路連接
- 降低遊戲速度常數

## 📝 控制提示

| 操作 | 手勢模式 | 鍵盤模式 |
|------|---------|---------|
| 跳躍 | ✋ 張掌 | Space / W |
| 蹲下 | ✊ 握拳 | S |
| 重新開始 | 🔄 按鈕 | 🔄 按鈕 |
| 切換模式 | 🔀 按鈕 | 🔀 按鈕 |

## 🎨 設計靈感

本遊戲設計靈感來自 Google 恐龍遊戲（Chrome 離線遊戲），採用經典的黑灰白像素風格，旨在提供簡潔而有趣的遊戲體驗。

## 📄 授權

本項目採用 MIT 授權。

## 🤝 貢獻

歡迎提交 Issue 和 Pull Request！

## 👨‍💻 開發者

由 Manus AI 開發

## 🔗 相關資源

- [MediaPipe Hands](https://google.github.io/mediapipe/solutions/hands)
- [Canvas API](https://developer.mozilla.org/zh-TW/docs/Web/API/Canvas_API)
- [Google Chrome 恐龍遊戲](https://chromedino.com/)

---

**祝您遊戲愉快！** 🎮🐹
