"""
Run this once to seed sample data into all 4 new collections.
Usage:  python seed_collections.py
"""

from pymongo import MongoClient
from datetime import datetime, timedelta
import random

client = MongoClient("mongodb://localhost:27017/", serverSelectionTimeoutMS=5000)
db = client["crisis_db"]

now = datetime.utcnow()

# ── Sample base data ──────────────────────────────────────────────────────────
SAMPLE_EVENTS = [
    {
        "user_email": "user1@example.com",
        "user_name":  "Rahul Sharma",
        "mag": 6.5, "depth": 35.0, "latitude": 28.6139, "longitude": 77.2090,
        "rms": 0.82, "gap": 95,
        "severity": "High",   "prediction": 2,
        "proba": [0.04, 0.12, 0.84],
        "offset_days": 0
    },
    {
        "user_email": "user2@example.com",
        "user_name":  "Priya Menon",
        "mag": 4.8, "depth": 20.0, "latitude": 19.0760, "longitude": 72.8777,
        "rms": 0.65, "gap": 120,
        "severity": "Medium", "prediction": 1,
        "proba": [0.10, 0.75, 0.15],
        "offset_days": 1
    },
    {
        "user_email": "user1@example.com",
        "user_name":  "Rahul Sharma",
        "mag": 3.2, "depth": 10.0, "latitude": 13.0827, "longitude": 80.2707,
        "rms": 0.40, "gap": 180,
        "severity": "Low",    "prediction": 0,
        "proba": [0.88, 0.09, 0.03],
        "offset_days": 2
    },
    {
        "user_email": "user3@example.com",
        "user_name":  "Amit Verma",
        "mag": 5.9, "depth": 50.0, "latitude": 26.8467, "longitude": 80.9462,
        "rms": 0.75, "gap": 110,
        "severity": "Medium", "prediction": 1,
        "proba": [0.08, 0.68, 0.24],
        "offset_days": 3
    },
    {
        "user_email": "user3@example.com",
        "user_name":  "Amit Verma",
        "mag": 7.1, "depth": 60.0, "latitude": 34.0837, "longitude": 74.7973,
        "rms": 0.91, "gap": 75,
        "severity": "High",   "prediction": 2,
        "proba": [0.02, 0.08, 0.90],
        "offset_days": 4
    },
]

RESOURCES_MAP = {
    "Low": {
        "government":  [],
        "ngos":        ["Community Awareness"],
        "individuals": ["Stay Alert", "Evacuation Advisory"]
    },
    "Medium": {
        "government":  ["Local Emergency Services"],
        "ngos":        ["Food Supply", "Medical Aid"],
        "individuals": ["Evacuation Alert", "Emergency Kit Ready"]
    },
    "High": {
        "government":  ["Rescue Teams", "Medical Units", "Military Support"],
        "ngos":        ["Food Supply", "Shelter", "Trauma Counseling"],
        "individuals": ["Immediate Evacuation", "Emergency Broadcast"]
    },
}

MODEL_PERF = {"accuracy": 91.25, "precision": 89.80, "recall": 90.50, "f1_score": 90.14}

ALERT_MSG = {
    "Medium": "Moderate earthquake detected. Local emergency services notified.",
    "High":   "CRITICAL: Severe earthquake detected. Immediate evacuation required.",
}

# ── Clear existing seed data (optional — comment out to keep old data) ─────────
db["incidents"].delete_many({"user_email": {"$in": ["user1@example.com","user2@example.com","user3@example.com"]}})
db["alerts"].delete_many({"user_email": {"$in": ["user1@example.com","user2@example.com","user3@example.com"]}})
db["resource_allocations"].delete_many({"user_email": {"$in": ["user1@example.com","user2@example.com","user3@example.com"]}})
db["reports"].delete_many({"user_email": {"$in": ["user1@example.com","user2@example.com","user3@example.com"]}})

# ── Insert sample documents ───────────────────────────────────────────────────
for e in SAMPLE_EVENTS:
    ts       = now - timedelta(days=e["offset_days"])
    sev      = e["severity"]
    res      = RESOURCES_MAP[sev]
    fake_pid = f"seed_{e['user_email']}_{e['offset_days']}"

    # 1. Incident
    db["incidents"].insert_one({
        "prediction_id": fake_pid,
        "user_email":    e["user_email"],
        "user_name":     e["user_name"],
        "type":          "Earthquake",
        "severity":      sev,
        "magnitude":     e["mag"],
        "depth_km":      e["depth"],
        "latitude":      e["latitude"],
        "longitude":     e["longitude"],
        "rms":           e["rms"],
        "gap":           e["gap"],
        "status":        "Active" if sev == "High" else "Monitoring",
        "created_at":    ts,
    })

    # 2. Alert (Medium + High only)
    if sev in ("Medium", "High"):
        db["alerts"].insert_one({
            "prediction_id": fake_pid,
            "user_email":    e["user_email"],
            "user_name":     e["user_name"],
            "severity":      sev,
            "alert_type":    "Critical" if sev == "High" else "Warning",
            "message":       ALERT_MSG[sev],
            "latitude":      e["latitude"],
            "longitude":     e["longitude"],
            "magnitude":     e["mag"],
            "acknowledged":  False,
            "created_at":    ts,
        })

    # 3. Resource Allocation
    db["resource_allocations"].insert_one({
        "prediction_id":   fake_pid,
        "user_email":      e["user_email"],
        "user_name":       e["user_name"],
        "severity":        sev,
        "latitude":        e["latitude"],
        "longitude":       e["longitude"],
        "government":      res["government"],
        "ngos":            res["ngos"],
        "individuals":     res["individuals"],
        "total_resources": len(res["government"]) + len(res["ngos"]) + len(res["individuals"]),
        "deployed_at":     ts,
        "created_at":      ts,
    })

    # 4. Report
    db["reports"].insert_one({
        "prediction_id":   fake_pid,
        "user_email":      e["user_email"],
        "user_name":       e["user_name"],
        "report_type":     "Earthquake Severity Report",
        "severity":        sev,
        "magnitude":       e["mag"],
        "depth_km":        e["depth"],
        "latitude":        e["latitude"],
        "longitude":       e["longitude"],
        "rms":             e["rms"],
        "gap":             e["gap"],
        "confidence": {
            "Low":    round(e["proba"][0], 3),
            "Medium": round(e["proba"][1], 3),
            "High":   round(e["proba"][2], 3),
        },
        "resources_deployed": {
            "government":  res["government"],
            "ngos":        res["ngos"],
            "individuals": res["individuals"],
        },
        "performance": MODEL_PERF,
        "generated_at": ts,
        "created_at":   ts,
    })

# ── Summary ───────────────────────────────────────────────────────────────────
print("\n✅ Seed complete! Collections in crisis_db:\n")
for col in ["users", "predictions", "incidents", "alerts", "resource_allocations", "reports"]:
    count = db[col].count_documents({})
    print(f"  {col:<25} → {count} documents")

print("\nRefresh MongoDB Compass to see all collections.\n")
