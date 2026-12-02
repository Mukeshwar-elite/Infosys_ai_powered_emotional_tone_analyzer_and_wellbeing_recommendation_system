from pathlib import Path

BASE_DIR = Path(__file__).resolve().parents[1]
DB_PATH = BASE_DIR / "moodmentor.db"
MODEL_DIR = BASE_DIR / "artifacts" / "distilbert-emotions"
METRICS_PATH = BASE_DIR / "artifacts" / "evaluation.json"
SECRET_KEY = "CHANGE_THIS_TO_A_LONG_RANDOM_SECRET_BEFORE_DEPLOYMENT"
ALGORITHM = "HS256"
TOKEN_EXPIRE_MINUTES = 60 * 12
LABELS = ["joy", "sadness", "anger", "fear", "surprise", "love", "neutral", "disgust"]
MODEL_NAME = "distilbert-base-uncased"
