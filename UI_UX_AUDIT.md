# EV Guardian – Complete UI/UX Audit Report

**Audit Date:** December 28, 2026  
**Target Application:** EV Guardian (`http://localhost:3000/`, backed by Flask API on `http://localhost:5001/`)  
**Scope:** Complete inspection of all 14 views, 4 layout components, 11 common/module components, CSS/Tailwind styling, context state derivations, and live API responses (`/api/health`, `/api/vehicles`, `/api/vehicle/EV_0112`, `/api/simulate`).

> **Inspection Method & Limitation Note:**  
> Live backend and frontend servers were started and verified via HTTP (`Frontend HTTP: 200`, `/api/health` returning `dataset_loaded: true` with `15,000` records / `300` vehicles and `models_loaded: true`). Every React view, component, context file, stylesheet, and live JSON payload was inspected directly in source code.  
> **Limitation:** Live visual browser screenshot inspection via the `chrome_devtools` MCP server could not be performed because Google Chrome remote debugging (`DevToolsActivePort`) was unavailable in the host environment. Therefore, visual layout, overlap, and contrast issues documented below are derived from exact JSX, CSS, Tailwind utility classes, Recharts configurations, and live API data rather than rendered browser screenshots.

---

## 1. Overall UI Evaluation

### Honest Assessment
Right now, EV Guardian reads like an **engineering prototype / AI-generated sci-fi telemetry console** rather than a calm, trustworthy, real-world EV health platform (such as Rivian, Tesla, Volvo, or Geotab fleet diagnostics).

While the underlying functionality—connecting real CSV vehicle telemetry (`ev_guardian_middle_ground_final.csv`) to trained XGBoost and Isolation Forest models—is genuinely strong, the interface works against itself for ordinary users (young, middle-aged, or older drivers) and even makes professional reviewers work unnecessarily hard.

### What Makes It Look Complicated or AI-Generated
1. **Cyber-Neon / Glassmorphism Overload:**
   - Almost every container uses `.glass-panel`, `.glass-panel-glow`, `.glass-panel-amber`, or `.glass-panel-rose` (`src/index.css`) with `backdrop-filter: blur(12px–16px)`, colored translucent borders, and glowing box-shadows (`shadow-glow-cyan`, `shadow-glow-emerald`, `shadow-glow-amber`, `shadow-glow-rose` in `tailwind.config.js`).
   - Multiple elements pulse/ping simultaneously (`animate-ping`, `animate-pulse` on `DigitalTwinPipeline`, `HealthScore`, `RiskIndicator`, `Navbar` bell badge, `Sidebar` risk badge, `BottomNavigation` dot, `CellMatrixVisualizer` cells, `DemoControlBar` radio icon, `RealTimeMonitoringView` status dots). Constant motion creates visual anxiety rather than calm clarity.
2. **Excessive Monospace & Micro-Typography:**
   - `font-mono uppercase tracking-wider` is applied not just to IDs and units, but to page titles (`VEHICLE HEALTH MONITOR`, `PREDICTION HISTORY`), section headers, card titles, badges, and buttons.
   - Dozens of labels use `text-[9px]`, `text-[10px]`, and `text-[11px]` in low-contrast slate (`text-slate-400` / `text-slate-500` on `#0b0f19`–`#0f172a`), which is fatiguing and hard to read for middle-aged and older adults.
3. **Developer & ML-Pipeline Jargon in User-Facing Flows:**
   - A regular EV driver opening the dashboard is immediately confronted with `"CSV Dataset"`, `"Ground Truth"`, `"XGBoost R²=0.862"`, `"Isolation Forest"`, `"Nominal Inlier"`, `"CAN Bus 10Hz"`, `"Calman/Noise Filter"`, `"PINN Model v3.4"`, and `"SHAP Attribution"`.
   - Worse, prototype placeholder model names (`"LSTM / PINN Twin"` in `DigitalTwinPipeline.jsx`, `"LSTM Powertrain Observer"` and `"Markov Driving Behavior Observer"` in `VehicleContext.jsx`, `"PINN Model v3.4"` in `BatteryHealthView.jsx`) contradict the actual trained models (`XGBoost` and `Isolation Forest`).
4. **Heavy Chrome & Redundant Controls:**
   - On desktop, the user has **two stacked top bars** (`DemoControlBar` + `Navbar`), a **11-item left `Sidebar`**, and a **6-stage `DigitalTwinPipeline` stepper** before reaching actual vehicle health information.
   - `DemoControlBar` and `Navbar` both declare `sticky top-0` (`DemoControlBar.jsx` line 90 and `Navbar.jsx` line 23), causing the `Navbar` to slide underneath `DemoControlBar` when scrolling.
