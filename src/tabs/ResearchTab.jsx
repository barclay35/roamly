// ============================================================================
// Roamly v34 — Destination Research & Trip-Aware Q+A Tab
// File: src/tabs/ResearchTab.jsx
// ============================================================================

import React, { useState, useMemo } from 'react';
import { MessageSquare, Send, Sparkles } from 'lucide-react';
import { answerResearchQuestion } from '../engines/scheduleEngine';

export default function ResearchTab({ state }) {
  const [input, setInput] = useState('');
  const infantOn = Boolean(state.careAddOns?.infant?.enabled);
  const mobilityOn = Boolean(state.careAddOns?.mobility?.enabled);

  const quickPrompts = useMemo(() => {
    const prompts = [
      'What are the best step-free & senior-friendly options in Edinburgh & Skye?',
      'What are the UK ETA & EDI Airport customs rules?',
      'Tips for driving single-track roads on Isle of Skye?',
      'Should we burn points or pay cash for our hotels?',
      'Which restaurants & tickets need booking farthest ahead?',
      'What should we pack for June rain & Skye midges?',
    ];
    if (infantOn) {
      prompts.splice(
        1,
        0,
        `Best stroller vs. baby carrier advice for ${state.careAddOns.infant.name}?`
      );
    }
    return prompts;
  }, [infantOn, state.careAddOns?.infant?.name]);

  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: `Welcome to Roamly Research for "${state.tripTitle}"! Tap any quick question below or ask me about wheelchair & senior accessibility, UK ETA rules, single-track driving on Skye, restaurant lead times, or Cash vs. Points redemptions.`,
    },
  ]);

  const askQuestion = (text) => {
    const q = String(text || '').trim();
    if (!q) return;
    const reply = answerResearchQuestion(q, state);
    setMessages((prev) => [
      ...prev,
      { role: 'user', text: q },
      { role: 'assistant', text: reply },
    ]);
    setInput('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    askQuestion(input);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-4">
      <div className="rounded-2xl bg-white border border-[#E7E1D6] p-4 sm:p-5 shadow-sm space-y-3">
        <div>
          <h3 className="text-base font-extrabold text-[#16322B] flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-[#C85A32]" />
            <span>Roamly Destination Research Q+A</span>
          </h3>
          <p className="text-xs text-[#6B726E] mt-0.5">
            Instant answers tailored to your Scotland route, hotels, dates
            {mobilityOn ? `, & ${state.careAddOns.mobility.label}` : ''}
            {infantOn ? `, & ${state.careAddOns.infant.name}` : ''}.
          </p>
        </div>

        {/* Starter Prompt Chips */}
        <div className="flex flex-wrap gap-1.5">
          {quickPrompts.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => askQuestion(prompt)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#FAF8F4] hover:bg-[#EFECE4] border border-[#E7E1D6] text-xs font-bold text-[#16322B] text-left"
            >
              <Sparkles className="h-3 w-3 text-[#C85A32] shrink-0" />
              <span>{prompt}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Chat Window */}
      <div className="rounded-2xl bg-white border border-[#E7E1D6] shadow-sm overflow-hidden flex flex-col">
        <div className="p-4 sm:p-5 space-y-3 max-h-[460px] overflow-y-auto bg-[#FAF8F4]/50">
          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex ${
                msg.role === 'user' ? 'justify-end' : 'justify-start'
              }`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-xs sm:text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-[#16322B] text-white font-semibold'
                    : 'bg-white border border-[#E7E1D6] text-[#16322B]'
                }`}
              >
                {msg.text}
              </div>
            </div>
          ))}
        </div>

        <form
          onSubmit={handleSubmit}
          className="p-3 bg-white border-t border-[#E7E1D6] flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about wheelchair/senior access, customs, Skye driving, dining bookings, or points..."
            className="flex-1 px-3.5 py-2.5 rounded-xl border border-[#E7E1D6] bg-[#FAF8F4] text-xs sm:text-sm font-semibold text-[#16322B] focus:outline-none focus:border-[#16322B]"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#16322B] hover:bg-[#1E443B] text-white text-xs font-extrabold"
          >
            <Send className="h-3.5 w-3.5" />
            Ask
          </button>
        </form>
      </div>
    </div>
  );
}
