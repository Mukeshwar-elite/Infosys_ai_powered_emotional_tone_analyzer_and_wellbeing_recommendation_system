import random
import sqlite3

recommendations = {
    "joy": [
        "Keep engaging in activities that make you happy.",
        "Share your happiness with friends and family.",
        "Maintain a gratitude journal.",
        "Spend time pursuing your hobbies.",
        "Celebrate your small achievements."
    ],
    "sadness": [
        "Talk to someone you trust about your feelings.",
        "Listen to comforting music.",
        "Spend some time outdoors.",
        "Write down your thoughts in a journal.",
        "Engage in an activity that usually makes you happy."
    ],
    "anger": [
        "Practise deep breathing for a few minutes.",
        "Take a short break before responding to situations.",
        "Listen to calming music.",
        "Go for a gentle walk.",
        "Try meditation to calm your mind."
    ],
    "fear": [
        "Practise slow and controlled breathing.",
        "Talk to someone you trust.",
        "Break challenging tasks into smaller steps.",
        "Try grounding techniques to stay in the present.",
        "Write down your worries and possible solutions."
    ],
    "love": [
        "Spend quality time with your loved ones.",
        "Express appreciation to people who matter to you.",
        "Practise kindness and compassion.",
        "Maintain meaningful relationships.",
        "Engage in activities with people you care about."
    ],
    "surprise": [
        "Take a moment to process what happened.",
        "Stay calm and avoid making rushed decisions.",
        "Share your experience with someone you trust.",
        "Write down your thoughts and feelings.",
        "Take a few deep breaths."
    ],
    "tired": [
        "Take a 20-minute power nap.",
        "Drink a glass of water to stay hydrated.",
        "Listen to relaxing music.",
        "Take a short walk in fresh air.",
        "Try gentle stretching exercises.",
        "Avoid excessive caffeine.",
        "Aim for 7-9 hours of sleep."
    ],
    "stress": [
        "Practise meditation for 5-10 minutes.",
        "Take short breaks between tasks.",
        "Try deep breathing exercises.",
        "Listen to your favourite relaxing music.",
        "Organize your tasks based on priority.",
        "Spend some time away from screens."
    ],
    "neutral": [
        "Maintain a balanced daily routine.",
        "Stay physically active.",
        "Drink sufficient water throughout the day.",
        "Spend time on personal interests.",
        "Maintain a consistent sleep schedule."
    ],
    "disgust": [
        "Take a break from the situation causing discomfort.",
        "Focus on something positive around you.",
        "Practise mindful breathing."
    ]
}


def get_recommendation(emotions, threshold=0.50):
    suggestions = []

    for emotion, score in emotions.items():
        if score >= threshold and emotion in recommendations:
            suggestions.extend(recommendations[emotion])

    if not suggestions:
        return "No strong emotion detected. Take a moment for yourself."

    return random.choice(list(set(suggestions)))


# Testing the recommendation engine
emotions = {
    "joy": 0.30,
    "sadness": 0.20,
    "anger": 0.40
}

result = get_recommendation(emotions)
print("Recommendation:", result)


# ==========================================
# FEEDBACK MECHANISM & DATABASE INTEGRATION
# ==========================================

DB_NAME = "feedback.db"


def init_db(db_name=DB_NAME):
    """Initializes the database table for storing feedback if it doesn't exist."""
    conn = sqlite3.connect(db_name)
    cursor = conn.cursor()
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS feedback (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            recommendation TEXT NOT NULL,
            feedback TEXT NOT NULL,
            comment TEXT,
            timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    """)
    conn.commit()
    conn.close()


def store_feedback_to_db(record, db_name=DB_NAME):
    """Stores the feedback record into the database."""
    conn = sqlite3.connect(db_name)
    cursor = conn.cursor()
    cursor.execute("""
        INSERT INTO feedback (recommendation, feedback, comment)
        VALUES (?, ?, ?)
    """, (record["recommendation"], record["feedback"], record.get("comment", "")))
    conn.commit()
    conn.close()


def collect_feedback(recommendation, feedback="accepted", comment="", save_to_db=True, db_name=DB_NAME):
    """
    Collects user feedback for a recommendation.
    Three key components:
      1. recommendation: The suggestion string
      2. feedback: 'accepted' or 'rejected' (or 'accept' / 'reject')
      3. comment: User thoughts / feedback notes
    """
    record = {
        "recommendation": recommendation,
        "feedback": feedback,
        "comment": comment
    }

    if save_to_db:
        init_db(db_name)
        store_feedback_to_db(record, db_name)

    return record


def view_stored_feedback(db_name=DB_NAME):
    """Fetches and displays all stored feedback from the database."""
    conn = sqlite3.connect(db_name)
    cursor = conn.cursor()
    cursor.execute("SELECT id, recommendation, feedback, comment, timestamp FROM feedback")
    rows = cursor.fetchall()
    conn.close()
    return rows


# ==========================================
# RUNNING METHODS / DEMONSTRATION
# ==========================================

if __name__ == "__main__":
    print("\n--- RUNNING FEEDBACK METHODS ---")

    # Method 1: Direct call with recommendation and feedback (rejected with comment)
    recommendation = "Try a breathing exercise"
    feedback = "rejected"
    comment = "Already tried breathing, need something more active."
    result1 = collect_feedback(recommendation, feedback, comment)
    print("\nFeedback Result 1 (Rejected with Comment):")
    print(result1)

    # Method 2: Accepted feedback with comment
    result2 = collect_feedback("Go for a gentle walk.", "accepted", "Walking in fresh air helped a lot!")
    print("\nFeedback Result 2 (Accepted with Comment):")
    print(result2)

    # Method 3: Using output from get_recommendation with emotions above threshold
    active_emotions = {"stress": 0.85, "sadness": 0.40}
    active_rec = get_recommendation(active_emotions)
    print(f"\nGenerated Recommendation for high stress: '{active_rec}'")
    result3 = collect_feedback(active_rec, "accepted", "Very relevant right now.")
    print("Feedback Result 3 (From Generated Recommendation):")
    print(result3)

    # Method 4: Fetch and verify stored feedback from Database
    print("\n--- STORED FEEDBACK IN DATABASE ---")
    all_records = view_stored_feedback()
    for row in all_records:
        print(f"ID: {row[0]} | Rec: {row[1]} | Status: {row[2]} | Comment: {row[3]} | Time: {row[4]}")
