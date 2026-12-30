from flask import Flask, request, jsonify
from flask_cors import CORS
import joblib
import numpy as np
import pandas as pd
import json
from datetime import datetime
from flask_bcrypt import Bcrypt
import uuid
from functools import wraps
from bson import ObjectId

from config.db import (
    users_collection, predictions_collection,
    incidents_collection, alerts_collection,
    resource_allocations_collection, reports_collection
)

app = Flask(__name__)
CORS(app)
bcrypt = Bcrypt(app)

model = joblib.load("earthquake_model.pkl")

with open("model_metrics.json") as f:
    MODEL_METRICS = json.load(f)

RESOURCES = {
    0: {
        "severity": "Low", "color": "green",
        "government": [],
        "ngos": ["Community Awareness"],
        "individuals": ["Stay Alert", "Evacuation Advisory"]
    },
    1: {
        "severity": "Medium", "color": "yellow",
        "government": ["Local Emergency Services"],
        "ngos": ["Food Supply", "Medical Aid"],
        "individuals": ["Evacuation Alert", "Emergency Kit Ready"]
    },
    2: {
        "severity": "High", "color": "red",
        "government": ["Rescue Teams", "Medical Units", "Military Support"],
        "ngos": ["Food Supply", "Shelter", "Trauma Counseling"],
        "individuals": ["Immediate Evacuation", "Emergency Broadcast"]
    }
}


@app.route('/')
def home():
    return "Crisis Connect API is running "


# ── Auth ──────────────────────────────────────────────────────────────────────

@app.route('/register', methods=['POST'])
def register():
    data = request.json
    email = data.get("email", "").strip().lower()
    name  = data.get("name", "").strip()
    password = data.get("password", "")
    if not all([email, name, password]):
        return jsonify({"error": "Name, email and password are required"}), 400
    if users_collection.find_one({"email": email}):
        return jsonify({"error": "User already exists"}), 400
    pw_hash = bcrypt.generate_password_hash(password).decode("utf-8")
    
    role = "admin" if users_collection.count_documents({}) == 0 else "user"
    now = datetime.utcnow()
    users_collection.insert_one({
        "name": name,
        "email": email,
        "password_hash": pw_hash,
        "role": role,
        "created_at": now,
        "last_login": now,
    })
    return jsonify({"message": "Registered successfully. Please login."}), 201


@app.route('/login', methods=['POST'])
def login():
    data = request.json
    email = data.get("email", "").strip().lower()
    user = users_collection.find_one({"email": email})
    if not user or not bcrypt.check_password_hash(user['password_hash'], data.get("password", "")):
        return jsonify({"error": "Invalid email or password"}), 401
    token = str(uuid.uuid4())
    now = datetime.utcnow()
    role = user.get("role", "user")
    users_collection.update_one(
        {"email": email},
        {"$set": {"session_token": token, "last_login": now}}
    )
    return jsonify({"message": "Login successful", "token": token, "role": role, "name": user.get("name", "")})


def login_required(f):
    @wraps(f)
    def wrapper(*args, **kwargs):
        token = request.headers.get("Authorization")
        if not token:
            return jsonify({"error": "Missing token"}), 401
        user = users_collection.find_one({"session_token": token})
        if not user:
            return jsonify({"error": "Invalid token"}), 401
        request.user_email = user["email"]
        request.user_role  = user.get("role", "user")
        request.user_name  = user.get("name", "")
        return f(*args, **kwargs)
    return wrapper


def admin_required(f):
    @wraps(f)
    def wrapper(*args, **kwargs):
        token = request.headers.get("Authorization")
        if not token:
            return jsonify({"error": "Missing token"}), 401
        user = users_collection.find_one({"session_token": token})
        if not user:
            return jsonify({"error": "Invalid token"}), 401
        if user.get("role") != "admin":
            return jsonify({"error": "Admin access required"}), 403
        request.user_email = user["email"]
        request.user_role  = "admin"
        request.user_name  = user.get("name", "")
        return f(*args, **kwargs)
    return wrapper


# ── Predict ───────────────────────────────────────────────────────────────────

