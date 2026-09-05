@echo off
chcp 65001 >nul
setlocal EnableDelayedExpansion

echo ============================================================
echo =           TYPECRAFT — SYSTEM BUILD & TEST VERIFIER       =
echo ============================================================
echo.

set "ROOT=%~dp0"

echo [1/3] Kiem tra & Build Backend (.NET 8)...
cd /d "%ROOT%backend"
dotnet build TypeCraft.sln --nologo
if %ERRORLEVEL% neq 0 (
    echo [ERROR] Build backend that bai!
    pause
    exit /b 1
)
echo      - Backend build OK!
echo.

echo [2/3] Kiem tra & Build Game Frontend (React + Vite)...
cd /d "%ROOT%frontend"
if not exist "node_modules" (
    echo      Dang cai dat node_modules cho frontend...
    call npm install
)
call npm run build
if %ERRORLEVEL% neq 0 (
    echo [ERROR] Build frontend that bai!
    pause
    exit /b 1
)
echo      - Game Frontend build OK!
echo.

echo [3/3] Kiem tra & Build Admin Frontend (React + Vite)...
cd /d "%ROOT%admin-frontend"
if not exist "node_modules" (
    echo      Dang cai dat node_modules cho admin-frontend...
    call npm install
)
call npm run build
if %ERRORLEVEL% neq 0 (
    echo [ERROR] Build admin-frontend that bai!
    pause
    exit /b 1
)
echo      - Admin Frontend build OK!
echo.

echo ============================================================
echo =       TAT CA CAC THANH PHAN DA SAN SANG & PASS BUILD!     =
echo ============================================================
echo.
pause
