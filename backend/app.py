"""
EV Guardian - Real-Time Simulation, Prediction & Dataset API
Loads actual ev_guardian_middle_ground_final.csv dataset and trained ML models.
Exposes REST endpoints for vehicle selection, latest telemetry, historical time-series,
and ML model inference.
"""

import os
import json
import random
import math
import joblib
import numpy as np
import re
import pandas as pd
from datetime import datetime
from flask import Flask, jsonify, request
from flask_cors import CORS

app = Flask(__name__)
CORS(app)

# ── Paths ──────────────────────────────────────────────────────────
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_DIR = os.path.join(BASE_DIR, "..", "ML MODEL 1", "models_final")
RESULTS_DIR = os.path.join(BASE_DIR, "..", "ML MODEL 1", "results_final")
CSV_PATH = os.path.join(BASE_DIR, "..", "ML MODEL 1", "ev_guardian_middle_ground_final.csv")

# ── Load Dataset ───────────────────────────────────────────────────
print(f"Loading EV Guardian dataset from: {CSV_PATH}")
if not os.path.exists(CSV_PATH):
    raise FileNotFoundError(f"Dataset not found at {CSV_PATH}")

df_raw = pd.read_csv(CSV_PATH)
df_raw["Timestamp"] = pd.to_datetime(df_raw["Timestamp"])
df_raw = df_raw.sort_values(by=["Vehicle_ID", "Timestamp"]).reset_index(drop=True)

# Pre-index vehicles for O(1) retrieval
VEHICLE_IDS = sorted(df_raw["Vehicle_ID"].unique().tolist())
print(f"Dataset successfully loaded: {len(df_raw)} records across {len(VEHICLE_IDS)} vehicles.")

# ── Helper for JSON serialization ──────────────────────────────────
def clean_val(val):
    """Convert pandas/numpy types to JSON-serializable Python types."""
    if pd.isna(val):
        return None
    if isinstance(val, (pd.Timestamp, datetime)):
        return val.strftime("%Y-%m-%d %H:%M:%S")
    if isinstance(val, (np.floating, float)):
        return round(float(val), 6)
    if isinstance(val, (np.integer, int)):
        return int(val)
    if isinstance(val, (np.bool_, bool)):
        return bool(val)
    return str(val)

def clean_record(row_dict):
    """Return a dictionary with clean Python native types."""
    return {k: clean_val(v) for k, v in row_dict.items()}

# ── Load ML Models ─────────────────────────────────────────────────
print("Loading ML models...")
models_loaded = False
health_model = None
soh_model = None
range_model = None
failure_preprocessor = None
failure_model = None
failure_classes = ["High", "Low", "Medium"]
anomaly_preprocessor = None
anomaly_model = None
model_results = {}

try:
    # Regression models (sklearn pipelines with preprocessor baked in)
    health_model = joblib.load(os.path.join(MODEL_DIR, "xgboost_vehicle_health_score.pkl"))
    soh_model = joblib.load(os.path.join(MODEL_DIR, "xgboost_battery_soh.pkl"))
    range_model = joblib.load(os.path.join(MODEL_DIR, "xgboost_estimated_range.pkl"))

    # Classification model (dict with preprocessor, model, classes)
    failure_bundle = joblib.load(os.path.join(MODEL_DIR, "failure_xgboost.pkl"))
    failure_preprocessor = failure_bundle["preprocessor"]
    failure_model = failure_bundle["model"]
    failure_classes = failure_bundle["classes"]

    # Anomaly detection (dict with preprocessor, model)
    anomaly_bundle = joblib.load(os.path.join(MODEL_DIR, "isolation_forest.pkl"))
    anomaly_preprocessor = anomaly_bundle["preprocessor"]
    anomaly_model = anomaly_bundle["model"]

    # Load model results summary
    summary_path = os.path.join(RESULTS_DIR, "final_summary.json")
    if os.path.exists(summary_path):
        with open(summary_path, "r") as f:
            model_results = json.load(f)

    models_loaded = True
    print("All ML models loaded successfully!")
