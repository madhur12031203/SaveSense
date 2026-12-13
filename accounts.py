"""Local beta accounts and browser sessions, separate from library databases."""
import hashlib
import hmac
import re
import secrets
import sqlite3
from contextlib import contextmanager
from http.cookies import CookieError, SimpleCookie
from time import time
from uuid import uuid4


COOKIE = "savesense_beta"
SESSION_AGE = 7 * 24 * 60 * 60
USERNAME = re.compile(r"[a-z0-9][a-z0-9_.-]{2,39}")
TOKEN = re.compile(r"[A-Za-z0-9_-]{43}")


class Accounts:
    def __init__(self, root):
        self.root = root
        root.mkdir(parents=True, exist_ok=True)
        self.path = root / "accounts.sqlite3"
        with self.connect() as db:
            db.executescript("""
                CREATE TABLE IF NOT EXISTS users (
                    id TEXT PRIMARY KEY, name TEXT NOT NULL UNIQUE,
                    salt BLOB NOT NULL, password_hash BLOB NOT NULL
                );
                CREATE TABLE IF NOT EXISTS sessions (
                    token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id),
                    expires REAL NOT NULL
                );
            """)

    @contextmanager
    def connect(self):
        db = sqlite3.connect(self.path)
        db.row_factory = sqlite3.Row
        try:
            with db:
                yield db
        finally:
            db.close()

    def register(self, name, password):
        name, password = credentials(name, password)
        salt = secrets.token_bytes(16)
        user = {"id": uuid4().hex, "name": name}
        password_hash = hash_password(password, salt)
        try:
            with self.connect() as db:
                db.execute("INSERT INTO users VALUES (?, ?, ?, ?)", (user["id"], name, salt, password_hash))
        except sqlite3.IntegrityError as error:
            raise ValueError("This username is already in use.") from error
        return user

    def login(self, name, password):
        name, password = credentials(name, password)
        with self.connect() as db:
            row = db.execute("SELECT * FROM users WHERE name = ?", (name,)).fetchone()
        candidate = hash_password(password, row["salt"] if row else bytes(16))
        if row and hmac.compare_digest(row["password_hash"], candidate):
            return {"id": row["id"], "name": row["name"]}
        return None

    def start_session(self, user_id, previous=None):
        token = secrets.token_urlsafe(32)
        with self.connect() as db:
            db.execute("DELETE FROM sessions WHERE expires <= ? OR token_hash = ?", (time(), digest(previous)))
            db.execute("INSERT INTO sessions VALUES (?, ?, ?)", (digest(token), user_id, time() + SESSION_AGE))
        return cookie_header(token, SESSION_AGE)

    def end_session(self, token):
        with self.connect() as db:
            db.execute("DELETE FROM sessions WHERE token_hash = ?", (digest(token),))
        return cookie_header("", 0)

    def user(self, token):
        if not token:
            return None
        with self.connect() as db:
            row = db.execute("""
                SELECT users.id, users.name FROM sessions JOIN users ON users.id = sessions.user_id
                WHERE token_hash = ? AND expires > ?
            """, (digest(token), time())).fetchone()
        return dict(row) if row else None

    def library(self, user_id):
        return self.root / "libraries" / user_id

    def library_paths(self):
        libraries = self.root / "libraries"
        return [db.parent for db in libraries.glob("*/savesense.sqlite3")]


def credentials(name, password):
    name = name.strip().lower() if isinstance(name, str) else ""
    if not USERNAME.fullmatch(name):
        raise ValueError("Choose a username of 3 to 40 letters, numbers, dots, dashes or underscores.")
    if not isinstance(password, str) or not 12 <= len(password) <= 128:
        raise ValueError("Use a password of 12 to 128 characters.")
    return name, password


def hash_password(password, salt):
    return hashlib.scrypt(password.encode("utf-8"), salt=salt, n=2**15, r=8, p=1, maxmem=64 * 1024 * 1024)


def digest(token):
    return hashlib.sha256(token.encode("ascii")).hexdigest() if token else ""


def session_token(header):
    try:
        cookie = SimpleCookie(header or "").get(COOKIE)
    except CookieError:
        return None
    return cookie.value if cookie and TOKEN.fullmatch(cookie.value) else None


def cookie_header(token, age):
    return f"{COOKIE}={token}; Path=/; Max-Age={age}; HttpOnly; SameSite=Lax"
