import base64
import json
import time

from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import padding, rsa


PASSWORD_PAYLOAD_MAX_AGE_SECONDS = 5 * 60

_private_key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
_public_key_pem = _private_key.public_key().public_bytes(
    encoding=serialization.Encoding.PEM,
    format=serialization.PublicFormat.SubjectPublicKeyInfo,
).decode("ascii")


def get_public_key_pem() -> str:
    return _public_key_pem


def decrypt_password(encrypted_password: str) -> str:
    ciphertext = base64.b64decode(encrypted_password)
    plaintext = _private_key.decrypt(
        ciphertext,
        padding.OAEP(
            mgf=padding.MGF1(algorithm=hashes.SHA256()),
            algorithm=hashes.SHA256(),
            label=None,
        ),
    )
    payload = json.loads(plaintext.decode("utf-8"))
    password = payload.get("password")
    timestamp = payload.get("timestamp")

    if not isinstance(password, str) or not password:
        raise ValueError("Invalid encrypted password payload")
    if not isinstance(timestamp, int):
        raise ValueError("Invalid encrypted password timestamp")
    if abs(int(time.time() * 1000) - timestamp) > PASSWORD_PAYLOAD_MAX_AGE_SECONDS * 1000:
        raise ValueError("Encrypted password payload expired")

    return password