except Exception as e:
    print(f"Warning loading ML models: {e}")

# ── Feature columns (matching training) ───────────────────────────
FEATURE_COLUMNS = [
    "Vehicle_Type", "Vehicle_Age_Years", "Odometer_km", "Battery_SOC",
    "Battery_Design_Capacity_Wh", "Battery_Voltage", "Battery_Current",
    "Battery_Temperature", "Battery_Internal_Resistance", "Battery_Cell_Imbalance",
    "Charge_Cycles", "Charging_Status", "Charging_Type", "Charging_Duration_Min",
    "Motor_RPM", "Motor_Torque_Nm", "Motor_Current", "Motor_Temperature",
    "Motor_Efficiency", "Vehicle_Speed", "Acceleration", "Distance_Travelled",
    "Energy_Consumption_Wh_per_km", "Driving_Style", "Driving_Score",
    "Harsh_Acceleration_Count", "Hard_Braking_Count", "Ambient_Temperature",
    "Humidity", "Road_Type", "Traffic_Level", "Road_Slope",
    "Hour", "DayOfWeek", "Month", "Is_Weekend",
    "Hour_sin", "Hour_cos", "Battery_Power_W", "Temp_Diff_Motor_Ambient",
    "Temp_Diff_Battery_Ambient", "Km_per_Year", "Aggressive_Events",
    "Motor_Power_Proxy"
]

def predict_from_reading(reading):
    """Run all ML models on a single reading and return predictions."""
    if not models_loaded:
        return {
            "models_loaded": False,
            "error": "ML models not loaded on backend"
        }

    df = pd.DataFrame([reading])

    # Ensure required feature columns exist
    for col in FEATURE_COLUMNS:
        if col not in df.columns:
            df[col] = 0

    try:
        # 1. Vehicle Health Score (regression pipeline)
        health_score = float(health_model.predict(df[FEATURE_COLUMNS])[0])

        # 2. Battery SOH (regression pipeline)
        battery_soh = float(soh_model.predict(df[FEATURE_COLUMNS])[0])

        # 3. Estimated Range (regression pipeline)
        est_range = float(range_model.predict(df[FEATURE_COLUMNS])[0])

        # 4. Failure Risk (classifier with separate preprocessor)
        X_fail = failure_preprocessor.transform(df[FEATURE_COLUMNS])
        fail_pred_idx = int(failure_model.predict(X_fail)[0])
        fail_proba = failure_model.predict_proba(X_fail)[0]
        failure_risk_label = failure_classes[fail_pred_idx]
        failure_probabilities = {
            failure_classes[i]: round(float(fail_proba[i]) * 100, 2)
            for i in range(len(failure_classes))
        }

        # 5. Anomaly Detection
        X_anom = anomaly_preprocessor.transform(df[FEATURE_COLUMNS])
        anomaly_score = float(anomaly_model.decision_function(X_anom)[0])
        is_anomaly = int(anomaly_model.predict(X_anom)[0]) == -1

        # Determine preventive measure recommendation for predicted risk
        if failure_risk_label == "High":
            preventive = "Immediate inspection and battery/motor diagnostics"
        elif failure_risk_label == "Medium":
            preventive = "Schedule battery and motor inspection"
        else:
            preventive = "Routine maintenance and periodic monitoring"

        # Projected RUL
        rul_days = max(30, int(health_score * 15))

        predictions = {
            "vehicle_health_score": round(health_score, 2),
            "battery_soh": round(battery_soh, 2),
            "estimated_range_km": round(est_range, 2),
            "failure_risk": failure_risk_label,
            "failure_probabilities": failure_probabilities,
            "is_anomaly": is_anomaly,
            "anomaly_score": round(anomaly_score, 4),
            "preventive_measure": preventive,
            "remaining_useful_life_days": rul_days,
            "timestamp": datetime.now().isoformat(),
            "models_used": {
                "health": "XGBoost Regressor (R²=0.862)",
                "soh": "XGBoost Regressor (R²=0.947)",
                "range": "XGBoost Regressor (R²=0.959)",
                "failure": "XGBoost Classifier (Acc=79.0%, AUC=0.927)",
                "anomaly": "Isolation Forest (5.5% Anomaly Baseline)"
            },
            "models_loaded": True
        }
        return predictions
    except Exception as e:
        return {
            "error": str(e),
            "models_loaded": False
        }


