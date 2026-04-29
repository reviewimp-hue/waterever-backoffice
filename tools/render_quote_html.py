import json
from datetime import datetime


def _format_date(iso_string: str) -> str:
    try:
        dt = datetime.fromisoformat(iso_string[:19])
        return dt.strftime("%B %d, %Y")
    except Exception:
        return iso_string[:10] if iso_string else ""


def _format_currency(value) -> str:
    try:
        v = float(value)
        formatted = f"{v:,.2f}"
        parts = formatted.split(".")
        integer_part = parts[0].replace(",", ".")
        return f"R$ {integer_part},{parts[1]}"
    except Exception:
        return "R$ 0,00"


def _build_items_rows(items: list) -> str:
    rows = []
    for i, item in enumerate(items):
        unit_price = float(item.get("unit_price", 0))
        qty = int(item.get("qty", 0))
        total = unit_price * qty
        bg = "#ffffff" if i % 2 == 0 else "#f5f3f0"
        rows.append(f"""
        <tr style="background:{bg}">
          <td style="padding:12px 16px;font-size:11px;font-weight:500;border-bottom:0.5px solid #e4e2df">{item.get("sku_name","")}</td>
          <td style="padding:12px 16px;font-size:10px;font-family:monospace;color:#777871;border-bottom:0.5px solid #e4e2df">{item.get("sku_id","")}</td>
          <td style="padding:12px 16px;font-size:11px;font-family:monospace;text-align:center;border-bottom:0.5px solid #e4e2df">{qty}</td>
          <td style="padding:12px 16px;font-size:11px;font-family:monospace;text-align:right;border-bottom:0.5px solid #e4e2df">{_format_currency(unit_price)}</td>
          <td style="padding:12px 16px;font-size:11px;font-family:monospace;text-align:right;font-weight:600;border-bottom:0.5px solid #e4e2df">{_format_currency(total)}</td>
        </tr>""")
    return "\n".join(rows)


def _discount_row(pct, value) -> str:
    if float(pct) <= 0:
        return ""
    return f"""
    <div style="display:flex;justify-content:space-between;font-family:monospace;font-size:10px;color:#C9A84C;padding:4px 0">
      <span style="text-transform:uppercase;letter-spacing:0.1em">Discount ({float(pct):.0f}%)</span>
      <span>- {_format_currency(value)}</span>
    </div>"""


def _notes_section(notes: str) -> str:
    if not notes or not notes.strip():
        return ""
    return f"""
    <div style="margin-bottom:8mm">
      <div style="font-size:7px;text-transform:uppercase;letter-spacing:0.2em;color:#777871;font-weight:700;margin-bottom:3mm">Notes</div>
      <div style="font-size:10px;color:#777871;line-height:1.6;max-width:120mm">{notes}</div>
    </div>"""


def render_quote_html(quote: dict) -> str:
    items_raw = quote.get("items", "[]")
    if isinstance(items_raw, str):
        try:
            items = json.loads(items_raw)
        except Exception:
            items = []
    else:
        items = items_raw or []

    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;1,300;1,400&family=DM+Mono:wght@300;400;500&family=Inter:wght@300;400;500;700&display=swap" rel="stylesheet"/>
<title>{quote.get("quote_number","Quote")} — Water Ever</title>
<style>
  * {{ box-sizing: border-box; margin: 0; padding: 0; }}
  body {{
    background: #EFEEEB;
    font-family: 'Inter', 'Helvetica Neue', Arial, sans-serif;
    color: #1b1c1a;
  }}
  .page {{
    width: 210mm;
    min-height: 297mm;
    padding: 20mm 25mm 30mm 25mm;
    margin: 20px auto;
    background: #ffffff;
    position: relative;
    border: 0.5px solid rgba(199,199,192,0.3);
  }}
  @media print {{
    body {{ background: none; }}
    .page {{ margin: 0; border: none; }}
    .no-print {{ display: none !important; }}
  }}
</style>
</head>
<body>

<!-- Print button — hidden when printing -->
<div class="no-print" style="text-align:center;padding:16px;font-family:Inter,sans-serif">
  <button onclick="window.print()" style="background:#111110;color:white;border:none;padding:10px 24px;font-size:13px;letter-spacing:0.1em;text-transform:uppercase;cursor:pointer;font-family:Inter,sans-serif">
    Download PDF
  </button>
  <button onclick="window.close()" style="background:white;color:#111110;border:1px solid #D0C5B2;padding:10px 24px;font-size:13px;letter-spacing:0.1em;text-transform:uppercase;cursor:pointer;font-family:Inter,sans-serif;margin-left:8px">
    Close
  </button>
</div>

