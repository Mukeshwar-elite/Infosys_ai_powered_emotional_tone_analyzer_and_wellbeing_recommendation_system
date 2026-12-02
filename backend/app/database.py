import json
import sqlite3
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path
from .config import DB_PATH, MODEL_NAME
from .security import hash_password


def now_iso() -> str:
    return datetime.now(timezone.utc).astimezone().isoformat(timespec="seconds")


@contextmanager
def get_db():
    conn = sqlite3.connect(DB_PATH, timeout=30.0)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA busy_timeout = 30000;")
    conn.execute("PRAGMA foreign_keys = ON;")
    conn.execute("PRAGMA journal_mode = WAL;")
    try:
        yield conn
        conn.commit()
    finally:
        conn.close()


def log_audit(
    user_id: int | None,
    action: str,
    description: str,
    username_snapshot: str | None = None,
    journal_id: int | None = None,
    recommendation_id: int | None = None,
    ip_address: str | None = None,
):
    """
    Records an application activity into the audit_trails table.
    Avoids logging sensitive credentials or complete private text.
    """
    try:
        with get_db() as db:
            if user_id and not username_snapshot:
                user_row = db.execute("SELECT name, email FROM users WHERE id=?", (user_id,)).fetchone()
                if user_row:
                    username_snapshot = user_row["name"] or user_row["email"]
            db.execute(
                """
                INSERT INTO audit_trails (
                    user_id, username_snapshot, journal_id,
                    recommendation_id, action, description, ip_address, timestamp
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    user_id,
                    username_snapshot or "system",
                    journal_id,
                    recommendation_id,
                    action,
                    description,
                    ip_address or "127.0.0.1",
                    now_iso(),
                ),
            )
    except Exception as exc:
        print(f"Failed to record audit trail: {exc}")


def log_api_metric(endpoint: str, method: str, status_code: int, response_time_ms: float, success: int):
    """
    Logs API endpoint performance metrics for middleware monitoring.
    """
    try:
        with get_db() as db:
            db.execute(
                """
                INSERT INTO api_logs (
                    endpoint, method, status_code, response_time_ms, success, timestamp
                ) VALUES (?, ?, ?, ?, ?, ?)
                """,
                (endpoint, method, status_code, response_time_ms, success, now_iso()),
            )
    except Exception as exc:
        print(f"Failed to record API log: {exc}")


def init_db():
    """
    Initializes database schema, executes migrations, adds foreign keys,
    creates indexes, seeds default administrator, and preserves existing data.
    """
    with get_db() as db:
        # 1. Base Users Table
        db.execute(
            """
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                email TEXT NOT NULL UNIQUE,
                password_hash TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
            """
        )

        # Check existing columns in users table and migrate missing ones safely
        user_cols = [row["name"] for row in db.execute("PRAGMA table_info(users)").fetchall()]
        if "username" not in user_cols:
            db.execute("ALTER TABLE users ADD COLUMN username TEXT")
            # Populate usernames from email prefixes for existing users
            db.execute("UPDATE users SET username = substr(email, 1, instr(email, '@') - 1) WHERE username IS NULL")
        if "full_name" not in user_cols:
            db.execute("ALTER TABLE users ADD COLUMN full_name TEXT")
            db.execute("UPDATE users SET full_name = name WHERE full_name IS NULL")
        if "role" not in user_cols:
            db.execute("ALTER TABLE users ADD COLUMN role TEXT NOT NULL DEFAULT 'user'")
        if "is_active" not in user_cols:
            db.execute("ALTER TABLE users ADD COLUMN is_active INTEGER NOT NULL DEFAULT 1")
        if "last_login" not in user_cols:
            db.execute("ALTER TABLE users ADD COLUMN last_login TEXT")

        # 2. Base Legacy Analyses Table (preserved for backwards compatibility)
        db.execute(
            """
            CREATE TABLE IF NOT EXISTS analyses (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                source_type TEXT NOT NULL DEFAULT 'text',
                original_text TEXT NOT NULL,
                emotions_json TEXT NOT NULL,
                sentiment TEXT NOT NULL,
                sentiment_score REAL NOT NULL,
                recommendations_json TEXT NOT NULL,
                created_at TEXT NOT NULL,
                FOREIGN KEY(user_id) REFERENCES users(id)
            )
            """
        )

        # 3. Relational Table: JOURNALS
        db.execute(
            """
            CREATE TABLE IF NOT EXISTS journals (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                journal_text TEXT NOT NULL,
                sentiment TEXT NOT NULL,
                sentiment_score REAL NOT NULL,
                source_type TEXT NOT NULL DEFAULT 'text',
                created_at TEXT NOT NULL,
                updated_at TEXT,
                FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
            )
            """
        )

        # 4. Relational Table: EMOTION_ANALYSIS
        db.execute(
            """
            CREATE TABLE IF NOT EXISTS emotion_analysis (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                journal_id INTEGER NOT NULL,
                user_id INTEGER NOT NULL,
                predicted_emotions TEXT NOT NULL,
                emotion_scores TEXT NOT NULL,
                model_name TEXT NOT NULL DEFAULT 'distilbert-base-uncased',
                created_at TEXT NOT NULL,
                FOREIGN KEY(journal_id) REFERENCES journals(id) ON DELETE CASCADE,
                FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
            )
            """
        )

        # 5. Relational Table: RECOMMENDATIONS
        db.execute(
            """
            CREATE TABLE IF NOT EXISTS recommendations (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                journal_id INTEGER,
                user_id INTEGER NOT NULL,
                analysis_id INTEGER,
                recommendation_text TEXT NOT NULL,
                recommendation_category TEXT NOT NULL,
                generated_at TEXT NOT NULL,
                FOREIGN KEY(journal_id) REFERENCES journals(id) ON DELETE CASCADE,
                FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE,
                FOREIGN KEY(analysis_id) REFERENCES emotion_analysis(id) ON DELETE CASCADE
            )
            """
        )

        # 6. Relational Table: FEEDBACK
        db.execute(
            """
            CREATE TABLE IF NOT EXISTS feedback (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER,
                analysis_id INTEGER,
                recommendation_id INTEGER,
                recommendation TEXT NOT NULL,
                feedback TEXT NOT NULL,
                comment TEXT,
                created_at TEXT NOT NULL,
                FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE,
                FOREIGN KEY(analysis_id) REFERENCES analyses(id) ON DELETE CASCADE,
                FOREIGN KEY(recommendation_id) REFERENCES recommendations(id) ON DELETE CASCADE
            )
            """
        )
        fb_cols = [row["name"] for row in db.execute("PRAGMA table_info(feedback)").fetchall()]
        if "recommendation_id" not in fb_cols:
            db.execute("ALTER TABLE feedback ADD COLUMN recommendation_id INTEGER")

        # 7. Relational Table: AUDIT_TRAILS
        db.execute(
            """
            CREATE TABLE IF NOT EXISTS audit_trails (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER,
                username_snapshot TEXT,
                journal_id INTEGER,
                recommendation_id INTEGER,
                action TEXT NOT NULL,
                description TEXT NOT NULL,
                ip_address TEXT,
                timestamp TEXT NOT NULL,
                FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE SET NULL
            )
            """
        )

        # 8. Relational Table: REPORTS
        db.execute(
            """
            CREATE TABLE IF NOT EXISTS reports (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                username_snapshot TEXT,
                report_type TEXT NOT NULL,
                report_data TEXT,
                generated_at TEXT NOT NULL,
                FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
            )
            """
        )

        # 9. Relational Table: API_LOGS
        db.execute(
            """
            CREATE TABLE IF NOT EXISTS api_logs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                endpoint TEXT NOT NULL,
                method TEXT NOT NULL,
                status_code INTEGER NOT NULL,
                response_time_ms REAL NOT NULL,
                success INTEGER NOT NULL,
                timestamp TEXT NOT NULL
            )
            """
        )

        # 10. Database Indexes for High-Performance Queries
        indexes = [
            "CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email ON users(email);",
            "CREATE UNIQUE INDEX IF NOT EXISTS idx_users_username ON users(username);",
            "CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);",
            "CREATE INDEX IF NOT EXISTS idx_journals_user_id ON journals(user_id);",
            "CREATE INDEX IF NOT EXISTS idx_journals_created_at ON journals(created_at);",
            "CREATE INDEX IF NOT EXISTS idx_emotion_analysis_journal_id ON emotion_analysis(journal_id);",
            "CREATE INDEX IF NOT EXISTS idx_emotion_analysis_user_id ON emotion_analysis(user_id);",
            "CREATE INDEX IF NOT EXISTS idx_recommendations_journal_id ON recommendations(journal_id);",
            "CREATE INDEX IF NOT EXISTS idx_recommendations_user_id ON recommendations(user_id);",
            "CREATE INDEX IF NOT EXISTS idx_feedback_user_id ON feedback(user_id);",
            "CREATE INDEX IF NOT EXISTS idx_feedback_recommendation_id ON feedback(recommendation_id);",
            "CREATE INDEX IF NOT EXISTS idx_audit_trails_user_id ON audit_trails(user_id);",
            "CREATE INDEX IF NOT EXISTS idx_audit_trails_action ON audit_trails(action);",
            "CREATE INDEX IF NOT EXISTS idx_reports_user_id ON reports(user_id);",
            "CREATE INDEX IF NOT EXISTS idx_api_logs_timestamp ON api_logs(timestamp);",
            "CREATE INDEX IF NOT EXISTS idx_api_logs_endpoint ON api_logs(endpoint);",
        ]
        for idx in indexes:
            db.execute(idx)

        # 11. Seed Default Administrator Account (Section 4)
        admin_email = "admin@gmail.com"
        admin_exists = db.execute("SELECT id FROM users WHERE email = ?", (admin_email,)).fetchone()
        if not admin_exists:
            hashed_admin_pw = hash_password("Admin@123")
            db.execute(
                """
                INSERT INTO users (name, full_name, username, email, password_hash, role, is_active, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                ("admin", "Administrator", "admin", admin_email, hashed_admin_pw, "admin", 1, now_iso()),
            )
            admin_id = db.execute("SELECT id FROM users WHERE email = ?", (admin_email,)).fetchone()["id"]
            db.execute(
                """
                INSERT INTO audit_trails (user_id, username_snapshot, action, description, ip_address, timestamp)
                VALUES (?, ?, ?, ?, ?, ?)
                """,
                (admin_id, "admin", "INITIALIZE_ADMIN", "Default administrator account seeded.", "127.0.0.1", now_iso()),
            )

        # 12. Migrate Existing Analyses into Journals, Emotion Analysis, and Recommendations
        # if journals is currently empty
        journal_count = db.execute("SELECT count(*) as c FROM journals").fetchone()["c"]
        if journal_count == 0:
            analyses_rows = db.execute("SELECT * FROM analyses ORDER BY id ASC").fetchall()
            for a in analyses_rows:
                # Insert journal
                cur_j = db.execute(
                    """
                    INSERT INTO journals (id, user_id, journal_text, sentiment, sentiment_score, source_type, created_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?)
                    """,
                    (a["id"], a["user_id"], a["original_text"], a["sentiment"], a["sentiment_score"], a["source_type"], a["created_at"]),
                )
                journal_id = a["id"]

                # Parse emotions
                try:
                    emotions = json.loads(a["emotions_json"])
                    predicted_labels = [e["label"] for e in emotions]
                    top_category = predicted_labels[0] if predicted_labels else "neutral"
                except Exception:
                    emotions = []
                    predicted_labels = []
                    top_category = "neutral"

                # Insert emotion analysis
                cur_ea = db.execute(
                    """
                    INSERT INTO emotion_analysis (journal_id, user_id, predicted_emotions, emotion_scores, model_name, created_at)
                    VALUES (?, ?, ?, ?, ?, ?)
                    """,
                    (journal_id, a["user_id"], json.dumps(predicted_labels), a["emotions_json"], MODEL_NAME, a["created_at"]),
                )
                analysis_id = cur_ea.lastrowid

                # Parse recommendations
                try:
                    recs = json.loads(a["recommendations_json"])
                except Exception:
                    recs = []

                for rec_text in recs:
                    db.execute(
                        """
                        INSERT INTO recommendations (journal_id, user_id, analysis_id, recommendation_text, recommendation_category, generated_at)
                        VALUES (?, ?, ?, ?, ?, ?)
                        """,
                        (journal_id, a["user_id"], analysis_id, rec_text, top_category, a["created_at"]),
                    )

            # Link existing feedback rows to recommendation_id where recommendation text matches
            db.execute(
                """
                UPDATE feedback SET recommendation_id = (
                    SELECT r.id FROM recommendations r
                    WHERE r.recommendation_text = feedback.recommendation
                    AND r.user_id = feedback.user_id
                    LIMIT 1
                ) WHERE recommendation_id IS NULL
                """
            )