# ── Simulation Profiles (preserved for backward compatibility) ────
PROFILES = {
    "healthy": {
        "Vehicle_Type": "Four-Wheeler",
        "Vehicle_Age_Years": (0.5, 3.0),
        "Odometer_km": (5000, 30000),
        "Battery_SOC": (65, 95),
        "Battery_Design_Capacity_Wh": (50000, 65000),
        "Battery_Voltage": (355, 385),
        "Battery_Current": (8, 25),
        "Battery_Temperature": (25, 38),
        "Battery_Internal_Resistance": (0.035, 0.055),
        "Battery_Cell_Imbalance": (0.005, 0.02),
        "Charge_Cycles": (50, 250),
        "Charging_Status": ["Not Charging", "Charging"],
        "Charging_Type": ["AC", "DC Fast"],
        "Charging_Duration_Min": (0, 30),
        "Motor_RPM": (800, 2500),
        "Motor_Torque_Nm": (30, 55),
        "Motor_Current": (8, 22),
        "Motor_Temperature": (22, 35),
        "Motor_Efficiency": (92, 98),
        "Vehicle_Speed": (15, 60),
        "Acceleration": (-2, 2),
        "Distance_Travelled": (20, 60),
        "Energy_Consumption_Wh_per_km": (130, 180),
        "Driving_Style": ["Calm", "Normal"],
        "Driving_Score": (70, 98),
        "Harsh_Acceleration_Count": (0, 3),
        "Hard_Braking_Count": (0, 3),
        "Ambient_Temperature": (22, 35),
        "Humidity": (40, 75),
        "Road_Type": ["City", "Highway", "Mixed"],
        "Traffic_Level": ["Low", "Medium"],
        "Road_Slope": (-3, 3),
    },
    "warning": {
        "Vehicle_Type": "Four-Wheeler",
        "Vehicle_Age_Years": (3.5, 6.0),
        "Odometer_km": (40000, 70000),
        "Battery_SOC": (35, 65),
        "Battery_Design_Capacity_Wh": (48000, 58000),
        "Battery_Voltage": (340, 365),
        "Battery_Current": (18, 35),
        "Battery_Temperature": (38, 52),
        "Battery_Internal_Resistance": (0.06, 0.085),
        "Battery_Cell_Imbalance": (0.025, 0.05),
        "Charge_Cycles": (300, 500),
        "Charging_Status": ["Not Charging", "Charging"],
        "Charging_Type": ["DC Fast", "AC"],
        "Charging_Duration_Min": (0, 60),
        "Motor_RPM": (1500, 3000),
        "Motor_Torque_Nm": (40, 65),
        "Motor_Current": (18, 35),
        "Motor_Temperature": (35, 48),
        "Motor_Efficiency": (87, 94),
        "Vehicle_Speed": (30, 70),
        "Acceleration": (-3, 3),
        "Distance_Travelled": (25, 55),
        "Energy_Consumption_Wh_per_km": (160, 200),
        "Driving_Style": ["Normal", "Aggressive"],
        "Driving_Score": (45, 72),
        "Harsh_Acceleration_Count": (3, 8),
        "Hard_Braking_Count": (3, 7),
        "Ambient_Temperature": (18, 38),
        "Humidity": (50, 90),
        "Road_Type": ["City", "Mixed"],
        "Traffic_Level": ["Medium", "High"],
        "Road_Slope": (-5, 5),
    },
    "critical": {
        "Vehicle_Type": "Four-Wheeler",
        "Vehicle_Age_Years": (6.0, 8.0),
        "Odometer_km": (70000, 95000),
        "Battery_SOC": (15, 40),
        "Battery_Design_Capacity_Wh": (44000, 55000),
        "Battery_Voltage": (330, 360),
        "Battery_Current": (30, 48),
        "Battery_Temperature": (48, 58),
        "Battery_Internal_Resistance": (0.08, 0.1),
        "Battery_Cell_Imbalance": (0.04, 0.07),
        "Charge_Cycles": (500, 700),
        "Charging_Status": ["Not Charging", "Charging"],
        "Charging_Type": ["DC Fast"],
        "Charging_Duration_Min": (0, 90),
        "Motor_RPM": (2000, 3200),
        "Motor_Torque_Nm": (50, 80),
        "Motor_Current": (25, 45),
        "Motor_Temperature": (40, 55),
        "Motor_Efficiency": (82, 90),
        "Vehicle_Speed": (35, 75),
        "Acceleration": (-4, 4),
        "Distance_Travelled": (15, 45),
        "Energy_Consumption_Wh_per_km": (180, 250),
        "Driving_Style": ["Aggressive"],
        "Driving_Score": (30, 55),
        "Harsh_Acceleration_Count": (6, 15),
        "Hard_Braking_Count": (5, 12),
        "Ambient_Temperature": (15, 40),
        "Humidity": (30, 95),
        "Road_Type": ["City", "Mixed", "Highway"],
        "Traffic_Level": ["High"],
        "Road_Slope": (-8, 8),
    }
}

