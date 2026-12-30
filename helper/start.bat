@echo off
chcp 65001 >nul
title مساعد أرشيف الريلز
cd /d "%~dp0"
echo.
echo  مساعد أرشيف الريلز — بيفتح سيرفر صغير على جهازك (127.0.0.1:8787)
echo  سيب الشاشة دي مفتوحة وانت بتستخدم الأرشيف. اقفلها بقفل النافذة أو Ctrl+C.
echo.
if not exist "%~dp0yt-dlp.exe" (
  echo  مفيش yt-dlp.exe — بننزّله دلوقتي (مرة واحدة).
  call "%~dp0get-ytdlp.bat"
)
if not exist "%~dp0yt-dlp.exe" (
  echo  لسه مفيش yt-dlp.exe — شغّل get-ytdlp.bat الأول.
  pause >nul
  exit /b 1
)
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0fb-helper.ps1" %*
echo.
echo  المساعد وقف. دوس أي زرار للخروج.
pause >nul
