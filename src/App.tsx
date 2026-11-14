import React, { useState, useEffect } from 'react';
import { Shard, GameState, GameProfile } from './types';
import { LEVELS } from './data/levels';
import Prologue from './components/Prologue';
import LevelScreen from './components/LevelScreen';
import Finale from './components/Finale';
import Dashboard from './components/Dashboard';
import { RotateCw, Compass, AlertCircle, Sparkles, BookOpen, Compass as MapIcon } from 'lucide-react';

const INITIAL_PROFILE: GameProfile = {
  empathy: 50,
  skepticism: 50,
  literacy: 50,
  power: 50,
  openness: 50
};

export default function App() {
  // Global Audio Unlocker for Mobile (iOS & Android Autoplay Policy)
  useEffect(() => {
    const unlockAudio = () => {
      if ('speechSynthesis' in window) {
        const utterance = new SpeechSynthesisUtterance('');
        const voices = window.speechSynthesis.getVoices();
        const zhVoice = voices.find(v => v.lang === 'zh-CN' || v.lang.includes('zh'));
        if (zhVoice) utterance.voice = zhVoice;
        window.speechSynthesis.speak(utterance);

        document.removeEventListener('click', unlockAudio);
        document.removeEventListener('touchstart', unlockAudio);
      }
    };
    document.addEventListener('click', unlockAudio);
    document.addEventListener('touchstart', unlockAudio);

    return () => {
      document.removeEventListener('click', unlockAudio);
      document.removeEventListener('touchstart', unlockAudio);
    };
  }, []);

  const [gameState, setGameState] = useState<GameState>({
    currentLevel: -1, // -1 means Prologue Screen
    phase: 'prologue',
    profile: INITIAL_PROFILE,
    keptShards: {},
    chatHistory: {},
    hintCount: 0,
    selectedFinalVerdict: null,
    selfieImage: null,
    customSelfieStyle: 'none',
    aiCustomVerdict: null,
    aiVerdictLoading: false
  });

  const [activeTransitionIndex, setActiveTransitionIndex] = useState<number | null>(null);
  const [showDashboard, setShowDashboard] = useState<boolean>(false);
  const [showTokenModal, setShowTokenModal] = useState<boolean>(false);
  const [isTokenFlipped, setIsTokenFlipped] = useState<boolean>(false);
  const [showDeveloperPanel, setShowDeveloperPanel] = useState<boolean>(false);

  // Developer mode helper to populate all necessary level parameters
  const handleAutofillAllShards = () => {
    const newKept: { [key: number]: number[] } = {};
    const newProfile = { ...INITIAL_PROFILE };
    LEVELS.forEach((lvl, idx) => {
      const shardIds = lvl.shards.slice(0, Math.max(1, lvl.minKeep)).map(s => s.id);
      newKept[idx] = shardIds;
      lvl.shards.slice(0, Math.max(1, lvl.minKeep)).forEach(shard => {
        if (shard.profile) {
          Object.entries(shard.profile).forEach(([key, val]) => {
            const pKey = key as keyof GameProfile;
            if (newProfile[pKey] !== undefined) {
              newProfile[pKey] = Math.max(10, Math.min(100, newProfile[pKey] + (val || 0)));
            }
          });
        }
      });
    });
    setGameState(prev => ({
      ...prev,
      keptShards: newKept,
      profile: newProfile,
      currentLevel: 9, // Go to finale
      phase: 'finale'
    }));
    setActiveTransitionIndex(null);
    setShowDashboard(false);
  };

  const handleSelectLevelFromDashboard = (index: number) => {
    setGameState(prev => ({
      ...prev,
      currentLevel: index,
      phase: 'discover'
    }));
    setShowDashboard(false);
  };

  // Handle Game Started from Prologue WebCam capture
  const handleStartGame = (selfieUrl: string | null) => {
    setGameState(prev => ({
      ...prev,
      currentLevel: 0,
      phase: 'discover',
      selfieImage: selfieUrl
    }));
  };

  // User-adaptive profile adjuster based on selected shards
  const handleToggleShard = (levelIndex: number, shard: Shard) => {
    setGameState(prev => {
      const currentKept = prev.keptShards[levelIndex] || [];
      const isSelected = currentKept.includes(shard.id);
      
      let updatedIds = [...currentKept];
      const newProfile = { ...prev.profile };

      if (isSelected) {
        // Deselect
        updatedIds = updatedIds.filter(id => id !== shard.id);
        if (shard.profile) {
          Object.entries(shard.profile).forEach(([key, val]) => {
            const profileKey = key as keyof GameProfile;
            newProfile[profileKey] = Math.max(10, Math.min(100, newProfile[profileKey] - (val || 0)));
          });
        }
      } else {
        // Select & verify limit constraints
        const levelObj = LEVELS[levelIndex];
        if (updatedIds.length >= levelObj.maxKeep) {
          return prev; // Exceeds limit
        }
        updatedIds.push(shard.id);
        if (shard.profile) {
          Object.entries(shard.profile).forEach(([key, val]) => {
            const profileKey = key as keyof GameProfile;
            newProfile[profileKey] = Math.max(10, Math.min(100, newProfile[profileKey] + (val || 0)));
          });
        }
      }

      return {
        ...prev,
        profile: newProfile,
        keptShards: {
          ...prev.keptShards,
          [levelIndex]: updatedIds
        }
      };
    });
  };

  const handleConfirmShards = (levelIndex: number) => {
    // Shard lock validated on screen level
  };

  // Progression orchestrator
  const handleFinishLevel = () => {
    const nextIdx = gameState.currentLevel + 1;
    if (nextIdx < LEVELS.length) {
      // Show transition dialog with period-accurate hints from the time-space companion system
      setActiveTransitionIndex(gameState.currentLevel);
    } else {
      // Go to final compilation
      setGameState(prev => ({
        ...prev,
        currentLevel: 9,
        phase: 'finale'
      }));
    }
  };

  const handleNextLevelFromTransition = () => {
    const nextIdx = (activeTransitionIndex ?? 0) + 1;
    setActiveTransitionIndex(null);
    setGameState(prev => ({
      ...prev,
      currentLevel: nextIdx,
      phase: 'discover'
    }));
  };

  // Add individual Q&A message to level log
  const handleAddChatMessage = (msg: { role: 'user' | 'assistant'; text: string }) => {
    setGameState(prev => {
      const activeHist = prev.chatHistory[prev.currentLevel] || [];
      return {
        ...prev,
        chatHistory: {
          ...prev.chatHistory,
          [prev.currentLevel]: [...activeHist, msg]
        }
      };
    });
  };

  // Fetch or fallback generated classic ancient memorial
  const handleFetchAiVerdict = async () => {
    if (!gameState.selectedFinalVerdict) return;
    setGameState(prev => ({ ...prev, aiVerdictLoading: true }));

    // Prepare list of chosen shards across levels
    const chosenShardsWithText: any[] = [];
    Object.entries(gameState.keptShards).forEach(([lvlKey, shardIds]) => {
      const levelIdx = parseInt(lvlKey);
      const lvlObj = LEVELS[levelIdx];
      if (lvlObj) {
        (shardIds as number[]).forEach(id => {
          const shardObj = lvlObj.shards.find((s: any) => s.id === id);
          if (shardObj) {
            chosenShardsWithText.push({
              levelTitle: lvlObj.title,
              text: shardObj.text,
              type: shardObj.type
            });
          }
        });
      }
    });

    try {
      const response = await fetch('/api/ai/verdict', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profile: {
            type: gameState.profile.empathy > 65 ? '共情同哀儒学者' : gameState.profile.skepticism > 60 ? '极冷御下监军' : '平衡观察者',
            ...gameState.profile
          },
          chosenShards: chosenShardsWithText,
          selectedVerdict: gameState.selectedFinalVerdict
        })
      });

      if (!response.ok) throw new Error('时空密折局回执失败。');
      const data = await response.json();
      setGameState(prev => ({
        ...prev,
        aiCustomVerdict: data.text,
        aiVerdictLoading: false
      }));
    } catch (err) {
      console.warn("API Error, using fallback:", err);
      // Perfect fallback matching selectedVerdict options
      let fallText = "";
      if (gameState.selectedFinalVerdict === 'guilty') {
        fallText = `臣密使谨奏陛下：\n\n伏维圣上，臣奉诏深察豫章海昏侯府。细核其私藏之大音编钟、窖存累达千百之巨万高纯金饼。其规僭汉制列侯通典，心怀愤怼而口宣遵善，实属阳奉阴违之权诈狂徒！贺虽面壁于孔子圣人屏风之前，意在做戏以愚弄朝廷刺探耳目。臣请陛下收夺其一应王室旧赏，断其勾连不轨之路，严置鹰犬死守，以靖天下大汉永安！\n\n臣密使冒死叩伏谨上。`;
      } else if (gameState.selectedFinalVerdict === 'innocent') {
        fallText = `臣密使谨奏陛下：\n\n伏维主圣，臣奉御批暗查海昏。刘贺自流徙于蛮荒，闭门谢绝外藩，终年惟捧失传绝学《齐论语》竹简深夜朱圈。臣细校其衣镜《衣镜赋》所书‘正衣冠、省躬咎’之笔迹，及金饼封箧未动之痕。贺当年登基，实乃霍光等权臣摆弄之无辜傀儡，在封地早已气血枯折，绝无操戈作乱之能。臣祈陛下念同胞血脉之恩，矜悯其年少无知，赦其宗族，彰朝廷仁恕广哀之美德。\n\n臣密使叩首奉折谨上。`;
      } else if (gameState.selectedFinalVerdict === 'doubt') {
        fallText = `臣密使辅奉密谕：\n\n臣经月暗度海昏，审物校章。然而刘贺大墓器物繁复相互反指。其玉印螭纽乃王规，私名却见悲微；其金饼千足而不可呈送，其编钟三堵而无军兵响动。或言其求仙炼丹度残年，或断其醉于芋醴远红尘。真真假假，矛盾难勘重叠，均处于王法博弈灰色温差。臣不轨片面乱上，乞陛下开圣人之明断，独自裁夺这一两千年悬而不决之帝星遗命。\n\n臣密使惶悚叩首谨奏。`;
      } else {
        fallText = `臣密使顿首奏疏：\n\n臣巡于江右，审刘贺之一生四大落差，乃惊觉千古史书所斥其‘二十七日，一千一百二十七事’乃朝臣霍光一派构陷之刻板官样叙事！刘贺身处权政漩涡，卧室长伴孔子、贤士屏风，手抄《齐论·知道》古本探讨知人善任与用德行政。圣贤之光直接重击了《汉书》之罗织丑化。成王败寇，写史之朱砂往往由得胜之未央宫刺史把持，地底之不倒遗存才是真正的天地见证，臣请圣上明析历史书写背后的倾轨重夺！\n\n臣密使冒死泣血谨奏。`;
      }
      setGameState(prev => ({
        ...prev,
        aiCustomVerdict: fallText,
        aiVerdictLoading: false
      }));
    }
  };

  const playVoice = (text: string) => {
    import('./utils/voice').then(({ playVoiceGlobal }) => {
      playVoiceGlobal(text, true);
    });
  };

  React.useEffect(() => {
    if (activeTransitionIndex !== null) {
      playVoice('密使，你已勘验完物证《》并锁定对应的证据链。');
    }
  }, [activeTransitionIndex]);
  const handleRestartGame = () => {
    setGameState({
      currentLevel: -1,
      phase: 'prologue',
      profile: INITIAL_PROFILE,
      keptShards: {},
      chatHistory: {},
      hintCount: 0,
      selectedFinalVerdict: null,
      selfieImage: null,
      customSelfieStyle: 'none',
      aiCustomVerdict: null,
      aiVerdictLoading: false
    });
    setActiveTransitionIndex(null);
  };

  // Cancel any active SpeechSynthesis voice narration when level, phase, transitions, or dashboard gets toggled (navigating away to unrelated sections)
  React.useEffect(() => {
    const cancelSpeech = () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        if (window.speechSynthesis.speaking) {
          window.speechSynthesis.cancel();
        }
      }
    };

    cancelSpeech();

    return () => {
      cancelSpeech();
    };
  }, [gameState.currentLevel, gameState.phase, activeTransitionIndex, showDashboard]);

  const activeLevel = LEVELS[gameState.currentLevel];

  return (
    <div className="h-screen w-screen text-[#f0e9d8] bg-[#0c0b0a] font-sans antialiased overflow-hidden relative flex flex-col justify-between">
      
      {/* 1. Universal Top Header Banner */}
      <header className="border-b border-[#c9a96e]/20 bg-black/80 backdrop-blur-lg px-3 py-2 sm:py-2.5 flex items-center justify-between sticky top-0 z-50 h-[52px] shrink-0">
        <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0">
          <span className="text-base sm:text-xl shrink-0">🏛</span>
          <div className="text-left min-w-0">
            <h1 className="text-[10.5px] sm:text-xs md:text-sm font-bold tracking-wider sm:tracking-widest text-[#c9a96e] uppercase truncate font-serif">
              海昏侯博物馆AI沉浸式解谜游戏
            </h1>
            <span className="text-[8px] sm:text-[9px] text-red-500/80 font-bold tracking-wider truncate block">
              ——穿越西汉·密使探案——
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            onClick={() => setShowDeveloperPanel(prev => !prev)}
            className="px-2.5 sm:px-3.5 py-1.5 bg-[#4B1212] hover:bg-[#781B1B] hover:border-red-500 text-[#FFC1C1] border border-[#7B1F1F]/50 text-[10px] sm:text-[11px] font-mono rounded-md sm:rounded-lg transition-all flex items-center gap-1 font-bold cursor-pointer shadow-md animate-pulse"
            title="开发者/测试 快速跳关调试面板"
          >
            🛠️ 调试
          </button>

          {gameState.currentLevel >= 0 && (
            <>
              {gameState.currentLevel < 9 && (
                <button
                  onClick={() => {
                    try {
                      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
                      if (AudioContext) {
                        const ctx = new AudioContext();
                        const osc = ctx.createOscillator();
                        const gain = ctx.createGain();
                        osc.type = 'triangle';
                        osc.frequency.setValueAtTime(350, ctx.currentTime);
                        gain.gain.setValueAtTime(0.08, ctx.currentTime);
                        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);
                        osc.connect(gain);
                        gain.connect(ctx.destination);
                        osc.start();
                        osc.stop(ctx.currentTime + 0.15);
                      }
                    } catch (e) {}
                    setShowDashboard(true);
                  }}
                  className="px-2.5 sm:px-4 py-1.5 bg-[#1c1813] hover:bg-[#c9a96e] hover:text-black hover:border-amber-400 text-[#ebd7b5] border border-[#c9a96e]/30 text-[9px] sm:text-[10px] md:text-xs tracking-wider sm:tracking-widest rounded-md sm:rounded-lg transition-all flex items-center gap-1 font-bold sm:font-extrabold cursor-pointer font-serif shadow-md hover:scale-102 active:scale-98"
                >
                  🗺️ <span className="hidden sm:inline">密使大本营</span><span className="inline sm:hidden">本营</span>
                </button>
              )}
              <div className="text-right hidden md:block">
                <span className="text-[10px] text-[#e8d5a3]/50 tracking-wider uppercase block">特务密使</span>
                <span className="text-[11px] text-[#c9a96e] font-bold">元康三年特命</span>
              </div>
              {gameState.selfieImage ? (
                <button
                  onClick={() => {
                    setIsTokenFlipped(false);
                    setShowTokenModal(true);
                  }}
                  className="w-8 h-8 sm:w-11 sm:h-11 rounded-full border-2 border-double border-[#c9a96e] hover:border-amber-400 p-[1px] bg-neutral-900 object-cover relative group cursor-pointer transition-transform hover:scale-110 active:scale-95 shadow-lg flex items-center justify-center overflow-hidden"
                  title="点击视察双面密使令牌"
                >
                  <img 
                    src={gameState.selfieImage} 
                    className="w-full h-full rounded-full object-cover" 
                    alt="styled portrait" 
                  />
                  <span className="absolute bottom-0 right-1 w-2.5 h-2.5 bg-amber-500 rounded-full border border-black animate-pulse" />
                </button>
              ) : (
                <div className="w-8 h-8 sm:w-11 sm:h-11 rounded-full bg-[#1c1813] border border-[#c9a96e]/30 flex items-center justify-center text-[8px] sm:text-[10px] text-stone-500 font-serif">
                  凭信
                </div>
              )}
            </>
          )}
        </div>
      </header>

      {/* 2. Main content router */}
      <main className="flex-grow p-2.5 sm:p-4 overflow-y-auto w-full relative z-10 flex flex-col items-center justify-start">
        {gameState.currentLevel === -1 ? (
          <Prologue onStartGame={handleStartGame} />
        ) : gameState.currentLevel === 9 ? (
          <Finale
            profile={gameState.profile}
            keptShards={gameState.keptShards}
            allLevels={LEVELS}
            selectedVerdict={gameState.selectedFinalVerdict}
            onSelectVerdict={(verdict) => {
              setGameState(prev => ({ ...prev, selectedFinalVerdict: verdict }));
            }}
            selfieImage={gameState.selfieImage}
            aiCustomVerdict={gameState.aiCustomVerdict}
            aiVerdictLoading={gameState.aiVerdictLoading}
            onFetchVerdict={handleFetchAiVerdict}
            onRestartGame={handleRestartGame}
          />
        ) : (
          activeLevel && (
            <LevelScreen
              key={gameState.currentLevel}
              level={activeLevel}
              levelIndex={gameState.currentLevel}
              profile={gameState.profile}
              selfieImage={gameState.selfieImage}
              selectedShards={gameState.keptShards[gameState.currentLevel] || []}
              onToggleShard={handleToggleShard}
              onConfirmShards={handleConfirmShards}
              onFinishLevel={handleFinishLevel}
              chatHistory={gameState.chatHistory[gameState.currentLevel] || []}
              onAddChatMessage={handleAddChatMessage}
            />
          )
        )}
      </main>

      {/* 3. Level Completion transition dialog mask */}
      {activeTransitionIndex !== null && (
        <div className="fixed inset-0 bg-black/95 flex items-center justify-center p-6 z-50 animate-fade-in font-sans">
          <div className="w-full max-w-md bg-[#14120e] border border-[#c9a96e]/40 rounded-xl p-6 text-center space-y-6 shadow-2xl relative">
            <span className="text-4xl block animate-bounce">👁</span>
            <div className="space-y-1.5">
              <span className="text-[10px] text-[#c9a96e] tracking-widest uppercase font-bold block">
                <span className="flex items-center gap-1.5"><img src="/time_manager.png" alt="AI" className="w-3.5 h-3.5 rounded-full" />时空管理者 · 调阅西汉秘档中</span>
              </span>
              <h4 className="text-sm font-bold text-white tracking-wider">
                —— 第 {activeTransitionIndex + 1} 关：{LEVELS[activeTransitionIndex].title}完成 ——
              </h4>
            </div>

            <p className="text-xs text-[#ebd7b5]/85 leading-relaxed text-left bg-black/40 p-4 border border-[#c9a96e]/15 rounded-lg font-sans">
              <span className="inline-flex items-center gap-1"><img src="/time_manager.png" alt="AI" className="w-4 h-4 rounded-full" />时空管理者：</span>‘🔍 重点提示：已锁定《{LEVELS[activeTransitionIndex].artifact}》证据链。请准备前往下一关。’
            </p>

            {/* Complete levels offers choices to either move directly or enter the dashboard */}
            <div className="grid grid-cols-1 gap-2">
              <button
                onClick={handleNextLevelFromTransition}
                className="w-full py-3 bg-gradient-to-r from-[#c9a96e] to-[#6b5b3a] hover:from-[#e8d5a3] hover:to-[#c9a96e] text-black font-extrabold text-xs tracking-widest rounded-lg transition-all shadow-md uppercase"
              >
                继续进发，搜罗下桩国宝重器 →
              </button>
              
              <button
                onClick={() => {
                  setActiveTransitionIndex(null);
                  setShowDashboard(true);
                }}
                className="w-full py-2.5 bg-zinc-900 hover:bg-zinc-800 text-stone-300 border border-[#c9a96e]/20 hover:text-white font-bold text-xs tracking-widest rounded-lg transition-all"
              >
                返回密使大本营查看全局 🗺️
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3.5 Central Dashboard HUD Interactive Astrolabe Modal */}
      {showDashboard && (
        <Dashboard
          allLevels={LEVELS}
          currentLevel={gameState.currentLevel}
          profile={gameState.profile}
          keptShards={gameState.keptShards}
          onSelectLevel={handleSelectLevelFromDashboard}
          onClose={() => setShowDashboard(false)}
          selfieImage={gameState.selfieImage}
        />
      )}

      {/* 4. Envoy Double-sided Credentials Token Card Modal */}
      {showTokenModal && (
        <div id="credentials-token-modal" className="fixed inset-0 bg-black/90 flex flex-col items-center justify-center p-3 sm:p-6 z-50 animate-fade-in font-sans">
          
          <div className="w-full max-w-sm sm:max-w-md bg-[#12100d] border-2 border-double border-[#c9a96e]/50 rounded-2xl p-4 sm:p-6 space-y-4 shadow-2xl relative text-center">
            
            {/* Modal headers */}
            <div>
              <span className="text-[9px] uppercase tracking-[0.25em] text-[#c9a96e] font-extrabold block">
                时空特委 · 密使御封凭记
              </span>
              <h3 className="text-md sm:text-lg font-bold text-white tracking-widest font-serif mt-1">
                时空密使身印令牌
              </h3>
              <p className="text-[10px] text-[#e8d5a3]/50 max-w-xs mx-auto leading-normal mt-1.5 font-sans">
                点击金玉牌或下方按钮，可完成双面翻转。正面显示经西汉风格渲染的密使容颜；背面为九关功勋锁合的绝密密折信。
              </p>
            </div>

            {/* PERSPECTIVE CARD WRAPPER */}
            <div className="flex justify-center items-center py-2 select-none font-sans">
              <div 
                className="w-[280px] h-[370px] cursor-pointer scale-95 sm:scale-100"
                style={{ perspective: '1000px' }}
                onClick={() => setIsTokenFlipped(!isTokenFlipped)}
              >
                <div 
                  className="relative w-full h-full transition-transform duration-700 ease-out"
                  style={{ 
                    transformStyle: 'preserve-3d',
                    transform: isTokenFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)'
                  }}
                >
                  
                  {/* FRONT SIDE (Styled Portrait) */}
                  <div 
                    className="absolute inset-0 w-full h-full rounded-xl border-4 border-double border-[#c9a96e] bg-[#1a1612] bg-[radial-gradient(circle_at_center,rgba(40,30,20,0.5)_0%,rgba(10,8,6,1)_100%)] p-4 flex flex-col justify-between items-center shadow-2xl overflow-hidden"
                    style={{ backfaceVisibility: 'hidden' }}
                  >
                    {/* Elegant Corner patterns */}
                    <div className="absolute top-1 left-1 w-3 h-3 border-t border-l border-[#c9a96e]/30" />
                    <div className="absolute top-1 right-1 w-3 h-3 border-t border-r border-[#c9a96e]/30" />
                    <div className="absolute bottom-1 left-1 w-3 h-3 border-b border-l border-[#c9a96e]/30" />
                    <div className="absolute bottom-1 right-1 w-3 h-3 border-b border-r border-[#c9a96e]/30" />

                    <div className="text-[9px] font-serif text-[#c9a96e] tracking-[0.2em] uppercase border-b border-[#c9a96e]/15 pb-1 w-full text-center">
                      大汉御授特命密使印牒
                    </div>

                    {/* Large stylized photo container */}
                    <div className="w-[180px] h-[180px] rounded-lg border-2 border-[#c9a96e]/60 overflow-hidden bg-black/50 shadow-inner relative flex items-center justify-center">
                      {gameState.selfieImage ? (
                        <img 
                          src={gameState.selfieImage} 
                          className="w-full h-full object-cover" 
                          alt="AI styled portrait" 
                        />
                      ) : (
                        <span className="text-stone-600 text-[10px]">密使容貌尚未绘就</span>
                      )}
                      
                      {/* Interactive Flip hint overlay */}
                      <div className="absolute inset-0 bg-black/40 opacity-0 hover:opacity-100 transition-opacity flex items-center justify-center text-stone-200 text-xs font-serif">
                        点击翻面 🔄
                      </div>
                    </div>

                    {/* Identity footer */}
                    <div className="text-center space-y-1 w-full">
                      <div className="text-xs font-serif text-white tracking-widest font-bold">
                        长安特派密事 · 秘史法相
                      </div>
                      <div className="text-[8px] font-mono text-[#ebd7b5]/50 uppercase tracking-widest">
                        元康三年秋 · 豫章海昏特批
                      </div>
                      
                      {/* Authentic stamp decal */}
                      <div className="text-[9px] font-serif font-bold text-red-600 border border-red-600/30 bg-red-950/10 inline-block px-2 py-0.5 mt-1 rounded scale-95 select-none font-serif">
                        密使身印书
                      </div>
                    </div>
                  </div>

                  {/* BACK SIDE (Unlocked Calligraphy Scroll 3x3) */}
                  <div 
                    className="absolute inset-0 w-full h-full rounded-xl border-4 border-double border-[#92400e]/30 bg-[#f4ebd7] p-3 flex flex-col justify-between items-center shadow-2xl overflow-hidden text-[#2d1212]"
                    style={{ 
                      backfaceVisibility: 'hidden',
                      transform: 'rotateY(180deg)'
                    }}
                  >
                    {/* Ancient scroll lines separator */}
                    <div className="absolute inset-y-0 left-3 w-[1px] bg-red-800/[0.07]" />
                    <div className="absolute inset-y-0 right-3 w-[1px] bg-red-800/[0.07]" />

                    <div className="text-[9px] font-serif text-[#8f1e1e] font-bold tracking-[0.1em] border-b border-[#ab8e60]/30 pb-0.5 w-full text-center">
                      长安特旨 · 九重证据封合密信
                    </div>

                    {/* 3x3 custom Calligraphy segments puzzle */}
                    <div className="w-full h-[240px] grid grid-cols-3 gap-1 p-1 bg-amber-50/40 border border-[#ab8e60]/20 rounded-md overflow-hidden relative">
                      {LEVELS.map((level, idx) => {
                        const isUnlocked = (gameState.keptShards[idx] && gameState.keptShards[idx].length > 0) || gameState.currentLevel > idx || gameState.currentLevel === 9;
                        return (
                          <div 
                            key={idx}
                            className={`rounded border flex flex-col justify-between items-center p-1 relative text-center overflow-hidden h-full ${
                              isUnlocked 
                                ? 'bg-[#f0e8d6] border-[#ab8e60]/40 text-[#421d1d] shadow-sm'
                                : 'bg-[#e5dbc6]/50 border-stone-300 text-stone-400 opacity-40 select-none'
                            }`}
                          >
                            <span className="text-[7px] font-mono text-red-800 scale-90 block tracking-tighter opacity-80 font-serif">
                              {level.num}关线索
                            </span>
                            
                            {isUnlocked ? (
                              <div className="text-[8px] leading-tight font-serif font-bold scale-95 my-auto max-h-[44px] overflow-hidden whitespace-pre-line">
                                {idx === 0 ? "螭纽白印\n辩真伪" :
                                 idx === 1 ? "昌邑食器\n溯世系" :
                                 idx === 2 ? "眼观雁灯\n见高尚" :
                                 idx === 3 ? "甑腔馏器\n探酿醴" :
                                 idx === 4 ? "编钟轩悬\n悲王乐" :
                                 idx === 5 ? "百金上纳\n留忠义" :
                                 idx === 6 ? "麟趾金瑞\n重武皇" :
                                 idx === 7 ? "伴卧孔贤\n斥官史" :
                                 "齐论简札\n修圣德"}
                              </div>
                            ) : (
                              <div className="text-[14px] opacity-20 my-auto">🔒</div>
                            )}

                            <span className="text-[6.5px] scale-90 truncate max-w-full text-[#ab8e60] font-sans">
                              {isUnlocked ? "已合聚" : "密封中"}
                            </span>
                          </div>
                        );
                      })}

                      {/* Overly huge cinnabar stamp watermark if fully completed */}
                      {Object.keys(gameState.keptShards).length >= 9 && (
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none animate-fade-in">
                          <span className="text-[28px] font-serif font-extrabold text-red-700/25 border-4 border-double border-red-700/25 transform -rotate-12 p-2 tracking-widest rounded-lg">
                            御笔钦定
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="text-center w-full space-y-0.5">
                      <div className="text-[9px] font-serif font-extrabold text-[#8c2323] tracking-widest leading-relaxed">
                        「大考既具，密折信道已封，克复天听」
                      </div>
                      <div className="text-[7.5px] font-sans text-stone-500 scale-95">
                        翻转至背面 · 长安特派传符收起印记
                      </div>
                    </div>
                  </div>

                </div>
              </div>
            </div>

            {/* Action panel */}
            <div className="space-y-2">
              <button
                onClick={() => setIsTokenFlipped(!isTokenFlipped)}
                className="w-full py-2 bg-gradient-to-r from-[#ab8e60] to-[#6b5b3a] text-black hover:from-[#ebd7b5] font-extrabold text-[10.5px] tracking-wider uppercase rounded-xl shadow cursor-pointer transition-colors"
              >
                🔄 翻面令牌视察
              </button>

              <button
                onClick={() => setShowTokenModal(false)}
                className="w-full py-2 bg-neutral-900 hover:bg-neutral-800 text-[#ebd7b5] border border-[#c9a96e]/30 font-extrabold text-[10px] tracking-widest uppercase rounded-xl cursor-pointer"
              >
                领旨归营, 续续解解 🤝
              </button>

              {/* Social text sharing preset */}
              <p className="text-[8px] text-amber-500/65 font-sans leading-relaxed tracking-wide px-2 mt-1 select-all hover:bg-amber-950/20 py-1 rounded transition-colors cursor-help" title="双击可一键全选复制分享词！">
                分享口信："【海昏侯密使档案】我在海昏侯博物馆完成了时空穿越，这是我的密使身份画像——来和我一起揭开海昏侯的秘密！"
              </p>
            </div>

          </div>

        </div>
      )}

      {/* 5. Developer/Testing Helper Floating Panel */}
      {showDeveloperPanel && (
        <div id="developer-testing-panel" className="fixed top-[58px] right-4 w-80 max-w-[calc(100vw-32px)] bg-[#13110e]/95 border-2 border-[#c9a96e] rounded-xl shadow-2xl p-4 z-[9999] text-left font-sans space-y-4 text-xs text-stone-200 backdrop-blur-md max-h-[calc(100vh-80px)] overflow-y-auto animate-fade-in">
          
          <div className="flex items-center justify-between border-b border-[#c9a96e]/30 pb-2">
            <span className="text-[#ebd7b5] font-bold text-[13px] font-serif flex items-center gap-1.5">
              🛠️ 开发者密道面板
            </span>
            <button 
              onClick={() => setShowDeveloperPanel(false)}
              className="text-stone-400 hover:text-[#ebd7b5] px-2 py-0.5 bg-stone-900 border border-white/5 rounded text-[10px] cursor-pointer"
            >
              关闭 ✕
            </button>
          </div>

          <div className="space-y-1 bg-black/40 p-2.5 rounded border border-white/5">
            <h4 className="text-[#c9a96e] font-serif font-bold text-[11px] uppercase tracking-wide">
              ⚡ 关卡直接穿梭
            </h4>
            <p className="text-[10px] text-stone-400 mb-2">直接跃迁到指定关卡位置：</p>
            <div className="grid grid-cols-2 gap-1 px-0.5">
              <button
                onClick={() => {
                  setGameState(prev => ({ ...prev, currentLevel: -1, phase: 'prologue' }));
                  setActiveTransitionIndex(null);
                  setShowDashboard(false);
                }}
                className={`py-1 rounded text-center text-[10px] font-bold border transition-colors cursor-pointer ${
                  gameState.currentLevel === -1
                    ? 'bg-amber-600 text-black border-amber-400'
                    : 'bg-stone-900 text-stone-300 border-white/10 hover:border-amber-500/30'
                }`}
              >
                0. 序章 (拍照)
              </button>
              
              {LEVELS.map((lvl, index) => (
                <button
                  key={index}
                  onClick={() => {
                    setGameState(prev => ({ ...prev, currentLevel: index, phase: 'discover' }));
                    setActiveTransitionIndex(null);
                    setShowDashboard(false);
                  }}
                  className={`py-1 rounded text-left px-1.5 text-[10px] font-bold border transition-colors cursor-pointer truncate ${
                    gameState.currentLevel === index
                      ? 'bg-amber-600 text-black border-amber-400'
                      : 'bg-stone-900 text-stone-300 border-white/10 hover:border-amber-500/30'
                  }`}
                  title={`${index + 1}. ${lvl.title}`}
                >
                  {index + 1}. {lvl.title}
                </button>
              ))}

              <button
                onClick={() => {
                  setGameState(prev => ({ ...prev, currentLevel: 9, phase: 'finale' }));
                  setActiveTransitionIndex(null);
                  setShowDashboard(false);
                }}
                className={`py-1 rounded text-center text-[10px] font-bold border transition-colors cursor-pointer ${
                  gameState.currentLevel === 9
                    ? 'bg-amber-600 text-black border-amber-400'
                    : 'bg-stone-900 text-stone-300 border-white/10 hover:border-amber-500/30'
                }`}
              >
                终. 判定之章
              </button>
            </div>
          </div>

          {gameState.currentLevel >= 0 && gameState.currentLevel <= 8 && (
            <div className="space-y-1 bg-black/40 p-2.5 rounded border border-white/5">
              <h4 className="text-[#c9a96e] font-serif font-bold text-[11px] uppercase tracking-wide">
                🧭 当前关卡内环节跳跃
              </h4>
              <p className="text-[10px] text-stone-400 mb-2">切换当前解锁进度页面：</p>
              <div className="grid grid-cols-3 gap-1">
                {(['discover', 'info', 'puzzle', 'shards', 'chat'] as const).map(p => (
                  <button
                    key={p}
                    onClick={() => {
                      setGameState(prev => ({ ...prev, phase: p }));
                    }}
                    className={`py-1 rounded text-center text-[9px] font-mono border transition-colors cursor-pointer ${
                      gameState.phase === p
                        ? 'bg-amber-700/80 text-white border-amber-400 font-bold'
                        : 'bg-stone-900/60 text-stone-400 border-white/5 hover:border-amber-500/10'
                    }`}
                  >
                    {p === 'discover' ? '1.引言' :
                     p === 'info' ? '2.档案' :
                     p === 'puzzle' ? '3.互动' :
                     p === 'shards' ? '4.线索' : '5.追问'}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-1.5 bg-black/40 p-2.5 rounded border border-white/5">
            <h4 className="text-[#c9a96e] font-serif font-bold text-[11px] uppercase tracking-wide">
              📊 密使心能属性微调
            </h4>
            <div className="space-y-2">
              {Object.entries(gameState.profile).map(([key, val]) => {
                const pKey = key as keyof GameProfile;
                const valNum = val as number;
                return (
                  <div key={key} className="flex items-center justify-between font-mono text-[10px]">
                    <span className="capitalize">{key === 'empathy' ? '共情 (empathy)' :
                                                 key === 'skepticism' ? '审慎 (skepticism)' :
                                                 key === 'literacy' ? '文学 (literacy)' :
                                                 key === 'power' ? '权谋 (power)' : '豁达 (openness)'}</span>
                    <div className="flex items-center gap-1.5">
                      <button 
                        onClick={() => {
                          setGameState(prev => ({
                            ...prev,
                            profile: { ...prev.profile, [pKey]: Math.max(0, valNum - 10) }
                          }));
                        }}
                        className="w-5 h-5 bg-stone-800 hover:bg-stone-700 rounded text-center font-bold text-stone-300 cursor-pointer"
                      >
                        -
                      </button>
                      <span className="w-8 text-center text-[#ebd7b5] font-bold">{valNum}%</span>
                      <button 
                        onClick={() => {
                          setGameState(prev => ({
                            ...prev,
                            profile: { ...prev.profile, [pKey]: Math.min(100, valNum + 10) }
                          }));
                        }}
                        className="w-5 h-5 bg-stone-800 hover:bg-stone-700 rounded text-center font-bold text-stone-300 cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="space-y-2 pt-1 font-sans">
            <button
              onClick={handleAutofillAllShards}
              className="w-full py-2.5 bg-gradient-to-r from-red-850 to-amber-800 hover:from-red-800 hover:to-amber-700 text-white font-bold tracking-widest text-[10px] rounded-lg cursor-pointer shadow border border-red-500/25 transition-all text-center"
            >
              🚀 一键满载线索并飞升终章 (调试判定)
            </button>
            
            <button
              onClick={() => {
                handleRestartGame();
                setShowDeveloperPanel(false);
              }}
              className="w-full py-1.5 bg-stone-900 border border-white/5 hover:bg-stone-800 text-stone-400 hover:text-white text-[9.5px] rounded-md cursor-pointer transition-colors text-center"
            >
              🔄 清空所有进度与缓存重置
            </button>
          </div>

        </div>
      )}

      {/* 4. Footer credits conforming to Anti-AI-slop professional look (No port number, online badge, clutter-motive indicators) */}
      <footer className="py-6 border-t border-[#c9a96e]/10 text-center text-[10px] text-[#e8d5a3]/30 tracking-widest uppercase">
        <p>© 2026 海昏侯博物馆AI沉浸式解谜游戏 ——穿越西汉·密使探案——  · 时空管理导览系统</p>
      </footer>
    </div>
  );
}