def generate_reading(profile_name="healthy"):
    """Generate a single simulated EV reading."""
    profile = PROFILES.get(profile_name, PROFILES["healthy"])
    now = datetime.now()

    def rand_range(r):
        return round(random.uniform(r[0], r[1]), 4)

    def rand_choice(lst):
        return random.choice(lst)

    reading = {
        "Vehicle_Type": profile["Vehicle_Type"],
        "Vehicle_Age_Years": rand_range(profile["Vehicle_Age_Years"]),
        "Odometer_km": rand_range(profile["Odometer_km"]),
        "Battery_SOC": rand_range(profile["Battery_SOC"]),
        "Battery_Design_Capacity_Wh": rand_range(profile["Battery_Design_Capacity_Wh"]),
        "Battery_Voltage": rand_range(profile["Battery_Voltage"]),
        "Battery_Current": rand_range(profile["Battery_Current"]),
        "Battery_Temperature": rand_range(profile["Battery_Temperature"]),
        "Battery_Internal_Resistance": rand_range(profile["Battery_Internal_Resistance"]),
        "Battery_Cell_Imbalance": rand_range(profile["Battery_Cell_Imbalance"]),
        "Charge_Cycles": int(rand_range(profile["Charge_Cycles"])),
        "Charging_Status": rand_choice(profile["Charging_Status"]),
        "Charging_Type": rand_choice(profile["Charging_Type"]),
        "Charging_Duration_Min": rand_range(profile["Charging_Duration_Min"]),
        "Motor_RPM": rand_range(profile["Motor_RPM"]),
        "Motor_Torque_Nm": rand_range(profile["Motor_Torque_Nm"]),
        "Motor_Current": rand_range(profile["Motor_Current"]),
        "Motor_Temperature": rand_range(profile["Motor_Temperature"]),
        "Motor_Efficiency": rand_range(profile["Motor_Efficiency"]),
        "Vehicle_Speed": rand_range(profile["Vehicle_Speed"]),
        "Acceleration": rand_range(profile["Acceleration"]),
        "Distance_Travelled": rand_range(profile["Distance_Travelled"]),
        "Energy_Consumption_Wh_per_km": rand_range(profile["Energy_Consumption_Wh_per_km"]),
        "Driving_Style": rand_choice(profile["Driving_Style"]),
        "Driving_Score": rand_range(profile["Driving_Score"]),
        "Harsh_Acceleration_Count": int(rand_range(profile["Harsh_Acceleration_Count"])),
        "Hard_Braking_Count": int(rand_range(profile["Hard_Braking_Count"])),
        "Ambient_Temperature": rand_range(profile["Ambient_Temperature"]),
        "Humidity": rand_range(profile["Humidity"]),
        "Road_Type": rand_choice(profile["Road_Type"]),
        "Traffic_Level": rand_choice(profile["Traffic_Level"]),
        "Road_Slope": rand_range(profile["Road_Slope"]),
        "Hour": now.hour,
        "DayOfWeek": now.weekday(),
        "Month": now.month,
        "Is_Weekend": 1 if now.weekday() >= 5 else 0,
        "Hour_sin": round(math.sin(2 * math.pi * now.hour / 24), 10),
        "Hour_cos": round(math.cos(2 * math.pi * now.hour / 24), 10),
    }

    reading["Battery_Power_W"] = round(reading["Battery_Voltage"] * reading["Battery_Current"], 4)
    reading["Temp_Diff_Motor_Ambient"] = round(reading["Motor_Temperature"] - reading["Ambient_Temperature"], 4)
    reading["Temp_Diff_Battery_Ambient"] = round(reading["Battery_Temperature"] - reading["Ambient_Temperature"], 4)
    reading["Km_per_Year"] = round(reading["Odometer_km"] / max(reading["Vehicle_Age_Years"], 0.1), 4)
    reading["Aggressive_Events"] = reading["Harsh_Acceleration_Count"] + reading["Hard_Braking_Count"]
    reading["Motor_Power_Proxy"] = round(reading["Motor_Torque_Nm"] * reading["Motor_Current"], 4)

    return reading


