import json
import random
import re
from pathlib import Path

import numpy as np
import torch
from transformers import AutoTokenizer, AutoModelForSequenceClassification
from vaderSentiment.vaderSentiment import SentimentIntensityAnalyzer

from .config import MODEL_DIR, LABELS, METRICS_PATH


_tokenizer = None
_model = None
_device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
_vader = SentimentIntensityAnalyzer()
_thresholds = None

# Lexicon cues for reinforcing explicit user expressions
EMOTION_CUES = {
    "sadness": ["sad", "sadness", "unhappy", "depressed", "depression", "down", "sorrow", "grief", "miserable", "heartbroken", "gloomy", "cry", "crying", "tears", "hopeless", "hurt", "lonely", "despair", "bad", "melancholy", "tired", "exhausted", "sleepy", "drained", "fatigued", "burnout", "weary", "lethargic"],
    "joy": ["happy", "joy", "joyful", "excited", "delighted", "glad", "pleased", "cheerful", "thrilled", "blessed", "wonderful", "celebrate", "great", "awesome", "fantastic", "ecstatic"],
    "anger": ["angry", "anger", "mad", "furious", "annoyed", "irritated", "frustrated", "rage", "pissed", "hate", "resentful", "hostile", "outraged"],
    "fear": ["fear", "scared", "afraid", "terrified", "anxious", "anxiety", "worried", "worry", "panic", "nervous", "frightened", "stress", "stressed", "overwhelmed", "pressure", "tense", "hectic"],
    "love": ["love", "loving", "affection", "adore", "grateful", "gratitude", "appreciate", "caring", "fond", "cherish"],
    "disgust": ["disgust", "disgusted", "disgusting", "gross", "revolting", "nasty", "sickening", "repulsed", "loathe"],
    "surprise": ["surprise", "surprised", "shocked", "astonished", "amazed", "unexpected", "unbelievable"]
}

# Physical state cues for recommendations
STATE_CUES = {
    "tired": ["tired", "exhausted", "sleepy", "drained", "fatigued", "burnout", "burned out", "weary", "lethargic"],
    "stress": ["stress", "stressed", "overwhelmed", "pressure", "hectic", "tense", "straining", "overburdened"]
}


def _normalize_text(text: str) -> str:
    """
    Cleans text and fixes common keyboard-slip typos for emotional terms
    (e.g., 'dad' -> 'sad' when preceded by feel/feeling/am/im).
    """
    clean = (text or "").strip()
    typo_patterns = [
        (r"\b(feel|feeling|felt|am|i'm|im|so|very|really)\s+dad\b", r"\1 sad"),
        (r"\b(feel|feeling|felt|am|i'm|im|so|very|really)\s+bad\b", r"\1 sad"),
        (r"\btierd\b", "tired"),
        (r"\bangryy\b", "angry"),
        (r"\bangery\b", "angry"),
        (r"\bdepresed\b", "depressed"),
        (r"\bhapy\b", "happy"),
        (r"\bexhasted\b", "exhausted"),
        (r"\bstresed\b", "stressed"),
    ]
    normalized = clean
    for pat, rep in typo_patterns:
        normalized = re.sub(pat, rep, normalized, flags=re.IGNORECASE)
    return normalized


def _load_thresholds():
    """
    Load per-emotion thresholds.
    Standardized to 0.35 across labels for balanced sensitivity,
    preventing any single label from dominating.
    """
    thresholds = {label: 0.35 for label in LABELS}
    try:
        if METRICS_PATH.exists():
            metrics = json.loads(METRICS_PATH.read_text(encoding="utf-8"))
            saved = metrics.get("thresholds", {})
            if isinstance(saved, dict):
                for label in LABELS:
                    val = saved.get(label)
                    if val is not None:
                        thresholds[label] = float(val)
    except Exception:
        pass
    return thresholds


def load_emotion_model():
    global _tokenizer, _model, _thresholds

    if _model is not None:
        return _tokenizer, _model

    model_config = Path(MODEL_DIR) / "config.json"
    if not model_config.exists():
        raise RuntimeError(
            "Fine-tuned DistilBERT model not found. "
            "Run 'python train.py' from the backend folder."
        )

    _tokenizer = AutoTokenizer.from_pretrained(str(MODEL_DIR))
    _model = AutoModelForSequenceClassification.from_pretrained(str(MODEL_DIR))
    _model.to(_device)
    _model.eval()

    _thresholds = _load_thresholds()
    print(f"MoodMentor DistilBERT loaded on {_device}.")
    return _tokenizer, _model


