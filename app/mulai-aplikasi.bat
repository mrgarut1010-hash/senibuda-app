@echo off
title Memulai Konsol Konservatori...
echo.
echo  [1/3] Menjalankan server Next.js...
cd /d "C:\Users\Hafid Maulana\senibuda-app"
start /min cmd /c "npm run dev"

echo  [2/3] Menunggu server siap (15 detik)...
timeout /t 15 /nobreak >nul

echo  [3/3] Membuka aplikasi...
start "" "http://localhost:3000"

echo.
echo  ✅ Aplikasi siap digunakan!
echo  (Jendela PowerShell server berjalan di background)
echo.
pause