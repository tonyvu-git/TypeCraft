@echo off
echo Starting TypeCraft AI Edge Service (Python FastAPI)...
echo =========================================
echo.
echo Port: 8001
echo Swagger: http://localhost:8001/docs
echo Health:  http://localhost:8001/health
echo.
echo =========================================

cd ai-service

echo Checking for virtual environment...
if not exist "venv" (
    echo Creating virtual environment...
    python -m venv venv
)

echo Activating virtual environment...
call venv\Scripts\activate.bat

echo Installing dependencies...
pip install -r requirements.txt -q

echo.
echo Checking for trained model...
if not exist "app\models\rf_model.pkl" (
    echo ⚠️  Model not found! Training Random Forest...
    python train_model.py
    echo.
)

echo Starting AI Edge Service...
uvicorn app.main:app --host 0.0.0.0 --port 8001 --reload

pause
