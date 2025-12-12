import React, { useState, useRef, useEffect } from 'react';
import { Layers, Send, Globe, Zap, Navigation } from 'lucide-react';
import { MapLayer, ChatMessage } from '../types';

interface UIOverlayProps {
  currentLayer: MapLayer;
  onLayerChange: (layer: MapLayer) => void;
  chatMessages: ChatMessage[];
  onSendMessage: (text: string) => void;
  isProcessing: boolean;
}

const UIOverlay: React.FC<UIOverlayProps> = ({ 
  currentLayer, 
  onLayerChange, 
  chatMessages, 
  onSendMessage,
  isProcessing
}) => {
  const [isChatOpen, setIsChatOpen] = useState(true);
  const [input, setInput] = useState("");
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    onSendMessage(input);
    setInput("");
  };

  return (
    <>
      {/* Top Header */}
      <div className="fixed top-0 left-0 right-0 p-6 z-40 pointer-events-none flex justify-between items-start bg-gradient-to-b from-black/80 to-transparent">
        <div>
          <h1 className="text-3xl font-tech font-bold text-white tracking-wider drop-shadow-[0_0_10px_rgba(59,130,246,0.5)]">
            GEOSPHERE <span className="text-blue-400">AI</span>
          </h1>
          <p className="text-blue-200/60 text-sm font-light mt-1 tracking-widest">INTERACTIVE 3D GIS SYSTEM</p>
        </div>
        
        {/* Layer Controls (Pointer events enabled) */}
        <div className="pointer-events-auto bg-black/40 backdrop-blur-md border border-white/10 rounded-xl p-2 flex gap-2">
            {(Object.keys(MapLayer) as Array<keyof typeof MapLayer>).map((key) => (
                <button
                    key={key}
                    onClick={() => onLayerChange(MapLayer[key])}
                    className={`
                        px-3 py-2 rounded-lg text-xs font-medium transition-all duration-200 flex items-center gap-2
                        ${currentLayer === MapLayer[key] 
                            ? 'bg-blue-600/80 text-white shadow-[0_0_15px_rgba(37,99,235,0.4)]' 
                            : 'hover:bg-white/10 text-gray-400 hover:text-white'}
                    `}
                >
                    <Globe className="w-3 h-3" />
                    {MapLayer[key].replace('_', ' ')}
                </button>
            ))}
        </div>
      </div>

      {/* AI Assistant Panel */}
      <div className={`
        fixed right-6 bottom-6 z-40 w-80 lg:w-96 transition-all duration-500 ease-out transform
        ${isChatOpen ? 'translate-y-0 opacity-100' : 'translate-y-[calc(100%-60px)] opacity-90'}
      `}>
        <div className="bg-black/60 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl overflow-hidden flex flex-col h-[500px]">
          
          {/* Header */}
          <div 
            className="p-4 bg-white/5 border-b border-white/5 flex items-center justify-between cursor-pointer hover:bg-white/10 transition-colors"
            onClick={() => setIsChatOpen(!isChatOpen)}
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-500 to-purple-600 flex items-center justify-center shadow-lg">
                <Zap className="w-4 h-4 text-white fill-current" />
              </div>
              <div>
                <h3 className="text-white font-medium text-sm">Gemini GIS Assistant</h3>
                <p className="text-xs text-blue-300/70">
                    {isProcessing ? 'Processing query...' : 'Ready for commands'}
                </p>
              </div>
            </div>
            <Navigation className={`w-4 h-4 text-gray-400 transition-transform ${isChatOpen ? 'rotate-180' : ''}`} />
          </div>

          {/* Chat Area */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 font-sans text-sm">
            {chatMessages.length === 0 && (
                <div className="text-center text-gray-500 mt-10 text-xs">
                    <p>Try asking:</p>
                    <p className="mt-2 italic">"Take me to Mount Everest"</p>
                    <p className="mt-1 italic">"Show me New York at night"</p>
                    <p className="mt-1 italic">"Where is the Grand Canyon?"</p>
                </div>
            )}
            {chatMessages.map((msg) => (
              <div 
                key={msg.id} 
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div className={`
                  max-w-[85%] rounded-2xl px-4 py-3 shadow-sm
                  ${msg.role === 'user' 
                    ? 'bg-blue-600/80 text-white rounded-br-sm' 
                    : 'bg-white/10 text-gray-200 rounded-bl-sm border border-white/5'}
                `}>
                  {msg.text}
                </div>
              </div>
            ))}
            <div ref={chatEndRef} />
          </div>

          {/* Input Area */}
          <form onSubmit={handleSubmit} className="p-3 bg-black/20 border-t border-white/5">
            <div className="relative">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask Gemini to fly somewhere..."
                className="w-full bg-white/5 border border-white/10 rounded-xl py-3 pl-4 pr-12 text-white placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-blue-500/50 transition-all text-sm"
              />
              <button 
                type="submit"
                disabled={!input.trim() || isProcessing}
                className="absolute right-2 top-2 p-1.5 bg-blue-600 hover:bg-blue-500 rounded-lg text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
};

export default UIOverlay;
