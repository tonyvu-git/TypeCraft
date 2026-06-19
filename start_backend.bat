@echo off
echo Starting TypeCraft Backend (.NET 8)...
echo =========================================

echo Cleaning up port 5000...
for /f "tokens=5" %%a in ('netstat -aon ^| find ":5000" ^| find "LISTENING"') do taskkill /f /pid %%a 2>nul

echo.
echo --- Default Accounts ---
echo [SystemAdmin] admin / admin123
echo [TenantAdmin] teacher1 / password123
echo [Student]     student1 / password123
echo ------------------------
echo.

echo Starting Backend...
cd backend\src\TypeCraft.API
dotnet run
pause
