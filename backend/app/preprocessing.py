import re
import nltk
from nltk.corpus import stopwords
from nltk.stem import WordNetLemmatizer

_RESOURCES_READY = False

def _ensure_nltk():
    global _RESOURCES_READY
    if _RESOURCES_READY:
        return
    for resource, package in [("corpora/stopwords", "stopwords"), ("corpora/wordnet", "wordnet"), ("corpora/omw-1.4", "omw-1.4"), ("tokenizers/punkt", "punkt")]:
        try:
            nltk.data.find(resource)
        except LookupError:
            nltk.download(package, quiet=True)
    _RESOURCES_READY = True

def preprocessing_steps(text: str):
    _ensure_nltk()
    lower = text.lower()
    no_urls = re.sub(r"https?://\S+|www\.\S+", " ", lower)
    no_html = re.sub(r"<[^>]+>", " ", no_urls)
    normalized = re.sub(r"[^a-z\s']", " ", no_html)
    tokens = re.findall(r"\b[a-z']+\b", normalized)
    try:
        stops = set(stopwords.words("english"))
    except LookupError:
        stops = set()
    filtered = [word for word in tokens if word not in stops]
    lemma = WordNetLemmatizer()
    lemmatized = [lemma.lemmatize(word) for word in filtered]
    return {
        "original": text,
        "lowercase": lower,
        "cleaned": normalized.strip(),
        "tokens": tokens,
        "stopword_removed": filtered,
        "lemmatized": lemmatized,
        "final_text": " ".join(lemmatized),
        "model_note": "DistilBERT receives the original text and applies its own WordPiece tokenization so contextual words such as 'not' are not accidentally removed. This cleaned view is for explanation only."
    }
