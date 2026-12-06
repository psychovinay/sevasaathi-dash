"""Password hashing (bcrypt, interoperable with the previous bcryptjs hashes — the bcrypt
algorithm itself is implementation-agnostic, so existing accounts' password hashes keep
working with no reset needed) and session-token hashing.
"""
import hashlib
import os
import secrets

import bcrypt

BCRYPT_ROUNDS = 12
# Same cost as a real compare, so unknown emails and wrong passwords take equal time.
_DUMMY_HASH = bcrypt.hashpw(b"timing-equaliser", bcrypt.gensalt(BCRYPT_ROUNDS))


def hash_password(plain: str) -> str:
    return bcrypt.hashpw(plain.encode("utf-8"), bcrypt.gensalt(BCRYPT_ROUNDS)).decode("utf-8")


def verify_password(plain: str, hashed: str | None) -> bool:
    target = (hashed or _DUMMY_HASH.decode("utf-8")).encode("utf-8")
    try:
        return bcrypt.checkpw(plain.encode("utf-8"), target)
    except ValueError:
        return False


SESSION_COOKIE = "ss_session"
SESSION_TTL_DAYS = int(os.environ.get("SESSION_TTL_DAYS", "7"))


def new_session_token() -> str:
    return secrets.token_urlsafe(32)


def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()
