import sys
sys.path.insert(0, 'backend')
from app.model_service import analyze_text, load_emotion_model

tokenizer, model = load_emotion_model()

test_phrases = [
    'i feel dad today',
    'i feel sad today',
    'i feel bad today',
    'i feel down and unhappy',
    'i am so happy today',
    'feeling tired and stressed',
    'im so annoyed with this'
]

for p in test_phrases:
    res = analyze_text(p)
    print(f"Phrase: '{p}'")
    print("  Emotions:", [(e['label'], e['score']) for e in res['emotions']])
    print("  Sentiment:", res['sentiment'], res['sentiment_score'])
    print("  Recommendation:", res['recommendations'][0])
