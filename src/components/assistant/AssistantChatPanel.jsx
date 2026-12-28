import React, { useEffect, useRef, useState } from 'react';
import {
  Bot,
  Car,
  Maximize2,
  RotateCcw,
  Send,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { useAssistant } from '../../context/AssistantContext';
import { useVehicle } from '../../context/VehicleContext';
import { ASSISTANT_SUGGESTED_QUESTIONS } from '../../services/assistantService';

export default function AssistantChatPanel({
  variant = 'full', // 'full' | 'compact'
  onClose,
  onExpand,
}) {
  const { messages, isProcessing, sendMessage, clearMessages } = useAssistant();
  const { selectedVehicleId, vehicleData, apiError, isLoading } = useVehicle();

  const [inputValue, setInputValue] = useState('');
  const endRef = useRef(null);

  const isCompact = variant === 'compact';
  const hasVehicleData = Boolean(vehicleData?.latest) && !apiError;
  const vehicleLabel =
    vehicleData?.summary?.id ||
    vehicleData?.latest?.Vehicle_ID ||
    selectedVehicleId ||
    'No vehicle';
  const vehicleType =
    vehicleData?.summary?.type ||
    vehicleData?.latest?.Vehicle_Type ||
    'Electric Vehicle';

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isProcessing]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!inputValue.trim() || isProcessing) return;
    const text = inputValue;
    setInputValue('');
    sendMessage(text);
  };

  return (
    <div
      className={`flex flex-col bg-white border border-[#D6E3D8] overflow-hidden ${
        isCompact
          ? 'h-full rounded-2xl shadow-ev-elevated'
          : 'h-[600px] max-h-[72vh] rounded-2xl shadow-ev-card'
      }`}
    >
      {/* Header */}
      <div className="px-4 py-3.5 bg-[#EDF4EE] border-b border-[#D6E3D8] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-[#16834A] text-white flex items-center justify-center shrink-0">
            <Bot className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-[#193326] truncate">
              EV Guardian Assistant
            </h2>
            <div className="flex items-center gap-1.5 text-xs text-[#68776D]">
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${
                  hasVehicleData
                    ? 'bg-[#16834A]'
                    : isLoading
                    ? 'bg-[#E9A11B]'
                    : 'bg-[#68776D]'
                }`}
              />
              <span className="truncate">
                {hasVehicleData
                  ? `Available • ${vehicleLabel}`
                  : isLoading
                  ? 'Connecting vehicle data...'
                  : 'General EV mode'}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {messages.length > 0 && (
            <button
              type="button"
              onClick={clearMessages}
              title="Reset conversation"
              aria-label="Reset conversation"
              className="p-2 rounded-lg text-[#68776D] hover:text-[#193326] hover:bg-white/80 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}
          {onExpand && (
            <button
              type="button"
              onClick={onExpand}
              title="Open full AI Assistant page"
              aria-label="Open full AI Assistant page"
              className="p-2 rounded-lg text-[#68776D] hover:text-[#193326] hover:bg-white/80 transition-colors cursor-pointer"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
          )}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              title="Minimize assistant"
              aria-label="Minimize assistant"
              className="p-2 rounded-lg text-[#68776D] hover:text-[#193326] hover:bg-white/80 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Active vehicle bar */}
      <div className="px-4 py-2 bg-[#F8FBF8] border-b border-[#E5EFE7] flex items-center justify-between gap-2 text-xs text-[#68776D] shrink-0">
        <span className="inline-flex items-center gap-1.5 font-medium text-[#193326] truncate">
          <Car className="w-3.5 h-3.5 text-[#16834A] shrink-0" />
          Active vehicle: <strong>{vehicleLabel}</strong> ({vehicleType})
        </span>
        <span className="text-[11px] text-[#68776D] shrink-0">Rule-based EV guide</span>
      </div>

      {/* Conversation area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-[#F9FCF9]">
        {messages.length === 0 ? (
          <div className="space-y-4">
            {/* Welcome bubble */}
            <div className="flex items-start gap-2.5 max-w-[92%]">
              <div className="w-7 h-7 rounded-lg bg-[#DCEFE1] text-[#16834A] flex items-center justify-center shrink-0 mt-0.5">
                <Sparkles className="w-4 h-4" />
              </div>
              <div className="rounded-2xl rounded-tl-sm bg-white border border-[#D6E3D8] px-4 py-3 text-sm text-[#193326] leading-relaxed shadow-xs">
                <p className="font-semibold text-[#193326]">
                  Welcome to EV Guardian Assistant
                </p>
                <p className="text-[#68776D] mt-1">
                  Ask me about <strong className="text-[#193326]">{vehicleLabel}</strong>&apos;s battery health, driving range, temperatures, ML failure risk, or general EV care.
                </p>
              </div>
            </div>

            {/* Suggested question chips */}
            <div className="pl-9">
              <p className="text-xs font-semibold text-[#68776D] mb-2">
                Suggested questions
              </p>
              <div className="flex flex-wrap gap-2">
                {ASSISTANT_SUGGESTED_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    disabled={isProcessing}
                    onClick={() => sendMessage(q)}
                    className="text-left text-xs font-semibold px-3 py-2 rounded-xl bg-[#E4F0E6] hover:bg-[#DCEFE1] text-[#193326] border border-[#D6E3D8] transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          messages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={msg.id}
                className={`flex items-end gap-2 ${
                  isUser ? 'justify-end' : 'justify-start'
                }`}
              >
                {!isUser && (
                  <div className="w-7 h-7 rounded-lg bg-[#DCEFE1] text-[#16834A] flex items-center justify-center shrink-0 mb-1">
                    <Bot className="w-4 h-4" />
                  </div>
                )}

                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    isUser
                      ? 'bg-[#16834A] text-white rounded-br-sm'
                      : 'bg-white border border-[#D6E3D8] text-[#193326] rounded-bl-sm shadow-xs'
                  }`}
                >
                  <p className="whitespace-pre-line">{msg.content}</p>
                  <div
                    className={`mt-1.5 flex items-center gap-2 text-[11px] ${
                      isUser ? 'text-white/80 justify-end' : 'text-[#68776D]'
                    }`}
                  >
                    {!isUser && msg.vehicleId && (
                      <span className="px-1.5 py-0.5 rounded bg-[#EDF4EE] text-[#193326] font-medium">
                        {msg.vehicleId}
                      </span>
                    )}
                    <span>{msg.timestamp}</span>
                  </div>
                </div>

                {isUser && (
                  <div className="w-7 h-7 rounded-lg bg-[#193326] text-white flex items-center justify-center shrink-0 mb-1">
                    <User className="w-4 h-4" />
                  </div>
                )}
              </div>
            );
          })
        )}

        {isProcessing && (
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-[#DCEFE1] text-[#16834A] flex items-center justify-center shrink-0">
              <Bot className="w-4 h-4" />
            </div>
            <div className="rounded-2xl rounded-bl-sm bg-white border border-[#D6E3D8] px-4 py-2.5 text-xs font-medium text-[#68776D] flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#16834A] animate-pulse" />
              <span className="w-1.5 h-1.5 rounded-full bg-[#16834A] animate-pulse delay-100" />
              <span className="w-1.5 h-1.5 rounded-full bg-[#16834A] animate-pulse delay-200" />
              <span className="ml-1">Checking vehicle details...</span>
            </div>
          </div>
        )}

        <div ref={endRef} />
      </div>

      {/* Input area */}
      <form
        onSubmit={handleSubmit}
        className="p-3 bg-white border-t border-[#D6E3D8] flex items-center gap-2 shrink-0"
      >
        <input
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          placeholder="Ask anything about your EV..."
          disabled={isProcessing}
          aria-label="Ask anything about your EV"
          className="flex-1 min-h-[42px] px-3.5 py-2 rounded-xl bg-[#F8FBF8] border border-[#D6E3D8] text-sm text-[#193326] placeholder:text-[#68776D] focus:outline-none focus:ring-2 focus:ring-[#16834A]/25 focus:border-[#16834A] disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={isProcessing || !inputValue.trim()}
          aria-label="Send message"
          className="min-h-[42px] px-4 py-2 rounded-xl bg-[#16834A] hover:bg-[#126B3C] text-white text-sm font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer shrink-0"
        >
          <Send className="w-4 h-4" />
          <span className="hidden sm:inline">Send</span>
        </button>
      </form>
    </div>
  );
}