5. **High Information Repetition & Fragmented Navigation:**
   - Vehicle health score, battery SOH, temperature, failure risk, and preventive recommendations appear across `DemoControlBar`, `HomeDashboardView`, `VehicleHealthView`, `BatteryHealthView`, `AIPredictionView`, `RecommendationsView`, and `NotificationsView`—while **State of Charge (SOC)** (the #1 metric any EV owner checks first) is missing from the top 4 summary cards on the Home Dashboard.
6. **Silent Data/Chart Bugs Exposed by Real Dataset Diversity:**
   - Because the dataset contains both `Four-Wheeler` (~380 V, ~60 kWh) and `Two-Wheeler` (~72 V, ~4.7 kWh, like default `EV_0112`) vehicles, hardcoded Y-axis ranges in `BatteryHealthView.jsx` (`[350, 425]` V and `[50, 66]` kWh) break charts for two-wheelers, and mismatched chart keys (`predictedCapacity`, `baselineIdeal`) leave lines unrendered.

---

## 2. Page-by-Page Analysis

### Global Shell & Persistent Chrome (`App.jsx`, `DemoControlBar.jsx`, `Navbar.jsx`, `Sidebar.jsx`, `BottomNavigation.jsx`, `AlertModal.jsx`)
- **What is currently displayed:**
  - `DemoControlBar` (2 rows): `"CSV Dataset"` badge, Vehicle ID search input + button, active vehicle badge (`EV_0112`, risk pill, record count), `LOW RISK` / `MEDIUM RISK` / `HIGH RISK` quick-jump buttons, `10Hz Feed: LIVE` toggle, and `Inspect Alert` button.
  - `Navbar`: Hamburger button (mobile), glowing Zap brand mark + `"EV GUARDIAN DIGITAL TWIN"`, center vehicle status pill (`EV_0112`, type, capacity, `Online`, sync time), notification bell dropdown, and user profile pill (`Anish Sharma / Fleet Specialist`).
  - `Sidebar` (desktop): 11 links (`Home Dashboard`, `Vehicle Health`, `Battery Health`, `AI Fault Prediction` with pulsing risk badge, `Analytics`, `Real-Time Monitoring` with `⚡` badge, `Trip History`, `Recommendations`, `Prediction History`, `Notification Center` with unread badge, `Profile & Settings`), plus Collapse and Sign Out buttons.
  - `BottomNavigation` (mobile): 6 tabs (`Home`, `Vehicle`, `Battery`, `AI Fault`, `Live ML`, `Profile`).
  - Mobile slide-out drawer (`App.jsx` lines 97–135): Full-screen overlay listing all 11 routes.
- **What is good:**
  - Responsive breakpoints exist (`Sidebar` hidden below `lg`, `BottomNavigation` + hamburger drawer on mobile).
  - Flexible Vehicle ID search (`EV_0001`, `112`, `VEH050`) and risk quick-jump buttons make dataset testing convenient.
  - Notification bell shows a quick preview dropdown without forcing navigation.
- **What is confusing:**
  - **Sticky collision:** Both `DemoControlBar` (`z-40`) and `Navbar` (`z-30`) use `sticky top-0`. Scrolling causes `Navbar` to clip behind `DemoControlBar`.
  - **Mixed persona chrome:** `DemoControlBar` looks like a developer/evaluator toolbar (`CSV Dataset`, `Inspect Alert`, `10Hz Feed: LIVE`), yet it sits permanently at the very top of every screen above the brand header.
  - **11 overlapping sidebar items:** Users cannot easily tell the difference between `Home Dashboard`, `Vehicle Health`, `AI Fault Prediction`, `Real-Time Monitoring`, and `Analytics`, or between `AI Fault Prediction` and `Prediction History`.
  - **Misleading labels:** `10Hz Feed: LIVE` actually applies random +/- jitter every `2500 ms` (`0.4 Hz`) in `VehicleContext.jsx` (lines 138–149). `Navbar` hardcodes `"Fleet Specialist"` even when `user.role` is `"Powertrain Diagnostics Engineer"`.
- **What should be improved:**
  - Merge vehicle switching into a clean, single header control (dropdown + search) and demote demo/simulator tools (`LOW/MEDIUM/HIGH RISK`, `Inspect Alert`, fake jitter) into a collapsible "Demo Controls" drawer or dedicated Simulator section.
  - Group the 11 sidebar links into 5–6 clear primary destinations with plain-English names.
  - Fix sticky positioning (only one unified top bar should stick, or wrap both in a single sticky container).
- **What should be removed or simplified:**
  - Remove the `"CSV Dataset"` badge, `"DIGITAL TWIN"` eyebrow tag, `⚡` emoji badge in the sidebar, and the permanent `Inspect Alert` button from the primary user header.
  - Turn off pulsing/pinging animations on `Sidebar` badges, `BottomNavigation` dots, and `Navbar` notification bell unless a genuine unacknowledged critical fault is active.

---

### Home Dashboard (`src/views/HomeDashboardView.jsx`)
- **What is currently displayed (top to bottom):**
  1. `DigitalTwinPipeline` (6-stage horizontal technical pipeline card with pinging dot and latency).
  2. Dataset Alert Banner (`Ground Truth: High Risk`, alert title, preventive measure, CTA button).
  3. Core Top Section: Left `HealthScore` radial ring (`80.3%` for `EV_0112`, marked `CRITICAL RISK`) + Right 2×2 grid of `HealthCard`s (`Battery Health (SOH)`, `Motor Efficiency`, `Pack Temperature`, `Remaining Range`).
  4. `"Dataset Status & Trained ML Model Comparison"` card comparing CSV ground-truth fields vs XGBoost/Isolation Forest predictions + `"View Full AI Diagnostics"` CTA.
  5. `"Environmental, Road & Driving Context"` (6 small cards: Ambient Temp, Humidity, Road Type, Traffic Level, Road Slope, Driving Style).
  6. `"Live Vehicle Telemetry Parameters"` (`LiveParametersGrid`: 12 `SensorCard`s with progress bars and status pills).
  7. Two bottom shortcut cards (`Recorded Trips History`, `Smart Actionable Recommendations`).
- **What is good:**
  - Loading and empty/not-found states are handled cleanly (`HomeDashboardView.jsx` lines 53–84).
  - Clicking the 4 main `HealthCard`s navigates directly to relevant detail views (`battery`, `vehicle`, `analytics`).
  - Clear color coding (green/amber/red) for healthy, warning, and critical states.
- **What is confusing:**
  - **Buried core metrics:** The 6-stage `DigitalTwinPipeline` eats the entire top fold on desktop/mobile before the user sees whether their car is healthy or charged. Meanwhile, **Battery Charge (SOC %)** is buried in section 6 (`LiveParametersGrid`), not in the top 4 cards.
  - **Contradictory status signals (observed on default `EV_0112`):** `EV_0112` has `Vehicle_Health_Score: 80.3` and `Predicted_Failure: "No Failure"`, yet `Failure_Risk: "High"` causes the top banner to say `"HIGH FAILURE RISK"` and the `HealthScore` ring to display `80.3%` with `"● CRITICAL RISK"` in red. To a non-technical user, `80.3%` looks like a B-grade / good score, not a critical failure.
  - **Too much ML vs CSV comparison on Home:** Showing both `"Dataset Ground-Truth Values"` and `"Live ML Model Inference"` side-by-side on the Home page overwhelms drivers and belongs on an Diagnostics/Model Comparison tab.
  - **Misleading micro-copy:** `"10 Hz Live"` next to sensors updating every 2.5s; `LiveParametersGrid` uses a `0–450V` scale for `Battery_Voltage` and `0–400 km` for `Remaining Range`, making a 72V / 37 km Two-Wheeler look nearly empty on its progress bars.
- **What should be improved:**
  - Put a plain-language **Vehicle Status Summary + Overall Health + Battery Charge (SOC) + Remaining Range + Battery Health (SOH)** at the very top of the page.
  - Calibrate progress bar `min`/`max` dynamically by `Vehicle_Type` (`Two-Wheeler` vs `Four-Wheeler`).
  - Reconcile Health Score vs Failure Risk wording so users are not shown contradictory numbers (e.g., explain *why* risk is High even when health is 80%).
- **What should be removed or simplified:**
  - Remove `DigitalTwinPipeline` from the Home Dashboard (move to AI Diagnostics or an "About the System" section if needed for project demos).
  - Remove the CSV-vs-ML side-by-side comparison block and the 6-card Environmental grid from the default Home view; collapse the 12-sensor `LiveParametersGrid` into 4–6 key driver metrics with an optional `"Show all 12 sensors"` toggle.

---

### Vehicle Health (`src/views/VehicleHealthView.jsx`)
- **What is currently displayed:**
  - Header (`VEHICLE HEALTH MONITOR`, vehicle ID & type).
  - Top row: `HealthScore` ring (repeated from Home) + Motor Health panel (`PMSM` or `BLDC` title, efficiency %, 6 motor metric boxes: Motor Temp, Motor Speed/RPM, Motor Torque, Motor Current, Power Proxy, Inverter Efficiency, plus Aggressive Events footer).
  - Middle row: `Performance Health` card (5 rows) and `Operational & Behavioral Health` card (4 boxes: Driving Style, Thermal Balance, Road/Traffic/Slope, Harsh Accel/Braking).
  - Bottom: `"Motor Torque & Power Operating Envelope"` multi-line Recharts chart (Torque, Power, Efficiency vs RPM).
- **What is good:**
  - Adapts motor title based on `Vehicle_Type` (`Two-Wheeler` vs 4-Wheeler).
  - Combines motor electrical/thermal metrics with driving behavior context.
- **What is confusing:**
  - **Broken field:** Line 184 renders `{performanceMetrics.distanceTravelled}`, which is **undefined** in `VehicleContext.jsx` (lines 314–320), leaving an empty value next to `"Distance Travelled (Session)"`!
  - **Duplicate HealthScore ring:** Repeats the exact same `HealthScore` gauge from Home.
  - **Technical jargon without thresholds:** Terms like `"Power Proxy"` (`696.6 W`), `"CAN Stator Observer"`, and `"Specific Energy Rate"` give no indication of what is normal vs abnormal.
  - **Dual Y-axis line chart with mixed units:** Torque (Nm) and Power (kW) share the left axis while Efficiency (%) is on the right axis, sorted by RPM rather than time, which can look jagged and confusing to non-engineers.
- **What should be improved:**
  - Fix the missing `distanceTravelled` value in `VehicleContext.jsx`.
  - Add clear status pills (`Normal` / `Elevated` / `High`) and plain-English helper descriptions (e.g., `"Motor Temperature: 30.3°C (Normal operating range: 20–65°C)"`).
  - Replace the duplicate `HealthScore` gauge with a concise **Motor & Powertrain Summary** card.
- **What should be removed or simplified:**
  - Remove `"CAN Stator Observer"` and `"Power Proxy"` (or explain power in `kW` with plain context).
  - Simplify the chart to 1–2 clear metrics or move the RPM-torque envelope under an expandable "Technical Chart" section.

---

### Battery Health (`src/views/BatteryHealthView.jsx` + `src/components/modules/CellMatrixVisualizer.jsx`)
- **What is currently displayed:**
  - Header (`BATTERY HEALTH MONITOR`).
  - Top Summary Card: Large SOH % (`80.4%`) + badge, 4 quick KPIs (`SOC`, `Pack Temp`, `Internal Impedance`, `Cell Delta`), and 8 secondary battery telemetry boxes (`Usable Capacity`, `Pack Voltage`, `Discharge Current`, `Cumulative Cycles`, `Fast Charge Duration`, `Thermal Loop State`, `Cell Chemistry`, `Configuration`).
  - `"AI Battery Electrochemical Diagnostics"` card (summary, 3 bullet points, recommendation).
  - `CellMatrixVisualizer`: 16-cell grid (`C-01` to `C-16`) showing per-cell voltage and temperature.
  - 5 Recharts visualizations: SOC Trajectory, Battery Temperature Profile (with `45°C` reference line), Pack Voltage Stability, Current Flow Dynamics, and Long-Term Battery Degradation & Forecast.
- **What is good:**
  - Strong logical grouping of battery KPIs at the top.
  - Temperature chart clearly shows a `"Warning Limit 45°C"` reference line—this is one of the best visual practices in the app.
  - `CellMatrixVisualizer` has a clear legend (Nominal / Sag / Overheat).
- **What is confusing & broken:**
  - **Broken Y-axis domains for Two-Wheelers:** Chart 3 (`Pack Voltage Stability`) hardcodes `domain={[350, 425]}` (`BatteryHealthView.jsx:278`) and Chart 5 (`Battery Capacity Degradation`) hardcodes `domain={[50, 66]}` (`BatteryHealthView.jsx:318`). For a 72V / 4.7 kWh Two-Wheeler like `EV_0112`, the data sits far below the visible Y-axis!
  - **Broken data keys in Chart 5:** `BatteryHealthView.jsx` (lines 320–322) plots `actualCapacity`, `predictedCapacity`, and `baselineIdeal`, whereas `VehicleContext.jsx` (lines 407–412) only provides `actualCapacity`, `designCapacity`, and `soh`—so two of the three lines never render!
  - **Synthetic/static assumptions:** `VehicleContext.jsx` hardcodes `"Lithium Iron Phosphate (LiFePO4 / LFP)"`, `"Active Liquid Glycol Thermal Loop"` (for 4W), and `"PINN Model v3.4"` badge regardless of actual vehicle data; the 16-cell matrix synthesizes cell variations (`Math.sin(i)` / `Math.cos(i)` and always penalizes cells `C-07` and `C-08`), which looks real even though the CSV only contains pack-level averages.
  - **Overwhelming density:** Showing 12 KPI boxes + AI diagnostics + 16 cell tiles + 5 charts on one scrolling page is exhausting for a casual user.
- **What should be improved:**
  - Replace hardcoded Y-axis domains with `domain={['auto', 'auto']}` (or padded min/max) and align Chart 5 `dataKey`s (`actualCapacity`, `designCapacity`).
  - Label the 16-cell matrix transparently as an *estimated cell-balance visualization* (or simplify to a single **"Cell Balance: Good / Imbalanced (35 mV spread)"** indicator with an optional drill-down).
  - Translate `"Internal Impedance (76.6 mΩ)"` and `"Cell Delta (35.1 mV)"` into plain health status badges (`Normal` / `Watch` / `Service Needed`).
- **What should be removed or simplified:**
  - Collapse the 5 charts behind clean tabs (`Charge & Range`, `Temperature`, `Voltage & Current`, `Long-Term Health`) — notice `activeChartTab` state was actually declared on line 33 of `BatteryHealthView.jsx` (`const [activeChartTab, setActiveChartTab] = useState('all')`) and never used!
  - Remove `"PINN Model v3.4"` and `"Electrochemical Digital Twin"` jargon.

---

### AI Fault Prediction (`src/views/AIPredictionView.jsx` + `src/components/modules/FaultDetailModal.jsx`)
- **What is currently displayed:**
  - Header with `RiskIndicator` pill (`HIGH RISK (88%)`).
  - `DigitalTwinPipeline` stepper (again).
  - Side-by-side comparison cards: `1. Dataset-Provided Values (Ground Truth)` vs `2. Trained ML Model Inferences (ML MODEL 1)` with XGBoost R²/Accuracy metrics and Isolation Forest anomaly score.
  - 4 fault domain cards (`Battery Fault Risk`, `Motor Fault Risk`, `Performance & Range Risk`, `Operational & Behavioral Risk`), each with progress bar, abnormal parameter tags, and `"View Details"` button opening `FaultDetailModal` (with SHAP-style attribution bars and model latency metadata).
  - Bottom 3-column `"Trained Machine Learning Model Architecture (ML MODEL 1)"` card.
- **What is good:**
  - Breaking down risk into 4 intuitive subsystems (Battery, Motor, Range/Performance, Driving Behavior) is a helpful mental model.
  - `FaultDetailModal` clearly highlights *which* parameters are abnormal and gives a recommended action.
- **What is confusing:**
  - **Inconsistency between Overall Risk, Model Predictions, and Subsystem Cards:**
    - `overallRisk.probability` (`88%`, `62%`, `14%`) is **hardcoded** in `VehicleContext.jsx:441` based on `Failure_Risk` (`High`/`Medium`/`Low`), while Card B (`XGBoost Classifier Probabilities`) shows actual probabilities (which might disagree, e.g., `Low` 75% vs `High` 25%).
    - Subsystem card `motor` shows `"LSTM Powertrain Observer"`, `performance` shows `"Physics-Informed Energy Twin"`, and `operational` shows `"Markov Driving Behavior Observer"` (`VehicleContext.jsx:529–585`), contradicting the XGBoost + Isolation Forest architecture stated right above and below them.
    - `featureImportance` values for Motor, Performance, and Operational faults (`24%`, `16%`, `10%`, etc.) are hardcoded constants, not computed SHAP values.
  - **Too developer-centric:** A regular user does not understand `R² = 0.862`, `AUC = 0.927`, `Nominal Inlier`, or `Score: 0.0293`.
- **What should be improved:**
  - Separate **Driver Summary** (What might go wrong? How serious is it? What should I do?) from an optional **"Technical / Model Details"** accordion for engineers/evaluators.
  - Ensure all probabilities, model names, and feature drivers accurately reflect the real backend predictions (or clearly mark heuristic subsystem scores).
- **What should be removed or simplified:**
  - Remove the duplicate `DigitalTwinPipeline` stepper.
  - Move `R²`, `AUC`, and `"ML MODEL 1/models_final"` file paths into an expandable "Model Info" drawer.

---

### Real-Time Monitoring (`src/views/RealTimeMonitoringView.jsx`)
- **What is currently displayed:**
  - Header with API connection pill, profile selector (`Healthy / Warning / Critical`), `Start Stream` button, and manual refresh button.
  - On initial load: an empty state instructing users to run `cd backend && pip install ... && python app.py` and click `"Start Stream"`.
  - Once started: 6 status cards, Hero AI Prediction card (with its own custom SVG health ring, 4 prediction badges, and recommended action), 12 `MetricCard`s, 6 charts (`Health & SOH Trend`, `Temperature Monitoring`, `Failure Risk Distribution` PieChart, `Vehicle Performance Radar` RadarChart, `Estimated Range & Speed`, `Failure Probability Trend` stacked area), 5 ML Model info cards, and a scrollable 44-feature `"Raw Sensor Data Feed"` table (`Hour_sin`, `Hour_cos`, `Motor_Power_Proxy`, etc.).
- **What is good:**
  - Uses actual live backend `/api/simulate` + trained ML models (`XGBoost`, `Isolation Forest`) cleanly with clear error banners if the API is down.
  - Good visual feedback on connection status and stream interval (`3s interval`).
- **What is confusing:**
  - **Disconnected from selected vehicle:** Ignores the vehicle selected in `DemoControlBar` (`EV_0112`) and generates random synthetic readings via `/api/simulate?profile=...`. Users expect "Real-Time Monitoring" to monitor *their* selected vehicle.
  - **Empty initial state:** Requires clicking `"Start Stream"` before anything renders, and shows terminal setup commands (`pip install -r requirements.txt`) to end users.
  - **Overwhelming chart/table sprawl:** 6 heterogeneous charts (including a Radar chart and Pie chart alongside dual-axis line charts and stacked area charts) + 12 cards + 5 model cards + 44 raw ML engineered features on one screen.
  - **Redundant Health Ring:** Builds a second custom SVG health ring instead of reusing `HealthScore.jsx`.
- **What should be improved:**
  - Auto-load one initial reading (or tie directly to the selected vehicle) so the page is immediately useful on visit.
  - Keep 2–3 essential live charts (e.g., Health & Temperature, Speed & Range) and tuck raw 44-feature telemetry behind an `"Advanced / Raw Telemetry"` toggle.
- **What should be removed or simplified:**
  - Remove the Radar chart (hard for non-technical users to interpret), the 44-row engineered feature table (`Hour_sin`, `Hour_cos`) from the default view, and terminal setup instructions from the empty state.

---

### Analytics (`src/views/AnalyticsView.jsx`)
- **What is currently displayed:**
  - Header with `Recent 10` / `Recent 25` / `All History` filter pills.
  - 4 summary KPI cards (`Estimated Range`, `Avg Speed (Session)`, `Avg Energy/km`, `Driving Score`).
  - Section 1 (4 charts): Speed Dynamics, Acceleration Profile (with `2.5` / `-2.5` reference lines), Specific Energy Consumption BarChart, Road Slope AreaChart.
  - Section 2 (1 chart): Historical Estimated vs Projected Delivered Range.
  - Section 3 (1 chart): Ambient Temperature & Humidity Correlation (dual Y-axis).
- **What is good:**
  - Time-window filter (`Recent 10`, `Recent 25`, `All History`) cleanly updates all charts via `useMemo`.
  - Good separation into Driving, Range, and Environmental sections.
- **What is confusing:**
  - **Synthetic "Delivered Range":** Line 77 computes `actualDelivered = estRange * (Driving_Score / 88)` — it is a formula derived from `Estimated_Range`, not an independent measurement, yet it's presented as `"Delivered Range (km)"`.
  - **Summary cards show latest single snapshot, not filtered period averages:** Even if you switch between `Recent 10` and `All History`, the 4 summary cards (`Avg Speed (Session)`, `Avg Energy/km`) only show `latest` record values.
  - **Duplicate charts with Battery Health:** Both `AnalyticsView` and `BatteryHealthView` render long stacks of small Recharts graphs with `text-[10px]` ticks and no clear takeaway sentence ("What does this chart tell me?").
- **What should be improved:**
  - Compute the 4 top KPI cards from `filteredHistory` averages so they dynamically reflect the selected range.
  - Add a plain-English summary takeaway per chart (e.g., `"Average energy use: 142 Wh/km — Efficient"`).
- **What should be removed or simplified:**
  - Simplify from 6 charts down to 3–4 high-value charts (Range & Energy Efficiency, Speed & Driving Behavior, Environmental Impact), and remove `Road Slope` unless correlated with energy drain.

---

### Trip History (`src/views/TripHistoryView.jsx` + `src/components/modules/TripDetailModal.jsx`)
- **What is currently displayed:**
  - Header showing total trips (`50 Trips` for default vehicle).
  - Vertical list of 50 clickable trip cards (`Trip 01` … `Trip 50`) displaying date/timestamp, origin/destination (`"Mixed Sector → High Traffic Zone"`), Nominal vs Anomaly badge, Distance, Rate (`Wh/km`), and Battery Used (`%`).
  - Clicking opens `TripDetailModal`: 4 primary cards, 4 secondary cards, synthetic 5-point Speed & Elevation area chart, and Trip Anomaly Log.
- **What is good:**
  - Master-detail interaction (clean card list → detail modal) keeps the list scannable.
  - Anomaly badges on individual entries help spot problematic sessions quickly.
- **What is confusing:**
  - **Every CSV snapshot is disguised as a "Trip":** `VehicleContext.jsx` (lines 601–649) maps all 50 chronological CSV rows into trips with fabricated origin/destination names (`"Urban Sector → Medium Traffic Zone"`), hardcoded `175 Wh/km` threshold, and synthetic 5-point elevation/speed curves (`0, 25%, 50%, 75%, 100%`).
  - **50 unpaginated cards:** Scrolling through 50 nearly identical cards with no filter (All / Anomalies Only) or search is tedious.
  - **Minor typo in `TripDetailModal.jsx:127`:** Heading reads `"Trip Anomaly & Anomaly Log"`.
- **What should be improved:**
  - Add filters (`All Sessions`, `Flagged Only`) and pagination or date grouping.
  - Label records accurately as **Driving Sessions / Telemetry Logs** rather than fabricated origin-to-destination routes.
  - Fix `"Trip Anomaly & Anomaly Log"` typo.
- **What should be removed or simplified:**
  - Remove fabricated `"Sector → Traffic Zone"` labels and synthetic 5-point elevation curves; show actual logged session metrics instead.

---

### Smart Recommendations (`src/views/RecommendationsView.jsx`)
- **What is currently displayed:**
  - Header with `"AI Prescriptive Engine Active"` badge.
  - 2–3 large cards prioritized by color (`High Priority` / `Medium Priority` / `Routine Advisory` / `Low Priority`), each showing Subsystem, Title, Trigger condition, Status pill, Root Cause Diagnosis box, 3–4 Prescribed Actions, Estimated Impact, and `"Verify Telemetry"` button.
- **What is good:**
  - Action-oriented layout: clearly explains *what* to do and *why* (Expected Impact).
  - Direct `"Verify Telemetry"` shortcut links back to Battery or Vehicle Health.
- **What is confusing:**
  - **Overlap with Home Alert & AI Prediction:** The top recommendation repeats the exact same `Preventive_Measure` already shown on Home, Battery Health, and AI Fault Prediction, wrapped in heavy technical wording (`"joule heating"`, `"transient I²R resistance losses"`, `"tip-in pedal applications"`).
  - **Missing user state:** Users cannot mark a recommendation as "Done / Acknowledged" or "Scheduled for Service".
- **What should be improved:**
  - Rewrite recommendations in clear, everyday language (e.g., `"Let the battery cool before fast charging"` instead of `"Moderate heavy acceleration pulses to limit transient I²R resistance losses"`).
  - Add simple action states (`Mark as Done` / `Remind Later`) or merge Recommendations directly into a unified **Health & Maintenance** view.
- **What should be removed or simplified:**
  - Remove `"Trigger: ..."` italic technical quotes and `"AI Prescriptive Engine Active"` badge.

---

### Prediction History (`src/views/PredictionHistoryView.jsx`)
- **What is currently displayed:**
  - Header with total records (`50 Records`).
  - Search bar + Risk Level dropdown (`All Levels`, `High Risk`, `Medium Risk`, `Low Risk`).
  - 6-column table (`Date & Time`, `Predicted Anomaly`, `Subsystem`, `Risk Level`, `Probability`, `Status / Resolution`).
- **What is good:**
  - Clean search and risk-level filtering.
  - Inline probability progress bar makes risk percentages easy to scan.
- **What is confusing:**
  - **Desktop-only table layout on mobile:** Despite the comment `{/* Prediction History Table (Desktop) & Card List (Mobile) */}`, there is no mobile card list—small screens rely solely on horizontal table scrolling (`overflow-x-auto`), hiding columns off-screen.
  - **Hardcoded probabilities (`88%`, `62%`, `14%`):** `VehicleContext.jsx:789` assigns fixed probabilities instead of actual historical confidence scores, and lists `modelUsed: 'Dataset Ground Truth (ML MODEL 1)'` without showing it in the table.
  - **Duplicate navigation slot:** Having both `AI Fault Prediction` and `Prediction History` as separate top-level sidebar routes fragments a single workflow.
- **What should be improved:**
  - Add a true responsive card view on mobile (`md:hidden`) and keep the table for `md+`.
  - Consider merging Prediction History as a `"Past Predictions"` tab inside `AI Fault Prediction` (or `Maintenance & History`).
- **What should be removed or simplified:**
  - Simplify table columns to 4–5 clear fields: `Date`, `Finding`, `Risk`, `Recommended Action`.

---

### Notification Center (`src/views/NotificationsView.jsx`)
- **What is currently displayed:**
  - Header with `"Mark All Read"` button.
  - 5 category filter pills (`All`, `Alerts`, `Predictions`, `Maintenance`, `System`).
  - List of notification cards (2–5 items generated dynamically from the selected vehicle's latest state), each with icon, `[Category]` prefix, title, message, timestamp, and action button.
- **What is good:**
  - Clear unread indicator, working `"Mark All Read"`, and direct deep-links (`Inspect Fault Details`, `View Battery Health`).
- **What is confusing:**
  - **Always-empty `"Maintenance"` tab:** `VehicleContext.jsx` only creates notifications under `Predictions`, `Alerts`, and `System`, never `Maintenance`—so clicking `Maintenance` always displays an empty state.
  - **Notification badge alarmism:** Even when a vehicle has zero issues, `NOTIF-SYS-05` (`"Vehicle Synchronized"`) starts unread, causing a pulsing red badge (`1`) on the `Navbar` bell icon! A pulsing red badge for a routine sync message trains users to ignore alerts.
- **What should be improved:**
  - Only count `Alerts` and `Predictions` (warnings/critical notices) toward the red/amber bell badge; keep routine sync messages neutral/read.
  - Remove the unused `Maintenance` filter pill or populate real maintenance reminders.
- **What should be removed or simplified:**
  - Remove `[CATEGORY]` bracketed monospace prefixes and excessive glow borders on unread cards.

---

### Profile & Settings (`src/views/ProfileSettingsView.jsx`)
- **What is currently displayed:**
  - User profile card (avatar, name, email, inline Edit Profile form for Name/Role/Organization).
  - 2-column Vehicle Specifications & Battery Pack Parameters cards (with `"Edit Vehicle"` link to `VehicleSetupView`).
  - Application & Telemetry Settings card: Push Notifications toggle, Measurement Unit System dropdown (`Metric` / `Imperial`), Anomaly Detection Sensitivity dropdown (`2.5-Sigma`, `3-Sigma`, `4-Sigma`), and `"Sign Out of EV Guardian"` button.
- **What is good:**
  - Clean layout (`max-w-5xl`), straightforward profile editing with `"Preferences Saved Successfully"` confirmation toast.
- **What is confusing & broken:**
  - **Non-functional settings controls:** Toggling Push Notifications, switching `Metric` to `Imperial (miles, °F, Wh/mi)`, or changing `Anomaly Detection Sensitivity` only updates local component state (`ProfileSettingsView.jsx:31–33`)—none of those settings affect any numbers, units, or alerts anywhere in the app!
  - **Broken `"Edit Vehicle"` flow:** Clicking `"Edit Vehicle"` opens `VehicleSetupView`, which calls `setVehicleProfile(form)` on submit (`VehicleSetupView.jsx:42`). However, `VehicleContext.jsx` **never exports `setVehicleProfile`** (it computes `vehicleProfile` via `useMemo`), causing a runtime `TypeError: setVehicleProfile is not a function` when saved!
  - **Hardcoded battery/thermal specs:** Displays `"Active Glycol Liquid Cooling"` and `"LiFePO4 (LFP)"` even when viewing a Two-Wheeler.
- **What should be improved:**
  - Either wire Unit System (`Metric` / `Imperial`) and Notifications toggle to global context so they genuinely work, or remove fake settings controls.
  - Fix or replace `"Edit Vehicle"` with a working vehicle switcher / profile editor.
- **What should be removed or simplified:**
  - Remove `"Electrochemical Twin"`, `"Verified Telematics Key"`, and `"Autoencoder reconstruction error trigger threshold"` (there is no Autoencoder in the backend; it uses Isolation Forest).

---

### Authentication & Onboarding (`LoginView.jsx`, `RegisterView.jsx`, `VehicleSetupView.jsx`)
- **What is currently displayed:**
  - `LoginView`: Centered card over grid background with ambient blurred cyan/blue circles, pre-filled email/password, `"Login to Digital Twin"` button, `"Instant Demo Access"` (`Fleet Engineer` / `EV Owner`), `"Forgot Password?"` modal (using browser `alert()`), and `"ISO 26262 ASIL-D Compliant Architecture"` footer badge.
  - `RegisterView`: Standard 4-field signup form redirecting to `VehicleSetupView`.
  - `VehicleSetupView`: 2-column vehicle setup form + `"Live Preview"` card with dataset vehicle dropdown (`300 Available`).
- **What is good:**
  - Clean, centered auth forms with quick demo buttons for testing.
- **What is confusing & broken:**
  - **Auto-logged in by default:** `AuthContext.jsx` initializes `isAuthenticated = true`, so users never see Login/Setup unless they click Sign Out.
  - **Misleading compliance claim:** `LoginView` footer claims `"ISO 26262 ASIL-D Compliant Architecture"`—a functional safety certification standard for automotive hardware/firmware that does not apply to a prototype React/Flask dashboard.
  - **Runtime crash in `VehicleSetupView`:** As noted above, submitting `VehicleSetupView` calls undefined `setVehicleProfile(form)` (`VehicleSetupView.jsx:42`), throwing a `TypeError` and blocking completion.
  - **Browser `alert()`:** Forgot Password modal uses native `alert('Reset link sent to ...')`.
- **What should be improved:**
  - Fix `VehicleSetupView` submission (`setVehicleProfile` missing in `VehicleContext.jsx`) and replace `alert()` with an inline confirmation message.
  - Use plain, accurate footer text and remove exaggerated safety/compliance claims.

---

## 3. UI Problems Summary Table

| Page/Component | Identified Problem | Why It Is a Problem | Recommended Improvement | Priority |
|---|---|---|---|---|
| `DemoControlBar.jsx` & `Navbar.jsx` | Both bars use `sticky top-0` (`z-40` vs `z-30`) | When scrolling, the `Navbar` clips behind `DemoControlBar` and `Sidebar` (`top-24`) collides awkwardly | Combine into a single sticky header or remove `sticky` from `DemoControlBar` | High |
| `HomeDashboardView.jsx` | `DigitalTwinPipeline` (6-stage ML stepper) sits at the very top of the dashboard | Pushes actual vehicle health and battery info down; overwhelms ordinary users with technical jargon (`Kalman`, `PINN`) | Remove from Home Dashboard or move into an optional "How It Works" / Diagnostics info drawer | High |
| `HomeDashboardView.jsx` & `VehicleContext.jsx` | State of Charge (SOC %) is missing from the top 4 KPI cards; Health Score (80.3%) contradicts `"CRITICAL RISK"` badge | First-time drivers look for battery charge % first; seeing `80.3%` next to `"CRITICAL RISK"` is contradictory and confusing | Promote Battery Charge (SOC) to a top KPI card and align Health Score vs Risk explanation | High |
| `BatteryHealthView.jsx` | Voltage chart (`domain={[350, 425]}`) and Degradation chart (`domain={[50, 66]}`) use hardcoded 4-wheeler ranges + mismatched keys (`predictedCapacity`, `baselineIdeal`) | Default `EV_0112` (Two-Wheeler, 72V, 4.7 kWh) plots completely off-chart, and 2 of 3 degradation lines never render | Use dynamic `domain={['auto', 'auto']}` and match `VehicleContext` keys (`actualCapacity`, `designCapacity`) | High |
| `VehicleSetupView.jsx` & `VehicleContext.jsx` | Calls `setVehicleProfile(form)` which is not exported by `VehicleContext` | Submitting Vehicle Setup or editing vehicle from Profile throws a runtime `TypeError` | Export a working `updateVehicleProfile` / `setVehicleProfile` handler or route edits to vehicle selection | High |
| `VehicleHealthView.jsx` | Renders `{performanceMetrics.distanceTravelled}` which is `undefined` | Displays an empty value next to `"Distance Travelled (Session)"` | Add `distanceTravelled` to `performanceMetrics` in `VehicleContext.jsx` | High |
| `Sidebar.jsx` & `App.jsx` | 11 top-level navigation items with overlapping scope (`Home`, `Vehicle`, `Battery`, `AI Prediction`, `Analytics`, `Real-Time`, `Trips`, `Recommendations`, `Prediction History`, `Notifications`, `Profile`) | Causes decision paralysis; users struggle to locate where to check health vs alerts vs history | Consolidate into 5–6 clear sections (Overview, Battery, Powertrain, Diagnostics & Alerts, Trips, Settings) | High |
| `index.css` & `tailwind.config.js` | Heavy glassmorphism (`blur(16px)`), neon glows (`shadow-glow-*`), grid overlays, and widespread `animate-ping`/`animate-pulse` | Creates an overly AI-generated, tiring visual style and false sense of constant emergency | Switch to clean, flat/lightly elevated cards with subtle borders; reserve animation strictly for active critical errors | High |
| `Navbar.jsx` & `VehicleContext.jsx` | Notification bell shows a pulsing red badge for routine `"Vehicle Synchronized"` system messages | Causes alert fatigue; users assume an emergency when everything is normal | Only count actionable warnings/critical alerts in the unread error badge | Medium |
| `ProfileSettingsView.jsx` | Unit System (`Metric/Imperial`), Push Notifications toggle, and Sensitivity dropdown do nothing globally | Misleads users into thinking units or alert thresholds changed when nothing updates | Connect preferences to `VehicleContext` (unit conversion) or remove non-functional controls | Medium |
| `RealTimeMonitoringView.jsx` | Ignores selected vehicle in `DemoControlBar`, starts on an empty screen with CLI setup commands, and renders a 44-row raw ML feature table | Confuses users who selected `EV_0112` elsewhere; exposes raw ML features (`Hour_sin`, `Hour_cos`) | Link to selected vehicle or clearly label as "Simulation Sandbox"; hide raw features behind an Advanced toggle | Medium |
| `DemoControlBar.jsx` & `HomeDashboardView.jsx` | Labels random 2.5s (`0.4 Hz`) jitter as `"10 Hz Live"` and mixes `"CSV Dataset"` / `"Ground Truth"` labels into main UI | Misrepresents actual update rate and leaks academic/testing terminology to end users | Rename to `"Live Simulation"` (or accurate interval) and move dataset/demo controls out of primary user chrome | Medium |
| `LiveParametersGrid.jsx` & `VehicleContext.jsx` | Progress bar `min`/`max` (`40–450V`, `0–400 km`) are static 4-wheeler bounds; `motorRpm` lacks a dedicated icon mapping | Makes Two-Wheeler voltage/range gauges look artificially depleted (`~8%`) | Scale gauge bounds dynamically based on `Vehicle_Type` and design capacity | Medium |
| `PredictionHistoryView.jsx` | Wide 6-column table has no mobile card layout despite code comments | Poor mobile readability; columns require horizontal scrolling | Add a stacked card layout for screens below `md` | Medium |
| `TripHistoryView.jsx` & `TripDetailModal.jsx` | Displays 50 unpaginated rows as fabricated `"Sector → Zone"` trips with synthetic elevation curves and a `"Trip Anomaly & Anomaly Log"` typo | Misleading route labels, tedious scrolling, and visible text bug | Label as `"Driving Sessions"`, add anomaly filter/pagination, and fix the heading typo | Medium |
| `BatteryHealthView.jsx` | Unused `activeChartTab` state; 5 stacked charts + 16 cell tiles + 12 KPIs on one page | Extreme scroll depth and cognitive load on both desktop and mobile | Use tabs to show 1–2 charts at a time and summarize cell balance above the fold | Medium |
| `NotificationsView.jsx` | `"Maintenance"` filter pill exists, but no notifications ever use `category: 'Maintenance'` | Clicking `"Maintenance"` always results in an empty state | Remove the unused tab or generate maintenance reminders from `Preventive_Measure` | Low |
| `AIPredictionView.jsx` & `DigitalTwinPipeline.jsx` | Claims `"LSTM / PINN Twin"`, `"Markov Observer"`, and `"Autoencoder"` while backend runs XGBoost & Isolation Forest | Technical inconsistency undermines credibility with technical reviewers | Standardize all model references to match the actual backend models (`XGBoost` & `Isolation Forest`) | Low |
| `LoginView.jsx` | Claims `"ISO 26262 ASIL-D Compliant Architecture"` and uses native `alert()` for password reset | Unsubstantiated automotive safety claim and dated browser popup | Replace with accurate product tagline and inline feedback state | Low |
| Global Typography (`src/views/*`, `src/components/*`) | Extensive use of `text-[9px]`–`text-[11px]`, all-caps `font-mono` headings, and `text-slate-400/500` on dark backgrounds | Hurts readability for middle-aged/older users and weakens visual hierarchy | Use minimum `12px–14px` body/label sizes, sentence-case `Inter` headings, and higher-contrast text (`#CBD5E1` / `#E2E8F0`) | High |

---

## 4. Dashboard Redesign Recommendations

The Home Dashboard (`HomeDashboardView.jsx`) should answer **four questions in under 5 seconds** for any user regardless of age or technical background:
1. **Is my vehicle safe to drive right now?**
2. **How much battery charge and range do I have?**
3. **Is anything wrong or needing maintenance soon?**
4. **What should I do next?**

### Recommended Page Structure (Top to Bottom)

1. **Compact Vehicle Selector & Status Bar (Single Row):**
   - Vehicle selector (`EV_0112 • Two-Wheeler • 4.7 kWh`), last updated timestamp, and a subtle `"Demo Tools"` button (collapsed by default) to house risk preset jumps and simulation toggles.
2. **Hero Status Banner (Conditional & Plain-Language):**
   - **Healthy:** Calm green/neutral banner — *"All systems are healthy. No service needed."*
   - **Warning:** Clear amber banner — *"Attention needed: Battery temperature is higher than normal. Avoid fast charging and schedule a check."*
   - **Critical:** Prominent red banner — *"Action required: High fault risk detected. Schedule a service inspection soon."* + single clear CTA (`See Details`).
3. **Top Summary Row (4 Essential Cards — Equal Hierarchy):**
   - **Card 1: Overall Vehicle Health** — Score (`80 / 100`) with plain label (`Good` / `Fair` / `Needs Attention`) and short 1-line explanation (reconciling health score and risk level).
   - **Card 2: Battery Charge (SOC)** — Current charge (`59.8%`) with simple horizontal progress bar and charging status (`Not Charging` / `Charging`).
   - **Card 3: Estimated Range** — Clear distance (`37.6 km`) with efficiency context (`62 Wh/km — Efficient`).
   - **Card 4: Battery Condition (SOH) & Temp** — Battery lifespan (`80.4% SOH`) and temperature (`42.8°C — Slightly Warm`).
4. **Simple Diagnostic & Action Summary (2-Column Section):**
   - **Left: Subsystem Health Checklist** — Simple 3-row status list (`Battery`, `Motor`, `Driving & Efficiency`) with clear `Healthy` / `Warning` / `Critical` badges and a `"View Details"` link.
   - **Right: Recommended Next Steps** — Top 1–2 plain-language actions from `Preventive_Measure` (no R², AUC, or Isolation Forest scores on the Home screen; provide an `"Engineering / ML View"` link to `AIPredictionView` for technical users).
5. **Key Live Metrics (Simplified 6-Card Grid + Expandable Details):**
   - Show 6 driver-friendly parameters by default: `Speed`, `Pack Voltage`, `Battery Temp`, `Motor Temp`, `Energy Use`, `Distance Today`.
   - Hide the remaining technical metrics (`Acceleration`, `Slope`, `Motor RPM`, `Current`) behind a clean `"Show all sensor readings"` toggle.

---

## 5. Recommended Design System

> **Note:** The following design system guidelines are optional design recommendations aimed at transforming EV Guardian from a neon cyber-prototype into a clean, automotive-grade platform.

### 1. Colour Palette (Clean Dark or Crisp Neutral Automotive Theme)
If keeping a dark automotive theme (or offering a light mode toggle):
- **Primary Background:** `#0B111A` (deep charcoal slate, avoid pure void `#070b12` with neon grids)
- **Card / Surface:** `#131C2B` (solid, matte surface with `1px solid #233044` border—no blur/glassmorphism)
- **Elevated / Hover Surface:** `#192436`
- **Primary Text:** `#F8FAFC` (high-contrast off-white)
- **Secondary Text:** `#CBD5E1` (for descriptions/labels — avoid low-contrast `#64748b` for readable text)
- **Muted / Metadata:** `#94A3B8`
- **Brand Primary Accent:** `#0284C7` or `#0EA5E9` (refined automotive sky/steel blue instead of electric neon `#00f2fe`)
- **Semantic Status Colors (used consistently, always paired with icons + text):**
  - **Healthy:** `#10B981` background tint `rgba(16, 185, 129, 0.12)`, text `#34D399`
  - **Warning:** `#F59E0B` background tint `rgba(245, 158, 11, 0.12)`, text `#FBBF24`
  - **Critical:** `#EF4444` background tint `rgba(239, 68, 68, 0.12)`, text `#F87171`

### 2. Typography
- **Primary UI Font:** `Inter`, system sans-serif for **all** headings, labels, navigation, and body copy.
- **Monospace Font (`JetBrains Mono`):** Use **only** for tabular numbers (`tabular-nums`), Vehicle IDs (`EV_0112`), and short technical codes—never for page titles, card headers, or button text.
- **Case Style:** Use **Sentence Case** (`Battery Health Monitor`, `Vehicle speed`) instead of ALL-CAPS `TRACKING-WIDER` headers.

### 3. Font Sizes (Accessible Minimums)
- **Page Title (`h1`):** `24px–28px` (`text-2xl`), `font-semibold` (`600`)
- **Section Heading (`h2`):** `18px–20px` (`text-lg` / `text-xl`), `font-semibold`
- **Card Title (`h3`):** `15px–16px` (`text-base`), `font-medium`
- **Primary KPI Value:** `28px–36px` (`text-3xl`), `font-bold`, `tabular-nums`
- **Body & Descriptions:** `14px–15px` (`text-sm`), `leading-relaxed`
- **Labels & Table Text:** Minimum `12px–13px` (`text-xs` / `13px`) — eliminate `9px`, `10px`, and `11px` micro-text.

### 4. Button Styles
- **Minimum Touch/Click Target:** `min-h-[40px]` (`py-2.5 px-4`), clear `rounded-lg` (`8px`).
- **Primary CTA:** Solid brand blue (`bg-sky-600 hover:bg-sky-500 text-white font-medium`) — no gradient fills or glowing shadows.
- **Secondary Button:** Neutral outline (`bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100`).
- **Danger / Alert CTA:** Solid `bg-red-600 hover:bg-red-500 text-white`.

### 5. Card Styles
- **Flat Matte Surfaces:** Replace `.glass-panel` blur and `shadow-glow-*` with `bg-[#131C2B] border border-[#233044] rounded-xl p-5 shadow-sm`.
- **Consistent Header/Body Separation:** Max 3 data points per summary card (Label + Large Value + Plain Status). Avoid nesting cards inside cards more than 1 level deep.

### 6. Navigation Design
- **Consolidated 6-Item Left Sidebar (Desktop):**
  1. **Overview** (`home`)
  2. **Battery** (`battery`)
  3. **Motor & Driving** (`vehicle` + `analytics` tabbed)
  4. **Diagnostics & Alerts** (`prediction` + `recommendations` + `notifications`)
  5. **Driving Logs & History** (`trips` + `prediction-history`)
  6. **Settings** (`profile`)
  *(Keep `Real-Time Simulator` either inside Diagnostics as a "Live Simulation" tab or as a single clearly labeled sandbox tool.)*
- **Single Top Bar:** Brand logo + Vehicle Switcher (`EV_0112 — Two-Wheeler`) + Alerts icon + User menu.
- **Mobile Bottom Bar:** 4–5 items max (`Overview`, `Battery`, `Diagnostics`, `History`, `More`) with `12px` labels and `44px+` tap height.

### 7. Chart Styles
- **Maximum 2 Series per Chart** (e.g., Actual vs Safe Limit) with clear legend text above or below the chart.
- **Accessible Axes:** `12px` axis labels (`#94A3B8`), subtle horizontal gridlines only (`strokeDasharray="2 4"`), dynamic Y-axis domains (`['auto', 'auto']`) with sensible padding, and always pair line colors with distinct line styles (solid vs dashed) and explicit tooltips.
- **Summary Header:** Every chart should state a 1-sentence takeaway (e.g., *"Peak battery temperature reached 42.8°C (below the 45°C warning limit)."*).

### 8. Alert and Status Indicator Styles
- **Triple Encoding (Icon + Word + Color):** Never rely on colored dots alone. Use:
  - `[CheckCircle] Healthy`
  - `[AlertTriangle] Warning`
  - `[AlertOctagon] Critical`
- **No Unnecessary Blinking:** Use static solid badges for `Healthy` and `Warning`; reserve subtle pulse only for an unacknowledged `Critical` safety alert.

### 9. Spacing and Layout Guidelines
- **Container Max Width:** `1280px` (`max-w-7xl`), generous page padding (`24px` desktop, `16px` mobile).
- **Grid Gaps:** `20px–24px` (`gap-5` / `gap-6`) between major sections; `16px` (`gap-4`) between cards.
- **Rule of Whitespace:** Keep at least 25–30% breathing room; avoid packing 12+ micro-cards into dense 6-column rows.

---

## 6. Simplified User Experience (Ideal User Journey)

1. **Opening the Website (0–5 Seconds):**
   - The user lands directly on **Overview** (`HomeDashboardView`) with a single clean header showing their selected vehicle (`EV_0112 • Two-Wheeler`) and a calm vehicle summary:
     - **Status Banner:** *"Warning: Higher failure risk detected — schedule a battery and motor check."*
     - **4 Big Cards:** `Overall Health (80/100)`, `Battery Charge (60%)`, `Estimated Range (38 km)`, `Battery Life (80% SOH)`.
   - Without scrolling or reading any technical terms, a driver of any age immediately knows how charged the vehicle is, how far it can go, and whether it needs service.
2. **Understanding an Alert (5–15 Seconds):**
   - Clicking `"See Details"` on the warning banner (or tapping **Diagnostics & Alerts**) opens a clear plain-English breakdown:
     - *What was noticed:* `"Battery temperature (42.8°C) and cell voltage spread (35 mV) are slightly elevated."`
     - *What to do:* `"Book a routine battery & motor inspection; avoid repeated fast charging when hot."`
   - Engineers or evaluators who want ML details can click an optional **"Show ML Model Details (XGBoost & Isolation Forest)"** accordion without cluttering the main view.
3. **Checking Battery or Driving History (15–30 Seconds):**
   - Clicking the **Battery** card opens a clean battery page with charge level, lifespan, temperature status, and tabbed charts (one chart at a time, properly scaled to the vehicle's voltage/capacity).
   - Clicking **Driving Logs & History** shows past sessions filterable by `"Flagged Issues Only"`, making it effortless to see when an anomaly occurred.

---

## 7. Implementation Roadmap

### Phase 1: Quick Improvements (High Impact, Low Effort — 1–2 Days)
- **Fix sticky header overlap:** Remove `sticky top-0` from `DemoControlBar.jsx` or wrap `DemoControlBar` + `Navbar` in a single sticky container (`src/App.jsx`, `src/components/layout/DemoControlBar.jsx`, `src/components/layout/Navbar.jsx`).
- **Fix broken chart domains & keys:** Set dynamic Y-axis domains (`['auto', 'auto']`) and align `degChart` keys (`actualCapacity`, `designCapacity`) (`src/views/BatteryHealthView.jsx`, `src/context/VehicleContext.jsx`).
- **Fix broken fields & crash:**
  - Add `distanceTravelled` to `performanceMetrics` in `src/context/VehicleContext.jsx` (fixes blank field in `src/views/VehicleHealthView.jsx`).
  - Export/fix `setVehicleProfile` or remove the crashing call in `src/views/VehicleSetupView.jsx` (`line 42`).
  - Fix `"Trip Anomaly & Anomaly Log"` typo in `src/components/modules/TripDetailModal.jsx`.
- **De-escalate notification badge & animations:** Count only `Alerts`/`Predictions` in `unreadCount` (`src/context/VehicleContext.jsx`), and remove `animate-ping`/`animate-pulse` from non-critical badges (`HealthScore.jsx`, `Sidebar.jsx`, `Navbar.jsx`, `DemoControlBar.jsx`).
- **Remove `"Maintenance"` dead filter** in `src/views/NotificationsView.jsx` (or populate it).

### Phase 2: Medium-Level Improvements (Clarity & Usability — 3–5 Days)
- **Reorganize Home Dashboard (`src/views/HomeDashboardView.jsx`):**
  - Remove `DigitalTwinPipeline.jsx` from the Home page.
  - Put `Battery Charge (SOC)` into the top 4 KPI cards (`HealthCard.jsx`).
  - Move the CSV-vs-ML comparison block off Home (keep on `AIPredictionView.jsx`) and collapse the 12-sensor `LiveParametersGrid.jsx` to 6 primary metrics with a `"Show more"` toggle.
  - Calibrate `SensorCard` `min`/`max` ranges dynamically by vehicle type (`src/context/VehicleContext.jsx`).
- **Clean up Typography & Card Styling (`src/index.css`, `tailwind.config.js`, all views):**
  - Replace `.glass-panel-glow`/`.glass-panel-amber`/`.glass-panel-rose` blur/glows with crisp matte card styles.
  - Switch headings from ALL-CAPS `font-mono` to sentence-case `Inter`, and raise `9px–11px` labels to minimum `12px`.
- **Activate `BatteryHealthView` chart tabs (`src/views/BatteryHealthView.jsx`):**
  - Wire up the existing `activeChartTab` state so users view one clear chart at a time instead of scrolling past 5 charts and 16 cell boxes.
- **Add Mobile Cards & Filters to History Pages:**
  - Add mobile card layout in `src/views/PredictionHistoryView.jsx`.
  - Add `"Anomalies Only"` filter and session-accurate labels in `src/views/TripHistoryView.jsx`.
- **Wire or Remove Dead Settings (`src/views/ProfileSettingsView.jsx`):**
  - Connect Metric/Imperial unit conversion to `VehicleContext.jsx` or remove the non-functional dropdowns.

### Phase 3: Major Redesign Improvements (Architecture & Unified UX — 1–2 Weeks)
- **Consolidate Navigation (`src/App.jsx`, `src/components/layout/Sidebar.jsx`, `src/components/layout/BottomNavigation.jsx`):**
  - Reduce 11 sidebar routes into 5–6 clear sections (Overview, Battery, Powertrain & Analytics, Diagnostics & Alerts, History, Settings).
  - Move `DemoControlBar.jsx` controls into a collapsible `"Demo / Evaluator Controls"` drawer so the primary interface looks like a production automotive product.
- **Unify Real-Time Monitoring with Selected Vehicle (`src/views/RealTimeMonitoringView.jsx`):**
  - Connect live streaming/simulation directly to `selectedVehicleId`, remove raw 44-feature ML tables and Radar charts from the main flow, and place technical model metrics (`R²`, `AUC`, `SHAP`, `Raw Telemetry`) inside an optional `"Engineering Mode"` view.
- **Standardize Model & Plain-Language Copy Across All Views:**
  - Replace conflicting prototype names (`PINN`, `LSTM`, `Markov`, `Autoencoder`, `ISO 26262 ASIL-D`) with accurate descriptions of the active XGBoost and Isolation Forest pipeline (`src/components/common/DigitalTwinPipeline.jsx`, `src/context/VehicleContext.jsx`, `src/views/LoginView.jsx`, `src/views/BatteryHealthView.jsx`).
  - Reconcile Health Score (`0–100`) and Failure Risk (`Low`/`Medium`/`High`) messaging so drivers always see one consistent, understandable health story.

