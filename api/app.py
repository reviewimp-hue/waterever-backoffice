"""
Flask API — Water Ever backend
Runs on port 5000.
"""

import os

from dotenv import load_dotenv
from flask import Flask

load_dotenv()
from flask_cors import CORS

from api.routes.crm import crm_bp
from api.routes.sales_agents import sales_agents_bp
from api.routes.leads import leads_bp
from api.routes.orders import orders_bp
from api.routes.projections import projections_bp
from api.routes.quotes import quotes_bp
from api.routes.supply_chain import supply_chain_bp
from api.routes.supply_chain_agents import sc_agents_bp
from api.routes.whatsapp import whatsapp_bp
from api.routes.marketing_agents import marketing_bp
from api.routes.market_intelligence import mi_bp
from api.routes.auth import auth_bp

app = Flask(__name__)
_secret = os.environ.get("FLASK_SECRET_KEY")
if not _secret:
    raise RuntimeError("FLASK_SECRET_KEY env var is required")
app.secret_key = _secret

CORS(app)

# ---------------------------------------------------------------------------
# Blueprints
# ---------------------------------------------------------------------------
app.register_blueprint(crm_bp, url_prefix="/api")
app.register_blueprint(sales_agents_bp, url_prefix="/api")
app.register_blueprint(leads_bp, url_prefix="/api")
app.register_blueprint(orders_bp, url_prefix="/api")
app.register_blueprint(projections_bp, url_prefix="/api/finance")
app.register_blueprint(quotes_bp, url_prefix="/api")
app.register_blueprint(supply_chain_bp, url_prefix="/api")
app.register_blueprint(sc_agents_bp, url_prefix="/api")
app.register_blueprint(whatsapp_bp, url_prefix="/api")
app.register_blueprint(marketing_bp, url_prefix="/api")
app.register_blueprint(mi_bp, url_prefix="/api")
app.register_blueprint(auth_bp, url_prefix="/api/auth")


# ---------------------------------------------------------------------------
# Health check
# ---------------------------------------------------------------------------
@app.route("/api/health")
def health():
    return {"status": "ok"}


if __name__ == "__main__":
    debug = os.environ.get("FLASK_ENV", "development") == "development"
    app.run(host="0.0.0.0", port=5002, debug=debug)
