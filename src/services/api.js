/**
 * EV Guardian - Frontend API Service Layer
 * Connects directly to the Flask backend on port 5000 (proxied via Vite /api).
 * Serves real data from ev_guardian_middle_ground_final.csv and trained ML models.
 */

const API_BASE_URL = import.meta.env?.VITE_API_BASE_URL || '/api';

export const evGuardianApi = {
  /**
   * Health check and dataset readiness check
   */
  async getHealth() {
    try {
      const res = await fetch(`${API_BASE_URL}/health`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (err) {
      console.warn('Backend health check error:', err);
      return { status: 'error', error: err.message };
    }
  },

  /**
   * Fetch list of all unique Vehicle_IDs with metadata from the dataset
   */
  async getVehicles() {
    const res = await fetch(`${API_BASE_URL}/vehicles`);
    if (!res.ok) throw new Error(`Failed to fetch vehicles: ${res.statusText}`);
    return await res.json();
  },

  /**
   * Fetch complete record for a selected Vehicle_ID
   * Includes: latest record, 50 chronological records history, summary,
   * dataset ground-truth metrics, and live ML model predictions.
   */
  async getVehicle(vehicleId) {
    const res = await fetch(`${API_BASE_URL}/vehicle/${encodeURIComponent(vehicleId)}`);
    const data = await res.json();
    // For 404 (vehicle not found), return the error JSON instead of throwing
    // so the UI can show a user-friendly "Vehicle not found" message
    if (!res.ok) {
      return { success: false, error: data.error || `Vehicle '${vehicleId}' not found.`, httpStatus: res.status, ...data };
    }
    return data;
  },

  /**
   * Fetch historical records for time-series charts
   */
  async getVehicleHistory(vehicleId) {
    const res = await fetch(`${API_BASE_URL}/vehicle/${vehicleId}/history`);
    if (!res.ok) throw new Error(`Failed to fetch history for ${vehicleId}: ${res.statusText}`);
    return await res.json();
  },

  /**
   * Send custom telemetry reading for live inference on trained models
   */
  async predict(reading) {
    const res = await fetch(`${API_BASE_URL}/predict`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(reading)
    });
    if (!res.ok) throw new Error(`Inference error: ${res.statusText}`);
    return await res.json();
  },

  /**
   * Fetch model performance metrics and training metadata
   */
  async getModelInfo() {
    try {
      const res = await fetch(`${API_BASE_URL}/model-info`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (err) {
      console.warn('Could not fetch model info:', err);
      return {};
    }
  },

  /**
   * Simulate a reading
   */
  async simulate(profile = 'healthy', vehicleId = null) {
    const url = vehicleId
      ? `${API_BASE_URL}/simulate?vehicle_id=${vehicleId}`
      : `${API_BASE_URL}/simulate?profile=${profile}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Simulate error: ${res.statusText}`);
    return await res.json();
  }
};
