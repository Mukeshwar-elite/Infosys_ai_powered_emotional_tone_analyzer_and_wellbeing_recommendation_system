import re
import json
import random
import numpy as np

LABELS = ["joy", "sadness", "anger", "fear", "surprise", "love", "neutral", "disgust"]

EMOTION_KEYWORDS = {
    "sadness": ["sad", "sadness", "unhappy", "depressed", "depression", "down", "sorrow", "grief", "miserable", "heartbroken", "gloomy", "cry", "crying", "tears", "hopeless", "hurt", "lonely", "despair", "bad"],
    "joy": ["happy", "joy", "joyful", "excited", "delighted", "glad", "pleased", "cheerful", "thrilled", "blessed", "wonderful", "celebrate", "great", "awesome", "fantastic", "ecstatic"],
    "anger": ["angry", "anger", "mad", "furious", "annoyed", "irritated", "frustrated", "rage", "pissed", "hate", "resentful", "hostile"],
    "fear": ["fear", "scared", "afraid", "terrified", "anxious", "anxiety", "worried", "worry", "panic", "nervous", "frightened", "stressed", "stress"],
    "love": ["love", "loving", "affection", "adore", "grateful", "gratitude", "appreciate", "caring", "fond"],
    "disgust": ["disgust", "disgusted", "disgusting", "gross", "revolting", "nasty", "sickening", "repulsed"],
    "surprise": ["surprise", "surprised", "shocked", "astonished", "amazed", "unexpected", "unbelievable"]
}

def normalize_text(text: str) -> str:
    clean = (text or "").strip()
    patterns = [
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
    lower = clean.lower()
    for pat, rep in patterns:
        lower = re.sub(pat, rep, lower, flags=re.IGNORECASE)
    return lower

print("Normalized 'i feel dad today':", normalize_text("i feel dad today"))
