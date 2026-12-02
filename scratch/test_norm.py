import re

EMOTION_TYPOS = {
    r"\b(feel|feeling|felt|am|i'm|im|so|very|really)\s+dad\b": r"\1 sad",
    r"\b(feel|feeling|felt|am|i'm|im|so|very|really)\s+bad\b": r"\1 bad",
    r"\btierd\b": "tired",
    r"\bangryy\b": "angry",
    r"\bangery\b": "angry",
    r"\bdepresed\b": "depressed",
    r"\bhapy\b": "happy",
    r"\bexhasted\b": "exhausted",
    r"\bstresed\b": "stressed",
}

def clean_and_normalize(text: str) -> str:
    t = text.lower()
    for pattern, replacement in EMOTION_TYPOS.items():
        t = re.sub(pattern, replacement, t, flags=re.IGNORECASE)
    return t

print("Test normalize:")
print("'i feel dad today' ->", clean_and_normalize("i feel dad today"))
print("'feeling tierd' ->", clean_and_normalize("feeling tierd"))
