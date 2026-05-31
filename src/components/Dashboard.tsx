import React, { useState } from 'react';
import { Level, Shard, GameProfile } from '../types';
import { 
  Trophy, 
  BookOpen, 
  Calendar, 
  MapPin, 
  Compass, 
  Lock, 
  Layers, 
  ShieldAlert, 
  Heart, 
  Feather, 
  Sparkles, 
  ChevronRight, 
  Eye, 
  User, 
  HelpCircle,
  FileText
} from 'lucide-react';

interface DashboardProps {
  allLevels: Level[];
  currentLevel: number;
  profile: GameProfile;
  keptShards: { [levelIndex: number]: number[] };
  onSelectLevel: (index: number) => void;
  onClose: () => void;
  selfieImage: string | null;
}

export default function Dashboard({
  allLevels,
  currentLevel,
  profile,
  keptShards,
  onSelectLevel,
  onClose,
  selfieImage
}: DashboardProps) {
  const [activeTab, setActiveTab] = useState<'map' | 'vault' | 'constellation'>('map');

  // Custom premium synth audio node generator for ancient ceremonial resonance
  const playSfx = (type: 'chirp' | 'success' | 'tab' | 'error') => {
    try {
      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContext) return;
      const ctx = new AudioContext();
      
      if (type === 'chirp') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(330, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(660, ctx.currentTime + 0.15);
        gain.gain.setValueAtTime(0.08, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.15);
      } else if (type === 'success') {
        // High gold chime tone
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const gain = ctx.createGain();
        osc1.frequency.setValueAtTime(523.25, ctx.currentTime); // C5
        osc2.frequency.setValueAtTime(659.25, ctx.currentTime); // E5
        osc1.type = 'sine';
        osc2.type = 'sine';
        gain.gain.setValueAtTime(0.12, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
        osc1.connect(gain);
        osc2.connect(gain);
        gain.connect(ctx.destination);
        osc1.start();
        osc2.start();
        osc1.stop(ctx.currentTime + 0.4);
        osc2.stop(ctx.currentTime + 0.4);
      } else if (type === 'tab') {
        // Low warm wooden block tap
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(120, ctx.currentTime);
        gain.gain.setValueAtTime(0.15, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.08);
      } else if (type === 'error') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(110, ctx.currentTime);
        gain.gain.setValueAtTime(0.08, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.2);
      }
    } catch (e) {}
  };

  const handleTabChange = (tab: 'map' | 'vault' | 'constellation') => {
    playSfx('tab');
    setActiveTab(tab);
  };

  // Check which levels are completed, unlocked or locked
  const getLevelStatus = (index: number): 'completed' | 'current' | 'unlocked' | 'locked' => {
    // Current level is where they explicitly are
    if (index === currentLevel) {
      return 'current';
    }

    const hasShards = keptShards[index] && keptShards[index].length > 0;
    if (hasShards) {
      return 'completed';
    }

    // Determine furthest unlocked index (Sequential: index is unlocked if previous is completed)
    if (index === 0) return 'unlocked';
    const isPrevCompleted = keptShards[index - 1] && keptShards[index - 1].length > 0;
    if (isPrevCompleted) {
      return 'unlocked';
    }

    // Free flow safety - if currentLevel is higher than this, it is unlocked
    if (currentLevel > index) {
      return 'unlocked';
    }

    return 'locked';
  };

  const completedCount = allLevels.filter((_, idx) => {
    return (keptShards[idx] && keptShards[idx].length > 0) || currentLevel > idx;
  }).length;

  const totalShardsCollected = Object.values(keptShards).reduce((acc, ids) => acc + (ids?.length || 0), 0);

  // Profile status evaluator
  const getEnvoyTitleAndTrait = () => {
    const { empathy, skepticism, literacy, power, openness } = profile;
    const maxVal = Math.max(empathy, skepticism, literacy, power, openness);
    
    if (maxVal === empathy) {
      return { title: '太皇至上·同悲儒吏', desc: '怀仁心以校史迹，见孤魂而生哀悯。你坚信地下出土的日常瓦釜印记，远比成王败寇的血盟密简更能呼唤大汉温度。', style: 'border-[#df4141]/50 text-[#f55959] bg-[#3c1717]/40' };
    }
    if (maxVal === skepticism) {
      return { title: '廷尉法理·格物密案司', desc: '冷眼勘察，寸土不漏。你对刘贺的所有谦辞深藏怀疑，力求以无遗漏的证据对合大宗庙典，冷峻客观。', style: 'border-[#5cb8ff]/50 text-[#8adeff] bg-[#16273c]/40' };
    }
    if (maxVal === literacy) {
      return { title: '尚书房·大汉通史博学侍读', desc: '深谙微言大义，敏求文字底色。比起虚浮的情感，你更致力于挖掘竹简铭文中的每一个生僻汉字与春秋笔法相争。', style: 'border-[#eecf7d]/50 text-[#f6df9a] bg-[#392e15]/40' };
    }
    if (maxVal === power) {
      return { title: '未央宫·御前钦命决裂铁卫', desc: '深谙帝业权柄之残酷，毫不留情地解构任何僭越不臣。你时刻代表最高集权法统，洞烛朝堂与藩封之间的终极角逐。', style: 'border-[#df813b]/50 text-[#ffa05c] bg-[#3a2010]/40' };
    }
    return { title: '太学司业·时空中枢博学者', desc: '不偏不倚，八荒圆融。在权力对垒與道德评量面前，你既能洞察历史胜利者的歪曲，亦能理解天子安邦的不得已。', style: 'border-[#c9a96e]/50 text-[#ebd7b5] bg-[#221c12]/40' };
  };

  const envoy = getEnvoyTitleAndTrait();

  const handleCardClick = (idx: number, status: string) => {
    if (status === 'locked') {
      playSfx('error');
      return;
    }
    playSfx('success');
    onSelectLevel(idx);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-[#070605]/95 backdrop-blur-xl z-[100] h-screen w-screen overflow-hidden flex flex-col font-sans text-stone-200">
      
      {/* Dynamic scanlines & ambient gold background glow */}
      <div className="absolute inset-0 opacity-[0.03] bg-[linear-gradient(rgba(201,169,110,0.15)_1px,transparent_1px),linear-gradient(90deg,rgba(201,169,110,0.15)_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none" />
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[500px] h-[300px] bg-gradient-to-b from-[#c9a96e]/10 to-transparent blur-[120px] pointer-events-none" />

      {/* 2. Top Navigation Hub */}
      <div className="max-w-6xl w-full mx-auto px-2.5 sm:px-4 pt-2 sm:pt-3 pb-3 flex-grow h-[calc(100vh-20px)] flex flex-col relative z-20">
        
        {/* Header Display */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b border-[#c9a96e]/15 pb-4 gap-3">
          <div className="w-full">
            <div className="flex items-center gap-2">
              <span className="text-lg sm:text-xl p-1 bg-[#1c1813] border border-[#c9a96e]/30 rounded text-[#c9a96e]">🗺️</span>
              <div>
                <h2 className="text-base sm:text-lg md:text-xl font-bold tracking-wider text-[#ebd7b5] font-serif">
                  四、 时空探索大本营中枢星盘
                </h2>
                <p className="text-[8.5px] sm:text-[10px] text-[#e8d5a3]/45 uppercase tracking-widest mt-0.5">
                  海昏侯国千古大探秘 · 时空大纪元纪年星图
                </p>
              </div>
            </div>
            
            {/* Quick stats tags under header */}
            <div className="flex flex-wrap items-center gap-1.5 mt-3">
              <span className="text-[9px] sm:text-[10px] bg-black/50 border border-[#c9a96e]/15 px-2 py-0.5 rounded text-[#e8d5a3] font-mono">
                重组度: <span className="text-[#c9a96e] font-extrabold font-mono">{Math.round((completedCount / 9) * 100)}%</span> ({completedCount}/9)
              </span>
              <span className="text-[9px] sm:text-[10px] bg-black/50 border border-[#c9a96e]/15 px-2 py-0.5 rounded text-[#ebd7b5] font-mono">
                密证: <span className="text-[#c9a96e] font-extrabold font-mono">{totalShardsCollected}</span> 枚
              </span>
              <span className="text-[9px] sm:text-[10px] bg-[#221010] border border-[#cc3c3c]/20 px-2 py-0.5 rounded text-red-400 font-mono">
                {envoy.title.split('·')[0]}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 w-full md:w-auto justify-end mt-1 md:mt-0">
            <button
              onClick={() => {
                playSfx('chirp');
                onClose();
              }}
              className="px-4 py-1.5 sm:px-5 sm:py-2 bg-gradient-to-r from-[#c9a96e] to-[#80693f] hover:from-[#e8d5a3] hover:to-[#c9a96e] text-black font-extrabold text-[10.5px] tracking-wider rounded transition-all shadow-md hover:scale-105 active:scale-95 cursor-pointer uppercase w-full md:w-auto"
              id="dashboard_close_btn"
            >
              返回当下关卡 ↩
            </button>
          </div>
        </div>

        {/* Tab switch bar */}
        <div className="flex border-b border-white/5 mt-4 relative p-0.5 bg-black/40 rounded max-w-lg gap-0.5">
          <button
            onClick={() => handleTabChange('map')}
            className={`flex-1 py-1.5 sm:py-2.5 text-[10px] sm:text-xs font-bold tracking-wider transition-all rounded flex items-center justify-center gap-1 sm:gap-2 ${
              activeTab === 'map' 
                ? 'bg-[#c9a96e] text-black shadow-lg shadow-[#c9a96e]/10' 
                : 'text-stone-400 hover:text-[#ebd7b5] hover:bg-white/5'
            }`}
          >
            <Compass className="w-3.5 h-3.5 sm:w-4.5 sm:h-4.5" />
            <span className="block sm:hidden">星盘</span>
            <span className="hidden sm:block">九大墓室星盘</span>
          </button>
          <button
            onClick={() => handleTabChange('vault')}
            className={`flex-1 py-1.5 sm:py-2.5 text-[10px] sm:text-xs font-bold tracking-wider transition-all rounded flex items-center justify-center gap-1 sm:gap-2 ${
              activeTab === 'vault' 
                ? 'bg-[#c9a96e] text-black shadow-lg shadow-[#c9a96e]/10' 
                : 'text-stone-400 hover:text-[#ebd7b5] hover:bg-white/5'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5 sm:w-4.5 sm:h-4.5" />
            <span className="block sm:hidden">证据箧</span>
            <span className="hidden sm:block">御府证据大箧</span>
          </button>
          <button
            onClick={() => handleTabChange('constellation')}
            className={`flex-1 py-1.5 sm:py-2.5 text-[10px] sm:text-xs font-bold tracking-wider transition-all rounded flex items-center justify-center gap-1 sm:gap-2 ${
              activeTab === 'constellation' 
                ? 'bg-[#c9a96e] text-black shadow-lg shadow-[#c9a96e]/10' 
                : 'text-stone-400 hover:text-[#ebd7b5] hover:bg-white/5'
            }`}
          >
            <User className="w-3.5 h-3.5 sm:w-4.5 sm:h-4.5" />
            <span className="block sm:hidden">天书牒</span>
            <span className="hidden sm:block">大汉天书官牒 (五维)</span>
          </button>
        </div>

        {/* 3. Main Dashboard Screens Content */}
        <div className="py-2.5 flex-grow overflow-y-auto px-1">
          
          {/* TAB 1: NINE ROOMS STAR MAP + HOLOGRAPHIC PUZZLE CODES */}
          {activeTab === 'map' && (
            <div className="space-y-8 animate-fade-in">
              <div className="bg-gradient-to-r from-[#1c1813]/80 to-[#12100d]/90 border border-[#c9a96e]/20 p-5 rounded-xl">
                <h3 className="text-xs font-extrabold tracking-[0.25em] text-[#c9a96e] uppercase flex items-center gap-1.5 font-serif">
                  <Sparkles className="w-4 h-4 text-amber-400 animate-pulse" />
                  大汉九重九关卡全息简牍星图
                </h3>
                <p className="text-[11px] text-[#e8d5a3]/50 mt-1 leading-relaxed">
                  大汉密印，由下而上。未解之墓尘封于泥，已明之国宝则显照青金。点击任何「已封印」或「探索中」的大门，可即刻扭转时空坐标，自由跨越穿梭该界。
                </p>
              </div>

              {/* 3x3 Grid of Level Gates */}
              <div id="star_map_grid" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-5">
                {allLevels.map((level, idx) => {
                  const status = getLevelStatus(idx);
                  const isCurrent = status === 'current';
                  const isCompleted = status === 'completed';
                  const isUnlocked = status === 'unlocked' || isCurrent || isCompleted;
                  
                  return (
                    <div
                      key={level.num}
                      onClick={() => handleCardClick(idx, status)}
                      className={`relative rounded-lg border p-3.5 sm:p-5 transition-all text-left overflow-hidden flex flex-col justify-between group ${
                        isCurrent 
                          ? 'border-amber-400 bg-amber-950/20 shadow-[0_0_15px_rgba(251,191,36,0.15)] ring-1 ring-amber-400/35 cursor-pointer scale-[1.01]' 
                          : isCompleted
                            ? 'border-[#c9a96e]/40 bg-zinc-900/80 hover:bg-[#181613] hover:border-[#ebd7b5] cursor-pointer'
                            : status === 'unlocked'
                              ? 'border-[#c9a96e]/20 bg-stone-900/60 hover:bg-stone-900/90 hover:border-[#c9a96e]/50 cursor-pointer'
                              : 'border-white/5 bg-[#0f0e0d] opacity-50 cursor-not-allowed'
                      }`}
                    >
                      {/* Cinnabar style background seal overlay when Completed */}
                      {isCompleted && (
                        <div className="absolute -bottom-6 -right-6 text-7xl font-bold font-serif opacity-[0.07] text-[#c9a96e] rotate-12 select-none">
                          已勘
                        </div>
                      )}

                      {/* Locked Overlay mask */}
                      {status === 'locked' && (
                        <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center gap-2 z-10">
                          <Lock className="w-6 h-6 text-stone-600 group-hover:animate-bounce" />
                          <span className="text-[9px] text-[#e8d5a3]/30 tracking-widest font-mono uppercase">
                            大内铜锁锁闭中
                          </span>
                        </div>
                      )}

                      {/* Card Content */}
                      <div>
                        <div className="flex justify-between items-start">
                          <span className="text-[9px] sm:text-[10px] font-mono font-bold tracking-widest text-[#c9a96e] uppercase">
                            第 {level.num} 重 · {level.location.split(' ')[0]}
                          </span>

                          {/* Dynamic State Seal */}
                          {isCurrent && (
                            <span className="text-[8.5px] sm:text-[9px] bg-amber-500/20 text-yellow-400 font-extrabold tracking-wider px-1.5 py-0.5 rounded animate-pulse border border-amber-400/30">
                              ● 密探
                            </span>
                          )}
                          {isCompleted && (
                            <span className="text-[8.5px] sm:text-[9px] bg-emerald-500/10 text-emerald-400 font-extrabold tracking-wider px-1.5 py-0.5 rounded border border-emerald-400/25 flex items-center gap-0.5">
                              ✓ 定谳
                            </span>
                          )}
                          {status === 'unlocked' && (
                            <span className="text-[8.5px] sm:text-[9px] bg-stone-800 text-stone-300 tracking-wider px-1.5 py-0.5 rounded border border-stone-700">
                              未探
                            </span>
                          )}
                        </div>

                        <div className="mt-2.5 sm:mt-4 flex items-center gap-2.5 sm:gap-3">
                          <div className={`w-10 h-10 sm:w-12 sm:h-12 rounded-lg border flex items-center justify-center text-xl sm:text-2xl relative bg-black/50 shrink-0 ${
                            isCurrent ? 'border-amber-400' : 'border-[#c9a96e]/20'
                          }`}>
                            {level.icon}
                            {isCompleted && (
                              <div className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-emerald-400 rounded-full border-2 border-[#14120e]" />
                            )}
                          </div>
                          <div>
                            <h4 className="text-xs sm:text-sm font-bold tracking-wider font-serif text-white group-hover:text-[#ebd7b5] transition-colors leading-tight">
                              【{level.title}】
                            </h4>
                            <p className="text-[10px] sm:text-[11px] text-[#e8d5a3]/50 italic mt-0.5 line-clamp-1">
                              {level.artifact}
                            </p>
                          </div>
                        </div>

                        <p className="text-[11px] sm:text-xs text-[#ebd7b5]/60 mt-2 sm:mt-3 line-clamp-2 leading-tight sm:leading-relaxed">
                          {level.intro}
                        </p>
                      </div>

                      <div className="mt-3.5 sm:mt-5 pt-2 border-t border-white/5 flex justify-between items-center text-[10px] sm:text-[11px]">
                        <span className="text-[#e8d5a3]/40 font-mono text-[8.5px] sm:text-[9px]">
                          已存证: {keptShards[idx]?.length || 0} / {level.maxKeep} 枚
                        </span>
                        
                        {isUnlocked && (
                          <span className="text-[#c9a96e] font-extrabold flex items-center gap-0.5 group-hover:translate-x-1 transition-transform">
                            {isCompleted ? '重核案状' : '进入侦缉'} <ChevronRight className="w-3 h-3" />
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Classical 9-segment Illustration Puzzle Map */}
              <div className="border border-[#c9a96e]/20 rounded-xl p-6 bg-[#0c0a08]/80 space-y-6">
                <div className="text-center max-w-md mx-auto space-y-1">
                  <span className="text-[9px] uppercase tracking-[0.25em] text-[#c9a96e] font-bold block">
                    全息九宝玉琮
                  </span>
                  <h3 className="text-md font-bold tracking-wider text-white font-serif">
                    九重国宝拼图时空拟合板
                  </h3>
                  <div className="w-24 h-0.5 bg-gradient-to-r from-transparent via-[#c9a96e] to-transparent mx-auto mt-2" />
                  <p className="text-[11px] text-[#e8d5a3]/40 leading-relaxed mt-1">
                    每勘破一重重器、定谳一枚证据、此版之对应天星碎块即锁合。还原至100%时即得刘贺之血脉印。
                  </p>
                </div>

                {/* 3x3 Puzzle Visual Grid */}
                <div className="max-w-md mx-auto grid grid-cols-3 gap-2 p-3 bg-black/60 rounded-xl border border-[#c9a96e]/15 shadow-2xl relative">
                  {allLevels.map((level, idx) => {
                    const isOk = (keptShards[idx] && keptShards[idx].length > 0) || currentLevel > idx;
                    const row = Math.floor(idx / 3);
                    const col = idx % 3;
                    // Calculate background offset
                    const bgPos = `${col * 50}% ${row * 50}%`;

                    return (
                      <div 
                        key={level.num}
                        className={`aspect-square rounded-lg border flex flex-col items-center justify-center transition-all relative overflow-hidden ${
                          isOk 
                            ? 'border-[#c9a96e]/40 shadow-inner scale-100 bg-[#161411]'
                            : 'bg-[#0f0e0d]/90 border-stone-800/80 opacity-30 scale-95'
                        }`}
                        title={isOk ? `第 ${level.num} 重 密信之证` : `第 ${level.num} 重 [未解锁]`}
                      >
                        {isOk ? (
                          <div 
                            className="absolute inset-0 bg-[#ebd7b5] flex flex-col justify-between p-1.5 text-[#4c1c1c] font-serif border border-[#ab8e60]/50 animate-fade-in shadow-inner overflow-hidden select-none"
                            style={{
                              backgroundImage: 'radial-gradient(circle, #fcf4e3 20%, #ebd7b5 100%)',
                            }}
                          >
                            <div className="absolute inset-y-0 left-1 w-[1px] bg-red-800/10 pointer-events-none" />
                            <div className="absolute inset-y-0 right-1 w-[1px] bg-red-800/10 pointer-events-none" />

                            <div className="text-[7px] text-[#8c2c2c] font-bold text-center border-b border-[#ab8e60]/20 pb-0.5 tracking-wider truncate uppercase">
                              密折功勋·{level.num}
                            </div>

                            <div className="text-[8.5px] sm:text-[9.5px] leading-tight text-[#2c1212] font-extrabold text-center whitespace-pre-line flex items-center justify-center flex-grow py-1 tracking-wider overflow-hidden">
                              {idx === 0 ? "螭纽白印\n辨真伪" :
                               idx === 1 ? "昌邑食器\n溯世系" :
                               idx === 2 ? "眼观雁灯\n见高尚" :
                               idx === 3 ? "甑腔馏器\n探酿醴" :
                               idx === 4 ? "编钟轩悬\n悲王乐" :
                               idx === 5 ? "百金上纳\n留忠义" :
                               idx === 6 ? "麟趾金瑞\n重武皇" :
                               idx === 7 ? "伴卧孔贤\n斥官史" :
                               "齐论简札\n修圣德"}
                            </div>

                            <div className="bg-[#4c1c1c] py-0.5 text-[6.5px] font-mono text-center text-[#ebd7b5] tracking-tighter truncate px-1 rounded-sm scale-95">
                              {level.title}
                            </div>
                          </div>
                        ) : (
                          <>
                            <span className="text-[12px] font-mono font-bold text-stone-600">第 {level.num} 重</span>
                            <span className="text-[7.5px] text-stone-700 tracking-widest font-serif mt-0.5">🔒 未起封</span>
                          </>
                        )}
                        
                        {/* Golden corner brackets */}
                        <div className="absolute top-0.5 left-0.5 w-1 h-1 border-t border-l border-[#c9a96e]/30 pointer-events-none" />
                        <div className="absolute top-0.5 right-0.5 w-1 h-1 border-t border-r border-[#c9a96e]/30 pointer-events-none" />
                        <div className="absolute bottom-0.5 left-0.5 w-1 h-1 border-b border-l border-[#c9a96e]/30 pointer-events-none" />
                        <div className="absolute bottom-0.5 right-0.5 w-1 h-1 border-b border-r border-[#c9a96e]/30 pointer-events-none" />
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: imperial EVIDENCE CHEST (All collected clues sorted list) */}
          {activeTab === 'vault' && (
            <div className="space-y-6 animate-fade-in max-w-4xl mx-auto">
              {totalShardsCollected === 0 ? (
                <div className="text-center py-20 border border-dashed border-[#c9a96e]/10 rounded-xl space-y-4">
                  <span className="text-5xl block opacity-40">📜</span>
                  <div className="space-y-1">
                    <h3 className="text-sm font-bold text-[#ebd7b5] tracking-wider">证据箧空空如也</h3>
                    <p className="text-xs text-[#e8d5a3]/40 max-w-md mx-auto leading-relaxed">
                      你尚处于最初步的侦缉阶段，尚未在任何关卡对准国宝并提取起诉拓片。请开启第一关，在「第五步：定谳存证」中挑选你要执掌流传的证据！
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="bg-[#14120e] border border-[#c9a96e]/20 p-5 rounded-xl flex items-center justify-between">
                    <div>
                      <h3 className="text-xs font-extrabold tracking-[0.25em] text-[#c9a96e] uppercase font-serif">
                        御箧存证 · 大汉公牍
                      </h3>
                      <p className="text-[11px] text-[#e8d5a3]/50 mt-1 leading-relaxed">
                        以下为你目前通过探索九重疑关、大雁透镜核验、儒门通关考问，确立定谳存留的大内极密档案。每一个历史的选择都已重估了你的大考命数。
                      </p>
                    </div>
                    <div className="bg-amber-950/20 px-4 py-2 rounded-lg border border-[#c9a96e]/30 text-center font-mono">
                      <div className="text-[10px] text-[#e8d5a3]/50">御书存件</div>
                      <div className="text-sm font-extrabold text-[#c9a96e]">{totalShardsCollected} 枚</div>
                    </div>
                  </div>

                  <div className="space-y-6">
                    {allLevels.map((level, lIdx) => {
                      const levelShardIds = keptShards[lIdx] || [];
                      if (levelShardIds.length === 0) return null;

                      return (
                        <div key={level.num} className="bg-[#0f0d0b] border border-[#c9a96e]/15 rounded-xl overflow-hidden shadow-xl">
                          {/* Level Header in Clues chest */}
                          <div className="bg-[#191511] px-5 py-3 border-b border-[#c9a96e]/10 flex items-center justify-between">
                            <div className="flex items-center gap-2.5">
                              <span className="text-lg bg-black/40 w-8 h-8 rounded border border-[#c9a96e]/20 flex items-center justify-center">
                                {level.icon}
                              </span>
                              <div>
                                <h4 className="text-xs font-extrabold tracking-wider text-white">
                                  第{level.num}重：{level.title} · {level.artifact}
                                </h4>
                                <span className="text-[9px] text-[#e8d5a3]/30 tracking-wider font-mono uppercase block mt-0.5">
                                  {level.location}
                                </span>
                              </div>
                            </div>
                            <span className="text-[10px] font-mono text-amber-500 bg-black/40 px-2.5 py-0.5 rounded border border-[#c9a96e]/10">
                              共封存 {levelShardIds.length} 简
                            </span>
                          </div>

                          {/* Shards list */}
                          <div className="p-4 space-y-4">
                            {level.shards
                              .filter(s => levelShardIds.includes(s.id))
                              .map(shard => (
                                <div key={shard.id} className="relative bg-black/40 border border-[#c9a96e]/10 hover:border-[#ebd7b5]/30 rounded-lg p-4 font-sans text-xs flex justify-between gap-4">
                                  <div className="space-y-2 flex-grow">
                                    <div className="flex items-center gap-2">
                                      <span className={`text-[8px] font-extrabold px-1.5 py-0.5 rounded tracking-widest uppercase ${
                                        shard.credibility === 'solid' 
                                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                                          : shard.credibility === 'plausible' 
                                            ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20' 
                                            : 'bg-red-500/10 text-red-400 border border-red-500/20'
                                      }`}>
                                        {shard.credibility === 'solid' ? '正流正卷' : shard.credibility === 'plausible' ? '理据参议' : '异说驳义'}
                                      </span>
                                      
                                      <span className="text-[9px] text-[#e8d5a3]/40 font-mono">
                                        物证索引 #{level.num}-{shard.id}
                                      </span>
                                    </div>
                                    <p className="text-[#ebd7b5]/90 leading-relaxed font-sans pl-1">
                                      “{shard.text}”
                                    </p>
                                  </div>

                                  {/* Profile implications seal */}
                                  <div className="text-right flex flex-col justify-center min-w-[70px] border-l border-white/5 pl-4 shrink-0">
                                    <span className="text-[8px] uppercase tracking-widest text-[#e8d5a3]/30 block mb-1">五维变率</span>
                                    {shard.profile && Object.entries(shard.profile).map(([stat, val]) => (
                                      <div key={stat} className="text-[9px] font-mono font-bold text-[#c9a96e] uppercase">
                                        +{val} {
                                          stat === 'empathy' ? '共情' : 
                                          stat === 'skepticism' ? '审慎' : 
                                          stat === 'literacy' ? '学识' : 
                                          stat === 'power' ? '果决' : '开物'
                                        }
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: 5D CONSTELLATION PROFILE CHART */}
          {activeTab === 'constellation' && (
            <div className="space-y-5 animate-fade-in max-w-3xl mx-auto">
              
              {/* Profile Card conforming to premium royal credentials aesthetic */}
              <div className="bg-[#12100d] border-2 border-[#c9a96e]/35 rounded-xl overflow-hidden shadow-2xl relative p-4 sm:p-6">
                
                {/* Vintage stamp watermark decoration */}
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 border border-red-500/10 rounded-full flex items-center justify-center font-serif text-xl text-red-500/5 select-none pointer-events-none rotate-45">
                  大汉特命密使通关牒印
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-6 items-center relative z-10">
                  
                  {/* Photo portion with vintage framing (Chinese ink style photo border) */}
                  <div className="md:col-span-4 text-center space-y-2 shrink-0">
                    <div className="relative w-28 h-36 sm:w-40 sm:h-52 mx-auto bg-black border-4 border-[#3a3020] rounded shadow-inner flex flex-col items-center justify-center overflow-hidden group">
                      
                      {selfieImage ? (
                        <img 
                          src={selfieImage} 
                          className="w-full h-full object-cover grayscale brightness-90 contrast-125" 
                          referrerPolicy="no-referrer"
                          alt="styled portal" 
                        />
                      ) : (
                        <div className="text-stone-700 text-center space-y-1 p-2">
                          <User className="w-8 h-8 mx-auto opacity-30" />
                          <p className="text-[8px] font-mono uppercase tracking-widest text-[#e8d5a3]/30">
                            未合影金徽
                          </p>
                        </div>
                      )}

                      {/* Golden decorative plate header */}
                      <div className="absolute top-0 inset-x-0 h-1 bg-[#c9a96e]/40" />
                      <div className="absolute bottom-0 inset-x-0 h-1 bg-[#c9a96e]/40" />
                    </div>

                    <div className="space-y-0.5">
                      <span className="text-[8px] sm:text-[10px] uppercase tracking-widest text-[#e8d5a3]/40 font-mono">
                        通牒令签照
                      </span>
                      <h4 className="text-[10px] sm:text-xs font-bold text-[#c9a96e] tracking-widest font-serif block">
                        中枢特命密案司特使
                      </h4>
                    </div>
                  </div>

                  {/* Character stats & title portion */}
                  <div className="md:col-span-8 space-y-3 sm:space-y-4">
                    <div>
                      <span className="text-[8.5px] sm:text-[9px] uppercase tracking-[0.2em] font-extrabold text-[#c9a96e] block">
                        大内大汉宗考最终司评
                      </span>
                      <h3 className="text-base sm:text-xl font-extrabold text-[#ebd7b5] tracking-wider mt-0.5 sm:mt-1 font-serif">
                        {envoy.title}
                      </h3>
                      <p className={`text-[10.5px] sm:text-xs p-2.5 sm:p-3.5 border rounded-md sm:rounded-lg mt-2 leading-relaxed font-sans ${envoy.style}`}>
                        {envoy.desc}
                      </p>
                    </div>

                    <div className="h-px bg-white/5" />

                    {/* 5-Stats Custom Meters */}
                    <div className="space-y-2">
                      <span className="text-[8.5px] sm:text-[10px] uppercase tracking-[0.25em] text-[#e8d5a3]/40 font-bold block">
                        大内五维法考核印记
                      </span>

                      <div className="space-y-2">
                        {/* Stat 1: Empathy */}
                        <div className="space-y-0.5">
                          <div className="flex justify-between text-[10px] sm:text-[11px] font-mono leading-none">
                            <span className="text-rose-400 font-bold flex items-center gap-1">
                              <Heart className="w-3 h-3" /> 仁义恻隐
                            </span>
                            <span className="text-rose-400 font-bold">{profile.empathy}%</span>
                          </div>
                          <div className="w-full bg-black h-1 rounded-full overflow-hidden border border-white/5">
                            <div className="bg-rose-500 h-full transition-all duration-500" style={{ width: `${profile.empathy}%` }} />
                          </div>
                        </div>

                        {/* Stat 2: Skepticism */}
                        <div className="space-y-0.5">
                          <div className="flex justify-between text-[10px] sm:text-[11px] font-mono leading-none">
                            <span className="text-sky-400 font-bold flex items-center gap-1">
                              <ShieldAlert className="w-3 h-3" /> 格物审慎
                            </span>
                            <span className="text-sky-400 font-bold">{profile.skepticism}%</span>
                          </div>
                          <div className="w-full bg-black h-1 rounded-full overflow-hidden border border-white/5">
                            <div className="bg-sky-500 h-full transition-all duration-500" style={{ width: `${profile.skepticism}%` }} />
                          </div>
                        </div>

                        {/* Stat 3: Literacy */}
                        <div className="space-y-0.5">
                          <div className="flex justify-between text-[10px] sm:text-[11px] font-mono leading-none">
                            <span className="text-amber-400 font-bold flex items-center gap-1">
                              <BookOpen className="w-3 h-3" /> 圣贤学识
                            </span>
                            <span className="text-amber-400 font-bold">{profile.literacy}%</span>
                          </div>
                          <div className="w-full bg-black h-1 rounded-full overflow-hidden border border-white/5">
                            <div className="bg-amber-500 h-full transition-all duration-500" style={{ width: `${profile.literacy}%` }} />
                          </div>
                        </div>

                        {/* Stat 4: Power */}
                        <div className="space-y-0.5">
                          <div className="flex justify-between text-[10px] sm:text-[11px] font-mono leading-none">
                            <span className="text-orange-400 font-bold flex items-center gap-1">
                              <Feather className="w-3 h-3" /> 执掌杀伐
                            </span>
                            <span className="text-orange-400 font-bold">{profile.power}%</span>
                          </div>
                          <div className="w-full bg-black h-1 rounded-full overflow-hidden border border-white/5">
                            <div className="bg-orange-500 h-full transition-all duration-500" style={{ width: `${profile.power}%` }} />
                          </div>
                        </div>

                        {/* Stat 5: Openness */}
                        <div className="space-y-0.5">
                          <div className="flex justify-between text-[10px] sm:text-[11px] font-mono leading-none">
                            <span className="text-[#c9a96e] font-bold flex items-center gap-1">
                              <Sparkles className="w-3 h-3" /> 圆容开物
                            </span>
                            <span className="text-[#c9a96e] font-bold">{profile.openness}%</span>
                          </div>
                          <div className="w-full bg-black h-1 rounded-full overflow-hidden border border-white/5">
                            <div className="bg-[#c9a96e] h-full transition-all duration-500" style={{ width: `${profile.openness}%` }} />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