@app.route('/predict', methods=['POST'])
@login_required
def predict():
    try:
        data = request.json
        for field in ['mag', 'depth', 'latitude', 'longitude', 'rms', 'gap']:
            if field not in data:
                return jsonify({"error": f"Missing field: {field}"}), 400

        mag = float(data['mag'])
        features = pd.DataFrame([{
            "mag_noisy":  mag + np.random.normal(0, 0.3),
            "depth":      float(data['depth']),
            "latitude":   float(data['latitude']),
            "longitude":  float(data['longitude']),
            "rms":        float(data['rms']),
            "gap":        float(data['gap']),
        }])

        prediction = int(model.predict(features)[0])
        proba      = model.predict_proba(features)[0].tolist()
        resources  = RESOURCES[prediction]

        now = datetime.utcnow()
        severity_label = resources["severity"]

        # ── 1. Prediction (existing) ──────────────────────────────────────────
        record = {
            "user_email":    request.user_email,
            "user_name":     request.user_name,
            "input":         data,
            "prediction":    prediction,
            "severity":      severity_label,
            "resources":     resources,
            "probabilities": proba,
            "created_at":    now,
        }
        pred_result = predictions_collection.insert_one(record)
        pred_id = str(pred_result.inserted_id)

        # ── 2. Incident ───────────────────────────────────────────────────────
        incidents_collection.insert_one({
            "prediction_id": pred_id,
            "user_email":    request.user_email,
            "user_name":     request.user_name,
            "type":          "Earthquake",
            "severity":      severity_label,
            "magnitude":     float(data["mag"]),
            "depth_km":      float(data["depth"]),
            "latitude":      float(data["latitude"]),
            "longitude":     float(data["longitude"]),
            "rms":           float(data["rms"]),
            "gap":           float(data["gap"]),
            "status":        "Active" if severity_label == "High" else "Monitoring",
            "created_at":    now,
        })

        # ── 3. Alert (only Medium and High) ───────────────────────────────────
        if severity_label in ("Medium", "High"):
            alert_messages = {
                "Medium": "Moderate earthquake detected. Local emergency services notified. Monitor situation.",
                "High":   "CRITICAL: Severe earthquake detected. Immediate evacuation required. All emergency services deployed.",
            }
            alerts_collection.insert_one({
                "prediction_id": pred_id,
                "user_email":    request.user_email,
                "user_name":     request.user_name,
                "severity":      severity_label,
                "alert_type":    "Critical" if severity_label == "High" else "Warning",
                "message":       alert_messages[severity_label],
                "latitude":      float(data["latitude"]),
                "longitude":     float(data["longitude"]),
                "magnitude":     float(data["mag"]),
                "acknowledged":  False,
                "created_at":    now,
            })

        # ── 4. Resource Allocation ────────────────────────────────────────────
        resource_allocations_collection.insert_one({
            "prediction_id":  pred_id,
            "user_email":     request.user_email,
            "user_name":      request.user_name,
            "severity":       severity_label,
            "latitude":       float(data["latitude"]),
            "longitude":      float(data["longitude"]),
            "government":     resources["government"],
            "ngos":           resources["ngos"],
            "individuals":    resources["individuals"],
            "total_resources": len(resources["government"]) + len(resources["ngos"]) + len(resources["individuals"]),
            "deployed_at":    now,
            "created_at":     now,
        })

        # ── 5. Report ─────────────────────────────────────────────────────────
        reports_collection.insert_one({
            "prediction_id":   pred_id,
            "user_email":      request.user_email,
            "user_name":       request.user_name,
            "report_type":     "Earthquake Severity Report",
            "severity":        severity_label,
            "magnitude":       float(data["mag"]),
            "depth_km":        float(data["depth"]),
            "latitude":        float(data["latitude"]),
            "longitude":       float(data["longitude"]),
            "rms":             float(data["rms"]),
            "gap":             float(data["gap"]),
            "confidence": {
                "Low":    round(proba[0], 3),
                "Medium": round(proba[1], 3),
                "High":   round(proba[2], 3),
            },
            "resources_deployed": {
                "government":  resources["government"],
                "ngos":        resources["ngos"],
                "individuals": resources["individuals"],
            },
            "performance": {
                "model":     "Random Forest",
                "accuracy":  round(MODEL_METRICS.get("test", {}).get("accuracy",  0) * 100, 2),
                "precision": round(MODEL_METRICS.get("test", {}).get("precision", 0) * 100, 2),
                "recall":    round(MODEL_METRICS.get("test", {}).get("recall",    0) * 100, 2),
                "f1_score":  round(MODEL_METRICS.get("test", {}).get("f1",        0) * 100, 2),
            },
            "generated_at": now,
            "created_at":   now,
        })

        return jsonify({
            "severity":      resources["severity"],
            "severity_code": prediction,
            "color":         resources["color"],
            "resources": {
                "government":  resources["government"],
                "ngos":        resources["ngos"],
                "individuals": resources["individuals"],
            },
            "probabilities": {
                "Low":    round(proba[0], 3),
                "Medium": round(proba[1], 3),
                "High":   round(proba[2], 3),
            },
            "input": data,
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 400


# ── Metrics / Resources ───────────────────────────────────────────────────────

@app.route('/metrics', methods=['GET'])
def metrics():
    return jsonify(MODEL_METRICS)


@app.route('/resources', methods=['GET'])
def resources_route():
    code = {"Low": 0, "Medium": 1, "High": 2}.get(request.args.get("severity", "Low"), 0)
    return jsonify(RESOURCES[code])


# ── User history ──────────────────────────────────────────────────────────────

@app.route('/history', methods=['GET'])
@login_required
def history():
    try:
        preds = list(predictions_collection.find({"user_email": request.user_email}).sort("created_at", -1))
        for p in preds:
            p["_id"]        = str(p["_id"])
            p["created_at"] = p["created_at"].isoformat()
        return jsonify(preds)
    except Exception as e:
        return jsonify({"error": str(e)}), 400


# ── Admin endpoints ───────────────────────────────────────────────────────────

@app.route('/admin/stats', methods=['GET'])
@admin_required
def admin_stats():
    """Summary counts for the admin dashboard header."""
    try:
        total_users       = users_collection.count_documents({"role": "user"})
        total_predictions = predictions_collection.count_documents({})
        high_risk         = predictions_collection.count_documents({"severity": "High"})
        medium_risk       = predictions_collection.count_documents({"severity": "Medium"})
        low_risk          = predictions_collection.count_documents({"severity": "Low"})
        return jsonify({
            "total_users":       total_users,
            "total_predictions": total_predictions,
            "high_risk":         high_risk,
            "medium_risk":       medium_risk,
            "low_risk":          low_risk,
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 400


@app.route('/admin/users', methods=['GET'])
@admin_required
def admin_users():
    """All registered users with their prediction count and last login."""
    try:
        users = list(users_collection.find(
            {"role": "user"},
            {"password_hash": 0, "session_token": 0}
        ).sort("created_at", -1))
        for u in users:
            u["_id"]        = str(u["_id"])
            u["created_at"] = u["created_at"].isoformat() if u.get("created_at") else None
            u["last_login"] = u["last_login"].isoformat()  if u.get("last_login")  else None
            u["prediction_count"] = predictions_collection.count_documents({"user_email": u["email"]})
        return jsonify(users)
    except Exception as e:
        return jsonify({"error": str(e)}), 400


@app.route('/admin/predictions', methods=['GET'])
@admin_required
def admin_predictions():
    """All predictions across all users, newest first."""
    try:
        preds = list(predictions_collection.find({}).sort("created_at", -1).limit(200))
        for p in preds:
            p["_id"]        = str(p["_id"])
            p["created_at"] = p["created_at"].isoformat()
            # strip heavy nested fields for table display
            p.pop("resources", None)
        return jsonify(preds)
    except Exception as e:
        return jsonify({"error": str(e)}), 400


@app.route('/admin/user/<user_id>', methods=['DELETE'])
@admin_required
def admin_delete_user(user_id):
    try:
        user = users_collection.find_one({"_id": ObjectId(user_id)})
        if not user:
            return jsonify({"error": "User not found"}), 404
        if user.get("email") == request.user_email:
            return jsonify({"error": "Cannot delete your own account"}), 400
        predictions_collection.delete_many({"user_email": user["email"]})
        users_collection.delete_one({"_id": ObjectId(user_id)})
        return jsonify({"message": "User deleted"})
    except Exception as e:
        return jsonify({"error": str(e)}), 400


@app.route('/admin/user/<user_id>', methods=['PUT'])
@admin_required
def admin_update_user(user_id):
    """Update a user's name, email or role."""
    try:
        data = request.json
        user = users_collection.find_one({"_id": ObjectId(user_id)})
        if not user:
            return jsonify({"error": "User not found"}), 404

        updates = {}
        if data.get("name",  "").strip():
            updates["name"]  = data["name"].strip()
        if data.get("email", "").strip():
            new_email = data["email"].strip().lower()
            # make sure new email is not taken by another user
            existing = users_collection.find_one({"email": new_email})
            if existing and str(existing["_id"]) != user_id:
                return jsonify({"error": "Email already in use"}), 400
            old_email = user["email"]
            updates["email"] = new_email
            # keep predictions linked to the new email
            if old_email != new_email:
                predictions_collection.update_many(
                    {"user_email": old_email},
                    {"$set": {"user_email": new_email}}
                )
        if data.get("role") in ("user", "admin"):
            updates["role"] = data["role"]

        if not updates:
            return jsonify({"error": "Nothing to update"}), 400

        users_collection.update_one({"_id": ObjectId(user_id)}, {"$set": updates})
        return jsonify({"message": "User updated successfully"})
    except Exception as e:
        return jsonify({"error": str(e)}), 400


if __name__ == '__main__':
    app.run(debug=True)
