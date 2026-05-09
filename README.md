# BuildQRCode

可自訂樣式的 QR code 產生器，可貼入網址產生 QR code，調整形狀、顏色、Logo、背景照片、旋轉、透明度與視覺干擾效果。

## 本機啟動

```powershell
cd C:\Users\user\Documents\Codex\2026-05-03\new-chat
$env:PORT=4174
node dev-server.cjs
```

然後開啟：

```text
http://localhost:4174/
```

## 測試

```powershell
node --test tests\app-core.test.mjs
```

## 備註

網站本身是靜態頁面；`dev-server.cjs` 只用於本機預覽與儲存 PNG 輔助。
