import React, { useState } from 'react';
import {
  BatteryCharging,
  BrainCircuit,
  Car,
  ChevronDown,
  Gauge,
  MessageSquare,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import { useAssistant } from '../context/AssistantContext';
import { useVehicle } from '../context/VehicleContext';
import { ASSISTANT_CATEGORIES } from '../services/assistantService';
import AssistantChatPanel from '../components/assistant/AssistantChatPanel';

const CATEGORY_ICONS = {
  battery: BatteryCharging,
  performance: Gauge,
  prediction: BrainCircuit,
  maintenance: Wrench,
};

function formatVal(val, suffix = '') {
  if (val === null || val === undefined || Number.isNaN(Number(val))) {
    return 'Unavailable';
  }
  return `${Number(val).toFixed(1)}${suffix}`;
}

export default function AIAssistantView() {
  const {
    selectedVehicleId,
    setSelectedVehicleId,
    vehiclesList,
    vehicleData,
    isLoading,
  } = useVehicle();
  const { sendMessage, isProcessing } = useAssistant();

  const [activeCategoryId, setActiveCategoryId] = useState(ASSISTANT_CATEGORIES[0].id);

  const latest = vehicleData?.latest || null;
  const summary = vehicleData?.summary || null;
  const ml = vehicleData?.ml_predictions || null;

  const vehicleTitle = summary?.id || latest?.Vehicle_ID || selectedVehicleId;
  const vehicleType = summary?.type || latest?.Vehicle_Type || 'Electric Vehicle';
  const activeCategory =
    ASSISTANT_CATEGORIES.find((c) => c.id === activeCategoryId) ||
    ASSISTANT_CATEGORIES[0];

  return (
    <div className="space-y-6">
      {/* ── Page Header & Selected Vehicle Context ── */}
      <section
        aria-labelledby="ai-assistant-heading"
        className="rounded-2xl bg-white border border-[#D6E3D8] shadow-ev-card p-5 sm:p-6"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1
                id="ai-assistant-heading"
                className="text-2xl font-bold text-[#193326] tracking-tight"
              >
                EV Guardian AI Assistant
              </h1>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-[#DCEFE1] text-[#16834A]">
                <MessageSquare className="w-3.5 h-3.5" />
                Vehicle-Aware Support
              </span>
            </div>

            <p className="text-sm text-[#68776D] mt-1">
              Ask questions about your selected vehicle&apos;s battery health, failure risk, performance, or general EV maintenance.
            </p>

            {/* Quick context pills showing live active vehicle metrics */}
            <div className="mt-3 flex flex-wrap gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#E4F0E6] text-[#193326] font-semibold">
                <Car className="w-3.5 h-3.5 text-[#16834A]" />
                {vehicleTitle} ({vehicleType})
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EDF4EE] text-[#193326] font-medium">
                <ShieldCheck className="w-3.5 h-3.5 text-[#16834A]" />
                Health: {formatVal(latest?.Vehicle_Health_Score, '/100')}
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EDF4EE] text-[#193326] font-medium">
                Battery SOH / SOC: {formatVal(latest?.Battery_SOH, '%')} /{' '}
                {formatVal(latest?.Battery_SOC, '%')}
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EDF4EE] text-[#193326] font-medium">
                Failure Risk: {ml?.failure_risk || latest?.Failure_Risk || 'Unavailable'}
              </span>
            </div>
          </div>

          {/* Shared Vehicle Selector */}
          <div className="w-full lg:w-auto lg:min-w-[280px] shrink-0 rounded-xl bg-[#EDF4EE] p-3">
            <label
              htmlFor="assistant-vehicle-selector"
              className="block text-xs font-semibold text-[#193326] mb-1.5"
            >
              Selected Vehicle
            </label>
            {vehiclesList.length > 0 ? (
              <div className="relative">
                <select
                  id="assistant-vehicle-selector"
                  value={selectedVehicleId}
                  onChange={(e) => setSelectedVehicleId(e.target.value)}
                  disabled={isLoading}
                  className="w-full min-h-[42px] appearance-none pl-3.5 pr-10 py-2 rounded-lg bg-white border-2 border-[#16834A]/50 hover:border-[#16834A] text-[#193326] text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-[#16834A]/25 focus:border-[#16834A] disabled:opacity-60 cursor-pointer transition-colors"
                >
                  {vehiclesList.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.id} — {v.type}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 text-[#193326] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            ) : (
              <div className="px-3.5 py-2 rounded-lg bg-white border border-[#D6E3D8] text-sm font-semibold text-[#193326]">
                {vehicleTitle} — {vehicleType}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ── Main Split: Question Categories + Conversational Chat Panel ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Topic Categories & Quick Prompts */}
        <aside className="lg:col-span-4 rounded-2xl bg-white border border-[#D6E3D8] shadow-ev-card p-5 space-y-4">
          <div>
            <h2 className="text-base font-bold text-[#193326]">
              Quick Question Topics
            </h2>
            <p className="text-xs text-[#68776D] mt-0.5">
              Choose a category or click any question to ask using {vehicleTitle}&apos;s latest readings.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {ASSISTANT_CATEGORIES.map((cat) => {
              const Icon = CATEGORY_ICONS[cat.id] || MessageSquare;
              const isSelected = cat.id === activeCategory.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCategoryId(cat.id)}
                  className={`px-3 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 border transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#DCEFE1] border-[#16834A]/40 text-[#193326]'
                      : 'bg-[#EDF4EE] border-[#D6E3D8] text-[#68776D] hover:text-[#193326]'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isSelected ? 'text-[#16834A]' : 'text-[#68776D]'
                    }`}
                  />
                  <span className="truncate">{cat.label}</span>
                </button>
              );
            })}
          </div>

          <div className="space-y-2 pt-1">
            <p className="text-xs font-semibold text-[#68776D]">
              {activeCategory.label} questions
            </p>
            {activeCategory.questions.map((question) => (
              <button
                key={question}
                type="button"
                disabled={isProcessing}
                onClick={() => sendMessage(question)}
                className="w-full text-left px-3.5 py-2.5 rounded-xl bg-[#E4F0E6] hover:bg-[#DCEFE1] border border-[#D6E3D8] text-xs font-semibold text-[#193326] transition-colors cursor-pointer disabled:opacity-50"
              >
                {question}
              </button>
            ))}
          </div>

          <div className="rounded-xl bg-[#EDF4EE] border border-[#D6E3D8] p-3.5 text-xs text-[#68776D] leading-relaxed">
            Responses use your selected vehicle&apos;s current telemetry and rule-based EV guidance. They are for informational support and do not replace professional inspection.
          </div>
        </aside>

        {/* Chat Window */}
        <div className="lg:col-span-8">
          <AssistantChatPanel variant="full" />
        </div>
      </div>
    </div>
  );
}

