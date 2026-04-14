"""
Water Ever — Flask API
Entry point. Registers all route blueprints.

Run:
    python api/app.py
"""

import os
from flask import Flask, jsonify
from flask_cors import CORS
from dotenv import load_dotenv

load_dotenv()

app = Flask(__name__)
app.secret_key = os.environ.get("FLASK_SECRET_KEY", "dev")
CORS(app, origins=["http://localhost:3000"])

# --- Blueprints ---
from routes.leads import leads_bp
from routes.crm import crm_bp

app.register_blueprint(leads_bp, url_prefix="/api")
app.register_blueprint(crm_bp, url_prefix="/api")


# --- Health check ---
@app.route("/health")
def health():
    return jsonify({"status": "ok"})


if __name__ == "__main__":
    debug = os.environ.get("FLASK_ENV", "development") == "development"
    app.run(host="0.0.0.0", port=5000, debug=debug)
