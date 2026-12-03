@echo off
chcp 65001 > nul
echo ===================================================
echo   Starting Allensama Cute Pastel Cafe Web Server...
echo ===================================================
echo.
echo Opening http://localhost:8089 in your browser...
start http://localhost:8089
python -m http.server 8089
pause
