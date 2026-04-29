"""
Flask routes — Sales Orders
GET    /api/orders                    → list all orders (filterable)
POST   /api/orders                    → create new order
PATCH  /api/orders/<order_id>/status  → update order status
GET    /api/orders/export             → download filtered orders as CSV
"""

import csv
import io
import os
import uuid
from datetime import datetime
from pathlib import Path

from flask import Blueprint, jsonify, request, Response

orders_bp = Blueprint("orders", __name__)

DATA_DIR = Path(__file__).parent.parent.parent / "data"
ORDERS_CSV = DATA_DIR / "orders.csv"

ORDER_FIELDS = [
    "id", "order_number", "customer_id", "customer_name", "customer_type",
    "channel", "sku_id", "sku_name", "quantity", "unit_price",
    "subtotal", "discount_pct", "discount_value", "total",
    "status", "payment_status", "payment_method",
    "shipping_address", "city", "state",
    "created_at", "shipped_at", "delivered_at", "notes",
]

SKU_NAMES = {
    "WE-001": "Noir Citrus 269ml",
    "WE-002": "Pure Mineral 269ml",
    "WE-003": "Soft Bergamot 269ml",
}

VALID_STATUSES = {"processing", "shipped", "delivered", "cancelled"}


def _read_orders() -> list[dict]:
    if not ORDERS_CSV.exists():
        return []
    with open(ORDERS_CSV, newline="", encoding="utf-8") as f:
        rows = list(csv.DictReader(f))
    return rows


def _write_orders(rows: list[dict]) -> None:
    ORDERS_CSV.parent.mkdir(parents=True, exist_ok=True)
    with open(ORDERS_CSV, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=ORDER_FIELDS)
        writer.writeheader()
        for r in rows:
            writer.writerow({k: r.get(k, "") for k in ORDER_FIELDS})


def _coerce(r: dict) -> dict:
    return {
        **r,
        "quantity": int(float(r.get("quantity", 0) or 0)),
        "unit_price": float(r.get("unit_price", 0) or 0),
        "subtotal": float(r.get("subtotal", 0) or 0),
        "discount_pct": float(r.get("discount_pct", 0) or 0),
        "discount_value": float(r.get("discount_value", 0) or 0),
        "total": float(r.get("total", 0) or 0),
    }


def _next_order_number(rows: list[dict]) -> str:
    nums = []
    for r in rows:
        p = r.get("order_number", "")
        if p.startswith("WE-ORD-"):
            try:
                nums.append(int(p.split("WE-ORD-")[1]))
            except ValueError:
                pass
    n = (max(nums) + 1) if nums else 1
    return f"WE-ORD-{n:03d}"


def _apply_filters(rows: list[dict], args) -> list[dict]:
    status = args.get("status", "")
    channel = args.get("channel", "")
    sku_id = args.get("sku_id", "")
    customer_name = args.get("customer_name", "").lower()
    date_from = args.get("date_from", "")
    date_to = args.get("date_to", "")
    order_number = args.get("order_number", "").lower()

    out = []
    for r in rows:
        if status and r.get("status") != status:
            continue
        if channel and r.get("channel") != channel:
            continue
        if sku_id and r.get("sku_id") != sku_id:
            continue
        if customer_name and customer_name not in r.get("customer_name", "").lower():
            continue
        if order_number and order_number not in r.get("order_number", "").lower():
            continue
        if date_from and r.get("created_at", "") < date_from:
            continue
        if date_to and r.get("created_at", "") > date_to + "Z":
            continue
        out.append(r)
    return out


@orders_bp.route("/orders", methods=["GET"])
def get_orders():
    rows = _read_orders()
    rows = sorted(rows, key=lambda r: r.get("created_at", ""), reverse=True)
    filtered = _apply_filters(rows, request.args)
    orders = [_coerce(r) for r in filtered]
    return jsonify({"status": "ok", "orders": orders, "total": len(orders)})


@orders_bp.route("/orders", methods=["POST"])
def create_order():
    body = request.get_json(force=True)
    rows = _read_orders()
    now = datetime.now().astimezone().isoformat()

    # Support single or multi-item; for multi-item we create one row per item
    items = body.get("items", [])
    if not items:
        sku_id = body.get("sku_id", "")
        items = [{"sku_id": sku_id, "qty": body.get("quantity", 1), "unit_price": body.get("unit_price", 0)}]

    order_number = _next_order_number(rows)
    created_rows = []

    for item in items:
        sku_id = item.get("sku_id", "")
        qty = int(item.get("qty", 0) or item.get("quantity", 0))
        unit_price = float(item.get("unit_price", 0) or 0)
        subtotal = round(qty * unit_price, 2)
        discount_pct = float(body.get("discount_pct", 0) or 0)
        discount_value = round(subtotal * discount_pct / 100, 2)
        total = round(subtotal - discount_value, 2)

        new_row = {
            "id": str(uuid.uuid4()),
            "order_number": order_number,
            "customer_id": body.get("customer_id", ""),
            "customer_name": body.get("customer_name", ""),
            "customer_type": body.get("customer_type", "d2c"),
            "channel": body.get("channel", "d2c_ecommerce"),
            "sku_id": sku_id,
            "sku_name": SKU_NAMES.get(sku_id, sku_id),
            "quantity": qty,
            "unit_price": unit_price,
            "subtotal": subtotal,
            "discount_pct": discount_pct,
            "discount_value": discount_value,
            "total": total,
            "status": "processing",
            "payment_status": body.get("payment_status", "pending"),
            "payment_method": body.get("payment_method", "pix"),
            "shipping_address": body.get("shipping_address", ""),
            "city": body.get("city", ""),
            "state": body.get("state", ""),
            "created_at": now,
            "shipped_at": "",
            "delivered_at": "",
            "notes": body.get("notes", ""),
        }
        rows.append(new_row)
        created_rows.append(_coerce(new_row))

    _write_orders(rows)
    return jsonify({"status": "ok", "orders": created_rows}), 201


@orders_bp.route("/orders/<order_id>/status", methods=["PATCH"])
def update_order_status(order_id: str):
    body = request.get_json(force=True)
    status = body.get("status", "")
    if status not in VALID_STATUSES:
        return jsonify({"error": f"Invalid status. Must be one of: {sorted(VALID_STATUSES)}"}), 400

    rows = _read_orders()
    now = datetime.now().astimezone().isoformat()
    updated = None

    for r in rows:
        if r.get("id") == order_id:
            r["status"] = status
            if status == "shipped" and not r.get("shipped_at"):
                r["shipped_at"] = now
            if status == "delivered" and not r.get("delivered_at"):
                r["delivered_at"] = now
            updated = r
            break

    if not updated:
        return jsonify({"error": "Order not found"}), 404

    _write_orders(rows)
    return jsonify({"status": "ok", "order": _coerce(updated)})


@orders_bp.route("/orders/export", methods=["GET"])
def export_orders():
    rows = _read_orders()
    rows = sorted(rows, key=lambda r: r.get("created_at", ""), reverse=True)
    filtered = _apply_filters(rows, request.args)

    output = io.StringIO()
    writer = csv.DictWriter(output, fieldnames=ORDER_FIELDS)
    writer.writeheader()
    for r in filtered:
        writer.writerow({k: r.get(k, "") for k in ORDER_FIELDS})

    return Response(
        output.getvalue(),
        mimetype="text/csv",
        headers={"Content-Disposition": "attachment; filename=orders_export.csv"},
    )
