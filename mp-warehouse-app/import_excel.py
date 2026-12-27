import json
import re
from pathlib import Path

import openpyxl

workbook_path = Path(r"D:\MP Warehouse Pro - SPA LED GOLD SK\MP .xlsx")
output_dir = Path(r"D:\MP Warehouse Pro - SPA LED GOLD SK\mp-warehouse-app\src\app")
workbook = openpyxl.load_workbook(workbook_path, data_only=True)


def clean_code(value):
    code = re.sub(r"\s+", "", str(value or "")).upper()
    return code if re.match(r"^[A-Z]{2}\d{3}$", code) else None


database = workbook["DATA BASE"]
items = []
for row in range(1, database.max_row + 1):
    code = clean_code(database.cell(row, 1).value)
    if not code:
        continue
    items.append({
        "code": code,
        "name": str(database.cell(row, 2).value or "").strip(),
        "initial": float(database.cell(row, 3).value or 0),
        "final": float(database.cell(row, 4).value or 0),
        "unit": str(database.cell(row, 5).value or "UN").strip().upper(),
        "placement": str(database.cell(row, 6).value or "").strip(),
        "coulisage": str(database.cell(row, 7).value or "").strip(),
        "note": str(database.cell(row, 8).value or "").strip(),
        "productionDate": str(database.cell(row, 9).value or "").strip(),
    })

raw = workbook["RAW MATERIAL MOOVMENT"]
movements = []
for row in range(1, raw.max_row + 1):
    code = clean_code(raw.cell(row, 2).value)
    if not code:
        continue
    date = raw.cell(row, 1).value
    date_text = date.date().isoformat() if hasattr(date, "date") else str(date or "").strip()[:10]
    status = str(raw.cell(row, 4).value or "").strip().upper()
    quantity = raw.cell(row, 5).value
    if status not in {"ENTRE", "SORTIE", "RETOUR"} or quantity is None:
        continue
    movements.append({
        "id": f"RM-{row}",
        "doc": f"DOC-{1000 + row - 6}",
        "date": date_text,
        "code": code,
        "name": str(raw.cell(row, 3).value or "").strip(),
        "status": status,
        "qty": float(quantity),
        "unit": str(raw.cell(row, 6).value or "").strip(),
        "dest": str(raw.cell(row, 7).value or "").strip(),
        "supplier": str(raw.cell(row, 8).value or "").strip(),
        "note": str(raw.cell(row, 9).value or "").strip(),
    })

waste_sheet = workbook["WASTE MOOVMENT"]
waste = []
for row in range(1, waste_sheet.max_row + 1):
    code = clean_code(waste_sheet.cell(row, 2).value)
    if not code:
        continue
    date = waste_sheet.cell(row, 1).value
    date_text = date.date().isoformat() if hasattr(date, "date") else str(date or "").strip()[:10]
    status = str(waste_sheet.cell(row, 4).value or "").strip().upper()
    quantity = waste_sheet.cell(row, 5).value
    if status not in {"ENTRE", "SORTIE"} or quantity is None:
        continue
    waste.append({
        "id": f"WS-{row}",
        "date": date_text,
        "code": code,
        "name": str(waste_sheet.cell(row, 3).value or "").strip(),
        "status": status,
        "qty": float(quantity),
        "unit": str(waste_sheet.cell(row, 6).value or "").strip(),
        "dest": str(waste_sheet.cell(row, 7).value or "").strip(),
    })

output_dir.mkdir(parents=True, exist_ok=True)
(output_dir / "items.json").write_text(json.dumps(items, ensure_ascii=False, indent=2), encoding="utf-8")
(output_dir / "movements.json").write_text(json.dumps(movements, ensure_ascii=False, indent=2), encoding="utf-8")
(output_dir / "waste.json").write_text(json.dumps(waste, ensure_ascii=False, indent=2), encoding="utf-8")
print(json.dumps({"items": len(items), "movements": len(movements), "waste": len(waste)}))