# ── API Routes: Dataset & Vehicle Endpoints ───────────────────────

@app.route("/api/health", methods=["GET"])
def api_health():
    """Health check endpoint showing dataset status and model readiness."""
    return jsonify({
        "status": "ok",
        "dataset_loaded": True,
        "dataset_file": "ev_guardian_middle_ground_final.csv",
        "total_records": len(df_raw),
        "total_vehicles": len(VEHICLE_IDS),
        "models_loaded": models_loaded,
        "timestamp": datetime.now().isoformat()
    })


@app.route("/api/vehicles", methods=["GET"])
def api_vehicles():
    """
    Return all unique Vehicle_IDs with latest snapshot metadata
    for the vehicle selection UI dropdown.
    """
    vehicles_meta = []
    # Group by Vehicle_ID and grab the latest record for summary
    latest_per_vehicle = df_raw.sort_values("Timestamp").groupby("Vehicle_ID").last().reset_index()

    for _, row in latest_per_vehicle.iterrows():
        vehicles_meta.append({
            "id": str(row["Vehicle_ID"]),
            "type": str(row["Vehicle_Type"]),
            "latest_timestamp": clean_val(row["Timestamp"]),
            "failure_risk": str(row["Failure_Risk"]),
            "predicted_failure": str(row["Predicted_Failure"]),
            "vehicle_health_score": round(float(row["Vehicle_Health_Score"]), 1),
            "battery_soh": round(float(row["Battery_SOH"]), 1),
            "battery_soc": round(float(row["Battery_SOC"]), 1),
            "odometer_km": round(float(row["Odometer_km"]), 1),
            "estimated_range": round(float(row["Estimated_Range"]), 1)
        })

    return jsonify({
        "success": True,
        "count": len(vehicles_meta),
        "vehicles": vehicles_meta
    })


