@echo off
chcp 65001 >nul
setlocal EnableDelayedExpansion

echo ============================================================
echo =          TYPECRAFT — BUILD WEB PRODUCTION                =
echo =   Dong goi Frontend + Backend thanh 1 Web App duy nhat   =
echo ============================================================
echo.

set "ROOT=%~dp0"
set "FRONTEND=%ROOT%frontend"
set "BACKEND_API=%ROOT%backend\src\TypeCraft.API"
set "OUTPUT=%ROOT%publish_web"
set "WWWROOT=%BACKEND_API%\wwwroot"

echo [1/4] Kiem tra moi truong...
where node >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo [ERROR] Khong tim thay Node.js! Vui long cai dat Node.js truoc.
    pause
    exit /b 1
)

where dotnet >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo [ERROR] Khong tim thay .NET SDK! Vui long cai dat .NET 8 SDK truoc.
    pause
    exit /b 1
)

echo [2/4] Build Frontend (React + Vite)...
cd /d "%FRONTEND%"
if not exist "node_modules" (
    echo      Dang cai dat node_modules...
    call npm install
)
call npm run build
if %ERRORLEVEL% neq 0 (
    echo [ERROR] Build frontend that bai!
    pause
    exit /b 1
)

echo [3/4] Sao chep Frontend vao Backend wwwroot...
if exist "%WWWROOT%" rmdir /s /q "%WWWROOT%"
mkdir "%WWWROOT%"
xcopy "%FRONTEND%\dist\*" "%WWWROOT%\" /E /I /Q /Y >nul

echo [4/4] Publish Backend .NET 8...
cd /d "%BACKEND_API%"
if exist "%OUTPUT%" rmdir /s /q "%OUTPUT%"
dotnet publish -c Release -o "%OUTPUT%"
if %ERRORLEVEL% neq 0 (
    echo [ERROR] Publish backend that bai!
    pause
    exit /b 1
)

echo.
echo ============================================================
echo =                  BUILD THANH CONG!                       =
echo ============================================================
echo.
echo Thu muc xuat ban: %OUTPUT%
echo.
echo Ban co the chay web ngay bang cach:
echo   cd publish_web
echo   dotnet TypeCraft.API.dll
echo.
echo Sau do mo trinh duyet tai: http://localhost:5000 (hoac cong duoc gan)
echo.
pause