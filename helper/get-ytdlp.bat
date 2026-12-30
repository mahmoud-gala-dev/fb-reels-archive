@echo off
chcp 65001 >nul
title تنزيل yt-dlp
cd /d "%~dp0"
echo.
echo  بننزّل yt-dlp.exe (أداة مفتوحة المصدر بتنزّل الفيديو) — مرة واحدة بس، حوالي ٢٤ ميجا.
echo.
curl -L --fail --progress-bar -o "%~dp0yt-dlp.exe" "https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp.exe"
if exist "%~dp0yt-dlp.exe" (
  echo.
  echo  ✔ اتزّن yt-dlp.exe — دوس أي زرار ودوس start.bat بعدها.
) else (
  echo.
  echo  ✖ التنزيل فشل. نزّله يدويًا من:
  echo    https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp.exe
  echo  وحطه في نفس الفولدر ده جنب start.bat.
)
pause >nul
