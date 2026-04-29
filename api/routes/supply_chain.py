"""
Flask routes — Supply Chain
Handles products/costs, inventory batches, suppliers, and purchase orders.
"""

import csv
import os
import uuid
from datetime import datetime, timedelta

from flask import Blueprint, jsonify, request

supply_chain_bp = Blueprint("supply_chain", __name__)

# ---------------------------------------------------------------------------
# Paths
# ---------------------------------------------------------------------------
BASE = os.path.join(os.path.dirname(__file__), "..", "..", "data")
PRODUCTS_CSV = os.path.join(BASE, "products.csv")
INVENTORY_CSV = os.path.join(BASE, "inventory.csv")
SUPPLIERS_CSV = os.path.join(BASE, "suppliers.csv")
PO_CSV = os.path.join(BASE, "purchase_orders.csv")


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------
def _read_csv(path: str) -> list[dict]:
    if not os.path.exists(path):
        return []
    with open(path, newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f))


def _write_csv(path: str, rows: list[dict], fieldnames: list[str]) -> None:
    with open(path, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(rows)


def _now_iso() -> str:
    return datetime.now().astimezone().isoformat()


# ---------------------------------------------------------------------------
# MODULE 1 — Products & Costs
# ---------------------------------------------------------------------------

@supply_chain_bp.route("/supply-chain/products", methods=["GET"])
def get_products():
    rows = _read_csv(PRODUCTS_CSV)
    products = []
    for r in rows:
        try:
            ingredients = float(r.get("cogs_ingredients", 0) or 0)
            packaging = float(r.get("cogs_packaging", 0) or 0)
            copacker = float(r.get("cogs_copacker", 0) or 0)
            unit_cost = ingredients + packaging + copacker
            price_d2c = float(r.get("unit_price_d2c", 0) or 0)
            price_b2b = float(r.get("unit_price_b2b", 0) or 0)
            margin_d2c = ((price_d2c - unit_cost) / price_d2c * 100) if price_d2c else 0
            margin_b2b = ((price_b2b - unit_cost) / price_b2b * 100) if price_b2b else 0
        except (ValueError, ZeroDivisionError):
            unit_cost = margin_d2c = margin_b2b = 0

        products.append({
            "id": r.get("id"),
            "sku_id": r.get("sku_id"),
            "name": r.get("name"),
            "size_ml": r.get("size_ml"),
            "protein_g": r.get("protein_g"),
            "flavor": r.get("flavor"),
            "cogs_ingredients": float(r.get("cogs_ingredients", 0) or 0),
            "cogs_packaging": float(r.get("cogs_packaging", 0) or 0),
            "cogs_copacker": float(r.get("cogs_copacker", 0) or 0),
            "unit_cost": round(unit_cost, 2),
            "unit_price_d2c": float(r.get("unit_price_d2c", 0) or 0),
            "unit_price_b2b": float(r.get("unit_price_b2b", 0) or 0),
            "margin_d2c": round(margin_d2c, 1),
            "margin_b2b": round(margin_b2b, 1),
            "active": r.get("active", "true").lower() == "true",
        })
    return jsonify(products)


@supply_chain_bp.route("/supply-chain/products/<sku_id>", methods=["PATCH"])
def update_product(sku_id: str):
    body = request.get_json(force=True)
    rows = _read_csv(PRODUCTS_CSV)
    fieldnames = rows[0].keys() if rows else []

    updated = None
    for r in rows:
        if r.get("sku_id") == sku_id:
            if "cogs_ingredients" in body:
                r["cogs_ingredients"] = body["cogs_ingredients"]
            if "cogs_packaging" in body:
                r["cogs_packaging"] = body["cogs_packaging"]
            if "cogs_copacker" in body:
                r["cogs_copacker"] = body["cogs_copacker"]
            if "unit_price_d2c" in body:
                r["unit_price_d2c"] = body["unit_price_d2c"]
            if "unit_price_b2b" in body:
                r["unit_price_b2b"] = body["unit_price_b2b"]
            # Recalculate stored unit_cost
            ingredients = float(r.get("cogs_ingredients", 0) or 0)
            packaging = float(r.get("cogs_packaging", 0) or 0)
            copacker = float(r.get("cogs_copacker", 0) or 0)
            r["unit_cost"] = round(ingredients + packaging + copacker, 2)
            updated = r
            break

    if not updated:
        return jsonify({"error": "SKU not found"}), 404

    _write_csv(PRODUCTS_CSV, rows, list(fieldnames))

    # Trigger cogs_tracker if available
    try:
        import importlib, sys
        sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", ".."))
        cogs = importlib.import_module("agents.finance.cogs_tracker")
        cogs.run()
    except Exception:
        pass  # Non-blocking

    return jsonify({"status": "ok", "sku_id": sku_id, "unit_cost": updated["unit_cost"]})


# ---------------------------------------------------------------------------
# MODULE 2 — Inventory Batches
# ---------------------------------------------------------------------------

INVENTORY_FIELDS = [
    "id", "sku_id", "batch_id", "quantity", "quantity_reserved",
    "quantity_available", "unit_cost", "production_date", "expiry_date",
    "status", "copacker", "location", "created_at",
]


@supply_chain_bp.route("/supply-chain/inventory", methods=["GET"])
def get_inventory():
    rows = _read_csv(INVENTORY_CSV)
    batches = []
    for r in rows:
        batches.append({
            "id": r.get("id"),
            "sku_id": r.get("sku_id"),
            "batch_id": r.get("batch_id"),
            "quantity": int(r.get("quantity", 0) or 0),
            "quantity_reserved": int(r.get("quantity_reserved", 0) or 0),
            "quantity_available": int(r.get("quantity_available", 0) or 0),
            "unit_cost": float(r.get("unit_cost", 0) or 0),
            "production_date": r.get("production_date"),
            "expiry_date": r.get("expiry_date"),
            "status": r.get("status", "active"),
            "copacker": r.get("copacker"),
            "location": r.get("location"),
            "created_at": r.get("created_at"),
        })
    return jsonify(batches)


@supply_chain_bp.route("/supply-chain/inventory/batches", methods=["POST"])
def create_batch():
    body = request.get_json(force=True)
    rows = _read_csv(INVENTORY_CSV)

    sku_id = body.get("sku_id", "")
    batch_id = body.get("batch_id") or _generate_batch_id(sku_id, rows)

    prod_date = body.get("production_date", datetime.now().date().isoformat())
    expiry_date = body.get("expiry_date") or (
        datetime.fromisoformat(prod_date) + timedelta(days=180)
    ).date().isoformat()

    qty = int(body.get("quantity", 0) or 0)
    new_row = {
        "id": str(uuid.uuid4()),
        "sku_id": sku_id,
        "batch_id": batch_id,
        "quantity": qty,
        "quantity_reserved": 0,
        "quantity_available": qty,
        "unit_cost": float(body.get("unit_cost", 0) or 0),
        "production_date": prod_date,
        "expiry_date": expiry_date,
        "status": "active",
        "copacker": body.get("copacker", "Fábrica Premium SP"),
        "location": body.get("location", "Galpão SP - Zona Sul"),
        "created_at": _now_iso(),
    }
    rows.append(new_row)
    _write_csv(INVENTORY_CSV, rows, INVENTORY_FIELDS)
    return jsonify(new_row), 201


@supply_chain_bp.route("/supply-chain/inventory/batches/<batch_id>", methods=["PATCH"])
def update_batch(batch_id: str):
    body = request.get_json(force=True)
    rows = _read_csv(INVENTORY_CSV)

    updated = None
    for r in rows:
        if r.get("batch_id") == batch_id:
            if "quantity" in body:
                r["quantity"] = int(body["quantity"])
            if "quantity_available" in body:
                r["quantity_available"] = int(body["quantity_available"])
            if "status" in body:
                r["status"] = body["status"]
            if "unit_cost" in body:
                r["unit_cost"] = float(body["unit_cost"])
            updated = r
            break

    if not updated:
        return jsonify({"error": "Batch not found"}), 404

    _write_csv(INVENTORY_CSV, rows, INVENTORY_FIELDS)
    return jsonify(updated)


def _generate_batch_id(sku_id: str, rows: list[dict]) -> str:
    existing = [r.get("batch_id", "") for r in rows if r.get("sku_id") == sku_id]
    nums = []
    for b in existing:
        parts = b.split("-B")
        if len(parts) == 2 and parts[1].isdigit():
            nums.append(int(parts[1]))
    next_num = (max(nums) + 1) if nums else 1
    return f"{sku_id}-B{next_num:03d}"


# ---------------------------------------------------------------------------
# MODULE 3 — Suppliers
# ---------------------------------------------------------------------------

SUPPLIER_FIELDS = [
    "id", "name", "type", "contact_name", "email", "phone", "whatsapp",
    "address", "city", "state", "category", "lead_time_days", "moq",
    "payment_terms", "price_per_unit", "currency", "rating",
    "active", "notes", "created_at", "last_updated",
]


@supply_chain_bp.route("/supply-chain/suppliers", methods=["GET"])
def get_suppliers():
    rows = _read_csv(SUPPLIERS_CSV)
    suppliers = []
    for r in rows:
        if r.get("active", "true").lower() == "true":
            suppliers.append({
                **r,
                "lead_time_days": int(r.get("lead_time_days", 0) or 0),
                "rating": float(r.get("rating", 0) or 0),
                "active": True,
            })
    return jsonify(suppliers)


@supply_chain_bp.route("/supply-chain/suppliers", methods=["POST"])
def create_supplier():
    body = request.get_json(force=True)
    rows = _read_csv(SUPPLIERS_CSV)

    new_row = {f: body.get(f, "") for f in SUPPLIER_FIELDS}
    new_row["id"] = str(uuid.uuid4())
    new_row["active"] = "true"
    new_row["created_at"] = _now_iso()
    new_row["last_updated"] = _now_iso()

    rows.append(new_row)
    _write_csv(SUPPLIERS_CSV, rows, SUPPLIER_FIELDS)
    return jsonify(new_row), 201


@supply_chain_bp.route("/supply-chain/suppliers/<supplier_id>", methods=["PATCH"])
def update_supplier(supplier_id: str):
    body = request.get_json(force=True)
    rows = _read_csv(SUPPLIERS_CSV)

    updated = None
    for r in rows:
        if r.get("id") == supplier_id:
            for field in SUPPLIER_FIELDS:
                if field in body and field not in ("id", "created_at"):
                    r[field] = body[field]
            r["last_updated"] = _now_iso()
            updated = r
            break

    if not updated:
        return jsonify({"error": "Supplier not found"}), 404

    _write_csv(SUPPLIERS_CSV, rows, SUPPLIER_FIELDS)
    return jsonify(updated)


@supply_chain_bp.route("/supply-chain/suppliers/<supplier_id>", methods=["DELETE"])
def delete_supplier(supplier_id: str):
    rows = _read_csv(SUPPLIERS_CSV)
    found = False
    for r in rows:
        if r.get("id") == supplier_id:
            r["active"] = "false"
            r["last_updated"] = _now_iso()
            found = True
            break

    if not found:
        return jsonify({"error": "Supplier not found"}), 404

    _write_csv(SUPPLIERS_CSV, rows, SUPPLIER_FIELDS)
    return jsonify({"status": "ok", "id": supplier_id})


# ---------------------------------------------------------------------------
# MODULE 4 — Purchase Orders
# ---------------------------------------------------------------------------

PO_FIELDS = [
    "id", "po_number", "supplier_id", "supplier_name", "sku_id",
    "item_description", "quantity", "unit_price", "total",
    "status", "payment_terms", "expected_delivery",
    "ordered_at", "received_at", "notes", "created_by",
]

PO_STATUSES = {"draft", "sent", "confirmed", "delivered", "cancelled"}


@supply_chain_bp.route("/supply-chain/purchase-orders", methods=["GET"])
def get_purchase_orders():
    rows = _read_csv(PO_CSV)
    pos = []
    for r in rows:
        pos.append({
            **r,
            "quantity": float(r.get("quantity", 0) or 0),
            "unit_price": float(r.get("unit_price", 0) or 0),
            "total": float(r.get("total", 0) or 0),
        })
    return jsonify(pos)


@supply_chain_bp.route("/supply-chain/purchase-orders", methods=["POST"])
def create_purchase_order():
    body = request.get_json(force=True)
    rows = _read_csv(PO_CSV)

    po_number = _generate_po_number(rows)
    qty = float(body.get("quantity", 0) or 0)
    unit_price = float(body.get("unit_price", 0) or 0)

    new_row = {
        "id": str(uuid.uuid4()),
        "po_number": po_number,
        "supplier_id": body.get("supplier_id", ""),
        "supplier_name": body.get("supplier_name", ""),
        "sku_id": body.get("sku_id", ""),
        "item_description": body.get("item_description", ""),
        "quantity": qty,
        "unit_price": unit_price,
        "total": round(qty * unit_price, 2),
        "status": body.get("status", "draft"),
        "payment_terms": body.get("payment_terms", ""),
        "expected_delivery": body.get("expected_delivery", ""),
        "ordered_at": _now_iso(),
        "received_at": "",
        "notes": body.get("notes", ""),
        "created_by": body.get("created_by", "Backoffice"),
    }
    rows.append(new_row)
    _write_csv(PO_CSV, rows, PO_FIELDS)
    return jsonify(new_row), 201


@supply_chain_bp.route("/supply-chain/purchase-orders/<po_id>/status", methods=["PATCH"])
def update_po_status(po_id: str):
    body = request.get_json(force=True)
    status = body.get("status", "")
    if status not in PO_STATUSES:
        return jsonify({"error": f"Invalid status. Must be one of: {PO_STATUSES}"}), 400

    rows = _read_csv(PO_CSV)
    updated = None
    for r in rows:
        if r.get("id") == po_id:
            r["status"] = status
            if status == "delivered":
                r["received_at"] = _now_iso()
            updated = r
            break

    if not updated:
        return jsonify({"error": "PO not found"}), 404

    _write_csv(PO_CSV, rows, PO_FIELDS)
    return jsonify(updated)


@supply_chain_bp.route("/supply-chain/purchase-orders/<po_id>", methods=["DELETE"])
def delete_purchase_order(po_id: str):
    rows = _read_csv(PO_CSV)
    new_rows = [r for r in rows if r.get("id") != po_id]
    if len(new_rows) == len(rows):
        return jsonify({"error": "PO not found"}), 404

    _write_csv(PO_CSV, new_rows, PO_FIELDS)
    return jsonify({"status": "ok", "id": po_id})


def _generate_po_number(rows: list[dict]) -> str:
    existing = [r.get("po_number", "") for r in rows]
    nums = []
    for p in existing:
        parts = p.split("WE-PO-")
        if len(parts) == 2 and parts[1].isdigit():
            nums.append(int(parts[1]))
    next_num = (max(nums) + 1) if nums else 1
    return f"WE-PO-{next_num:03d}"
