"""AI-assisted visual estimate and preliminary quotation generator.

Important safeguards:
- Uses Pillow for safe image inspection (dimensions, brightness, color dominance) without
  requiring heavy native OpenCV builds where unavailable.
- ALWAYS labels output as a preliminary estimate requiring human approval.
- Explicitly states assumptions, missing information questions, and uncertainty.
"""
from datetime import date, timedelta
from pathlib import Path
from typing import Optional

from PIL import Image

CATEGORY_COST_TEMPLATES = {
    "plumbing": {
        "labor": 450.0,
        "materials": 380.0,
        "fee": 50.0,
        "items": [
            ("labor", "Inspection & pipe/fitting repair labor", 1, 450.0),
            ("material", "Estimated sealants, washers, or PVC connector", 1, 380.0),
            ("fee", "Cooperative service visit charge", 1, 50.0),
        ],
        "questions": [
            "Is the leak active/continuous or only when a tap/valve is open?",
            "What type of pipe is visible (PVC, CPVC, GI, or concealed wall pipe)?",
            "Is there a main shut-off valve accessible nearby?",
        ],
    },
    "electrical": {
        "labor": 400.0,
        "materials": 320.0,
        "fee": 50.0,
        "items": [
            ("labor", "Electrical diagnosis & wiring/switch repair", 1, 400.0),
            ("material", "Estimated switch/socket, tape, or wire allowance", 1, 320.0),
            ("fee", "Cooperative safety visit charge", 1, 50.0),
        ],
        "questions": [
            "Are other appliances or rooms losing power when this issue occurs?",
            "Is there any burning smell, sparking, or tripped MCB?",
            "Approximate age of the wiring or distribution board?",
        ],
    },
    "carpentry": {
        "labor": 550.0,
        "materials": 450.0,
        "fee": 60.0,
        "items": [
            ("labor", "Carpentry repair, alignment, or fitting labor", 1, 550.0),
            ("material", "Estimated hinges, fasteners, or timber patch", 1, 450.0),
            ("fee", "Cooperative tool & visit charge", 1, 60.0),
        ],
        "questions": [
            "Is the item solid wood, plywood, or MDF?",
            "Do you need full replacement or functional repair only?",
        ],
    },
    "painting": {
        "labor": 900.0,
        "materials": 1200.0,
        "fee": 100.0,
        "items": [
            ("labor", "Surface prep, putty touch-up & coating labor", 1, 900.0),
            ("material", "Estimated primer & emulsion paint allowance", 1, 1200.0),
            ("fee", "Setup & protective sheeting", 1, 100.0),
        ],
        "questions": [
            "What is the approximate wall area in square feet?",
            "Is there dampness, peeling paint, or seepage that needs waterproofing first?",
        ],
    },
}

DEFAULT_TEMPLATE = {
    "labor": 450.0,
    "materials": 300.0,
    "fee": 50.0,
    "items": [
        ("labor", "On-site inspection & standard service labor", 1, 450.0),
        ("material", "Estimated minor consumables/spare parts", 1, 300.0),
        ("fee", "Cooperative visit & coordination fee", 1, 50.0),
    ],
    "questions": [
        "Can you describe the approximate size/scope of the issue?",
        "When did the problem first start?",
        "Are spare parts already available on site?",
    ],
}


def inspect_image_metadata(image_path: Optional[str]) -> dict:
    """Safely inspect uploaded image properties for quality & lighting feedback."""
    if not image_path or not Path(image_path).exists():
        return {"analyzed": False, "note": "No image provided; estimate derived from description only."}
    try:
        with Image.open(image_path) as img:
            rgb = img.convert("RGB")
            width, height = rgb.size
            sample = rgb.resize((64, 64))
            pixels = list(sample.get_flattened_data())
            avg_brightness = sum((r + g + b) / 3 for r, g, b in pixels) / max(1, len(pixels))
            avg_r = sum(p[0] for p in pixels) / max(1, len(pixels))
            avg_g = sum(p[1] for p in pixels) / max(1, len(pixels))
            avg_b = sum(p[2] for p in pixels) / max(1, len(pixels))
            quality_flags = []
            if avg_brightness < 65:
                quality_flags.append("Low lighting detected in image; hidden surface defects may not be visible.")
            if width < 400 or height < 400:
                quality_flags.append("Low image resolution; fine cracks, wiring labels, or part numbers may be unclear.")
            return {
                "analyzed": True,
                "resolution": f"{width}x{height}",
                "avg_brightness": round(avg_brightness, 1),
                "color_balance": {"r": round(avg_r, 1), "g": round(avg_g, 1), "b": round(avg_b, 1)},
                "quality_flags": quality_flags,
            }
    except Exception:
        return {"analyzed": False, "note": "Image could not be inspected automatically; manual review advised."}


def generate_preliminary_quotation(
    category_slug: str,
    category_name: str,
    description: str,
    image_path: Optional[str] = None,
    urgency: str = "normal",
) -> dict:
    slug = (category_slug or "").lower()
    template = CATEGORY_COST_TEMPLATES.get(slug)
    if not template:
        for key, tpl in CATEGORY_COST_TEMPLATES.items():
            if key in slug or key in (category_name or "").lower():
                template = tpl
                break
    template = template or DEFAULT_TEMPLATE

    image_info = inspect_image_metadata(image_path)
    desc_lower = (description or "").lower()

    multiplier = 1.0
    assumptions = [
        "Assumes standard rural/semi-urban residential access and normal working conditions.",
        "Material costs are indicative cooperative averages; exact brands/parts will be confirmed on site.",
    ]
    if urgency == "urgent":
        multiplier = 1.2
        assumptions.append("Includes a 20% priority dispatch estimate for urgent scheduling.")
    if any(k in desc_lower for k in ["major", "replace", "complete", "multiple", "burst", "rewire"]):
        multiplier *= 1.35
        assumptions.append("Scope keywords suggest possible multi-part repair or replacement.")
    if image_info.get("quality_flags"):
        assumptions.extend(image_info["quality_flags"])

    items = []
    labor_total = 0.0
    mat_total = 0.0
    fee_total = 0.0
    for item_type, label, qty, unit_price in template["items"]:
        adj_price = round(unit_price * (multiplier if item_type == "labor" else 1.0), 2)
        line_total = round(qty * adj_price, 2)
        items.append(
            {
                "item_type": item_type,
                "label": label,
                "quantity": qty,
                "unit_price": adj_price,
                "line_total": line_total,
            }
        )
        if item_type == "labor":
            labor_total += line_total
        elif item_type == "material":
            mat_total += line_total
        else:
            fee_total += line_total

    total = round(labor_total + mat_total + fee_total, 2)
    uncertainty = (
        "PRELIMINARY AI-ASSISTED ESTIMATE ONLY. Photographs and short descriptions cannot "
        "determine exact repair costs, concealed plumbing/wiring issues, or hidden structural damage. "
        "A qualified worker or cooperative administrator must review and approve this quotation "
        "before it becomes an official offer."
    )

    return {
        "estimated_labor": round(labor_total, 2),
        "estimated_materials": round(mat_total, 2),
        "additional_charges": round(fee_total, 2),
        "total_estimated": total,
        "items": items,
        "assumptions": assumptions,
        "missing_info_questions": template["questions"],
        "uncertainty_note": uncertainty,
        "image_analysis": image_info,
        "valid_until": date.today() + timedelta(days=7),
        "is_ai_preliminary": True,
        "status": "draft_pending_review",
    }
