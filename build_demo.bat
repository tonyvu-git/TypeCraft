@echo off
chcp 65001 >nul
goto :start
:start
setlocal EnableDelayedExpansion

echo ============================================================
echo =         TYPECRAFT — BUILD DEMO PORTABLE                 =
echo =         Tu dong dong goi ban DEMO win-x64               =
echo ============================================================
echo.

:: --------------------------------------------------------------
:: CAC DUONG DAN (chinh sua neu can)
:: --------------------------------------------------------------
set "ROOT=%~dp0"
set "FRONTEND=%ROOT%frontend"
set "BACKEND_API=%ROOT%backend\src\TypeCraft.API"
set "ENCRYPT_TOOL=%ROOT%backend\tools\EncryptKey"
set "DEMO=%ROOT%DEMO"
set "WWWROOT=%BACKEND_API%\wwwroot"

:: ==============================================================
:: BUOC 0: Kiem tra dieu kien
:: ==============================================================
echo [0/6] Kiem tra moi truong...

where node >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo  Khong tim thay Node.js! Hay cai dat Node.js truoc.
    goto :ERROR
)

where dotnet >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo  Khong tim thay .NET SDK! Hay cai dat .NET 8 SDK truoc.
    goto :ERROR
)

echo  Node.js va .NET SDK da san sang.
echo.

:: ==============================================================
:: BUOC 1: Build Frontend (React + Vite)
:: ==============================================================
echo [1/6] Build Frontend (npm run build)...
echo      Thu muc: %FRONTEND%

cd /d "%FRONTEND%"
if not exist "node_modules" (
    echo      Chua co node_modules, chay npm install...
    call npm install
    if %ERRORLEVEL% neq 0 (
        echo  npm install that bai!
        goto :ERROR
    )
)

call npm run build
if %ERRORLEVEL% neq 0 (
    echo  Frontend build that bai!
    goto :ERROR
)
echo  Frontend build thanh cong → frontend\dist\
echo.

:: ==============================================================
:: BUOC 2: Copy Frontend build → Backend wwwroot
:: ==============================================================
echo [2/6] Copy frontend\dist → backend wwwroot...

:: Xoa wwwroot cu (giu lai thu muc)
if exist "%WWWROOT%" (
    rmdir /s /q "%WWWROOT%"
)
mkdir "%WWWROOT%"

:: Copy toan bo dist vao wwwroot
xcopy "%FRONTEND%\dist\*" "%WWWROOT%\" /E /I /Q /Y >nul
if %ERRORLEVEL% neq 0 (
    echo  Copy frontend build that bai!
    goto :ERROR
)
echo  Frontend da duoc copy vao wwwroot.
echo.

:: ==============================================================
:: BUOC 3: Publish Backend (self-contained win-x64)
:: ==============================================================
echo [3/6] Publish Backend (.NET self-contained win-x64)...
echo      Thu muc: %BACKEND_API%

:: Xoa DEMO cu
if exist "%DEMO%" (
    echo      Xoa thu muc DEMO cu...
    rmdir /s /q "%DEMO%"
)

cd /d "%BACKEND_API%"
dotnet publish -c Release -r win-x64 --self-contained true -p:PublishSingleFile=true -p:IncludeNativeLibrariesForSelfExtract=true -o "%DEMO%"
if %ERRORLEVEL% neq 0 (
    echo  Backend publish that bai!
    goto :ERROR
)
echo  Backend da publish vao DEMO\.
echo.

:: ==============================================================
:: BUOC 4: Copy Database
:: ==============================================================
echo [4/6] Copy database (typecraft.db)...

if exist "%BACKEND_API%\typecraft.db" (
    copy /Y "%BACKEND_API%\typecraft.db" "%DEMO%\typecraft.db" >nul
    echo  Database da copy.
) else (
    echo   Khong tim thay typecraft.db - bo qua ^(se tao moi khi chay lan dau^).
)
echo.

:: ==============================================================
:: BUOC 5: Bao ve API Key (AES-256 Encryption)
:: ==============================================================
echo [5/6] Bao ve API Key...

:: Thay appsettings.json bang ban Production (key da ma hoa)
if exist "%BACKEND_API%\appsettings.Production.json" (
    copy /Y "%BACKEND_API%\appsettings.Production.json" "%DEMO%\appsettings.json" >nul
    echo  appsettings.json da duoc thay bang ban ma hoa.
) else (
    echo   Khong tim thay appsettings.Production.json!
    echo      Ban can tao file nay voi API key da ma hoa.
    echo.
    echo      Cach ma hoa API key:
    echo        cd %ENCRYPT_TOOL%
    echo        dotnet run -- "sk-proj-YOUR_KEY_HERE"
    echo      Roi copy gia tri encrypted vao appsettings.Production.json
    echo.
)

:: Xoa file Development (chua key plaintext) khoi DEMO
if exist "%DEMO%\appsettings.Development.json" (
    del /Q "%DEMO%\appsettings.Development.json"
    echo  Da xoa appsettings.Development.json khoi DEMO.
)

:: Xoa file Production thua (da merge vao appsettings.json)
if exist "%DEMO%\appsettings.Production.json" (
    del /Q "%DEMO%\appsettings.Production.json"
)
echo.

:: ==============================================================
:: BUOC 6: Tao run.bat
:: ==============================================================
echo [6/6] Tao run.bat...

(
echo @echo off
echo echo ========================================================
echo echo               TYPECRAFT - PORTABLE EDITION
echo echo ========================================================
echo echo.
echo echo Starting Web Server...
echo start "" "TypeCraft.API.exe"
echo.
echo echo Waiting for server to initialize...
echo timeout /t 3 /nobreak ^> nul
echo.
echo echo Opening Game in your default web browser...
echo start http://localhost:5000
echo.
echo echo.
echo echo The game is now running^^!
echo echo Keep the backend console window open while playing.
echo echo To stop the game, simply close the backend console window.
echo echo.
echo pause
) > "%DEMO%\run.bat"

echo  run.bat da tao.
echo.

:: ==============================================================
:: HOAN TAT
:: ==============================================================
echo ============================================================
echo =                  BUILD HOAN TAT!                      =
echo ============================================================
echo.
echo    Thu muc DEMO: %DEMO%
echo.
echo   Cau truc:
echo     DEMO\
echo     ├-- TypeCraft.API.exe        (Chay chinh)
echo     ├-- appsettings.json         (API Key da ma hoa AES-256)
echo     ├-- typecraft.db             (Database)
echo     ├-- wwwroot\                 (Giao dien game)
echo     --- run.bat                  (Click dup de choi)
echo.
echo    De chay game: Mo DEMO\run.bat
echo.
echo    De doi API Key moi:
echo     1. cd %ENCRYPT_TOOL%
echo     2. dotnet run -- "sk-proj-YOUR_NEW_KEY"
echo     3. Copy gia tri encrypted vao DEMO\appsettings.json
echo.

goto :END

:ERROR
echo.
echo ============================================================
echo =               BUILD THAT BAI!                         =
echo ============================================================
echo.

:END
cd /d "%ROOT%"
endlocal
pause
