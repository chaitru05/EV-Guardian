import React from 'react';
import { MessageCircle, X } from 'lucide-react';
import { useAssistant } from '../../context/AssistantContext';
import AssistantChatPanel from './AssistantChatPanel';

export default function FloatingAssistantWidget({
  isHidden = false,
  onOpenFullPage,
}) {
  const { isDrawerOpen, setIsDrawerOpen } = useAssistant();

  if (isHidden) return null;

  return (
    <div className="fixed bottom-20 lg:bottom-6 right-4 lg:right-6 z-50 flex flex-col items-end gap-3">
      {isDrawerOpen && (
        <div
          role="dialog"
          aria-label="EV Guardian Assistant"
          className="w-[calc(100vw-2rem)] sm:w-[400px] h-[520px] max-h-[72vh]"
        >
          <AssistantChatPanel
            variant="compact"
            onClose={() => setIsDrawerOpen(false)}
            onExpand={() => {
              setIsDrawerOpen(false);
              onOpenFullPage?.();
            }}
          />
        </div>
      )}

      <button
        type="button"
        onClick={() => setIsDrawerOpen((prev) => !prev)}
        aria-label={isDrawerOpen ? 'Close EV Guardian Assistant' : 'Open EV Guardian Assistant'}
        aria-expanded={isDrawerOpen}
        className="w-13 h-13 min-w-[52px] min-h-[52px] rounded-full bg-[#16834A] hover:bg-[#126B3C] text-white shadow-lg hover:shadow-xl flex items-center justify-center transition-all duration-200 hover:scale-105 cursor-pointer border-2 border-white"
      >
        {isDrawerOpen ? (
          <X className="w-6 h-6" />
        ) : (
          <MessageCircle className="w-6 h-6" />
        )}
      </button>
    </div>
  );
}

