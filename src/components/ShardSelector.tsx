import React from 'react';
import { Shard, ShardType } from '../types';
import { Shield, Sparkles, AlertCircle, Bookmark, CheckCircle2 } from 'lucide-react';

interface ShardSelectorProps {
  shards: Shard[];
  selectedIds: number[];
  minKeep: number;
  maxKeep: number;
  onToggleShard: (shard: Shard) => void;
  onConfirm: () => void;
  puzzleHint: string | null;
}

const SHARD_INFO: { [key in ShardType]: { name: string; icon: string; style: string } } = {
  artifact: { name: '文物证词', icon: '◆', style: 'bg-amber-950/20 border-amber-500/30 text-amber-300 shadow-amber-950/20' },
  history: { name: '史书记载', icon: '●', style: 'bg-indigo-950/20 border-indigo-500/30 text-indigo-300 shadow-indigo-950/20' },
  contradiction: { name: '矛盾疑点', icon: '◇', style: 'bg-neutral-900 border-neutral-700/60 text-neutral-300 shadow-neutral-900' },
  decoy: { name: '干扰线索', icon: '○', style: 'bg-red-950/20 border-red-500/20 text-rose-300 shadow-red-950/10' }
};

export default function ShardSelector({
  shards,
  selectedIds,
  minKeep,
  maxKeep,
  onToggleShard,
  onConfirm,
  puzzleHint
}: ShardSelectorProps) {
  const isOkToConfirm = selectedIds.length >= minKeep && selectedIds.length <= maxKeep;

  return (
    <div className="w-full bg-[#14120e] border border-[#c9a96e]/20 rounded-lg p-3.5 sm:p-5 md:p-6 shadow-2xl relative animate-fade-in text-left">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-[#c9a96e]/15 pb-3 mb-3.5">
        <div>
          <h3 className="text-xs sm:text-sm md:text-md font-bold text-[#c9a96e] tracking-widest uppercase">
            证据线索选定
          </h3>
          <p className="text-[9px] sm:text-[10px] text-[#e8d5a3]/50">从出土文物与《汉书》记录中提取您的密信支撑</p>
        </div>
        <div className="mt-1.5 sm:mt-0 text-left sm:text-right">
          <span className="text-[10.5px] font-bold text-[#ebd7b5] bg-black/40 border border-[#c9a96e]/20 px-2.5 py-1 rounded-full inline-block">
            已加入密囊线索 <span className="text-[#c9a96e] font-extrabold">{selectedIds.length}</span> / {minKeep}-{maxKeep} 项
          </span>
        </div>
      </div>

      <p className="text-[11px] text-[#ebd7b5]/80 leading-relaxed mb-4 hidden sm:block">
        请审视以下在时空大河中打捞而出的证据线索。选择保留并封存哪些证物到你的密旨袋中。不同的证据取舍，将直接重构并影响您作为大汉时空密使的5维评级画像。
      </p>

      {/* Shard list */}
      <div className="space-y-2 max-h-[300px] sm:max-h-[380px] overflow-y-auto pr-1.5 custom-scrollbar mb-4">
        {shards.map(shard => {
          const isSelected = selectedIds.includes(shard.id);
          const typeMeta = SHARD_INFO[shard.type];

          return (
            <div
              key={shard.id}
              onClick={() => onToggleShard(shard)}
              className={`p-2.5 sm:p-4 border rounded cursor-pointer transition-all uppercase relative overflow-hidden group select-none flex flex-col sm:flex-row gap-2.5 sm:gap-4 items-start sm:items-center ${
                isSelected
                  ? 'border-[#c9a96e] bg-[#241d13]/85 shadow-lg shadow-[#c9a96e]/5 ring-1 ring-[#c9a96e]/30'
                  : 'border-white/10 bg-[#1c1813] hover:bg-[#2c261f] hover:border-white/20'
              }`}
            >
              {/* Type tag */}
              <div className={`w-28 flex-shrink-0 text-center py-0.5 rounded px-2 border border-dashed flex items-center justify-center gap-1 text-[9px] font-bold ${typeMeta.style}`}>
                <span>{typeMeta.icon}</span>
                <span>{typeMeta.name}</span>
              </div>

              {/* Shard description */}
              <div className="flex-grow text-[11px] sm:text-xs leading-relaxed text-[#f0e9d8]/90">
                {shard.text}
              </div>

              {/* Archetypes attributes visual preview on hover/select */}
              {shard.profile && Object.keys(shard.profile).length > 0 && (
                <div className="flex gap-1.5 text-[8px] text-[#e8d5a3]/50 border-t sm:border-t-0 sm:border-l border-white/5 pt-1.5 sm:pt-0 pl-0 sm:pl-2.5 w-full sm:w-auto">
                  {Object.entries(shard.profile).map(([key, val]) => (
                    <span key={key} className="bg-white/5 px-1 py-0.5 rounded capitalize">
                      {key === 'empathy' ? '共情' : key === 'skepticism' ? '怀疑' : key === 'literacy' ? '文献' : key === 'power' ? '权力' : '开放'}+{val}
                    </span>
                  ))}
                </div>
              )}

              {/* Selection Indicator Circle */}
              <div className="absolute top-2.5 right-2 sm:relative sm:top-0 sm:right-0 flex-shrink-0">
                <div className={`w-4 h-4 rounded-full border flex items-center justify-center transition-all ${
                  isSelected 
                    ? 'border-[#c9a96e] bg-[#c9a96e] text-[#14120e]' 
                    : 'border-white/20 bg-transparent text-transparent group-hover:border-white/40'
                }`}>
                  <CheckCircle2 className="w-3" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between border-t border-[#c9a96e]/15 pt-3.5 gap-3">
        <div className="flex items-center gap-1 text-[10px] text-[#e8d5a3]/60 max-w-sm sm:max-w-md">
          <AlertCircle className="w-3.5 h-3.5 text-[#c9a96e] shrink-0" />
          <span>确认封存前数量须在 {minKeep}-{maxKeep} 项之间。</span>
        </div>

        <button
          onClick={onConfirm}
          disabled={!isOkToConfirm}
          className={`py-2.5 px-5 sm:px-8 rounded text-xs font-bold tracking-wider sm:tracking-[0.2em] uppercase transition-all shadow-md ${
            isOkToConfirm
              ? 'bg-[#c9a96e] text-black hover:bg-[#e8d5a3] cursor-pointer hover:scale-102 active:scale-98'
              : 'bg-[#1c1813] text-white/20 border border-white/5 cursor-not-allowed'
          }`}
        >
          确认证据链，连通时空对答 →
        </button>
      </div>
    </div>
  );
}
