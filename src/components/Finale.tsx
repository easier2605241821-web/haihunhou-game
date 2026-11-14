import React, { useState, useEffect, useRef } from 'react';
import { GameProfile, Shard } from '../types';
import { ShieldAlert, Award, FileText, Send, RotateCcw, AlertTriangle, Eye, HelpCircle } from 'lucide-react';

interface FinaleProps {
  profile: GameProfile;
  keptShards: { [levelIndex: number]: number[] };
  allLevels: any[];
  selectedVerdict: 'guilty' | 'innocent' | 'doubt' | 'power' | null;
  onSelectVerdict: (verdict: 'guilty' | 'innocent' | 'doubt' | 'power') => void;
  selfieImage: string | null;
  aiCustomVerdict: string | null;
  aiVerdictLoading: boolean;
  onFetchVerdict: () => void;
  onRestartGame: () => void;
}

import { playVoiceGlobal } from '../utils/voice';

export default function Finale({
  profile,
  keptShards,
  allLevels,
  selectedVerdict,
  onSelectVerdict,
  selfieImage,
  aiCustomVerdict,
  aiVerdictLoading,
  onFetchVerdict,
  onRestartGame
}: FinaleProps) {
  const playVoice = (text: string) => {
    playVoiceGlobal(text, true);
  };


  useEffect(() => {
    if (aiCustomVerdict) {
      playVoice(aiCustomVerdict);
    }
  }, [aiCustomVerdict]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isFinaleFlipped, setIsFinaleFlipped] = useState<boolean>(false);

  // Classify players based on archetype weights
  let archType = '平衡观察者';
  let archDesc = '高瞻远瞩，冷静求索。你认为历史的细节并非二元，而每一条地下的孤本和金饼，都在拼合一个立体而有温度的复杂命格。';
  
  if (profile.empathy > 65 && profile.openness > 55) {
    archType = '感性同哀儒学者';
    archDesc = '你极富有温度地凝视了两千年下刘贺孤独的灵魂。你看到在冰冷的政敌笔下，那个在卧室里对视孔子屏风、深夜在简上刮削批注《论语》的人，藏着无人得以诉说的悲凉洗礼。';
  } else if (profile.skepticism > 60 && profile.power > 55) {
    archType = '极冷御下监军';
    archDesc = '你极富未央宫法统的威严戒心。在宏大的编钟、金光刺目的385枚金饼以及帝赐马蹄金里，你看出的是刘贺身心未死的政治炫耀。他是极度危险的，一切装傻读书，只是他高阶的政治表演。';
  } else if (profile.literacy > 65) {
    archType = '文博考据实证家';
    archDesc = '字里考，砖里勘。你不轻言他的善恶。你最信任的是失传1800余载重见天日的《齐论》竹简，是大玉璧刻上的籍田铭文，由最扎实、无法涂抹的地下印记去颠覆一切成见。';
  }

  useEffect(() => {
    // 初始进入终章播报
    playVoice(`密使，九大证据链皆已集结。请在此处将密信拼图重组，呈上你对海昏废帝最后的定性折疏。根据您的行为，时空仪测定您属于${archType}。${archDesc}`);
  }, []);

  // Draw 5-way canvas radar chart natively
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const cx = 110;
    const cy = 110;
    const r = 70;
    const labels = [
      { name: '共情力', val: profile.empathy },
      { name: '怀疑度', val: profile.skepticism },
      { name: '文献素养', val: profile.literacy },
      { name: '权力敏感', val: profile.power },
      { name: '思想开放', val: profile.openness }
    ];

    const n = labels.length;
    ctx.clearRect(0, 0, 220, 220);

    // Draw background rings
    for (let ring = 1; ring <= 4; ring++) {
      const rr = (r / 4) * ring;
      ctx.beginPath();
      for (let i = 0; i <= n; i++) {
        const angle = (Math.PI * 2 / n) * i - Math.PI / 2;
        const x = cx + rr * Math.cos(angle);
        const y = cy + rr * Math.sin(angle);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.strokeStyle = 'rgba(201, 169, 110, 0.15)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // Draw web spokes
    for (let i = 0; i < n; i++) {
      const angle = (Math.PI * 2 / n) * i - Math.PI / 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + r * Math.cos(angle), cy + r * Math.sin(angle));
      ctx.strokeStyle = 'rgba(201, 169, 110, 0.1)';
      ctx.stroke();
    }

    // Draw Filled Value polygon
    ctx.beginPath();
    for (let i = 0; i <= n; i++) {
      const idx = i % n;
      const angle = (Math.PI * 2 / n) * idx - Math.PI / 2;
      const valRatio = Math.max(10, Math.min(100, labels[idx].val)) / 100;
      const x = cx + r * valRatio * Math.cos(angle);
      const y = cy + r * valRatio * Math.sin(angle);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = 'rgba(201, 169, 110, 0.18)';
    ctx.fill();
    ctx.strokeStyle = '#c9a96e';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Draw label texts and points
    for (let i = 0; i < n; i++) {
      const angle = (Math.PI * 2 / n) * i - Math.PI / 2;
      const valRatio = Math.max(10, Math.min(100, labels[i].val)) / 100;
      const x = cx + r * valRatio * Math.cos(angle);
      const y = cy + r * valRatio * Math.sin(angle);

      // Value point
      ctx.beginPath();
      ctx.arc(x, y, 3.5, 0, Math.PI * 2);
      ctx.fillStyle = '#ebd7b5';
      ctx.fill();

      // Label text
      const tx = cx + (r + 14) * Math.cos(angle);
      const ty = cy + (r + 14) * Math.sin(angle);
      ctx.fillStyle = '#e8d5a3';
      ctx.font = '10px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${labels[i].name}:${labels[i].val}`, tx, ty);
    }
  }, [profile]);

  // Aggregate selected shards across all levels
  const selectedShardList: { levelTitle: string; text: string; type: string }[] = [];
  Object.entries(keptShards).forEach(([lvlIdx, shardIds]) => {
    const levelIndex = parseInt(lvlIdx);
    const levelObj = allLevels[levelIndex];
    if (levelObj) {
      shardIds.forEach(id => {
        const shardObj = levelObj.shards.find((s: Shard) => s.id === id);
        if (shardObj) {
          selectedShardList.push({
            levelTitle: levelObj.title,
            text: shardObj.text,
            type: shardObj.type
          });
        }
      });
    }
  });

  const getVerdictDeclaration = () => {
    if (selectedVerdict === 'guilty') return '【有罪定性印】私藏天子重器，拥巨万武金，怀怨图逆。臣请夺海昏大印，严防死死羁禁。';
    if (selectedVerdict === 'innocent') return '【无罪平反印】二十七天仅为权臣傀儡，海昏十年伴圣自审。其德不狂，无有逆实。';
    if (selectedVerdict === 'doubt') return '【两难存疑印】一器多用，法统多叠，历史多重。证据多端咬合，真伪唯凭圣躬圣裁。';
    return '【历史偏颇解构】未央宫拥笔写史极尽丑化之词，出土物证尽显儒生学者气概。此非刘贺之罪，乃权斗之墨。';
  };

  return (
    <div className="w-full max-w-4xl mx-auto space-y-8 pb-12">
      <div className="text-center space-y-2 relative">
        <span className="text-5xl block animate-bounce">🔱</span>
        <h2 className="text-2xl md:text-3xl font-extrabold text-[#c9a96e] tracking-[0.25em] uppercase">
          九国宝毕 · 密使终审大盘
        </h2>
        <p className="text-xs text-[#e8d5a3]/50">请在此处将九关拼图重组，呈上你对海昏废帝最后的折疏。</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left Column: 5D Radar Analysis & Portrait & Secret Letter Puzzle */}
        <div className="space-y-6">
          {/* Radar Card */}
          <div className="p-5 bg-[#14120e] border border-[#c9a96e]/30 rounded-xl flex flex-col items-center justify-center text-center">
            <span className="text-[#c9a96e] text-[10px] font-bold uppercase tracking-widest block mb-3.5">密使折前 5维星盘画像</span>
            <div className="relative w-[200px] h-[200px] mb-4 bg-black/30 rounded-full border border-white/5 flex items-center justify-center">
              <canvas ref={canvasRef} width="220" height="220" className="scale-[0.9]" />
            </div>

            <div className="border border-[#c9a96e]/20 bg-[#241e16]/40 p-3 rounded-lg w-full">
              <div className="text-xs font-bold text-[#c9a96e] mb-1 flex items-center justify-center gap-1">
                <Award className="w-3.5 h-3.5" /> {archType}
              </div>
              <p className="text-[#f0e9d8]/80 text-[10px] leading-relaxed select-none">
                {archDesc}
              </p>
            </div>
          </div>

          {/* 3x3 Secret Letter Puzzle Card replaced by beautiful 3D flipping token card to represent completed credentials */}
          <div className="p-5 bg-[#14120e] border border-[#c9a96e]/30 rounded-xl flex flex-col items-center justify-center text-center space-y-4">
            <div>
              <span className="text-[#c9a96e] text-[10px] font-extrabold uppercase tracking-widest block font-serif">时空密使·身印金泥令牒</span>
              <p className="text-[9px] text-[#e8d5a3]/40 mt-1 leading-normal">
                点击金玉牌，一键旋转180°考查。正面是您的西汉特命容颜，背面是九尊通关合聚的AI密信印泥。
              </p>
            </div>

            {/* FLIP CARD DESIGN */}
            <div className="flex justify-center items-center select-none font-sans">
              <div 
                className="w-[200px] h-[270px] cursor-pointer"
                style={{ perspective: '1000px' }}
                onClick={() => setIsFinaleFlipped(!isFinaleFlipped)}
              >
                <div 
                  className="relative w-full h-full transition-transform duration-700 ease-out"
                  style={{ 
                    transformStyle: 'preserve-3d',
                    transform: isFinaleFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)'
                  }}
                >
                  
                  {/* FRONT PORTRAIT SIDE */}
                  <div 
                    className="absolute inset-0 w-full h-full rounded-lg border-2 border-double border-[#c9a96e] bg-[#1a1612] bg-[radial-gradient(circle_at_center,rgba(40,30,20,0.5)_0%,rgba(10,8,6,1)_100%)] p-2.5 flex flex-col justify-between items-center shadow-2xl overflow-hidden"
                    style={{ backfaceVisibility: 'hidden' }}
                  >
                    <div className="text-[7px] font-serif text-[#c9a96e] tracking-widest uppercase border-b border-[#c9a96e]/10 pb-0.5 w-full text-center">
                      特命密使印牒（正面）
                    </div>

                    <div className="w-[120px] h-[120px] rounded-md border border-[#c9a96e]/40 overflow-hidden bg-black shadow-inner relative flex items-center justify-center">
                      {selfieImage ? (
                        <img 
                          src={selfieImage} 
                          className="w-full h-full object-cover" 
                          alt="AI styled portrait" 
                        />
                      ) : (
                        <span className="text-stone-600 text-[8px]">法相未成</span>
                      )}
                      
                      <div className="absolute inset-0 bg-black/40 opacity-0 hover:opacity-100 transition-opacity flex items-center justify-center text-stone-200 text-[9px] font-serif">
                        旋转 🔄
                      </div>
                    </div>

                    <div className="text-center w-full">
                      <div className="text-[10px] font-serif text-white tracking-wider font-bold">
                        长安特命 · 秘史法相
                      </div>
                      <div className="text-[7px] font-mono text-red-600 border border-red-600/20 bg-red-950/10 inline-block px-1.5 py-0.2 mt-0.5 rounded scale-90">
                        密使令牌
                      </div>
                    </div>
                  </div>

                  {/* BACK CALLIGRAPHY SECRET LETTER SIDE */}
                  <div 
                    className="absolute inset-0 w-full h-full rounded-lg border-2 border-double border-[#92400e]/30 bg-[#f4ebd7] p-2 flex flex-col justify-between items-center shadow-2xl overflow-hidden text-[#2d1212]"
                    style={{ 
                      backfaceVisibility: 'hidden',
                      transform: 'rotateY(180deg)'
                    }}
                  >
                    <div className="text-[7.5px] font-serif text-[#8f1e1e] font-bold tracking-tight border-b border-[#ab8e60]/20 pb-0.5 w-full text-center">
                      大汉九重证据封合密信 (背面)
                    </div>

                    <div className="w-full h-[175px] grid grid-cols-3 gap-[2px] p-0.5 bg-amber-50/20 border border-[#ab8e60]/25 rounded">
                      {allLevels.map((level, idx) => {
                        const isOk = (keptShards[idx] && keptShards[idx].length > 0);
                        return (
                          <div 
                            key={idx}
                            className={`rounded border flex flex-col justify-between items-center p-0.5 relative text-center overflow-hidden h-full ${
                              isOk 
                                ? 'bg-[#f2e9d4] border-[#ab8e60]/30 text-[#421d1d]'
                                : 'bg-[#e5dbc6]/30 border-stone-300 opacity-40'
                            }`}
                          >
                            <span className="text-[6px] font-serif text-[#8f1e1e] scale-90 leading-none">
                              {level.num}
                            </span>
                            
                            {isOk ? (
                              <div className="text-[6.5px] leading-none font-serif font-bold transform scale-95 origin-center my-auto overflow-hidden whitespace-pre-line">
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
                            ) : (
                              <div className="text-[10px] opacity-10">🔒</div>
                            )}

                            <span className="text-[5.5px] scale-90 text-[#ab8e60] leading-none">
                              {isOk ? "已合" : "封"}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    <div className="text-[7.5px] font-serif font-extrabold text-[#8c2323] leading-none text-center">
                      「功德呈具，御笔钦奉」
                    </div>
                  </div>

                </div>
              </div>
            </div>

            <button
              onClick={() => setIsFinaleFlipped(!isFinaleFlipped)}
              className="px-4 py-1.5 bg-[#ebd7b5] text-black hover:bg-white font-extrabold text-[9px] tracking-wider uppercase rounded-md shadow flex items-center gap-1 cursor-pointer transition-colors"
            >
              🔄 视察翻面
            </button>
          </div>
        </div>

        {/* Center/Right Column: Shards reviewing & Verdict Choice */}
        <div className="md:col-span-2 p-5 bg-[#14120e] border border-[#c9a96e]/30 rounded-xl space-y-6">
          <div className="border-b border-[#c9a96e]/15 pb-4">
            <span className="text-xs font-bold text-[#c9a96e] tracking-wider uppercase block mb-1">
              密使袋核心支撑证据链汇总 (已存 {selectedShardList.length} 件)
            </span>
            <span className="text-[10px] text-[#e8d5a3]/40">这些物证将最终载入折疏奏折</span>
          </div>

          <div className="space-y-2 max-h-[140px] overflow-y-auto pr-1 custom-scrollbar">
            {selectedShardList.map((shard, idx) => (
              <div key={idx} className="flex gap-2 p-2 bg-black/40 border border-white/5 text-[10px] leading-relaxed rounded">
                <span className="text-[#c9a96e] shrink-0 font-serif font-bold">◈【{shard.levelTitle}】</span>
                <span className="text-[#f0e9d8]/90 line-clamp-1">{shard.text}</span>
              </div>
            ))}
          </div>

          {/* Verdict Segment selection */}
          <div className="space-y-3">
            <span className="text-xs font-bold text-[#c9a96e] tracking-widest uppercase block">
              请大汉密使定夺最后的折疏定性：
            </span>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              <button
                onClick={() => onSelectVerdict('guilty')}
                className={`p-3 text-left border rounded-lg transition-all ${
                  selectedVerdict === 'guilty'
                    ? 'border-red-500 bg-red-950/20 text-red-300'
                    : 'border-white/10 bg-[#1c1813] hover:bg-[#631d1d]/10 text-[#e8d5a3]'
                }`}
              >
                <div className="text-xs font-bold text-red-400 mb-0.5 font-serif">A. 有罪守边防卫说</div>
                <div className="text-[10px] opacity-75">私纳诸侯王编钟，囤积巨金：心怀不轨。</div>
              </button>

              <button
                onClick={() => onSelectVerdict('innocent')}
                className={`p-3 text-left border rounded-lg transition-all ${
                  selectedVerdict === 'innocent'
                    ? 'border-emerald-500 bg-emerald-950/20 text-emerald-300'
                    : 'border-white/10 bg-[#1c1813] hover:bg-emerald-950/10 text-[#e8d5a3]'
                }`}
              >
                <div className="text-xs font-bold text-emerald-400 mb-0.5 font-serif">B. 无罪自讼悲天说</div>
                <div className="text-[10px] opacity-75">仅为二十七天政争牺牲品，卧室伴孔子修善。</div>
              </button>

              <button
                onClick={() => onSelectVerdict('doubt')}
                className={`p-3 text-left border rounded-lg transition-all ${
                  selectedVerdict === 'doubt'
                    ? 'border-amber-500 bg-amber-950/20 text-amber-300'
                    : 'border-white/10 bg-[#1c1813] hover:bg-amber-950/10 text-[#e8d5a3]'
                }`}
              >
                <div className="text-xs font-bold text-amber-400 mb-0.5 font-serif">C. 史海多端两难存疑说</div>
                <div className="text-[10px] opacity-75">历史细节错综复杂，无绝对有无，容圣上定。</div>
              </button>

              <button
                onClick={() => onSelectVerdict('power')}
                className={`p-3 text-left border rounded-lg transition-all ${
                  selectedVerdict === 'power'
                    ? 'border-purple-500 bg-purple-950/20 text-purple-300'
                    : 'border-white/10 bg-[#1c1813] hover:bg-purple-950/10 text-[#e8d5a3]'
                }`}
              >
                <div className="text-xs font-bold text-purple-400 mb-0.5 font-serif">D. 笔法解构汉室政争说</div>
                <div className="text-[10px] opacity-75">未央笔黑、地下骨白；质疑官方文墨修辞。</div>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* RENDER THE FINAL MAJESTIC PARCHMENT DRAFT MEMORIAL FROM GEMINI */}
      {selectedVerdict && (
        <div className="p-6 bg-[#211c15] border-2 border-double border-[#c9a96e]/50 rounded-xl shadow-2xl relative overflow-hidden animate-scale-up font-serif">
          {/* Classic seal mark backdrop pattern */}
          <div className="absolute right-6 top-6 text-9xl text-[#631d1d]/5 font-serif pointer-events-none select-none">
            朝
          </div>
          
          <div className="flex flex-col md:flex-row items-center border-b border-[#c9a96e]/20 pb-4 mb-6 justify-between gap-4">
            <div className="flex items-center gap-3">
              {selfieImage ? (
                <img src={selfieImage} className="w-12 h-12 rounded-full border border-[#c9a96e]" alt="Envoy selfie" />
              ) : (
                <div className="w-12 h-12 rounded-full bg-black/40 border border-[#c9a96e] flex items-center justify-center text-xl">
                  印
                </div>
              )}
              <div className="text-left font-sans">
                <span className="text-xs text-[#c9a96e] font-bold block">长安特务使·缮本奏折</span>
                <span className="text-[10px] text-[#f0e9d8]/50">元康三年·八月·海昏行营</span>
              </div>
            </div>

            <button
              onClick={onFetchVerdict}
              disabled={aiVerdictLoading}
              className="px-6 py-2.5 bg-[#c9a96e] text-black hover:bg-[#e8d5a3] rounded text-xs font-bold font-sans tracking-widest flex items-center gap-2 transition-all shadow-md hover:scale-105 active:scale-95 disabled:opacity-40"
            >
              <FileText className="w-4 h-4" />
              {aiVerdictLoading ? '校讎典章及朱墨拟疏中...' : '重奏：请求AI起草极古风汉式奏章'}
            </button>
          </div>

          {/* Draft text output window */}
          <div className="min-h-[220px] p-5 bg-[#14120e] border border-[#c9a96e]/15 rounded-lg text-left text-xs leading-8 text-[#f0e9d8] whitespace-pre-wrap select-text relative font-serif">
            {aiVerdictLoading ? (
              <div className="flex flex-col items-center justify-center p-12 space-y-4">
                <div className="w-8 h-8 rounded-full border-2 border-t-transparent border-[#c9a96e] animate-spin" />
                <span className="text-xs text-[#c9a96e] animate-pulse font-sans">
                  时空裂折中，由少府档案校勘字句墨宝并生成写意奏本...
                </span>
              </div>
            ) : aiCustomVerdict ? (
              <div>
                <p className="border-b border-[#c9a96e]/10 pb-4 mb-4 font-sans text-[10px] text-amber-500 tracking-wider">
                  ◈ 汉宣帝阅折玺印： {getVerdictDeclaration()}
                </p>
                <div className="text-sm tracking-wide leading-relaxed font-serif text-[#ebd7b5]">
                  {aiCustomVerdict}
                </div>
              </div>
            ) : (
              <div className="text-center py-16 text-[#e8d5a3]/30 font-sans flex flex-col items-center justify-center gap-2">
                <Send className="w-8 h-8 text-[#c9a96e]/20" />
                <span>点击上方「起草极古风汉式奏章」按钮，AI将根据您的证据链与自画像，智能草拟纯正汉代礼仪古文秘函。</span>
              </div>
            )}
          </div>

          {/* Finish & global meta panel */}
          {aiCustomVerdict && (
            <div className="mt-8 border-t border-[#c9a96e]/20 pt-6 space-y-6 text-center font-sans animate-fade-in">
              
              {/* 五、任务结语 */}
              <div className="p-5 bg-gradient-to-br from-[#1c1813] to-[#120f0b] border border-red-500/20 rounded-xl max-w-xl mx-auto space-y-4 text-left relative overflow-hidden shadow-xl">
                <div className="absolute right-4 top-2 text-[8px] font-mono text-[#c9a96e]/20 tracking-wider">
                  EPILOGUE
                </div>
                <span className="text-[#c9a96e] font-serif font-extrabold block text-xs tracking-widest border-b border-[#c9a96e]/10 pb-2">
                  五、 任务结语 · 终局释怀之叹
                </span>
                
                <p className="text-[#f0e9d8]/90 text-[11px] sm:text-xs leading-relaxed font-sans">
                  对这位海昏侯的评判，历史上褒贬不一，而真相如何，裁决就在你的心中。
                </p>
                
                <div className="p-3 bg-black/40 border-l-2 border-[#c9a96e] text-[#e8d5a3] rounded-r text-[10.5px] sm:text-[11.5px] leading-relaxed italic font-serif">
                  “你刚刚书写的，只是你的观点，而非历史的定论。不要轻易相信你所听到的，因为历史的真相，永远封存在这些金饼与青铜的沉默之中。”
                </div>
                
                <p className="text-[#e8d5a3]/45 text-[9.5px] leading-relaxed font-sans text-justify pt-1">
                  在未央秘信化作朱砂光斑消解的一瞬，时空的重力波动趋于平静。你感到周围冰冷的漆木篝火与庄严的钟磬之器逐渐模糊。再次睁开眼，博物馆恒温的暖白灯光撒在你身上，耳边重新响起其他游客的低语。你脱离了海昏时空乱流，回到了宁静优雅的现实世界。
                </p>
              </div>

              {/* 六、时空数据大盘 */}
              <div className="p-5 bg-black/50 border border-[#c9a96e]/15 rounded-xl text-xs leading-relaxed max-w-xl mx-auto text-left space-y-3.5 shadow-2xl">
                <span className="text-[#c9a96e] font-extrabold block font-serif text-xs tracking-wider border-b border-[#c9a96e]/10 pb-2">
                  六、 时空数据大盘 · 历代密使抉择
                </span>
                <p className="text-[#e8d5a3]/90 text-[11px] leading-relaxed font-sans">
                  “你是第1001名提交密信的密使，在过往的1000名密使中，有45%认定他谋反，30%认为他冤枉，25%认为他平庸。”
                </p>
                
                {/* Visual Bar representation */}
                <div className="space-y-2 pt-1">
                  <div className="w-full bg-stone-900 h-3 rounded-full overflow-hidden flex border border-[#c9a96e]/10">
                    <div className="bg-red-800/80 h-full transition-all hover:brightness-110" style={{ width: '45%' }} title="认定谋反 45%" />
                    <div className="bg-emerald-800/80 h-full transition-all hover:brightness-110" style={{ width: '30%' }} title="认为冤枉 30%" />
                    <div className="bg-[#8f7d5c] h-full transition-all hover:brightness-110" style={{ width: '25%' }} title="认为平庸 25%" />
                  </div>
                  
                  <div className="grid grid-cols-3 gap-2 text-[10px] font-mono border-t border-white/5 pt-3.5 text-center">
                    <div>
                      <span className="text-red-400 block font-bold text-base sm:text-lg">45%</span>
                      <span className="text-[#ebd7b5]/50">认定其谋反</span>
                    </div>
                    <div className="border-x border-white/5">
                      <span className="text-emerald-400 block font-bold text-base sm:text-lg">30%</span>
                      <span className="text-[#ebd7b5]/50">认为其冤枉</span>
                    </div>
                    <div>
                      <span className="text-[#c9a96e] block font-bold text-base sm:text-lg">25%</span>
                      <span className="text-[#ebd7b5]/50">认为其平庸</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-col md:flex-row items-center justify-center gap-3 pt-2">
                <button
                  onClick={onRestartGame}
                  className="px-6 py-2.5 border border-[#c9a96e]/50 hover:bg-[#c9a96e]/10 text-[#c9a96e] text-xs font-bold rounded-lg flex items-center gap-1.5 transition-all shadow-md hover:scale-102 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" /> 溯源重塑（再次搜集证据重写历史）
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
