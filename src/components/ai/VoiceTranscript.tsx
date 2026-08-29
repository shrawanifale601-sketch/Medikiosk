import React, { useRef, useEffect } from 'react';
import { useKiosk } from '../../context/KioskContext';
import type { MicState } from '../../types/kiosk';
import { Bot, User, Volume2, Loader2, Mic } from 'lucide-react';

interface VoiceTranscriptProps {
  micState?: MicState;
}

export const VoiceTranscript: React.FC<VoiceTranscriptProps> = ({ micState = 'idle' }) => {
  const { transcript, speakText } = useKiosk();
  const transcriptEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [transcript, micState]);

  return (
    <div className="w-full max-w-2xl bg-white/80 backdrop-blur-md rounded-2xl border border-[#A8D9E8]/70 p-4 shadow-xs space-y-2.5 max-h-[190px] overflow-y-auto relative">
      {/* Live Voice Loading Processing State Badge */}
      {micState === 'listening' && (
        <div className="flex items-center justify-between p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 animate-pulse text-xs font-bold shadow-xs">
          <div className="flex items-center gap-2">
            <Mic className="w-4 h-4 text-rose-600 animate-bounce" />
            <span>Sun rahe hain... / Listening to your voice...</span>
          </div>
          <div className="flex gap-1">
            <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
            <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping delay-100" />
            <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping delay-200" />
          </div>
        </div>
      )}

      {micState === 'understanding' && (
        <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-purple-50 border border-purple-200 text-purple-700 text-xs font-bold shadow-xs">
          <Loader2 className="w-4 h-4 text-purple-600 animate-spin" />
          <span>Processing symptoms with AI intent analysis...</span>
        </div>
      )}

      {/* Spoken Transcript Messages */}
      {transcript.map((msg) => {
        const isAI = msg.sender === 'ai';

        return (
          <div
            key={msg.id}
            className={`flex items-start gap-2.5 p-2 rounded-xl text-xs sm:text-sm font-medium transition-all ${
              isAI
                ? 'bg-[#E8F7FA]/80 text-[#172B3A] border-l-4 border-[#1685B8]'
                : 'bg-[#F8F4EA]/90 text-[#172B3A] border-l-4 border-amber-400 font-semibold'
            }`}
          >
            <div
              className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                isAI ? 'bg-[#1685B8] text-white' : 'bg-amber-500 text-white'
              }`}
            >
              {isAI ? <Bot className="w-3.5 h-3.5" /> : <User className="w-3.5 h-3.5" />}
            </div>

            <div className="flex-1">
              <div className="flex items-center justify-between gap-2 mb-0.5">
                <span className="font-bold text-[11px] uppercase tracking-wider text-[#5D6B73]">
                  {isAI ? 'AI Clinical Assistant' : 'Patient (Spoken Input)'}
                </span>
                <span className="text-[10px] text-[#5D6B73]/70">{msg.time}</span>
              </div>
              <p className="leading-snug text-[#172B3A]">{msg.text}</p>
            </div>

            {isAI && (
              <button
                onClick={() => speakText(msg.text)}
                title="Listen to response"
                className="p-1 rounded-lg hover:bg-white text-[#1685B8] shrink-0 cursor-pointer transition-colors"
              >
                <Volume2 className="w-4 h-4" />
              </button>
            )}
          </div>
        );
      })}
      <div ref={transcriptEndRef} />
    </div>
  );
};
