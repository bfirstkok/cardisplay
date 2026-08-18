# Car Smart Display

Static HTML/CSS/JavaScript dashboard for an old Android phone used as an in-car smart display.

## Run On Windows

ต้องมี Node.js ก่อน แล้วรันใน PowerShell:

```powershell
npx serve .
```

หรือใช้ script ที่เตรียมไว้:

```powershell
.\start-local.ps1
```

จากนั้นเปิด URL ที่ `serve` แสดง เช่น `http://localhost:3000` หรือ port อื่นที่ระบบเลือกให้

## Notes

- ไม่มี secret API key ใน frontend
- ใช้ Open-Meteo Weather API และ Open-Meteo Air Quality API
- ใช้ Google Maps JavaScript API 3D สำหรับแผนที่นำทางแบบเอียงและหมุนตามทิศรถ
- เก็บ browser key สำหรับทดสอบใน `google-maps-config.js` ซึ่งถูกละเว้นด้วย `.gitignore` และต้องจำกัด HTTP Referrer ใน Google Cloud
- ใช้ Three.js แสดงโมเดลรถ 3D แบบ procedural โดยไม่โหลดโมเดลจากบริการภายนอก
- Geolocation และ Screen Wake Lock ต้องรันบน HTTPS หรือ localhost จึงจะทำงานได้ดีที่สุด
- โมเดลรถ 3D ต้องใช้ browser ที่รองรับ WebGL
- เมื่อติดตั้งเป็น PWA แล้วจะเปิดแบบ standalone ตาม `manifest.json`
