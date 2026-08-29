import os
import sys
import subprocess
import webbrowser
import threading
import time
import uvicorn

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DIST_DIR = os.path.join(BASE_DIR, "dist")

def ensure_frontend_built():
    index_file = os.path.join(DIST_DIR, "index.html")
    if not os.path.exists(index_file):
        print("🔨 Building frontend assets for production...")
        try:
            cmd = "npm.cmd" if os.name == "nt" else "npm"
            subprocess.run([cmd, "run", "build"], cwd=BASE_DIR, check=True)
            print("✅ Frontend build completed successfully.")
        except Exception as e:
            print(f"⚠️ Warning: Could not automatically build frontend ({e}).")
            print("💡 Run 'npm run build' or 'npm run dev' manually in another terminal.")

def open_browser():
    time.sleep(1.5)
    print("🚀 Opening MediKiosk in your web browser: http://127.0.0.1:8000")
    webbrowser.open("http://127.0.0.1:8000")

if __name__ == "__main__":
    print("==================================================")
    print("🏥 MediKiosk Full-Stack AI Healthcare System")
    print("==================================================")
    
    ensure_frontend_built()

    # Launch browser tab in background thread
    threading.Thread(target=open_browser, daemon=True).start()

    # Start FastAPI server via Uvicorn
    print("\n⚡ Starting FastAPI server on http://127.0.0.1:8000 ...")
    uvicorn.run("backend.main:app", host="127.0.0.1", port=8000, reload=True)
