import React, { createContext, useCallback, useContext, useState } from 'react';
import { useVehicle } from './VehicleContext';
import { generateAssistantResponse } from '../services/assistantService';

const AssistantContext = createContext(null);

export function AssistantProvider({ children }) {
  const {
    selectedVehicleId,
    vehicleData,
    recommendationsList,
    notifications,
    apiError,
  } = useVehicle();

  const [messages, setMessages] = useState([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const sendMessage = useCallback(
    async (text) => {
      const trimmed = String(text || '').trim();
      if (!trimmed || isProcessing) return;

      const userMsg = {
        id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        role: 'user',
        content: trimmed,
        timestamp: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
        vehicleId: selectedVehicleId,
      };

      setMessages((prev) => [...prev, userMsg]);
      setIsProcessing(true);

      try {
        // Brief async tick preserves realistic loading feedback & clean async LLM seam
        await new Promise((resolve) => setTimeout(resolve, 180));
        const result = await generateAssistantResponse({
          message: trimmed,
          selectedVehicleId,
          vehicleData,
          recommendationsList,
          notifications,
          apiError,
        });

        const assistantMsg = {
          id: `assistant-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          role: 'assistant',
          content: result.reply,
          timestamp: new Date().toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          }),
          vehicleId: result.vehicleIdUsed,
          category: result.category,
        };

        setMessages((prev) => [...prev, assistantMsg]);
      } catch (err) {
        const errorMsg = {
          id: `assistant-err-${Date.now()}`,
          role: 'assistant',
          content:
            'Sorry, something went wrong while reading your vehicle information. Please try again.',
          timestamp: new Date().toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          }),
          vehicleId: selectedVehicleId,
          isError: true,
        };
        setMessages((prev) => [...prev, errorMsg]);
      } finally {
        setIsProcessing(false);
      }
    },
    [
      isProcessing,
      selectedVehicleId,
      vehicleData,
      recommendationsList,
      notifications,
      apiError,
    ]
  );

  const clearMessages = useCallback(() => {
    setMessages([]);
  }, []);

  return (
    <AssistantContext.Provider
      value={{
        messages,
        isProcessing,
        isDrawerOpen,
        setIsDrawerOpen,
        sendMessage,
        clearMessages,
      }}
    >
      {children}
    </AssistantContext.Provider>
  );
}

export function useAssistant() {
  const ctx = useContext(AssistantContext);
  if (!ctx) {
    throw new Error('useAssistant must be used within an AssistantProvider');
  }
  return ctx;
}