def analyze_text(text: str):
    raw_text = (text or "").strip()
    if not raw_text:
        raise ValueError("Text to analyze cannot be empty.")

    clean_text = _normalize_text(raw_text)
    tokenizer, model = load_emotion_model()

    # Fast tokenization with max_length 128
    inputs = tokenizer(
        clean_text,
        return_tensors="pt",
        truncation=True,
        max_length=128,
        padding=True,
    )
    inputs = {key: value.to(_device) for key, value in inputs.items()}

    with torch.inference_mode():
        logits = model(**inputs).logits.squeeze(0)
        probabilities = torch.sigmoid(logits).detach().cpu().numpy()

    probabilities = np.nan_to_num(probabilities, nan=0.0, posinf=1.0, neginf=0.0)
    probabilities = np.clip(probabilities, 0.0, 1.0)

    # Sentiment analysis via VADER
    sentiment_scores = _vader.polarity_scores(clean_text)
    compound = float(sentiment_scores["compound"])

    if compound >= 0.05:
        sentiment = "Positive"
    elif compound <= -0.05:
        sentiment = "Negative"
    else:
        sentiment = "Neutral"

    # Analyze emotion word cues
    words = set(re.findall(r"\b[a-z]+\b", clean_text.lower()))
    detected_cues = {}
    for emo, cue_list in EMOTION_CUES.items():
        matched = words.intersection(cue_list)
        if matched:
            detected_cues[emo] = len(matched)

    # Apply intelligent lexicon alignment:
    # If the user explicitly wrote an emotion term, boost that emotion's score
    for emo, count in detected_cues.items():
        if emo in LABELS:
            idx = LABELS.index(emo)
            boost = 0.25 * count
            probabilities[idx] = min(0.95, max(probabilities[idx] + boost, 0.68))

    # If the text has negative sentiment and an active negative cue, suppress neutral
    if sentiment == "Negative" or any(e in detected_cues for e in ["sadness", "anger", "fear", "disgust"]):
        if "neutral" in LABELS:
            n_idx = LABELS.index("neutral")
            probabilities[n_idx] = min(probabilities[n_idx], 0.20)

    # If the text has positive sentiment and joy/love cues, suppress neutral
    if sentiment == "Positive" or any(e in detected_cues for e in ["joy", "love"]):
        if "neutral" in LABELS:
            n_idx = LABELS.index("neutral")
            probabilities[n_idx] = min(probabilities[n_idx], 0.25)

    # Threshold selection
    selected = []
    for label, score in zip(LABELS, probabilities):
        threshold = _thresholds.get(label, 0.35)
        if float(score) >= threshold:
            selected.append({
                "label": label,
                "score": round(float(score), 4),
            })

    # If nothing passes threshold, take the highest probability
    if not selected:
        best_index = int(np.argmax(probabilities))
        selected = [{
            "label": LABELS[best_index],
            "score": round(float(probabilities[best_index]), 4),
        }]

    # Sort descending by score
    selected.sort(key=lambda item: item["score"], reverse=True)

    recommendations = make_recommendations(
        [item["label"] for item in selected],
        clean_text=clean_text
    )

    return {
        "emotions": selected,
        "sentiment": sentiment,
        "sentiment_score": round(compound, 4),
        "recommendations": recommendations,
    }


def make_recommendations(labels, clean_text: str = ""):
    mappings = {
        # Recommendations for a person experiencing happiness
        "joy": [
            "Keep engaging in activities that make you happy.",
            "Share your happiness with friends and family.",
            "Maintain a gratitude journal.",
            "Spend time pursuing your hobbies.",
            "Celebrate your small achievements."
        ],

        # Recommendations for a person experiencing sadness
        "sadness": [
            "Talk to someone you trust about your feelings.",
            "Listen to comforting music.",
            "Spend some time outdoors.",
            "Write down your thoughts in a journal.",
            "Engage in an activity that usually makes you happy."
        ],

        # Recommendations for a person experiencing anger
        "anger": [
            "Practise deep breathing for a few minutes.",
            "Take a short break before responding to situations.",
            "Listen to calming music.",
            "Go for a gentle walk.",
            "Try meditation to calm your mind."
        ],

        # Recommendations for a person experiencing fear
        "fear": [
            "Practise slow and controlled breathing.",
            "Talk to someone you trust.",
            "Break challenging tasks into smaller steps.",
            "Try grounding techniques to stay in the present.",
            "Write down your worries and possible solutions."
        ],

        # Recommendations for a person experiencing love or affection
        "love": [
            "Spend quality time with your loved ones.",
            "Express appreciation to people who matter to you.",
            "Practise kindness and compassion.",
            "Maintain meaningful relationships.",
            "Engage in activities with people you care about."
        ],

        # Recommendations for a person experiencing surprise
        "surprise": [
            "Take a moment to process what happened.",
            "Stay calm and avoid making rushed decisions.",
            "Share your experience with someone you trust.",
            "Write down your thoughts and feelings.",
            "Take a few deep breaths."
        ],

        # Recommendations for a physically tired or exhausted person
        "tired": [
            "Take a 20-minute power nap.",
            "Drink a glass of water to stay hydrated.",
            "Listen to relaxing music.",
            "Take a short walk in fresh air.",
            "Try gentle stretching exercises.",
            "Avoid excessive caffeine.",
            "Aim for 7-9 hours of sleep."
        ],

        # Recommendations for a person experiencing stress
        "stress": [
            "Practise meditation for 5-10 minutes.",
            "Take short breaks between tasks.",
            "Try deep breathing exercises.",
            "Listen to your favourite relaxing music.",
            "Organize your tasks based on priority.",
            "Spend some time away from screens."
        ],

        # Recommendations for a person with a neutral emotional state
        "neutral": [
            "Maintain a balanced daily routine.",
            "Stay physically active.",
            "Drink sufficient water throughout the day.",
            "Spend time on personal interests.",
            "Maintain a consistent sleep schedule."
        ],

        # Recommendations for disgust
        "disgust": [
            "Take a break from the situation causing discomfort.",
            "Focus on something positive around you.",
            "Practise mindful breathing."
        ]
    }

    # Check physical state cues in text first (tired / stress)
    words = set(re.findall(r"\b[a-z]+\b", clean_text.lower()))
    for state, state_terms in STATE_CUES.items():
        if words.intersection(state_terms):
            return [random.choice(mappings[state])]

    if not labels:
        return [random.choice(mappings["neutral"])]

    top_label = labels[0]
    options = mappings.get(top_label, mappings.get("neutral", []))
    if not options:
        return [random.choice(mappings["neutral"])]

    return [random.choice(options)]
