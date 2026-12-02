import sys
import time

sys.path.insert(0, 'backend')
from app.model_service import analyze_text, load_emotion_model

print("Pre-warming model...")
load_emotion_model()

test_cases = [
    'i feel dad today',
    'i feel sad today',
    'i feel bad today',
    'feeling tired and exhausted',
    'i am so happy today',
    'im very angry and frustrated with the delay',
    'The weekly team meeting is scheduled for 10:00 AM in conference room B'
]

for t in test_cases:
    t0 = time.time()
    res = analyze_text(t)
    dt = round((time.time() - t0) * 1000, 1)
    top_emo = res['emotions'][0]['label']
    top_score = res['emotions'][0]['score']
    print(f"Input: '{t}' ({dt}ms)")
    print(f"  -> Emotion: {top_emo} ({round(top_score*100, 1)}%), Sentiment: {res['sentiment']}")
    print(f"  -> Recommendation: '{res['recommendations'][0]}'\n")
