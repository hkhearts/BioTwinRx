@echo off
echo ============================================================
echo   DigiTwin-XR — Patient Digital Twin System
echo ============================================================
echo.
echo Starting Backend API (Flask) on http://localhost:5000 ...
start "DigiTwin Backend" cmd /k "cd /d %~dp0site-2-backend && python app.py"
timeout /t 3 /nobreak > nul

echo Starting Wearable Simulator on http://localhost:3001 ...
start "DigiTwin Wearable" cmd /k "cd /d %~dp0site-1-wearable && python -m http.server 3001"
timeout /t 2 /nobreak > nul

echo Starting VR Clinical Room on http://localhost:3003 ...
start "DigiTwin VR Room" cmd /k "cd /d %~dp0site-3-vr-room && python -m http.server 3003"
timeout /t 2 /nobreak > nul

echo.
echo ============================================================
echo   All services started!
echo.
echo   Backend API:           http://localhost:5000
echo   Wearable Simulator:    http://localhost:3001
echo   VR Clinical Room:      http://localhost:3003
echo ============================================================
echo.
echo Opening apps in browser...
timeout /t 2 /nobreak > nul
start "" "http://localhost:3001"
timeout /t 1 /nobreak > nul
start "" "http://localhost:3003"

echo.
echo Press any key to exit this launcher (servers will keep running in their windows)
pause > nul
