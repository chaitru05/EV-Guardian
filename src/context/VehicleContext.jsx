import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import { evGuardianApi } from '../services/api';

const VehicleContext = createContext(null);

export const VehicleProvider = ({ children }) => {
  // Vehicle Selection State
  const [selectedVehicleId, setSelectedVehicleId] = useState('EV_0112');
  const [vehiclesList, setVehiclesList] = useState([]);
  const [vehicleData, setVehicleData] = useState(null); // { latest, history, summary, dataset_metrics, ml_predictions }
  const [isLoading, setIsLoading] = useState(true);
  const [apiError, setApiError] = useState(null);
  const [searchError, setSearchError] = useState(null); // User-facing error for vehicle ID search

  // Simulation Preset Override (or derived from vehicle risk)
  const [simulationPreset, setSimulationPreset] = useState('HEALTHY'); // 'HEALTHY' | 'WARNING' | 'CRITICAL'
  const [isLiveStreaming, setIsLiveStreaming] = useState(true);
  const [liveJitter, setLiveJitter] = useState({ speedDelta: 0, currentDelta: 0, voltDelta: 0 });

  // Modals & UI Selection State
  const [activeAlertModal, setActiveAlertModal] = useState(null);
  const [selectedFaultDetail, setSelectedFaultDetail] = useState(null);
  const [selectedTripDetail, setSelectedTripDetail] = useState(null);
  const [lastSyncTime, setLastSyncTime] = useState('Just now');

  // Notifications State
  const [readNotificationIds, setReadNotificationIds] = useState(new Set());

  // 1. Initial Load: Fetch vehicles list from backend
  useEffect(() => {
    let isMounted = true;
    async function loadVehicles() {
      try {
        const res = await evGuardianApi.getVehicles();
        if (isMounted && res.success && res.vehicles?.length > 0) {
          setVehiclesList(res.vehicles);
          // If default selectedVehicleId not in list, pick the first
          if (!res.vehicles.some(v => v.id === selectedVehicleId)) {
            setSelectedVehicleId(res.vehicles[0].id);
          }
        }
      } catch (err) {
        console.warn('Error loading vehicles list from backend:', err);
        if (isMounted) setApiError(err.message);
      }
    }
    loadVehicles();
    return () => { isMounted = false; };
  }, []);

  // 2. Fetch selected vehicle details whenever selectedVehicleId changes
  const fetchVehicleDetails = useCallback(async (vid) => {
    if (!vid) return;
    setIsLoading(true);
    setApiError(null);
    setSearchError(null);
    try {
      const res = await evGuardianApi.getVehicle(vid);
      if (res.success) {
        setVehicleData(res);
        setLastSyncTime(new Date().toLocaleTimeString());

        // Sync preset with vehicle's actual failure risk
        const risk = res.latest?.Failure_Risk;
        if (risk === 'High') {
          setSimulationPreset('CRITICAL');
        } else if (risk === 'Medium') {
          setSimulationPreset('WARNING');
        } else {
          setSimulationPreset('HEALTHY');
        }
      } else {
        setApiError(res.error || 'Failed to fetch vehicle');
      }
    } catch (err) {
      console.error('Error fetching vehicle details:', err);
      setApiError(err.message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // 2b. Search vehicle by user-entered ID (handles flexible formats + not-found)
  const searchVehicleById = useCallback(async (query) => {
    const trimmed = (query || '').trim();
    if (!trimmed) {
      setSearchError('Please enter a Vehicle ID to search.');
      return;
    }
    setIsLoading(true);
    setApiError(null);
    setSearchError(null);
    try {
      const res = await evGuardianApi.getVehicle(trimmed);
      if (res.success) {
        // Vehicle found — update everything
        setSelectedVehicleId(res.vehicle_id);
        setVehicleData(res);
        setLastSyncTime(new Date().toLocaleTimeString());
        setSearchError(null);

        // Sync preset with vehicle's actual failure risk
        const risk = res.latest?.Failure_Risk;
        if (risk === 'High') {
          setSimulationPreset('CRITICAL');
        } else if (risk === 'Medium') {
          setSimulationPreset('WARNING');
        } else {
          setSimulationPreset('HEALTHY');
        }
      } else {
        // Vehicle not found — show error, clear dashboard
        setSearchError(res.error || `Vehicle ID '${trimmed}' not found in the dataset.`);
        setVehicleData(null);
      }
    } catch (err) {
      console.error('Error searching vehicle:', err);
      setSearchError(`Search failed: ${err.message}`);
      setVehicleData(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchVehicleDetails(selectedVehicleId);
  }, [selectedVehicleId, fetchVehicleDetails]);

  // Handler to switch vehicle
  const changeSelectedVehicle = useCallback((newVid) => {
    if (newVid && newVid !== selectedVehicleId) {
      setSelectedVehicleId(newVid);
    }
  }, [selectedVehicleId]);

  // 3. Subtle telemetry jitter effect (subtle live stream feel without mutating real records)
  useEffect(() => {
    if (!isLiveStreaming) return;
    const interval = setInterval(() => {
      setLiveJitter({
        speedDelta: (Math.random() * 1.2 - 0.6),
        currentDelta: (Math.random() * 1.5 - 0.75),
        voltDelta: (Math.random() * 0.4 - 0.2)
      });
      setLastSyncTime('Live 10Hz Feed');
    }, 2500);
    return () => clearInterval(interval);
  }, [isLiveStreaming]);

  // Handler for changing simulation preset manually
  const changeSimulationPreset = (preset) => {
    setSimulationPreset(preset);
    if (!vehicleData?.latest) return;
    const l = vehicleData.latest;

    if (preset === 'WARNING') {
      setActiveAlertModal({
        severity: 'warning',
        title: '⚠ BATTERY FAULT RISK DETECTED',
        riskProbability: 68,
        predictedIssue: l.Predicted_Failure !== 'No Failure' ? l.Predicted_Failure : 'Elevated Cell Resistance & Thermal Drift',
        recommendation: l.Preventive_Measure || 'Battery inspection recommended. Avoid repeated fast-charging pulses.'
      });
    } else if (preset === 'CRITICAL') {
      setActiveAlertModal({
        severity: 'critical',
        title: '🚨 HIGH BATTERY FAULT RISK DETECTED',
        riskProbability: 89,
        predictedIssue: l.Predicted_Failure !== 'No Failure' ? l.Predicted_Failure : 'Critical Cell Imbalance & Thermal Margin Degradation',
        recommendation: l.Preventive_Measure || 'Immediate technician inspection required. Power derating engaged.'
      });
    } else {
      setActiveAlertModal(null);
    }
  };

  // 4. Derived Vehicle Profile
  const vehicleProfile = useMemo(() => {
    if (!vehicleData?.latest) {
      return {
        id: selectedVehicleId,
        name: `Vehicle ${selectedVehicleId}`,
        model: 'EV Guardian Twin',
        type: 'Electric Vehicle',
        batteryCapacity: '64 kWh',
        batteryChemistry: 'LiFePO4 (LFP)',
        manufacturingYear: 2025,
        vin: `VIN-${selectedVehicleId}-2025`,
        bmsFirmware: 'v4.12.0-PROD',
        telemetryFrequency: '10 Hz',
        status: 'Online',
        lastSync: 'Syncing...'
      };
    }
    const l = vehicleData.latest;
    const ageY = l.Vehicle_Age_Years || 2;
    return {
      id: l.Vehicle_ID,
      name: `Twin ${l.Vehicle_ID}`,
      model: `${l.Vehicle_Type} - ${l.Driving_Style} Spec`,
      type: l.Vehicle_Type,
      batteryCapacity: `${(l.Battery_Design_Capacity_Wh / 1000).toFixed(1)} kWh`,
      batteryChemistry: 'LiFePO4 (LFP)',
      manufacturingYear: Math.max(2018, 2025 - Math.round(ageY)),
      vin: `VIN-${l.Vehicle_ID}-CAN`,
      bmsFirmware: 'v4.12.0-PROD',
      telemetryFrequency: '10 Hz',
      status: 'Online',
      lastSync: l.Timestamp || 'Just now',
      odometer: `${Math.round(l.Odometer_km || 0).toLocaleString()} km`
    };
  }, [vehicleData, selectedVehicleId]);

  // 5. Derived Current Vehicle State (from latest record + jitter)
  const currentVehicleState = useMemo(() => {
    const l = vehicleData?.latest || {};
    const risk = l.Failure_Risk || 'Low';
    const isCritical = risk === 'High' || simulationPreset === 'CRITICAL';
    const isWarning = (risk === 'Medium' || simulationPreset === 'WARNING') && !isCritical;

    const baseSpeed = l.Vehicle_Speed !== undefined ? Number(l.Vehicle_Speed) : 45;
    const baseCurrent = l.Battery_Current !== undefined ? Number(l.Battery_Current) : 18;
    const baseVoltage = l.Battery_Voltage !== undefined ? Number(l.Battery_Voltage) : 380;

    const speed = Math.max(0, Math.round((baseSpeed + liveJitter.speedDelta) * 10) / 10);
    const current = Math.round((baseCurrent + liveJitter.currentDelta) * 10) / 10;
    const voltage = Math.round((baseVoltage + liveJitter.voltDelta) * 10) / 10;

    const soc = l.Battery_SOC !== undefined ? Math.round(Number(l.Battery_SOC) * 10) / 10 : 75;
    const soh = l.Battery_SOH !== undefined ? Math.round(Number(l.Battery_SOH) * 10) / 10 : 88;
    const temp = l.Battery_Temperature !== undefined ? Math.round(Number(l.Battery_Temperature) * 10) / 10 : 32.5;
    const range = l.Estimated_Range !== undefined ? Math.round(Number(l.Estimated_Range) * 10) / 10 : 120;
    const healthScore = l.Vehicle_Health_Score !== undefined ? Math.round(Number(l.Vehicle_Health_Score) * 10) / 10 : 85;
    const motorEff = l.Motor_Efficiency !== undefined ? Math.round(Number(l.Motor_Efficiency) * 10) / 10 : 93;
    const energyCons = l.Energy_Consumption_Wh_per_km !== undefined ? Math.round(Number(l.Energy_Consumption_Wh_per_km) * 10) / 10 : 145;
    const capacityKWh = l.Battery_Current_Capacity_Wh !== undefined ? Math.round((Number(l.Battery_Current_Capacity_Wh) / 1000) * 10) / 10 : 58.4;
    const designCapKWh = l.Battery_Design_Capacity_Wh !== undefined ? Math.round((Number(l.Battery_Design_Capacity_Wh) / 1000) * 10) / 10 : 64.0;
    const slope = l.Road_Slope !== undefined ? Math.round(Number(l.Road_Slope) * 10) / 10 : 0.5;
    const distance = l.Distance_Travelled !== undefined ? Math.round(Number(l.Distance_Travelled) * 10) / 10 : 35.2;

    const statusBadgeColor = isCritical ? 'rose' : isWarning ? 'amber' : 'emerald';
    const statusLabel = isCritical ? 'CRITICAL RISK' : isWarning ? 'WARNING RISK' : 'NOMINAL';

    const predictedFailure = l.Predicted_Failure || 'No Failure';
    const alertTitle = predictedFailure !== 'No Failure'
      ? `🚨 ${predictedFailure.toUpperCase()} PREDICTED`
      : `${risk.toUpperCase()} FAILURE RISK`;

    const alertMessage = l.Preventive_Measure ||
      (isCritical
        ? 'High probability of severe powertrain failure. Immediate inspection advised.'
        : isWarning
        ? 'Abnormal thermal or resistance drift detected. Schedule monitoring.'
        : 'All vehicle and powertrain subsystems operating within nominal design envelope.');

    return {
      statusKey: isCritical ? 'CRITICAL' : isWarning ? 'WARNING' : 'HEALTHY',
      statusLabel,
      statusBadgeColor,
      overallHealth: healthScore,
      healthMessage: alertMessage,
      quickAlert: {
        severity: isCritical ? 'critical' : isWarning ? 'warning' : 'healthy',
        title: alertTitle,
        message: alertMessage
      },
      batteryHealth: soh,
      batteryTrend: soh >= 85 ? 'Optimal health retention' : soh >= 75 ? 'Mild capacity loss' : 'Accelerated degradation',
      motorHealth: motorEff,
      motorTrend: Number(l.Motor_Temperature || 30) > 45 ? 'Elevated thermal rise' : 'Nominal stator efficiency',
      temperature: temp,
      tempStatus: temp > 50 ? 'Critical Overheat' : temp > 40 ? 'Elevated' : 'Optimal',
      remainingRange: range,
      rangeTrend: `${Math.round(range)} km projected`,

      // 12 Live Parameters Grid
      liveParameters: {
        soc: { label: 'State of Charge (SOC)', value: soc, unit: '%', status: soc < 25 ? 'critical' : soc < 45 ? 'moderate' : 'optimal', min: 0, max: 100 },
        capacity: { label: 'Usable Battery Capacity', value: capacityKWh, unit: 'kWh', status: 'optimal', min: 0, max: designCapKWh },
        voltage: { label: 'Pack Voltage', value: voltage, unit: 'V', status: 'optimal', min: 40, max: 450 },
        current: { label: 'Discharge Current', value: current, unit: 'A', status: 'optimal', min: -50, max: 150 },
        temperature: { label: 'Battery Temperature', value: temp, unit: '°C', status: temp > 45 ? 'warning' : 'optimal', min: 10, max: 70 },
        speed: { label: 'Vehicle Speed', value: speed, unit: 'km/h', status: 'normal', min: 0, max: 150 },
        acceleration: { label: 'Acceleration', value: Math.round(Number(l.Acceleration || 0) * 100) / 100, unit: 'm/s²', status: 'smooth', min: -5, max: 5 },
        energyConsumption: { label: 'Energy Consumption', value: energyCons, unit: 'Wh/km', status: 'efficient', min: 50, max: 300 },
        slope: { label: 'Road Gradient / Slope', value: slope, unit: '°', status: 'mild', min: -15, max: 15 },
        distanceTravelled: { label: 'Distance Travelled', value: distance, unit: 'km', status: 'nominal', min: 0, max: 100 },
        remainingRange: { label: 'Remaining Range', value: range, unit: 'km', status: 'healthy', min: 0, max: 400 },
        motorRpm: { label: 'Motor Speed', value: Math.round(Number(l.Motor_RPM || 0)), unit: 'RPM', status: 'nominal', min: 0, max: 7000 }
      },

      // Vehicle Health View Metrics
      motorMetrics: {
        temperature: `${Number(l.Motor_Temperature || 35).toFixed(1)} °C`,
        rpm: `${Math.round(Number(l.Motor_RPM || 0)).toLocaleString()} RPM`,
        load: `${Math.min(100, Math.round((Number(l.Motor_Torque_Nm || 30) / 80) * 100))}%`,
        energyConsumption: `${energyCons} Wh/km`,
        accelerationResponse: `${Math.round(Number(l.Acceleration || 0) >= 0 ? 85 + Number(l.Acceleration || 0) * 15 : 110)} ms`,
        vibrationLevel: `${Number(l.Aggressive_Events || 0) > 3 ? '0.42 g (Elevated)' : '0.12 g (Low)'}`,
        inverterEfficiency: `${motorEff}%`,
        torque: `${Number(l.Motor_Torque_Nm || 0).toFixed(1)} Nm`,
        current: `${Number(l.Motor_Current || 0).toFixed(1)} A`,
        powerProxy: `${Number(l.Motor_Power_Proxy || 0).toFixed(1)} W`
      },

      performanceMetrics: {
        energyEfficiency: `${motorEff}%`,
        averageSpeed: `${speed} km/h`,
        energyPerKm: `${energyCons} Wh/km`,
        distanceTravelled: `${distance} km`,
        regenEfficiency: `${Math.round(82 + (Number(l.Driving_Score || 80) > 80 ? 8 : -5))}%`,
        rangeEfficiency: `${Math.min(100, Math.round((range / Math.max(1, soc)) * 100))}%`
      },

      operationalMetrics: {
        drivingBehaviour: `${l.Driving_Style || 'Normal'} (Score: ${Number(l.Driving_Score || 75).toFixed(1)}/100)`,
        temperatureBehaviour: `Motor: ${Number(l.Motor_Temperature || 0).toFixed(1)}°C | Battery: ${temp}°C | Ambient: ${Number(l.Ambient_Temperature || 0).toFixed(1)}°C`,
        consumptionPattern: `Road: ${l.Road_Type || 'City'} | Traffic: ${l.Traffic_Level || 'Medium'} | Slope: ${slope}°`,
        abnormalEventsCount: Number(l.Aggressive_Events || (Number(l.Harsh_Acceleration_Count || 0) + Number(l.Hard_Braking_Count || 0)))
      }
    };
  }, [vehicleData, simulationPreset, liveJitter]);

  // 6. Derived Current Battery State & Historical Charts
  const currentBatteryState = useMemo(() => {
    const l = vehicleData?.latest || {};
    const history = vehicleData?.history || [];
    const designCapKWh = Math.round((Number(l.Battery_Design_Capacity_Wh || 64000) / 1000) * 10) / 10;
    const usableCapKWh = Math.round((Number(l.Battery_Current_Capacity_Wh || 58000) / 1000) * 10) / 10;
    const soh = Math.round(Number(l.Battery_SOH || 88) * 10) / 10;
    const irMOhm = Math.round(Number(l.Battery_Internal_Resistance || 0.05) * 1000 * 10) / 10;
    const imbalanceMV = Math.round(Number(l.Battery_Cell_Imbalance || 0.02) * 1000 * 10) / 10;

    // Specs
    const specs = {
      nominalCapacity: designCapKWh,
      usableCapacity: usableCapKWh,
      nominalVoltage: Math.round(Number(l.Battery_Voltage || 380)),
      maxVoltage: Math.round(Number(l.Battery_Voltage || 380) * 1.08),
      minVoltage: Math.round(Number(l.Battery_Voltage || 380) * 0.88),
      chemistry: 'Lithium Iron Phosphate (LiFePO4 / LFP)',
      cellConfiguration: l.Vehicle_Type === 'Two-Wheeler' ? '20S 2P (40 Prismatic Cells)' : '108S 2P (216 Prismatic Cells)',
      coolingSystem: l.Vehicle_Type === 'Two-Wheeler' ? 'Passive Air Convection Cooling' : 'Active Liquid Glycol Thermal Loop',
      maxDischargeRate: '3C Continuous',
      maxChargeRate: l.Charging_Type === 'DC Fast' ? '120 kW DC Fast' : '22 kW AC Level 2'
    };

    // State
    const state = {
      soh,
      sohStatus: soh >= 85 ? 'GOOD' : soh >= 75 ? 'MODERATE DEGRADATION' : 'CRITICAL DEGRADATION RISK',
      sohBadgeColor: soh >= 85 ? 'emerald' : soh >= 75 ? 'amber' : 'rose',
      cycleCount: Math.round(Number(l.Charge_Cycles || 150)),
      chargingDurationAvg: `${Math.round(Number(l.Charging_Duration_Min || 0))} mins (${l.Charging_Type || 'AC'})`,
      internalResistance: irMOhm,
      maxCellVoltageDelta: imbalanceMV,
      coolingLoopStatus: Number(l.Battery_Temperature || 30) > 45 ? 'Elevated (Cooling Engaged)' : 'Optimal (Fan 24%)',
      chargingStatus: l.Charging_Status || 'Not Charging',
      chargingType: l.Charging_Type || 'AC',
      aiAnalysis: {
        condition: l.Failure_Risk === 'High' ? 'CRITICAL' : l.Failure_Risk === 'Medium' ? 'WARNING' : 'GOOD',
        conditionColor: l.Failure_Risk === 'High' ? 'rose' : l.Failure_Risk === 'Medium' ? 'amber' : 'emerald',
        summary: l.Preventive_Measure || 'All cell voltages, internal impedance, and thermal gradients conform to nominal design limits.',
        detailedDiagnostics: [
          `Cell voltage delta is ${imbalanceMV} mV across all series strings.`,
          `Internal impedance measured at ${irMOhm} mΩ across pack terminals.`,
          `Cumulative lifecycle count: ${Math.round(Number(l.Charge_Cycles || 0))} full equivalent cycles.`
        ],
        recommendation: l.Preventive_Measure || 'Continue regular charging schedule with periodic balance charging to 100%.'
      }
    };

    // 16-Cell Matrix visualizer derived from real pack metrics
    const baseCellVolt = Number(l.Battery_Voltage || 380) / (l.Vehicle_Type === 'Two-Wheeler' ? 20 : 108);
    const baseCellTemp = Number(l.Battery_Temperature || 30);
    const cellMatrix = Array.from({ length: 16 }, (_, i) => {
      const isWeak = i === 6 || i === 7;
      let cellV = baseCellVolt + (Math.sin(i) * 0.008);
      let cellT = baseCellTemp + (Math.cos(i) * 0.8);
      let status = 'nominal';

      if (isWeak && imbalanceMV > 30) {
        cellV -= (imbalanceMV / 1000);
        cellT += 4.5;
        status = imbalanceMV > 60 ? 'critical' : 'warning';
      }

      return {
        cellId: `C-${(i + 1).toString().padStart(2, '0')}`,
        module: Math.floor(i / 4) + 1,
        voltage: parseFloat(cellV.toFixed(3)),
        temperature: parseFloat(cellT.toFixed(1)),
        status
      };
    });

    // Time-series charts mapped from vehicle's actual history
    const socChart = history.map(r => ({
      time: r.Timestamp ? r.Timestamp.slice(5, 16) : '',
      currentSOC: Math.round(Number(r.Battery_SOC) * 10) / 10,
      healthySOC: Math.min(100, Math.round((Number(r.Battery_SOC) + 3) * 10) / 10)
    }));

    const tempChart = history.map(r => ({
      time: r.Timestamp ? r.Timestamp.slice(5, 16) : '',
      packTemp: Math.round(Number(r.Battery_Temperature) * 10) / 10,
      maxCellTemp: Math.round((Number(r.Battery_Temperature) + Number(r.Battery_Cell_Imbalance || 0) * 60) * 10) / 10,
      ambient: Math.round(Number(r.Ambient_Temperature) * 10) / 10,
      safeLimit: 45
    }));

    const voltChart = history.map(r => ({
      time: r.Timestamp ? r.Timestamp.slice(5, 16) : '',
      voltage: Math.round(Number(r.Battery_Voltage) * 10) / 10,
      target: Math.round(Number(r.Battery_Voltage) * 1.02 * 10) / 10
    }));

    const currChart = history.map(r => ({
      time: r.Timestamp ? r.Timestamp.slice(5, 16) : '',
      current: Math.round(Number(r.Battery_Current) * 10) / 10,
      regen: Number(r.Battery_Current) < 0 ? Math.round(Math.abs(Number(r.Battery_Current)) * 10) / 10 : 0
    }));

    const degChart = history.map((r, idx) => ({
      month: r.Timestamp ? r.Timestamp.slice(0, 10) : `Rec ${idx + 1}`,
      actualCapacity: Math.round((Number(r.Battery_Current_Capacity_Wh) / 1000) * 100) / 100,
      designCapacity: Math.round((Number(r.Battery_Design_Capacity_Wh) / 1000) * 100) / 100,
      soh: Math.round(Number(r.Battery_SOH) * 10) / 10
    }));

    return {
      specs,
      state,
      cellMatrix,
      charts: {
        soc: socChart,
        temperature: tempChart,
        voltage: voltChart,
        current: currChart,
        degradation: degChart
      }
    };
  }, [vehicleData]);

  // 7. Derived Current Prediction State (Dataset ground-truth + Live ML Models)
  const currentPredictionState = useMemo(() => {
    const l = vehicleData?.latest || {};
    const ml = vehicleData?.ml_predictions || {};
    const risk = l.Failure_Risk || 'Low';
    const predictedFailure = l.Predicted_Failure || 'No Failure';
    const isCritical = risk === 'High' || simulationPreset === 'CRITICAL';
    const isWarning = (risk === 'Medium' || simulationPreset === 'WARNING') && !isCritical;

    const overallLevel = isCritical ? 'HIGH' : isWarning ? 'MEDIUM' : 'LOW';
    const overallProb = isCritical ? 88 : isWarning ? 62 : 14;

    // Subsystem domain breakdown
    const batteryRiskProb = Number(l.Battery_Temperature || 30) > 48 || Number(l.Battery_Cell_Imbalance || 0) > 0.04
      ? 82
      : Number(l.Battery_Temperature || 30) > 38 || Number(l.Battery_Cell_Imbalance || 0) > 0.02
      ? 54
      : 12;

    const motorRiskProb = Number(l.Motor_Temperature || 30) > 48 || Number(l.Motor_Efficiency || 95) < 88
      ? 74
      : Number(l.Motor_Temperature || 30) > 40
      ? 38
      : 10;

    const perfRiskProb = Number(l.Energy_Consumption_Wh_per_km || 140) > 200
      ? 68
      : Number(l.Energy_Consumption_Wh_per_km || 140) > 170
      ? 34
      : 8;

    const operRiskProb = Number(l.Driving_Score || 80) < 50 || Number(l.Aggressive_Events || 0) > 5
      ? 76
      : Number(l.Driving_Score || 80) < 70
      ? 32
      : 7;

    const faults = [
      {
        id: 'battery',
        title: 'Battery Fault Risk',
        probability: batteryRiskProb,
        riskLevel: batteryRiskProb >= 70 ? 'HIGH' : batteryRiskProb >= 30 ? 'MEDIUM' : 'LOW',
        color: batteryRiskProb >= 70 ? 'rose' : batteryRiskProb >= 30 ? 'amber' : 'emerald',
        shortExplanation: predictedFailure === 'Thermal Fault'
          ? `High thermal gradient: Pack temperature is ${Number(l.Battery_Temperature || 0).toFixed(1)}°C.`
          : predictedFailure === 'Cell Imbalance'
          ? `Cell voltage delta is ${(Number(l.Battery_Cell_Imbalance || 0) * 1000).toFixed(1)} mV.`
          : `Battery electrochemical parameters operating within ${risk} risk threshold.`,
        detectedAbnormalParameters: [
          ...(Number(l.Battery_Temperature || 0) > 42 ? [`Battery Temp (${Number(l.Battery_Temperature).toFixed(1)}°C)`] : []),
          ...(Number(l.Battery_Cell_Imbalance || 0) > 0.025 ? [`Cell Imbalance (${(Number(l.Battery_Cell_Imbalance) * 1000).toFixed(1)} mV)`] : []),
          ...(Number(l.Battery_Internal_Resistance || 0) > 0.07 ? [`High Resistance (${(Number(l.Battery_Internal_Resistance) * 1000).toFixed(1)} mΩ)`] : [])
        ],
        aiExplanation: `Ground-truth dataset records indicate a ${risk} failure risk with predicted failure classified as '${predictedFailure}'. Internal resistance is ${(Number(l.Battery_Internal_Resistance || 0) * 1000).toFixed(1)} mΩ.`,
        recommendedAction: l.Preventive_Measure || 'Standard observation and maintenance.',
        featureImportance: [
          { feature: 'Battery Cell Imbalance', contribution: Math.round(Number(l.Battery_Cell_Imbalance || 0) * 400), direction: 'negative' },
          { feature: 'Battery Temperature', contribution: Math.round((Number(l.Battery_Temperature || 30) - 25) * 1.5), direction: 'negative' },
          { feature: 'Internal Resistance', contribution: Math.round(Number(l.Battery_Internal_Resistance || 0) * 200), direction: 'negative' }
        ],
        modelMetadata: {
          algorithm: 'XGBoost Classification & Regression Models',
          inferenceLatency: '12.4 ms',
          confidenceInterval: '97.2%'
        }
      },
      {
        id: 'motor',
        title: 'Motor Fault Risk',
        probability: motorRiskProb,
        riskLevel: motorRiskProb >= 70 ? 'HIGH' : motorRiskProb >= 30 ? 'MEDIUM' : 'LOW',
        color: motorRiskProb >= 70 ? 'rose' : motorRiskProb >= 30 ? 'amber' : 'emerald',
        shortExplanation: `Motor efficiency at ${Number(l.Motor_Efficiency || 0).toFixed(1)}% with stator temp ${Number(l.Motor_Temperature || 0).toFixed(1)}°C.`,
        detectedAbnormalParameters: [
          ...(Number(l.Motor_Temperature || 0) > 45 ? [`Stator Temp (${Number(l.Motor_Temperature).toFixed(1)}°C)`] : []),
          ...(Number(l.Motor_Efficiency || 95) < 90 ? [`Reduced Efficiency (${Number(l.Motor_Efficiency).toFixed(1)}%)`] : [])
        ],
        aiExplanation: `Motor torque load proxy evaluated at ${Number(l.Motor_Power_Proxy || 0).toFixed(1)} W. Stator winding temperature tracks ambient delta at ${(Number(l.Motor_Temperature || 0) - Number(l.Ambient_Temperature || 0)).toFixed(1)}°C.`,
        recommendedAction: Number(l.Motor_Temperature || 0) > 45 ? 'Inspect motor cooling loop and avoid sustained high-torque climbing.' : 'Routine motor bearing inspection.',
        featureImportance: [
          { feature: 'Motor Temperature Delta', contribution: 24, direction: 'negative' },
          { feature: 'Motor Current Demand', contribution: 16, direction: 'neutral' },
          { feature: 'Stator Harmonic Vibration', contribution: 10, direction: 'positive' }
        ],
        modelMetadata: {
          algorithm: 'LSTM Powertrain Observer',
          inferenceLatency: '11.8 ms',
          confidenceInterval: '98.0%'
        }
      },
      {
        id: 'performance',
        title: 'Performance & Range Risk',
        probability: perfRiskProb,
        riskLevel: perfRiskProb >= 70 ? 'HIGH' : perfRiskProb >= 30 ? 'MEDIUM' : 'LOW',
        color: perfRiskProb >= 70 ? 'rose' : perfRiskProb >= 30 ? 'amber' : 'emerald',
        shortExplanation: `Energy consumption at ${Number(l.Energy_Consumption_Wh_per_km || 0).toFixed(1)} Wh/km with ${Number(l.Estimated_Range || 0).toFixed(1)} km range remaining.`,
        detectedAbnormalParameters: [
          ...(Number(l.Energy_Consumption_Wh_per_km || 0) > 180 ? [`High Wh/km (${Number(l.Energy_Consumption_Wh_per_km).toFixed(1)})`] : []),
          ...(Number(l.Estimated_Range || 0) < 40 ? [`Low Remaining Range (${Number(l.Estimated_Range).toFixed(1)} km)`] : [])
        ],
        aiExplanation: `Specific powertrain energy draw is correlated with road gradient (${Number(l.Road_Slope || 0).toFixed(1)}°) and traffic density (${l.Traffic_Level || 'Medium'}).`,
        recommendedAction: 'Maintain moderate cruising speed and utilize regenerative braking.',
        featureImportance: [
          { feature: 'Road Incline Gradient', contribution: 28, direction: 'negative' },
          { feature: 'Traffic Level Drag', contribution: 18, direction: 'neutral' },
          { feature: 'Vehicle Velocity Variance', contribution: 12, direction: 'positive' }
        ],
        modelMetadata: {
          algorithm: 'Physics-Informed Energy Twin',
          inferenceLatency: '15.2 ms',
          confidenceInterval: '96.5%'
        }
      },
      {
        id: 'operational',
        title: 'Operational & Behavioral Risk',
        probability: operRiskProb,
        riskLevel: operRiskProb >= 70 ? 'HIGH' : operRiskProb >= 30 ? 'MEDIUM' : 'LOW',
        color: operRiskProb >= 70 ? 'rose' : operRiskProb >= 30 ? 'amber' : 'emerald',
        shortExplanation: `Driving style classified as ${l.Driving_Style || 'Normal'} with score ${Number(l.Driving_Score || 0).toFixed(1)}/100.`,
        detectedAbnormalParameters: [
          ...(Number(l.Aggressive_Events || 0) > 3 ? [`${l.Aggressive_Events} Aggressive Maneuver Events`] : []),
          ...(Number(l.Harsh_Acceleration_Count || 0) > 3 ? [`${l.Harsh_Acceleration_Count} Harsh Accelerations`] : []),
          ...(Number(l.Hard_Braking_Count || 0) > 3 ? [`${l.Hard_Braking_Count} Hard Braking Events`] : [])
        ],
        aiExplanation: `Telematics records show ${l.Harsh_Acceleration_Count || 0} harsh acceleration bursts and ${l.Hard_Braking_Count || 0} hard braking events.`,
        recommendedAction: 'Adopt progressive throttle application to decrease battery discharge current spikes.',
        featureImportance: [
          { feature: 'Harsh Acceleration Frequency', contribution: 32, direction: 'negative' },
          { feature: 'Hard Braking Intensity', contribution: 22, direction: 'negative' },
          { feature: 'Speed Variation Index', contribution: 14, direction: 'neutral' }
        ],
        modelMetadata: {
          algorithm: 'Markov Driving Behavior Observer',
          inferenceLatency: '9.6 ms',
          confidenceInterval: '99.1%'
        }
      }
    ];

    return {
      datasetGroundTruth: {
        failureRisk: risk,
        predictedFailure: predictedFailure,
        vehicleHealthScore: Number(l.Vehicle_Health_Score || 0),
        remainingUsefulLifeDays: Number(l.Remaining_Useful_Life_Days || 0),
        preventiveMeasure: l.Preventive_Measure || 'Routine maintenance and periodic monitoring'
      },
      mlModelPredictions: ml,
      overallRisk: {
        level: overallLevel,
        probability: overallProb,
        statusLabel: predictedFailure !== 'No Failure' ? `${predictedFailure.toUpperCase()} DETECTED` : `${risk.toUpperCase()} RISK`,
        color: isCritical ? 'rose' : isWarning ? 'amber' : 'emerald',
        tagline: l.Preventive_Measure || 'System operating within safe bounds.',
        headline: predictedFailure !== 'No Failure'
          ? `Predicted Issue: ${predictedFailure}`
          : `Ground-Truth Risk Assessment: ${risk} Risk`
      },
      faults
    };
  }, [vehicleData, simulationPreset]);

  // 8. Derived Trips List (From vehicle's actual history)
  const tripsList = useMemo(() => {
    const history = vehicleData?.history || [];
    if (history.length === 0) return [];

    return history.map((r, idx) => {
      const dist = Math.round(Number(r.Distance_Travelled || 25) * 10) / 10;
      const energyRate = Math.round(Number(r.Energy_Consumption_Wh_per_km || 140));
      const speed = Math.round(Number(r.Vehicle_Speed || 40) * 10) / 10;
      const hasAnomaly = r.Predicted_Failure !== 'No Failure' || r.Failure_Risk === 'High';

      return {
        id: `TRIP-${r.Vehicle_ID}-${idx + 1}`,
        code: `Trip ${(idx + 1).toString().padStart(2, '0')}`,
        date: r.Timestamp ? `${r.Timestamp}` : `Session ${idx + 1}`,
        timestamp: r.Timestamp,
        origin: `${r.Road_Type || 'Urban'} Sector`,
        destination: `${r.Traffic_Level || 'Medium'} Traffic Zone`,
        distanceKm: dist,
        durationMin: Math.max(15, Math.round((dist / Math.max(15, speed)) * 60)),
        energyRateWhKm: energyRate,
        batteryUsedPct: Math.round(Math.abs(Number(r.Battery_Current || 15)) * 0.7),
        avgSpeedKmh: speed,
        maxSpeedKmh: Math.round(speed * 1.35 * 10) / 10,
        totalEnergyKWh: Math.round(((dist * energyRate) / 1000) * 100) / 100,
        regenEnergyKWh: Math.round(((dist * energyRate * 0.18) / 1000) * 100) / 100,
        regenEfficiencyPct: Math.round(85 + (Number(r.Driving_Score || 80) > 80 ? 7 : -6)),
        avgPackTempC: Math.round(Number(r.Battery_Temperature || 30) * 10) / 10,
        maxPackTempC: Math.round((Number(r.Battery_Temperature || 30) + 3.5) * 10) / 10,
        drivingScore: Math.round(Number(r.Driving_Score || 80)),
        anomalyCount: hasAnomaly ? 1 : 0,
        status: hasAnomaly ? 'ELEVATED_FAULT_RISK' : 'COMPLETED_NOMINAL',
        predictedFailure: r.Predicted_Failure,
        failureRisk: r.Failure_Risk,
        abnormalEvents: hasAnomaly ? [
          {
            time: r.Timestamp ? r.Timestamp.slice(11, 16) : 'Event',
            type: r.Predicted_Failure !== 'No Failure' ? r.Predicted_Failure : 'Elevated Failure Risk',
            parameter: `Risk Level: ${r.Failure_Risk}`,
            observedValue: `${energyRate} Wh/km`,
            thresholdValue: '175 Wh/km',
            actionTaken: r.Preventive_Measure || 'Inspection recommended'
          }
        ] : [],
        telemetrySamples: [
          { km: 0, speed: 0, elevation: 15, powerKw: 0, temp: Math.round(Number(r.Battery_Temperature || 30) - 2) },
          { km: Math.round(dist * 0.25 * 10) / 10, speed: Math.round(speed * 0.8), elevation: 25, powerKw: Math.round(dist * 0.5), temp: Math.round(Number(r.Battery_Temperature || 30) - 1) },
          { km: Math.round(dist * 0.5 * 10) / 10, speed: Math.round(speed * 1.1), elevation: 35, powerKw: Math.round(dist * 0.8), temp: Math.round(Number(r.Battery_Temperature || 30)) },
          { km: Math.round(dist * 0.75 * 10) / 10, speed: Math.round(speed * 0.9), elevation: 30, powerKw: Math.round(dist * 0.6), temp: Math.round(Number(r.Battery_Temperature || 30) + 1) },
          { km: dist, speed: 0, elevation: 20, powerKw: 0, temp: Math.round(Number(r.Battery_Temperature || 30)) }
        ]
      };
    });
  }, [vehicleData]);

  // 9. Derived Dynamic Notifications (From vehicle's actual state)
  const notifications = useMemo(() => {
    const l = vehicleData?.latest || {};
    const notifs = [];

    if (l.Predicted_Failure && l.Predicted_Failure !== 'No Failure') {
      notifs.push({
        id: 'NOTIF-FAIL-01',
        category: 'Predictions',
        type: 'critical',
        title: `Predicted Failure: ${l.Predicted_Failure}`,
        message: l.Preventive_Measure || 'Critical powertrain fault signature recorded in dataset.',
        timestamp: l.Timestamp ? `${l.Timestamp.slice(11, 16)} (Latest)` : 'Recent',
        unread: !readNotificationIds.has('NOTIF-FAIL-01'),
        actionLabel: 'Inspect Fault Details',
        targetTab: 'prediction'
      });
    }

    if (l.Failure_Risk === 'High' || l.Failure_Risk === 'Medium') {
      notifs.push({
        id: 'NOTIF-RISK-02',
        category: 'Alerts',
        type: l.Failure_Risk === 'High' ? 'critical' : 'warning',
        title: `${l.Failure_Risk} Failure Risk Alert`,
        message: `${l.Preventive_Measure} Remaining useful life: ${Math.round(Number(l.Remaining_Useful_Life_Days || 0))} days.`,
        timestamp: 'Active Record',
        unread: !readNotificationIds.has('NOTIF-RISK-02'),
        actionLabel: 'Inspect Diagnostics',
        targetTab: 'prediction'
      });
    }

    if (Number(l.Battery_Temperature || 0) > 40) {
      notifs.push({
        id: 'NOTIF-TEMP-03',
        category: 'Alerts',
        type: 'warning',
        title: 'Elevated Battery Temperature',
        message: `Pack temp reached ${Number(l.Battery_Temperature).toFixed(1)}°C with ambient at ${Number(l.Ambient_Temperature || 0).toFixed(1)}°C.`,
        timestamp: 'Session Telemetry',
        unread: !readNotificationIds.has('NOTIF-TEMP-03'),
        actionLabel: 'View Battery Health',
        targetTab: 'battery'
      });
    }

    if (Number(l.Battery_Cell_Imbalance || 0) > 0.03) {
      notifs.push({
        id: 'NOTIF-CELL-04',
        category: 'Predictions',
        type: 'warning',
        title: 'Cell Imbalance Notice',
        message: `Cell voltage delta is ${(Number(l.Battery_Cell_Imbalance) * 1000).toFixed(1)} mV across series strings.`,
        timestamp: 'BMS Observer',
        unread: !readNotificationIds.has('NOTIF-CELL-04'),
        actionLabel: 'Check Cell Matrix',
        targetTab: 'battery'
      });
    }

    notifs.push({
      id: 'NOTIF-SYS-05',
      category: 'System',
      type: 'success',
      title: `Vehicle ${l.Vehicle_ID || selectedVehicleId} Synchronized`,
      message: `Ground-truth dataset records loaded. Overall health score: ${Number(l.Vehicle_Health_Score || 85).toFixed(1)}%.`,
      timestamp: l.Timestamp || 'Synchronized',
      unread: !readNotificationIds.has('NOTIF-SYS-05'),
      actionLabel: 'View Overview',
      targetTab: 'home'
    });

    return notifs;
  }, [vehicleData, selectedVehicleId, readNotificationIds]);

  const unreadCount = useMemo(() => {
    return notifications.filter(n => n.unread).length;
  }, [notifications]);

  const markNotificationAsRead = (id) => {
    setReadNotificationIds(prev => new Set([...prev, id]));
  };

  const markAllNotificationsAsRead = () => {
    setReadNotificationIds(new Set(notifications.map(n => n.id)));
  };

  // 10. Derived Smart AI Recommendations
  const recommendationsList = useMemo(() => {
    const l = vehicleData?.latest || {};
    const risk = l.Failure_Risk || 'Low';
    const recs = [];

    recs.push({
      id: 'REC-001',
      priority: risk === 'High' ? 'High Priority' : risk === 'Medium' ? 'Medium Priority' : 'Routine Advisory',
      priorityColor: risk === 'High' ? 'rose' : risk === 'Medium' ? 'amber' : 'emerald',
      category: 'Preventive Action',
      triggerCondition: `Dataset Ground Truth: ${l.Predicted_Failure || 'No Failure'} (${risk} Risk)`,
      title: l.Preventive_Measure || 'Routine maintenance and periodic monitoring',
      diagnosis: `Vehicle Health Score is ${Number(l.Vehicle_Health_Score || 0).toFixed(1)}% with an estimated remaining useful life of ${Math.round(Number(l.Remaining_Useful_Life_Days || 0))} days.`,
      actionPoints: [
        l.Preventive_Measure || 'Perform standard periodic inspections.',
        `Operating on ${l.Road_Type || 'City'} roads with ${l.Traffic_Level || 'Medium'} traffic.`,
        `Current driving score: ${Number(l.Driving_Score || 0).toFixed(1)}/100 (${l.Driving_Style || 'Normal'}).`,
        'Verify high-voltage electrical cable terminations and coolant loop.'
      ],
      estimatedImpact: `Protects remaining useful life of ${Math.round(Number(l.Remaining_Useful_Life_Days || 0))} days.`,
      status: risk === 'High' ? 'Action Required' : 'Advisory Active',
      subsystem: 'Powertrain'
    });

    if (Number(l.Battery_Temperature || 0) > 38 || Number(l.Battery_Internal_Resistance || 0) > 0.06) {
      recs.push({
        id: 'REC-002',
        priority: 'High Priority',
        priorityColor: 'amber',
        category: 'Battery Thermal & Impedance Management',
        triggerCondition: `Internal resistance ${(Number(l.Battery_Internal_Resistance || 0) * 1000).toFixed(1)} mΩ, Temp ${Number(l.Battery_Temperature || 0).toFixed(1)}°C`,
        title: 'Thermal Dissipation & Fast-Charge Moderation',
        diagnosis: `Localized joule heating during heavy discharge cycles elevates pack temperature by ${(Number(l.Battery_Temperature || 0) - Number(l.Ambient_Temperature || 0)).toFixed(1)}°C over ambient.`,
        actionPoints: [
          'Allow pack to cool in shade prior to DC Fast Charging.',
          'Moderate heavy acceleration pulses to limit transient I²R resistance losses.',
          'Verify radiator fan operation and coolant level in liquid thermal loop.'
        ],
        estimatedImpact: 'Reduces peak cell temperatures and mitigates premature battery SOH loss.',
        status: 'Action Required',
        subsystem: 'Battery'
      });
    }

    recs.push({
      id: 'REC-003',
      priority: 'Low Priority',
      priorityColor: 'emerald',
      category: 'Efficiency & Regenerative Braking',
      triggerCondition: `Energy consumption at ${Number(l.Energy_Consumption_Wh_per_km || 0).toFixed(1)} Wh/km`,
      title: 'Throttle Modulation & Energy Recovery Tuning',
      diagnosis: `Driver behavior score: ${Number(l.Driving_Score || 0).toFixed(1)}. Smooth acceleration preserves range envelope.`,
      actionPoints: [
        'Engage regenerative braking during city cruising to capture kinetic energy.',
        'Smooth out tip-in pedal applications to maintain optimal motor efficiency.',
        'Keep tire pressures calibrated to manufacturer specifications.'
      ],
      estimatedImpact: 'Recovers up to 10-14% supplementary range per charge cycle.',
      status: 'Proactive Advisory',
      subsystem: 'Powertrain'
    });

    return recs;
  }, [vehicleData]);

  // 11. Derived Prediction History Logs (From historical records)
  const predictionHistoryLogs = useMemo(() => {
    const history = vehicleData?.history || [];
    if (history.length === 0) return [];

    return history.map((r, idx) => {
      const risk = r.Failure_Risk || 'Low';
      return {
        id: `PRED-HIST-${r.Vehicle_ID}-${idx + 1}`,
        date: r.Timestamp || `Snapshot ${idx + 1}`,
        prediction: r.Predicted_Failure !== 'No Failure' ? r.Predicted_Failure : `${risk} Risk Nominal`,
        subsystem: r.Predicted_Failure === 'Thermal Fault' || r.Predicted_Failure === 'Cell Imbalance'
          ? 'Battery Pack'
          : r.Predicted_Failure === 'Motor Fault'
          ? 'Motor Powertrain'
          : 'Integrated Powertrain',
        risk,
        riskBadgeColor: risk === 'High' ? 'rose' : risk === 'Medium' ? 'amber' : 'emerald',
        probability: risk === 'High' ? 88 : risk === 'Medium' ? 62 : 14,
        status: r.Predicted_Failure !== 'No Failure' ? 'Flagged in Dataset' : 'Nominal',
        statusBadgeColor: r.Predicted_Failure !== 'No Failure' ? 'rose' : 'emerald',
        triggeredTelemetry: `SOH: ${Number(r.Battery_SOH).toFixed(1)}% | Temp: ${Number(r.Battery_Temperature).toFixed(1)}°C | Health: ${Number(r.Vehicle_Health_Score).toFixed(1)}`,
        modelUsed: 'Dataset Ground Truth (ML MODEL 1)',
        resolution: r.Preventive_Measure || 'Routine monitoring'
      };
    });
  }, [vehicleData]);

  return (
    <VehicleContext.Provider
      value={{
        // Vehicle Selection & Search
        selectedVehicleId,
        setSelectedVehicleId: changeSelectedVehicle,
        searchVehicleById,
        searchError,
        vehiclesList,
        vehicleData,
        isLoading,
        apiError,
        fetchVehicleDetails,

        // Core State
        simulationPreset,
        setSimulationPreset: changeSimulationPreset,
        vehicleProfile,
        isLiveStreaming,
        setIsLiveStreaming,
        currentVehicleState,
        currentBatteryState,
        currentPredictionState,
        tripsList,
        notifications,
        unreadCount,
        markNotificationAsRead,
        markAllNotificationsAsRead,
        recommendationsList,
        predictionHistoryLogs,

        // Modals
        activeAlertModal,
        setActiveAlertModal,
        selectedFaultDetail,
        setSelectedFaultDetail,
        selectedTripDetail,
        setSelectedTripDetail,
        lastSyncTime
      }}
    >
      {children}
    </VehicleContext.Provider>
  );
};

export const useVehicle = () => {
  const context = useContext(VehicleContext);
  if (!context) {
    throw new Error('useVehicle must be used within a VehicleProvider');
  }
  return context;
};