<div class="page">

  <!-- HEADER -->
  <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:10mm">
    <div>
      <div style="font-size:13px;font-weight:700;letter-spacing:0.3em;text-transform:uppercase;color:#111110">Water Ever</div>
      <div style="font-size:8px;letter-spacing:0.15em;color:#B0ADA8;text-transform:uppercase;margin-top:3px">Hydration with intention</div>
    </div>
    <div style="text-align:right">
      <div style="font-size:7px;text-transform:uppercase;letter-spacing:0.3em;color:#B0ADA8;font-weight:500;margin-bottom:2px">Commercial Proposal</div>
      <div style="font-family:'Cormorant Garamond',serif;font-style:italic;font-size:26px;color:#111110;line-height:1;margin-bottom:2px">Proposal</div>
      <div style="font-size:32px;font-weight:300;color:#111110;line-height:1;letter-spacing:-0.02em">{quote.get("quote_number","WE-Q-001")}</div>
    </div>
  </div>

  <div style="width:100%;height:0.5px;background:#E8E5E0;margin-bottom:8mm"></div>

  <!-- METADATA -->
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:12mm;margin-bottom:10mm">
    <div>
      <div style="font-size:7px;text-transform:uppercase;letter-spacing:0.2em;color:#B0ADA8;font-weight:700;margin-bottom:3mm">Prepared For</div>
      <div style="font-size:13px;font-weight:700;color:#111110;margin-bottom:1mm">{quote.get("customer_name","")}</div>
      <div style="font-size:10px;color:#B0ADA8;line-height:1.6;margin-bottom:1mm">{quote.get("customer_address","")}</div>
      <div style="font-family:monospace;font-size:10px;color:#C9A84C;font-weight:500">{quote.get("customer_phone","")}</div>
    </div>
    <div style="text-align:right">
      <div style="font-size:7px;text-transform:uppercase;letter-spacing:0.2em;color:#B0ADA8;font-weight:700;margin-bottom:3mm">Quote Details</div>
      <div style="font-family:monospace;font-size:10px;color:#1b1c1a;line-height:1.8">
        <span style="color:#B0ADA8">Date:</span> {_format_date(quote.get("created_at",""))}<br/>
        <span style="color:#B0ADA8">Valid until:</span> {_format_date(quote.get("valid_until",""))}
      </div>
      <div style="margin-top:3mm;display:inline-block;padding:2px 10px;border:0.5px solid #111110;font-size:7px;font-weight:700;letter-spacing:0.2em;text-transform:uppercase">
        {quote.get("status","draft").upper()}
      </div>
    </div>
  </div>

  <!-- PRODUCTS -->
  <div style="margin-bottom:8mm">
    <div style="font-size:7px;text-transform:uppercase;letter-spacing:0.2em;color:#B0ADA8;font-weight:700;margin-bottom:3mm">Products</div>
    <table style="width:100%;border-collapse:collapse">
      <thead>
        <tr style="background:#F8F6F3">
          <th style="padding:8px 16px;font-size:7px;text-transform:uppercase;letter-spacing:0.15em;font-weight:700;color:#B0ADA8;border-bottom:0.5px solid #E8E5E0;text-align:left;width:40%">Product</th>
          <th style="padding:8px 16px;font-size:7px;text-transform:uppercase;letter-spacing:0.15em;font-weight:700;color:#B0ADA8;border-bottom:0.5px solid #E8E5E0;text-align:left;width:15%">SKU</th>
          <th style="padding:8px 16px;font-size:7px;text-transform:uppercase;letter-spacing:0.15em;font-weight:700;color:#B0ADA8;border-bottom:0.5px solid #E8E5E0;text-align:center;width:10%">Qty</th>
          <th style="padding:8px 16px;font-size:7px;text-transform:uppercase;letter-spacing:0.15em;font-weight:700;color:#B0ADA8;border-bottom:0.5px solid #E8E5E0;text-align:right;width:17%">Unit Price</th>
          <th style="padding:8px 16px;font-size:7px;text-transform:uppercase;letter-spacing:0.15em;font-weight:700;color:#B0ADA8;border-bottom:0.5px solid #E8E5E0;text-align:right;width:18%">Total</th>
        </tr>
      </thead>
      <tbody>
        {_build_items_rows(items)}
      </tbody>
    </table>
  </div>

  <!-- TOTALS -->
  <div style="display:flex;flex-direction:column;align-items:flex-end;margin-bottom:10mm">
    <div style="width:65mm">
      <div style="display:flex;justify-content:space-between;font-family:monospace;font-size:10px;color:#1b1c1a;padding:4px 0">
        <span style="color:#B0ADA8;text-transform:uppercase;letter-spacing:0.1em;font-size:9px">Subtotal</span>
        <span>{_format_currency(quote.get("subtotal",0))}</span>
      </div>
      {_discount_row(quote.get("discount_pct",0), quote.get("discount_value",0))}
      <div style="width:100%;height:1px;background:#111110;margin:4px 0"></div>
      <div style="display:flex;justify-content:space-between;padding:4px 0">
        <span style="font-size:9px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:#111110;padding-top:2px">Total</span>
        <span style="font-family:monospace;font-size:15px;font-weight:700;color:#111110">{_format_currency(quote.get("total",0))}</span>
      </div>
    </div>
  </div>

  {_notes_section(quote.get("notes",""))}

  <!-- TERMS -->
  <div style="font-size:8px;color:#B0ADA8;font-style:italic;line-height:1.6;margin-bottom:16mm">
    This proposal is valid for 30 days from the issue date. Prices are subject to change after expiry.
    Payment terms: 30 days net. Delivery: as per standard lead time agreement.
  </div>

  <!-- FOOTER -->
  <div style="position:absolute;bottom:15mm;left:25mm;right:25mm">
    <div style="width:100%;height:0.5px;background:#E8E5E0;margin-bottom:3mm"></div>
    <div style="display:flex;justify-content:space-between;align-items:center;font-size:7px;text-transform:uppercase;letter-spacing:0.2em;color:#B0ADA8">
      <div style="display:flex;gap:8px;align-items:center">
        <span>Water Ever</span>
        <span style="opacity:0.4">·</span>
        <span>waterever.com.br</span>
        <span style="opacity:0.4">·</span>
        <span style="font-family:'Cormorant Garamond',serif;font-style:italic;font-size:9px;text-transform:none;letter-spacing:normal">Hydration with intention</span>
      </div>
      <div style="font-family:monospace;font-size:8px;letter-spacing:0">Page 1 of 1</div>
    </div>
  </div>

</div>
</body>
</html>"""
