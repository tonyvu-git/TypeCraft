@echo off
echo Starting TypeCraft Frontends...
echo =========================================

echo Starting Game Frontend (Vite React - Port 5173)...
start "TypeCraft Game Client" cmd /k "cd frontend && npm run dev"

echo Starting Admin Portal (Vite React - Port 5174)...
start "TypeCraft Admin Portal" cmd /k "cd admin-frontend && npm run dev"

echo =========================================
echo Done! Two new command prompt windows have been opened for the frontends.
echo The Game Client will be available at http://localhost:5173
echo The Admin Portal will be available at http://localhost:5174