def resolve_vehicle_id(query):
    """
    Search real CSV dataset for the entered Vehicle ID.
    Supports:
    - Exact match (case-insensitive, trimmed) e.g. 'EV_0001' or 'EV_0112'
    - Common flexible formats e.g. 'VEH001', 'VEH_001', 'EV1', '001', '1', '112'
    Returns the matching Vehicle_ID string from the CSV, or None if not found.
    """
    if not query:
        return None
    q = str(query).strip()
    if not q:
        return None
    # 1. Exact case-insensitive match
    for vid in VEHICLE_IDS:
        if vid.lower() == q.lower():
            return vid
    # 2. Extract digits and match to EV_XXXX
    digits = re.findall(r'\d+', q)
    if digits:
        try:
            num = int(digits[-1])
            cand = f"EV_{num:04d}"
            if cand in VEHICLE_IDS:
                return cand
        except Exception:
            pass
    return None


@app.route("/api/vehicle/<vehicle_id>", methods=["GET"])
def api_vehicle_detail(vehicle_id):
    """
    Return complete real data for a searched Vehicle_ID:
    - Searches real CSV dataset for that Vehicle_ID
    - If found:
        - latest: latest available CSV record by Timestamp (CURRENT status)
        - history: all historical chronological CSV records for this vehicle (HISTORICAL trends)
        - summary: vehicle profile information
        - dataset_metrics: ground-truth values from the dataset
        - ml_predictions: live inferences from the trained ML models on the latest record
    - If not found:
        - Returns 404 with clear 'Vehicle ID not found' message
    """
    resolved_id = resolve_vehicle_id(vehicle_id)
    if not resolved_id:
        return jsonify({
            "success": False,
            "error": f"Vehicle ID '{vehicle_id}' not found in the dataset.",
            "searched_id": vehicle_id,
            "available_range": f"{VEHICLE_IDS[0]} to {VEHICLE_IDS[-1]}"
        }), 404

    v_df = df_raw[df_raw["Vehicle_ID"] == resolved_id].sort_values("Timestamp")
    if v_df.empty:
        return jsonify({
            "success": False,
            "error": f"No telemetry records found for Vehicle ID '{resolved_id}'.",
            "searched_id": vehicle_id
        }), 404

    # Latest record (by Timestamp) -> CURRENT vehicle information
    latest_row = v_df.iloc[-1].to_dict()
    latest_cleaned = clean_record(latest_row)

    # Historical records (chronological order) -> HISTORICAL charts/trends
    history_records = [clean_record(r) for r in v_df.to_dict(orient="records")]

    # Run trained ML models on latest record if loaded
    ml_preds = predict_from_reading(latest_row)

    # Clean profile metadata
    summary = {
        "id": str(latest_cleaned["Vehicle_ID"]),
        "name": f"Vehicle Twin {latest_cleaned['Vehicle_ID']}",
        "type": str(latest_cleaned["Vehicle_Type"]),
        "age_years": latest_cleaned["Vehicle_Age_Years"],
        "odometer_km": latest_cleaned["Odometer_km"],
        "total_records": len(history_records),
        "first_timestamp": history_records[0]["Timestamp"],
        "latest_timestamp": latest_cleaned["Timestamp"],
        "design_capacity_wh": latest_cleaned["Battery_Design_Capacity_Wh"],
        "current_capacity_wh": latest_cleaned["Battery_Current_Capacity_Wh"],
        "charge_cycles": latest_cleaned["Charge_Cycles"],
        "charging_status": latest_cleaned["Charging_Status"],
        "charging_type": latest_cleaned["Charging_Type"],
        "charging_duration_min": latest_cleaned.get("Charging_Duration_Min", 0),
        "driving_style": latest_cleaned.get("Driving_Style", "Normal"),
        "driving_score": latest_cleaned.get("Driving_Score", 80),
        "road_type": latest_cleaned.get("Road_Type", "City"),
        "traffic_level": latest_cleaned.get("Traffic_Level", "Medium")
    }

    # Ground-truth values from the CSV dataset
    dataset_metrics = {
        "failure_risk": latest_cleaned["Failure_Risk"],
        "predicted_failure": latest_cleaned["Predicted_Failure"],
        "vehicle_health_score": latest_cleaned["Vehicle_Health_Score"],
        "remaining_useful_life_days": latest_cleaned["Remaining_Useful_Life_Days"],
        "preventive_measure": latest_cleaned["Preventive_Measure"]
    }

    return jsonify({
        "success": True,
        "vehicle_id": resolved_id,
        "searched_id": vehicle_id,
        "latest": latest_cleaned,
        "history": history_records,
        "summary": summary,
        "dataset_metrics": dataset_metrics,
        "ml_predictions": ml_preds
    })


