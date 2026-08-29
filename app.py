import os
import sys
import uvicorn
from backend.main import app

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

if __name__ == "__main__":
    print("==================================================")
    print("🏥 MediKiosk Full-Stack AI Healthcare System")
    print("🚀 Serving API & Frontend UI at http://127.0.0.1:8000")
    print("==================================================")
    uvicorn.run("backend.main:app", host="127.0.0.1", port=8000, reload=True)
