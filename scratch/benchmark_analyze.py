import time
import sys

sys.path.insert(0, 'backend')
from app.main import app
from fastapi.testclient import TestClient

client = TestClient(app)

res = client.post('/api/auth/login', json={'email': 'admin@gmail.com', 'password': 'Admin@123'})
token = res.json()['access_token']

for text in [
    'i feel dad today',
    'i feel sad today',
    'i am so happy and thrilled!',
    'feeling tired and exhausted',
    'The weekly team meeting is at 10 AM in the room.'
]:
    t0 = time.perf_counter()
    res = client.post('/api/analyze', json={'text': text}, headers={'Authorization': f'Bearer {token}'})
    dt = (time.perf_counter() - t0) * 1000.0
    data = res.json()
    print(f"Text: '{text}' -> Total API Time: {round(dt, 1)}ms")
    print(f"  Emotion: {data['emotions'][0]['label']} ({round(data['emotions'][0]['score']*100, 1)}%), Sentiment: {data['sentiment']}")
    print(f"  Suggestion: {data['recommendations'][0]}\n")