@app.route("/api/vehicle/<vehicle_id>/history", methods=["GET"])
def api_vehicle_history(vehicle_id):
    """Return historical time series records for charts for the searched vehicle."""
    resolved_id = resolve_vehicle_id(vehicle_id)
    if not resolved_id:
        return jsonify({
            "success": False,
            "error": f"Vehicle ID '{vehicle_id}' not found in the dataset.",
            "searched_id": vehicle_id
        }), 404

    v_df = df_raw[df_raw["Vehicle_ID"] == resolved_id].sort_values("Timestamp")
    if v_df.empty:
        return jsonify({
            "success": False,
            "error": f"No telemetry records found for Vehicle ID '{resolved_id}'.",
            "searched_id": vehicle_id
        }), 404

    history_records = [clean_record(r) for r in v_df.to_dict(orient="records")]
    return jsonify({
        "success": True,
        "vehicle_id": resolved_id,
        "searched_id": vehicle_id,
        "count": len(history_records),
        "history": history_records
    })


# ── Existing Endpoints (Preserved for compatibility) ──────────────

@app.route("/api/simulate", methods=["GET"])
def api_simulate():
    """Generate a simulated EV reading or sample from actual dataset."""
    vehicle_id = request.args.get("vehicle_id")
    if vehicle_id and vehicle_id in VEHICLE_IDS:
        # Sample latest or random from that vehicle
        v_df = df_raw[df_raw["Vehicle_ID"] == vehicle_id]
        reading = clean_record(v_df.iloc[-1].to_dict())
    else:
        profile = request.args.get("profile", "healthy")
        reading = generate_reading(profile)

    predictions = predict_from_reading(reading)
    return jsonify({
        "reading": reading,
        "predictions": predictions
    })


@app.route("/api/predict", methods=["POST"])
def api_predict():
    """Accept a custom reading and return predictions."""
    data = request.get_json()
    if not data:
        return jsonify({"error": "No data provided"}), 400

    predictions = predict_from_reading(data)
    return jsonify({"predictions": predictions})


@app.route("/api/model-info", methods=["GET"])
def api_model_info():
    """Return model performance metrics."""
    return jsonify(model_results)


@app.route("/api/batch-simulate", methods=["GET"])
def api_batch_simulate():
    """Generate multiple simulated readings with predictions."""
    profile = request.args.get("profile", "healthy")
    count = min(int(request.args.get("count", 10)), 50)

    results = []
    for _ in range(count):
        reading = generate_reading(profile)
        predictions = predict_from_reading(reading)
        results.append({"reading": reading, "predictions": predictions})

    return jsonify({"results": results, "count": len(results)})


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5001))
    print("\n" + "=" * 60)
    print("EV GUARDIAN - Connected Dataset & Prediction API")
    print("=" * 60)
    print(f"Dataset path: {CSV_PATH}")
    print(f"Total rows: {len(df_raw)} | Vehicles: {len(VEHICLE_IDS)}")
    print(f"Models directory: {MODEL_DIR}")
    print(f"Models loaded: {models_loaded}")
    print(f"Starting server on http://localhost:{port}")
    print("=" * 60 + "\n")
    app.run(host="0.0.0.0", port=port, debug=True)
