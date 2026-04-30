"""
Auth routes — login, token validation, user management.
Users stored in data/users.json. Passwords hashed with bcrypt.
Tokens signed with JWT using FLASK_SECRET_KEY.
"""

import json
import os
from datetime import datetime, timedelta, timezone
from functools import wraps
from pathlib import Path

import bcrypt
import jwt
from flask import Blueprint, jsonify, request

auth_bp = Blueprint("auth", __name__)

USERS_FILE = Path(__file__).parent.parent.parent / "data" / "users.json"
TOKEN_EXPIRY_HOURS = 8


def _load_users() -> list[dict]:
    with open(USERS_FILE, encoding="utf-8") as f:
        return json.load(f)


def _save_users(users: list[dict]) -> None:
    with open(USERS_FILE, "w", encoding="utf-8") as f:
        json.dump(users, f, indent=2, ensure_ascii=False)


def _make_token(user: dict) -> str:
    secret = os.environ.get("FLASK_SECRET_KEY", "dev-secret")
    payload = {
        "sub": user["id"],
        "username": user["username"],
        "name": user["name"],
        "permission": user["permission"],
        "exp": datetime.now(timezone.utc) + timedelta(hours=TOKEN_EXPIRY_HOURS),
    }
    return jwt.encode(payload, secret, algorithm="HS256")


def _decode_token(token: str) -> dict | None:
    secret = os.environ.get("FLASK_SECRET_KEY", "dev-secret")
    try:
        return jwt.decode(token, secret, algorithms=["HS256"])
    except jwt.ExpiredSignatureError:
        return None
    except jwt.InvalidTokenError:
        return None


def require_auth(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        auth_header = request.headers.get("Authorization", "")
        if not auth_header.startswith("Bearer "):
            return jsonify({"error": "unauthorized"}), 401
        token = auth_header[7:]
        payload = _decode_token(token)
        if not payload:
            return jsonify({"error": "token_expired"}), 401
        request.current_user = payload
        return f(*args, **kwargs)
    return decorated


def require_superuser(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        if request.current_user.get("permission") != "Superuser":
            return jsonify({"error": "forbidden"}), 403
        return f(*args, **kwargs)
    return decorated


# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------

@auth_bp.route("/login", methods=["POST"])
def login():
    body = request.get_json(silent=True) or {}
    username = (body.get("username") or "").strip().lower()
    password = (body.get("password") or "").encode()

    if not username or not password:
        return jsonify({"error": "missing_credentials"}), 400

    users = _load_users()
    user = next((u for u in users if u.get("username", "").lower() == username and u.get("active", True)), None)

    if not user:
        return jsonify({"error": "invalid_credentials"}), 401

    stored_hash = user.get("password_hash", "")
    if not stored_hash or not bcrypt.checkpw(password, stored_hash.encode()):
        return jsonify({"error": "invalid_credentials"}), 401

    token = _make_token(user)
    return jsonify({
        "token": token,
        "user": {
            "id": user["id"],
            "name": user["name"],
            "username": user["username"],
            "permission": user["permission"],
            "role": user["role"],
        }
    })


@auth_bp.route("/me", methods=["GET"])
@require_auth
def me():
    return jsonify(request.current_user)


@auth_bp.route("/users", methods=["GET"])
@require_auth
def list_users():
    users = _load_users()
    safe = [
        {k: v for k, v in u.items() if k != "password_hash"}
        for u in users
    ]
    return jsonify(safe)


@auth_bp.route("/users", methods=["POST"])
@require_auth
@require_superuser
def create_user():
    body = request.get_json(silent=True) or {}
    required = ["name", "role", "permission", "username", "password"]
    if not all(body.get(k) for k in required):
        return jsonify({"error": "missing_fields", "required": required}), 400

    users = _load_users()

    if any(u["username"].lower() == body["username"].lower() for u in users):
        return jsonify({"error": "username_taken"}), 409

    new_id = max((u["id"] for u in users), default=0) + 1
    hashed = bcrypt.hashpw(body["password"].encode(), bcrypt.gensalt()).decode()

    new_user = {
        "id": new_id,
        "name": body["name"],
        "role": body["role"],
        "permission": body["permission"],
        "username": body["username"].lower(),
        "password_hash": hashed,
        "active": True,
    }
    users.append(new_user)
    _save_users(users)

    return jsonify({k: v for k, v in new_user.items() if k != "password_hash"}), 201


@auth_bp.route("/users/<int:user_id>", methods=["PATCH"])
@require_auth
@require_superuser
def update_user(user_id: int):
    body = request.get_json(silent=True) or {}
    users = _load_users()
    user = next((u for u in users if u["id"] == user_id), None)
    if not user:
        return jsonify({"error": "not_found"}), 404

    for field in ["name", "role", "permission", "username", "active"]:
        if field in body:
            user[field] = body[field]

    if "password" in body and body["password"]:
        user["password_hash"] = bcrypt.hashpw(body["password"].encode(), bcrypt.gensalt()).decode()

    _save_users(users)
    return jsonify({k: v for k, v in user.items() if k != "password_hash"})


@auth_bp.route("/users/<int:user_id>", methods=["DELETE"])
@require_auth
@require_superuser
def delete_user(user_id: int):
    payload = request.current_user
    if payload["sub"] == user_id:
        return jsonify({"error": "cannot_delete_self"}), 400

    users = _load_users()
    updated = [u for u in users if u["id"] != user_id]
    if len(updated) == len(users):
        return jsonify({"error": "not_found"}), 404

    _save_users(updated)
    return jsonify({"ok": True})
