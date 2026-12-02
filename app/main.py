import sys
from pathlib import Path

_backend_dir = Path(__file__).resolve().parent.parent / "backend"
if str(_backend_dir) not in sys.path:
    sys.path.insert(0, str(_backend_dir))

import backend.app.main as _backend_main

# Re-export FastAPI app
app = _backend_main.app
