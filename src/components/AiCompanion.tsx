import React, { useState, useRef, useEffect } from 'react';
import { MessageSquare, HelpCircle, Send, ShieldAlert, Sparkles } from 'lucide-react';
import { Level } from '../types';
import HanAiLogo from './HanAiLogo';

interface AiCompanionProps {
  level: Level;
  levelIndex: number;
  onFinishCompanion: () => void;
  chatHistory: { role: 'user' | 'assistant'; text: string }[];
  onAddChatMessage: (message: { role: 'user' | 'assistant'; text: string }) => void;
}

export default function AiCompanion({
  level,
  levelIndex,
  onFinishCompanion,
  chatHistory,
  onAddChatMessage
}: AiCompanionProps) {
  const [customQuestion, setCustomQuestion] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // Dynamic automatic scroll to new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory, isLoading]);

  // Handle Preset Q&A Click
  const handlePresetQuestionClick = async (questionText: string) => {
    if (isLoading) return;
    
    // Add user's question to state
    onAddChatMessage({ role: 'user', text: questionText });
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const response = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          levelIndex,
          question: questionText,
          history: chatHistory
        })
      });

      if (!response.ok) throw new Error('时空通道回执异常。');
      const data = await response.json();
      onAddChatMessage({ role: 'assistant', text: data.text });
    } catch (err: any) {
      console.error(err);
      setErrorMessage("时空故障激增导致未能连接时空管理者信道，以被引渡至应急备份方案。建议稍后重试。");
      // Local fallback for flawless continuity
      onAddChatMessage({
        role: 'assistant',
        text: `（时空安全盾自动介入）密使，由于星纪元对撞产生，我针对此物《${level.artifact}》有以下断定可供记档：刘贺流配封地十数载，行为虽有超标之嫌，究其本色其实是在为死后洗清冤屈做着最极度的文学自省。你所选择的这组证据，在大汉未央宫看来，将形成一幅不可磨灭的历史风貌。`
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleCustomQuestionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customQuestion.trim() || isLoading) return;

    const query = customQuestion.trim();
    setCustomQuestion('');
    await handlePresetQuestionClick(query);
  };

  // Extract preset Qs from level questions dynamically
  const levelPresetQuestions = [
    ...(level.quizQuestions?.map(q => q.q) || []),
    ...(level.ritualQuestions?.map(q => q.q) || []),
    ...(level.zhouchenQuestions?.map(q => q.q) || []),
    ...(level.goldOriginQuestions?.map(q => q.q) || []),
    ...(level.textCompQuestions?.map(q => q.q) || [])
  ].slice(0, 3);

  // Fallbacks if no direct level questions are assigned to array
  if (levelPresetQuestions.length === 0) {
    levelPresetQuestions.push(
      `这个《${level.artifact}》在汉代礼法中到底属于什么僭越等级？`,
      `刘贺生前用它，是否直接触犯了汉宣帝最为忌惮的谋反底线？`,
      `考古出土的这件文物相比于《汉书·武五子传》的指责，有什么不一样的故事？`
    );
  }

  return (
    <div className="w-full bg-[#14120e] border border-[#c9a96e]/30 rounded-xl p-5 md:p-6 shadow-2xl relative animate-fade-in text-left">
      <div className="flex items-center gap-4 border-b border-amber-500/30 pb-5 mb-6">
        <div className="relative">
          <div className="absolute inset-0 bg-amber-500/20 blur-md rounded-full animate-pulse" />
          <HanAiLogo size={64} className="shrink-0 relative z-10 drop-shadow-[0_0_10px_rgba(217,119,6,0.6)]" />
        </div>
        <div>
          <h3 className="text-xl md:text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-300 to-orange-400 tracking-wider">时空管理者系统终端</h3>
          <p className="text-[10px] md:text-xs text-amber-500/60 uppercase tracking-widest font-mono mt-1">Chronology Witnessing Terminal</p>
        </div>
      </div>

      {/* Chat Logs Window */}
      <div className="min-h-[220px] max-h-[340px] overflow-y-auto pr-2 custom-scrollbar space-y-4 mb-5 p-4 border border-[#c9a96e]/10 bg-black/40 rounded-lg">
        {chatHistory.length === 0 && (
          <div className="text-center py-12 text-[#e8d5a3]/30 text-xs">
            <MessageSquare className="w-8 h-8 mx-auto mb-2 text-[#c9a96e]/20" />
            <p>时空镜空置。在此处点击下方“密使三问”，或自由输入疑难提问。</p>
          </div>
        )}

        {chatHistory.map((msg, idx) => (
          <div 
            key={idx} 
            className={`flex flex-col max-w-[85%] ${msg.role === 'user' ? 'ml-auto items-end' : 'mr-auto items-start'}`}
          >
            <div className={`text-[9px] mb-1 tracking-widest uppercase flex items-center gap-1.5 ${msg.role === 'user' ? 'text-[#c9a96e] font-bold justify-end' : 'text-[#e8d5a3]/50'}`}>
              {msg.role === 'assistant' && (
                <img src="/time_manager.png" alt="时空管理者" className="w-4 h-4 rounded-full opacity-80" />
              )}
              {msg.role === 'user' ? '大汉密使' : '时空管理者'}
            </div>
            <div className={`p-3.5 rounded-lg text-xs leading-relaxed font-sans ${
              msg.role === 'user'
                ? 'bg-[#c9a96e]/20 border border-[#c9a96e]/40 text-white rounded-tr-none'
                : 'bg-[#1c1813] border border-[#c9a96e]/10 text-[#f0e9d8]/90 rounded-tl-none'
            }`}>
              {msg.text}
            </div>
          </div>
        ))}

        {isLoading && (
          <div className="mr-auto max-w-[80%] flex flex-col items-start">
            <span className="text-[9px] text-[#e8d5a3]/50 mb-1 tracking-widest flex items-center gap-1.5">
              <img src="/time_manager.png" alt="时空管理者" className="w-4 h-4 rounded-full opacity-80 animate-pulse" />
              时空管理者（调阅大汉密卷中...）
            </span>
            <div className="p-3 bg-[#1c1813] border border-[#c9a96e]/10 text-[#f0e9d8]/60 text-xs rounded-lg rounded-tl-none flex items-center gap-2">
              <div className="w-1.5 h-1.5 bg-[#c9a96e] rounded-full animate-bounce delay-100" />
              <div className="w-1.5 h-1.5 bg-[#c9a96e] rounded-full animate-bounce delay-200" />
              <div className="w-1.5 h-1.5 bg-[#c9a96e] rounded-full animate-bounce delay-300" />
              <span className="text-[10px] text-amber-500 font-mono">从宗正府/大司农提取案宗...</span>
            </div>
          </div>
        )}

        {errorMessage && (
          <div className="p-3 bg-[#631d1d]/20 border border-[#631d1d]/40 rounded-lg text-xs text-rose-300 flex items-center gap-1.5">
            <ShieldAlert className="w-4 h-4 text-red-500 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Preset Q&As Panel */}
      {chatHistory.length < 5 && (
        <div id="ai-choices" className="mb-5 space-y-2">
          <span className="text-[10px] text-[#e8d5a3]/50 tracking-widest flex items-center gap-1">
            <HelpCircle className="w-3.5 h-3.5" /> 密使针对此物可向朝廷与AI选择提问（密使三问）：
          </span>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
            {levelPresetQuestions.map((qText, i) => (
              <button
                key={i}
                onClick={() => handlePresetQuestionClick(qText)}
                disabled={isLoading}
                className="p-2 text-left text-[11px] bg-[#1c1813] hover:bg-[#c9a96e]/10 border border-[#c9a96e]/20 hover:border-[#c9a96e] text-[#e8d5a3] disabled:opacity-40 rounded-lg transition-all line-clamp-2 select-none"
              >
                {i + 1}. {qText}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Free Typing bar */}
      <form onSubmit={handleCustomQuestionSubmit} className="flex gap-2 border-t border-[#c9a96e]/15 pt-4">
        <input
          type="text"
          value={customQuestion}
          onChange={(e) => setCustomQuestion(e.target.value)}
          placeholder={`自由用中文提问（例：既然是帝王规格，宣帝为何知情不报？）`}
          disabled={isLoading}
          className="flex-grow px-4 py-2.5 bg-[#0c0b0a] border border-[#c9a96e]/25 text-[#f0e9d8] text-xs rounded-lg focus:outline-none focus:border-[#c9a96e]/70 disabled:opacity-40"
        />
        <button
          type="submit"
          disabled={isLoading || !customQuestion.trim()}
          className="px-5 py-2.5 bg-[#c9a96e] hover:bg-[#e8d5a3] text-black font-bold rounded-lg text-xs transition-all disabled:opacity-30 shrink-0 flex items-center gap-1"
        >
          <Send className="w-3.5 h-3.5" /> 发送
        </button>
      </form>

      <div className="mt-5 pt-3 border-t border-dashed border-white/5 flex justify-end">
        <button
          onClick={onFinishCompanion}
          className="px-6 py-2.5 bg-gradient-to-r from-[#c9a96e] to-[#6b5b3a] hover:from-[#e8d5a3] hover:to-[#c9a96e] text-black font-extrabold text-xs tracking-widest rounded-full transition-all flex items-center gap-1 shadow-md hover:scale-105 active:scale-95"
        >
          <Sparkles className="w-3.5 h-3.5" /> 已纳取线索，继续进发 →
        </button>
      </div>
    </div>
  );
}
