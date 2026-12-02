import base64
import hashlib
import hmac
import json
import secrets
from datetime import datetime, timedelta, timezone

from .config import SECRET_KEY, ALGORITHM, TOKEN_EXPIRE_MINUTES

_ITERATIONS = 310_000

def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    digest = hashlib.pbkdf2_hmac('sha256', password.encode(), salt, _ITERATIONS)
    return f"pbkdf2_sha256${_ITERATIONS}${salt.hex()}${digest.hex()}"

def verify_password(password: str, stored: str) -> bool:
    try:
        scheme, iterations, salt_hex, digest_hex = stored.split('$')
        if scheme != 'pbkdf2_sha256':
            return False
        test = hashlib.pbkdf2_hmac('sha256', password.encode(), bytes.fromhex(salt_hex), int(iterations))
        return hmac.compare_digest(test.hex(), digest_hex)
    except Exception:
        return False

# Attempt to load python-jose, fallback to standard-library HMAC-SHA256 implementation
try:
    from jose import jwt, JWTError
    _USE_JOSE = True
except ImportError:
    _USE_JOSE = False
    JWTError = Exception

def _b64_encode(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).decode('utf-8').rstrip('=')

def _b64_decode(data: str) -> bytes:
    padding = '=' * (-len(data) % 4)
    return base64.urlsafe_b64decode(data + padding)

def create_access_token(user_id: int, role: str = "user") -> str:
    expires = datetime.now(timezone.utc) + timedelta(minutes=TOKEN_EXPIRE_MINUTES)
    exp_ts = int(expires.timestamp())
    payload = {"sub": str(user_id), "role": role, "exp": exp_ts}

    if _USE_JOSE:
        try:
            return jwt.encode({"sub": str(user_id), "role": role, "exp": expires}, SECRET_KEY, algorithm=ALGORITHM)
        except Exception:
            pass

    # Pure Python HS256 JWT
    header = {"alg": "HS256", "typ": "JWT"}
    h_b64 = _b64_encode(json.dumps(header, separators=(',', ':')).encode('utf-8'))
    p_b64 = _b64_encode(json.dumps(payload, separators=(',', ':')).encode('utf-8'))
    signing_input = f"{h_b64}.{p_b64}".encode('utf-8')
    sig = hmac.new(SECRET_KEY.encode('utf-8'), signing_input, hashlib.sha256).digest()
    sig_b64 = _b64_encode(sig)
    return f"{h_b64}.{p_b64}.{sig_b64}"

def decode_token_payload(token: str) -> dict | None:
    if _USE_JOSE:
        try:
            payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
            return {
                "user_id": int(payload.get('sub')),
                "role": payload.get('role', 'user')
            }
        except Exception:
            pass

    # Pure Python HS256 validation
    try:
        parts = token.split('.')
        if len(parts) != 3:
            return None
        h_b64, p_b64, sig_b64 = parts
        signing_input = f"{h_b64}.{p_b64}".encode('utf-8')
        expected_sig = hmac.new(SECRET_KEY.encode('utf-8'), signing_input, hashlib.sha256).digest()
        actual_sig = _b64_decode(sig_b64)
        if not hmac.compare_digest(expected_sig, actual_sig):
            return None

        payload_data = json.loads(_b64_decode(p_b64).decode('utf-8'))
        exp = payload_data.get('exp')
        if exp and datetime.now(timezone.utc).timestamp() > exp:
            return None
        return {
            "user_id": int(payload_data.get('sub')),
            "role": payload_data.get('role', 'user')
        }
    except Exception:
        return None

def decode_token(token: str) -> int | None:
    res = decode_token_payload(token)
    return res["user_id"] if res else None
