import React, { useState, useEffect, useRef } from 'react';
import { Level } from '../types';
import { Check, AlertTriangle, Play, HelpCircle, ArrowUp, ArrowDown, Sparkles, Flame, Volume2, Award, BookOpen, Scaling, ShieldAlert, GripVertical } from 'lucide-react';
import { QAvatar } from './QAvatar';
import { playVoiceGlobal } from '../utils/voice';

interface MiniGameProps {
  level: Level;
  onComplete: () => void;
}

export default function MiniGame({ level, onComplete }: MiniGameProps) {
  const [completeTriggered, setCompleteTriggered] = useState(false);
  const [userFeedback, setUserFeedback] = useState<{ success: boolean; text: string } | null>(null);

  // General puzzle feedback handler with sound chime triggers and AI Voice
  const setFeedback = (success: boolean, text: string, duration = 3000) => {
    setUserFeedback({ success, text });
    playVoiceGlobal(text, true);
    if (success) {
      playSuccessChime();
      setTimeout(() => {
        setCompleteTriggered(true);
        onComplete();
      }, 2500);
    } else {
      playFailureBuzz();
      setTimeout(() => setUserFeedback(null), duration);
    }
  };

  // ==========================================
  // WEB AUDIO SYNTHESIZER UTILS
  // ==========================================
  const playBellTone = (freq: number) => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();
      
      // Bell wave shape: metallic triangle mix
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      
      // Decaying bell chime envelope
      gainNode.gain.setValueAtTime(0.2, ctx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.2);
      
      osc.connect(gainNode);
      gainNode.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 1.2);
    } catch (e) {
      // Ignored if sandboxed
    }
  };

  const playSuccessChime = () => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const notes = [523.25, 659.25, 783.99, 1046.50]; // C5 - E5 - G5 - C6
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gainNode = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.12);
        gainNode.gain.setValueAtTime(0.12, ctx.currentTime + idx * 0.12);
        gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.12 + 0.4);
        osc.connect(gainNode);
        gainNode.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + idx * 0.12 + 0.4);
      });
    } catch (e) {}
  };

  const playFailureBuzz = () => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(140, ctx.currentTime);
      osc.frequency.linearRampToValueAtTime(80, ctx.currentTime + 0.3);
      gainNode.gain.setValueAtTime(0.15, ctx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
      osc.connect(gainNode);
      gainNode.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.3);
    } catch (e) {}
  };


  // ==========================================
  // LEVEL 1: ID_SORTING_TIMELINE (重新排序刘贺五个沉浮身份)
  // ==========================================
  const [l1Timeline, setL1Timeline] = useState<string[]>(['庶人', '海昏侯', '皇帝', '昌邑王太子', '昌邑王']);
  const [draggedL1Index, setDraggedL1Index] = useState<number | null>(null);
  const [dragOverL1Index, setDragOverL1Index] = useState<number | null>(null);

  const L1_CORRECT_TIMELINE = ['昌邑王太子', '昌邑王', '皇帝', '庶人', '海昏侯'];
  const l1Labels: { [key: string]: string } = {
    '昌邑王太子': '自幼继承哀王遗风，深受汉武朝宗廷瞩目，备极荣宠',
    '昌邑王': '就位承袭西汉旧治，割据镇守大汉诸侯国，执掌王号',
    '皇帝': '承奉诏令仓促入京、受昭册封，在金殿尊登帝统，随后遭权臣霍光废罢',
    '庶人': '玺绶遭收，贬还山东昌邑居所，终日禁闭空院接受重兵刺探监视',
    '海昏侯': '历尽磨折迁至江南豫章荒服，封藩列侯、食邑百姓，油尽灯枯'
  };

  const moveL1Item = (idx: number, direction: 'up' | 'down') => {
    const list = [...l1Timeline];
    if (direction === 'up' && idx > 0) {
      [list[idx], list[idx - 1]] = [list[idx - 1], list[idx]];
    } else if (direction === 'down' && idx < list.length - 1) {
      [list[idx], list[idx + 1]] = [list[idx + 1], list[idx]];
    }
    setL1Timeline(list);
    playBellTone(330 + idx * 40);
  };

  const handleL1DragStart = (e: React.DragEvent, idx: number) => {
    setDraggedL1Index(idx);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleL1DragOver = (e: React.DragEvent, idx: number) => {
    e.preventDefault();
    if (dragOverL1Index !== idx) {
      setDragOverL1Index(idx);
    }
  };

  const handleL1Drop = (e: React.DragEvent, targetIdx: number) => {
    e.preventDefault();
    if (draggedL1Index === null || draggedL1Index === targetIdx) {
      setDraggedL1Index(null);
      setDragOverL1Index(null);
      return;
    }
    
    const list = [...l1Timeline];
    const item = list[draggedL1Index];
    list.splice(draggedL1Index, 1);
    list.splice(targetIdx, 0, item);
    setL1Timeline(list);
    
    setDraggedL1Index(null);
    setDragOverL1Index(null);
    playBellTone(330 + targetIdx * 40);
  };

  const handleL1DragEnd = () => {
    setDraggedL1Index(null);
    setDragOverL1Index(null);
  };

  const verifyL1Timeline = () => {
    const isMatched = JSON.stringify(l1Timeline) === JSON.stringify(L1_CORRECT_TIMELINE);
    if (isMatched) {
      setFeedback(true, "♛ 时空序位精准对归！刘贺的一生在你的重组下恢复了悲怆又合理的脉络。");
    } else {
      setFeedback(false, "✘ 时空历法排布相悖！刘贺并非先就海昏侯再登帝位。请检查时间正统演进方向。");
    }
  };


  // ==========================================
  // LEVEL 2: DABIYESIGUAN_GENEALOGY (“昌邑食官”青铜锺族谱填空)
  // ==========================================
  const [l2Selections, setL2Selections] = useState<{ [slotId: string]: string }>({
    A: '', B: '', C: '', D: '', E: ''
  });

  const [draggedL2Char, setDraggedL2Char] = useState<string | null>(null);
  const [dragOverL2Slot, setDragOverL2Slot] = useState<string | null>(null);

  const L2_CHAR_DATA = [
    { name: '汉武帝', role: '世宗雄主', desc: '大汉孝武皇帝刘彻', details: '极其推崇儒术、开疆拓土，曾下诏颁布分封制设立昌邑藩国', avatar: '👑', color: 'border-yellow-600/40 text-yellow-400 bg-yellow-950/15' },
    { name: '李夫人', role: '北方佳人', desc: '追赠孝武皇后李氏', details: '倾国倾城，能歌善舞，由于早逝而身着皇后礼服入葬', avatar: '🌸', color: 'border-pink-600/40 text-pink-400 bg-pink-950/15' },
    { name: '刘髆', role: '昌邑哀王', desc: '第一代昌邑哀王刘髆', details: '汉开国大子荫，封地山东，英年早逝，爵王之位顺延子嗣', avatar: '🏹', color: 'border-amber-600/40 text-amber-400 bg-amber-950/15' },
    { name: '汉昭帝', role: '昭融天子', desc: '孝昭皇帝刘弗陵', details: '年少承继未央大统，勤政爱民但体弱虚亏，无后崩逝引发朝议嗣承', avatar: '⚖️', color: 'border-sky-600/40 text-sky-400 bg-sky-950/15' },
    { name: '汉宣帝', role: '当朝中宗', desc: '汉中宗孝宣皇帝', details: '曾流落民间亲身体悟疾苦，即位后重吏治并颁诏专职监督王公动向', avatar: '🦅', color: 'border-purple-600/40 text-purple-400 bg-[#251532]/30' },
  ];

  const handleL2DragStartFromShelf = (e: React.DragEvent, charName: string) => {
    setDraggedL2Char(charName);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleL2DragStartFromSlot = (e: React.DragEvent, slotId: string, charName: string) => {
    setDraggedL2Char(charName);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleL2DragOverSlot = (e: React.DragEvent, slotId: string) => {
    e.preventDefault();
    if (dragOverL2Slot !== slotId) {
      setDragOverL2Slot(slotId);
    }
  };

  const handleL2DropOnSlot = (e: React.DragEvent, slotId: string) => {
    e.preventDefault();
    if (!draggedL2Char) return;

    // Check if dragging character is already in another slot, if so, free it up
    const updated = { ...l2Selections };
    for (const key in updated) {
      if (updated[key] === draggedL2Char) {
        updated[key] = '';
      }
    }

    updated[slotId] = draggedL2Char;
    setL2Selections(updated);
    setDraggedL2Char(null);
    setDragOverL2Slot(null);
    playBellTone(450);
  };

  const handleL2RemoveFromSlot = (slotId: string) => {
    setL2Selections(prev => ({
      ...prev,
      [slotId]: ''
    }));
    playBellTone(300);
  };

  const verifyL2Genealogy = () => {
    const isCorrect = 
      l2Selections.A === '汉武帝' &&
      l2Selections.B === '李夫人' &&
      l2Selections.C === '刘髆' &&
      l2Selections.D === '汉昭帝' &&
      l2Selections.E === '汉宣帝';

    if (isCorrect) {
      setFeedback(true, "✓ 大汉宗室世谱完璧对合！“昌邑食官”铭文揭示了第一代昌邑王一脉至高无上的武帝嫡孙、太官食案血流，还原了刘贺身世的底牌。");
    } else {
      setFeedback(false, "✘ 宗社谱系长幼尊卑失调！刘髆非帝王同辈，李夫人非宣帝之祖，昭帝也非刘贺之子。请仔细按大汉四代血亲继承脉络。");
    }
  };


  // ==========================================
  // LEVEL 3: GOOSE_LAMP_SIMULATION (雁鱼灯温流体环保净化系统)
  // ==========================================
  const [l3WaxSlider, setL3WaxSlider] = useState<number>(30); // 0 - 100 slider value
  const [l3PurifierStatus, setL3PurifierStatus] = useState<'cleansing' | 'completed' | 'unbalanced'>('unbalanced');
  const [spotlightPos, setSpotlightPos] = useState<{ x: number; y: number }>({ x: 65, y: 50 });
  const [isL3Hovered, setIsL3Hovered] = useState<boolean>(false);
  const [l3SelectedAnswer, setL3SelectedAnswer] = useState<Record<number, number>>({});

  // Computing real-time stats based on slider
  const l3C02Ratio = Math.min(99, Math.floor(10 + l3WaxSlider * 0.9));
  const l3Aqi = Math.max(12, Math.floor(450 - l3WaxSlider * 4.2));
  const l3Lumen = Math.floor(l3WaxSlider * 1.5 + 20);

  const verifyL3Purifier = () => {
    const q1Corr = l3SelectedAnswer[0] === 1;
    const q2Corr = l3SelectedAnswer[1] === 1;
    const q3Corr = l3SelectedAnswer[2] === 1;
    
    if (!q1Corr || !q2Corr || !q3Corr) {
      setFeedback(false, "✘ 环保证明问答部分尚未完成或有误！请仔细揣摩：在灯火燃烧时，黑烟先被何物（鱼口）吸拢、穿颈时契合了何项（对流虹吸）机制，最后如何在腹中被化学/物理净化。");
      return;
    }

    // Optimal thermodynamic balance between 70 and 90
    if (l3WaxSlider >= 72 && l3WaxSlider <= 88) {
      setFeedback(true, "★ 环保原理合契完毕，气流热对流对准就位！油烟吸入鱼口罩中，沿空腔雁颈在稳定的热对流下落入雁腹，并在常湿清水中被化学溶解洗尘，达到了绿色无尘光明之效果。刘贺千里打包、随行带在卧室的至爱，透露了他内心深处极致考究的起居追求。");
    } else if (l3WaxSlider < 72) {
      setFeedback(false, "✓ 环保问答皆正！但滑块设定热虹吸动能仍旧欠缺。热力不足以令炭尘源源推送到高处，请将下方温油用量拉升至“中正平衡 (72% - 88%)”温段。");
    } else {
      setFeedback(false, "✓ 环保问答皆正！但温油输送暴烈。雁腹部清水发生沸腾汽化并携带焦尘呈高反向排出，请降低滑块火力。");
    }
  };


  // ==========================================
  // LEVEL 4: BRONZE_COOKER_RECIPE (分体蒸馏器与炼丹酒化配比)
  // ==========================================
  const [l4AssemblyStep, setL4AssemblyStep] = useState<'stack' | 'cook'>('stack');
  const [l4Order, setL4Order] = useState<string[]>(['lid', 'zeng', 'fu']);
  const [draggedL4Index, setDraggedL4Index] = useState<number | null>(null);
  const [dragOverL4Index, setDragOverL4Index] = useState<number | null>(null);

  const [l4Placement, setL4Placement] = useState<Record<string, string[]>>({
    lid: [],
    zeng: [],
    fu: []
  });
  const [l4TempSlider, setL4TempSlider] = useState<number>(50); // 0 - 100 fire temp
  const [dragOverSec, setDragOverSec] = useState<'lid' | 'zeng' | 'fu' | null>(null);

  const handleL1MoveOfL4 = (idx: number, dir: 'up' | 'down') => {
    const list = [...l4Order];
    if (dir === 'up' && idx > 0) [list[idx], list[idx - 1]] = [list[idx - 1], list[idx]];
    if (dir === 'down' && idx < 2) [list[idx], list[idx + 1]] = [list[idx + 1], list[idx]];
    setL4Order(list);
    playBellTone(280 + idx * 50);
  };

  const handleL4DragStart = (e: React.DragEvent, idx: number) => {
    setDraggedL4Index(idx);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleL4DragOver = (e: React.DragEvent, idx: number) => {
    e.preventDefault();
    if (dragOverL4Index !== idx) {
      setDragOverL4Index(idx);
    }
  };

  const handleL4Drop = (e: React.DragEvent, targetIdx: number) => {
    e.preventDefault();
    if (draggedL4Index === null || draggedL4Index === targetIdx) {
      setDraggedL4Index(null);
      setDragOverL4Index(null);
      return;
    }
    
    const list = [...l4Order];
    const item = list[draggedL4Index];
    list.splice(draggedL4Index, 1);
    list.splice(targetIdx, 0, item);
    setL4Order(list);
    
    setDraggedL4Index(null);
    setDragOverL4Index(null);
    playBellTone(280 + targetIdx * 50);
  };

  const handleL4DragEnd = () => {
    setDraggedL4Index(null);
    setDragOverL4Index(null);
  };

  const verifyL4Order = () => {
    const correctOrder = level.correctOrder ?? [];
    const ok = JSON.stringify(l4Order) === JSON.stringify(correctOrder);
    if (ok) {
      playSuccessChime();
      setUserFeedback({ success: true, text: "✓ 青铜器完美套合！【釜底】在下烧火，【甑中】放料，【冷水耳盖】在上凝露。开启原料合成配用！" });
      setTimeout(() => {
        setUserFeedback(null);
        setL4AssemblyStep('cook');
      }, 1500);
    } else {
      setFeedback(false, "✘ 咬合失调！冷水盖放在最底下受热，岂有蒸汽凝结归流之可能？请重新重排。");
    }
  };

  const handleL4PlaceIngredient = (ing: string, slot: 'lid' | 'zeng' | 'fu') => {
    setL4Placement(prev => {
      // Remove ing from other slots if already placed
      const cleaned: Record<string, string[]> = {
        lid: prev.lid.filter(x => x !== ing),
        zeng: prev.zeng.filter(x => x !== ing),
        fu: prev.fu.filter(x => x !== ing)
      };
      
      // Add to new slot
      if (!cleaned[slot].includes(ing)) {
        cleaned[slot] = [...cleaned[slot], ing];
      }
      return cleaned;
    });
    playBellTone(320);
  };

  const handleL4RemoveIngredient = (ing: string) => {
    setL4Placement(prev => ({
      lid: prev.lid.filter(x => x !== ing),
      zeng: prev.zeng.filter(x => x !== ing),
      fu: prev.fu.filter(x => x !== ing)
    }));
    playBellTone(220);
  };

  const handleL4BrewExecute = (targetFormula: 'drink' | 'elixir') => {
    if (targetFormula === 'drink') {
      const hasFu = l4Placement.fu.includes('山泉清泉') && l4Placement.fu.length === 1;
      const hasZeng = l4Placement.zeng.includes('粘熟芋') && l4Placement.zeng.includes('黄麦香醅') && l4Placement.zeng.length === 2;
      const lidOk = l4Placement.lid.length === 0;
      const tempOk = l4TempSlider >= 65 && l4TempSlider <= 85;

      if (hasFu && hasZeng && lidOk && tempOk) {
        setFeedback(true, "★ 果芋烧酎蒸馏功成！甑腔熟芋在大火蒸汽吹燎下，转化为糖和酒汽，遭遇耳盖内壁之冷水，凝结汇聚成清亮澄澈的温醇酒酿。刘贺极寒中饮上一碗，眼里尽是大汉深重的余晖。");
      } else if (!hasFu || !hasZeng || !lidOk) {
        if (l4Placement.fu.includes('山泉清泉') && (l4Placement.zeng.includes('粘熟芋') || l4Placement.zeng.includes('黄麦香醅'))) {
          setFeedback(false, "✘ 蒸煮原料配置不齐！中层甑腔需要将「粘熟芋」与「黄麦香醅」同时装入，以供谷物蒸汽混合充分发酵。");
        } else if (l4Placement.fu.length === 0) {
          setFeedback(false, "✘ 精华底气不足！底釜必须注入作为蒸汽来源与热源缓冲的「山泉清泉」。");
        } else {
          setFeedback(false, "✘ 原料盛装错位！蒸馏烧酒需把原料“粘熟芋”与“黄麦香醅”置于中层「甑腔」，把“山泉清泉”注入底层「底釜」，冷水盖保持作为冷凝壁，请检查并重新装药。");
        }
      } else {
        setFeedback(false, "✘ 蒸汽火力管理不当！提纯白酒需要温热持久的「中高热度（65%-85%）」来进行蒸汽交换，过高会焦苦酸腐，过低则无蒸气冒顶。");
      }
    } else {
      const hasFu = l4Placement.fu.includes('烧炽木炭') && l4Placement.fu.length === 1;
      const hasZeng = l4Placement.zeng.includes('大红朱砂') && l4Placement.zeng.includes('生石硫磺') && l4Placement.zeng.length === 2;
      const lidOk = l4Placement.lid.length === 0;
      const tempVeryHigh = l4TempSlider >= 90;

      if (hasFu && hasZeng && lidOk && tempVeryHigh) {
        setFeedback(true, "★ 长生金丹九转炼成！木炭烈火熔蒸之下，大红朱砂在中甑中受热气化，配以生石硫磺促发氧化还原，夺天地之造化凝结出一枚莹亮纯红之辟祸仙丹。海昏侯手抚金华，试图在阴冷沼地中企求永生与释怀。");
      } else if (!hasFu || !hasZeng || !lidOk) {
        if (l4Placement.fu.includes('烧炽木炭') && (l4Placement.zeng.includes('大红朱砂') || l4Placement.zeng.includes('生石硫磺'))) {
          setFeedback(false, "✘ 炼药成单材料配伍不齐！必须把朱砂与硫磺同置于中甑密闭炉中，才能发挥相互消融化合之妙功。");
        } else if (l4Placement.fu.length === 0) {
          setFeedback(false, "✘ 熔金鼎火断燃！釜底必须盛满高能的「烧炽木炭」以作为炉鼎煅烧之万能量源。");
        } else {
          setFeedback(false, "✘ 鼎药乾坤颠倒！炼制方仙长生丹需将“大红朱砂”和“生石硫磺”放置在中层「甑腔」作为熔炼介质，将“烧炽木炭”放置在底层「底釜」，请检查投料位置。");
        }
      } else {
        setFeedback(false, "✘ 炉火温差太大！朱砂炼化需要大于90%的狂啸九重暴火进行剧烈化学还原反应，文火只会使丹砂化为无用的黑烟焦土！");
      }
    }
  };


  // ==========================================
  // LEVEL 5: MUSIC_CHIME_BIANZHONG (编钟演乐互动小游戏 - 茉莉花演奏)
  // ==========================================
  const [l5PlayHistory, setL5PlayHistory] = useState<string[]>([]);
  const l5Chimes = [
    { key: 'G5', note: '徵', freq: 783.99, symbol: '🕭' },
    { key: 'A5', note: '羽', freq: 880.00, symbol: '🕭' },
    { key: 'C6', note: '宫', freq: 1046.50, symbol: '🕭' },
    { key: 'D6', note: '商', freq: 1174.66, symbol: '🕭' },
    { key: 'E6', note: '角', freq: 1318.51, symbol: '🕭' }
  ];

  // Song Target is: "徵 徵 羽 宫 宫 羽 徵" (representing Jasmine melody header, corresponding to: G5 - G5 - A5 - C6 - C6 - A5 - G5)
  const L5_TARGET_SEQUENCE = ['徵', '徵', '羽', '宫', '宫', '羽', '徵'];
  const [l5CorrectCount, setL5CorrectCount] = useState<number>(0);

  const clickL5Chime = (note: string, freq: number) => {
    playBellTone(freq);
    
    // Pulse animation handler
    const el = document.getElementById(`chime-${note}`);
    if (el) {
      el.classList.add('animate-shake');
      setTimeout(() => el.classList.remove('animate-shake'), 400);
    }

    setL5PlayHistory(prev => {
      const updated = [...prev, note].slice(-7); // Keep last 7 items
      
      // Real-time matched sequences tracker
      let count = 0;
      for (let i = 0; i < updated.length; i++) {
        if (updated[i] === L5_TARGET_SEQUENCE[i]) {
          count++;
        } else {
          break;
        }
      }
      setL5CorrectCount(count);

      const allMatched = JSON.stringify(updated) === JSON.stringify(L5_TARGET_SEQUENCE);
      if (allMatched) {
        setFeedback(true, "★ 九宾雅乐钟磬齐鸣！太常古调《茉莉花》响彻大殿。如此醇厚温润的王爵用钟，绝非昏悖野人一生之雅玩。");
      }
      return updated;
    });
  };

  const resetL5Play = () => {
    setL5PlayHistory([]);
    setL5CorrectCount(0);
    playBellTone(140);
  };


  // ==========================================
  // LEVEL 6: GOLD_RECKON_TABLE (金色海昏·堆金聚币·黄金之谜)
  // ==========================================
  const [l6GameStep, setL6GameStep] = useState<'cabinet' | 'photo_magnifier' | 'sorting_game' | 'completed'>('cabinet');
  const [l6PhotoTaken, setL6PhotoTaken] = useState<boolean>(false);
  const [l6Magnified, setL6Magnified] = useState<string | null>(null);
  const [l6ExaminedCoins, setL6ExaminedCoins] = useState<{ [key: string]: boolean }>({});
  const [l6CoinsOrder, setL6CoinsOrder] = useState<string[]>(['coinC', 'coinE', 'coinA', 'coinD', 'coinB']);
  const [l6CoinsCategory, setL6CoinsCategory] = useState<{ [key: string]: 'before' | 'after' | 'none' }>({
    coinA: 'none', coinB: 'none', coinC: 'none', coinD: 'none', coinE: 'none'
  });
  const [l6TableAnswers, setL6TableAnswers] = useState({
    beforeEarn: '',
    beforeStore: '',
    beforeGap: '',
    afterEarn: '',
    afterStore: '',
    afterGap: ''
  });
  const [l6QAsAsked, setL6QAsAsked] = useState<number[]>([]);

  // Detailed attributes of the 5 historical gold pieces
  const L6_COINS_DATA: { [key: string]: { id: string, name: string, year: string, calligraphy: string, group: 'before' | 'after', yearNum: number } } = {
    coinA: { id: 'coinA', name: '昌邑十年金饼', year: '前75年 (约元康三年前)', yearNum: 75, calligraphy: '墨书：“昌邑十年九月，大内官提纯”', group: 'before' },
    coinB: { id: 'coinB', name: '昌邑十一年金饼', year: '前74年 (约元康三年前)', yearNum: 74, calligraphy: '墨书：“昌邑十一年，贺承天命助祭”', group: 'before' },
    coinC: { id: 'coinC', name: '元康元年金饼', year: '前65年 (约元康三年前)', yearNum: 65, calligraphy: '墨书：“元康元年，大司农录，足金助祭”', group: 'before' },
    coinD: { id: 'coinD', name: '元康三年金饼', year: '前63年 (元康三年至神爵三年)', yearNum: 63, calligraphy: '墨书：“元康三年，宣帝诏不宜持金助祭”', group: 'after' },
    coinE: { id: 'coinE', name: '神爵三年金饼', year: '前59年 (元康三年至神爵三年)', yearNum: 59, calligraphy: '墨书：“神爵三年，侯国禁奉，堆私箧存”', group: 'after' }
  };

  const L6_CORRECT_ORDER = ['coinA', 'coinB', 'coinC', 'coinD', 'coinE'];

  const moveCoinInOrder = (index: number, direction: 'up' | 'down') => {
    const newOrder = [...l6CoinsOrder];
    if (direction === 'up' && index > 0) {
      const temp = newOrder[index];
      newOrder[index] = newOrder[index - 1];
      newOrder[index - 1] = temp;
    } else if (direction === 'down' && index < newOrder.length - 1) {
      const temp = newOrder[index];
      newOrder[index] = newOrder[index + 1];
      newOrder[index + 1] = temp;
    }
    setL6CoinsOrder(newOrder);
    playBellTone(280 + index * 20);
  };

  const assignCoinCategory = (coinId: string, category: 'before' | 'after') => {
    setL6CoinsCategory(prev => ({ ...prev, [coinId]: category }));
    playBellTone(350 + coinId.charCodeAt(4) * 5);
  };

  const verifyL6Ledger = () => {
    // 1. Check chronologial order
    const isOrderCorrect = JSON.stringify(l6CoinsOrder) === JSON.stringify(L6_CORRECT_ORDER);
    
    // 2. Check categorisation
    let isCategoryCorrect = true;
    for (const k of Object.keys(L6_COINS_DATA)) {
      if (l6CoinsCategory[k] !== L6_COINS_DATA[k].group) {
        isCategoryCorrect = false;
        break;
      }
    }

    // 3. Compare user input fields / choices in table:
    // We can evaluate if the user filled the correct numbers according to the prompt
    // Wait, let's look at the correct values:
    // Before: Earn: "10" or "约10块", Store: "120" or "约120块", Gap: "超出约12倍" or "12倍"
    // After: Earn: "10" or "约10块", Store: "265" or "约265块", Gap: "无法进献" or "囤积"
    const ans = l6TableAnswers;
    const isTableCorrect = 
      (ans.beforeEarn.includes('10')) &&
      (ans.beforeStore.includes('120')) &&
      (ans.beforeGap.includes('12') || ans.beforeGap.includes('超出')) &&
      (ans.afterEarn.includes('10')) &&
      (ans.afterStore.includes('265')) &&
      (ans.afterGap.includes('无') || ans.afterGap.includes('囤') || ans.afterGap.includes('祭'));

    if (!isOrderCorrect) {
      setFeedback(false, "✘ 时空断代偏倚！金饼排列未按墨书上的汉代纪年时间顺序排列（应从前75年依次向后排）。");
      return;
    }

    if (!isCategoryCorrect) {
      setFeedback(false, "✘ 金饼分类不整！某些金饼在“祭祖权剥夺前（元康三年前）”与“剥夺权利后（元康三年至神爵三年）”的划分上存在历史归档偏偏谬。");
      return;
    }

    if (!isTableCorrect) {
      setFeedback(false, "✘ 大司农账薄稽查不匹配！请核对课文中“剥夺祭祖权前/后”每年应缴酎金（约10块）、实际持有数（120块/265块）、以及对应的倍数差距与状态（超出约12倍/无法进献囤积），填入正确数据。");
      return;
    }

    // Set as complete!
    setFeedback(true, "★ 大司农金钱薄印证成功！刘贺385块足赤金饼尘封之谜已彻底解构归档。");
    setL6GameStep('completed');
  };


  // ==========================================
  // LEVEL 7: GOLDEN_GRABBER_GAME (黄金矿工射索大物证捕集)
  // ==========================================
  const [l7Captured, setL7Captured] = useState<{ [key: string]: boolean }>({});
  const [l7HookAngle, setL7HookAngle] = useState(0);
  const [l7IsSwinging, setL7IsSwinging] = useState(true);
  const [l7IsGrabbing, setL7IsGrabbing] = useState(false);
  const [l7ClawDepth, setL7ClawDepth] = useState(10); // 10 to 100 claw length

  // Loop of crane swinging
  useEffect(() => {
    if (level.num !== 7) return;
    let swingInterval: any;
    if (l7IsSwinging) {
      let dir = 1;
      swingInterval = setInterval(() => {
        setL7HookAngle(prev => {
          if (prev >= 55) dir = -1;
          if (prev <= -55) dir = 1;
          return prev + dir * 3.5;
        });
      }, 35);
    }
    return () => clearInterval(swingInterval);
  }, [l7IsSwinging, level.num]);

  const triggerHook = () => {
    if (l7IsGrabbing) return;
    setL7IsSwinging(false);
    setL7IsGrabbing(true);
    playBellTone(200);

    // Cable launching outward
    let length = 10;
    const launchTimer = setInterval(() => {
      length += 15;
      setL7ClawDepth(length);
      if (length >= 105) {
        clearInterval(launchTimer);
        
        // Match angled objects
        let targetId = '';
        if (l7HookAngle >= -50 && l7HookAngle <= -20) {
          targetId = 'horse_gold'; // Left
        } else if (l7HookAngle >= -12 && l7HookAngle <= 12) {
          targetId = 'gold_cake'; // Down center
        } else if (l7HookAngle >= 20 && l7HookAngle <= 50) {
          targetId = 'lin_gold'; // Right
        }

        if (targetId) {
          playBellTone(950);
          setL7Captured(prev => {
            const u = { ...prev, [targetId]: true };
            const allGot = u['horse_gold'] && u['lin_gold'] && u['gold_cake'];
            if (allGot) {
              setFeedback(true, "★ 武帝至上瑞金全数起钓！褭蹏马蹄、麟趾瑞兽，金球莹莹，凝聚了当年西汉王家最尊贵的血脉赐予。");
            }
            return u;
          });
        } else {
          playBellTone(110);
        }

        // Cable retracting back
        const retractTimer = setInterval(() => {
          length -= 15;
          setL7ClawDepth(length);
          if (length <= 10) {
            clearInterval(retractTimer);
            setL7IsGrabbing(false);
            setL7IsSwinging(true);
          }
        }, 30);
      }
    }, 40);
  };


  // ==========================================
  // LEVEL 8: 孔子像漆衣镜 古文翻译任务
  // ==========================================
  const [l8Translation, setL8Translation] = useState('');
  const [l8CoreIdea, setL8CoreIdea] = useState('');
  const [l8Submitted, setL8Submitted] = useState(false);
  const [l8AiHelperOpen, setL8AiHelperOpen] = useState(false);

  const handleL8Submit = () => {
    if (l8Translation.length < 5 || l8CoreIdea.length < 5) {
      setFeedback(false, "✘ 译文或核心思想内容过少，请仔细阅读古文并输入你的理解。");
      return;
    }
    
    // Check keywords (very forgiving check for gameplay flow)
    const combined = l8Translation + l8CoreIdea;
    if (combined.includes('孝') || combined.includes('悌') || combined.includes('学') || combined.includes('德') || combined.includes('做人') || combined.includes('尊敬') || combined.includes('父母') || combined.includes('兄长') || combined.includes('文化')) {
      setL8Submitted(true);
      setFeedback(true, "★ 破译成功！你的理解非常深刻！让我们比对一下标准的现代汉语翻译，看看刘贺每日面对屏风时在思考些什么。");
    } else {
      setFeedback(false, "✘ 似乎没有抓到核心。请尝试提及“孝敬父母”、“尊敬兄长”或者“做人与做学问的关系”。");
    }
  };


  // ==========================================
  // LEVEL 9: LOST_QI_LUN_SCROLL (齐论语儒简学理对勘 - 知道/问王二篇)
  // ==========================================
  const [l9SelectedLeftIdx, setL9SelectedLeftIdx] = useState<number | null>(null);
  const [l9Matches, setL9Matches] = useState<{ [leftIdx: number]: boolean }>({});

  const l9BambooLefts = [
    "「孔子曰：知之为知之，不知为不知，是知也。」",
    "「孔子曰：道之以政，齐之以刑，民免而无耻。」",
    "「孔子曰：为政以德，譬如北辰，居其所而众星共之。」"
  ];

  const l9VernacularRights = [
    { text: "“孔子说：知道就是知道，不知道就是不知道，这才是真正的智慧。”", matchIdx: 0 },
    { text: "“孔子说：用政令来引导，用刑罚来整顿，百姓虽能免于犯罪但无羞耻之心。”", matchIdx: 1 },
    { text: "“孔子说：以道德来治理国政，就像北极星一样，安住在自己的位置上，群星环绕着它。”", matchIdx: 2 }
  ];

  const handleL9SelectLeft = (idx: number) => {
    if (l9Matches[idx]) return;
    setL9SelectedLeftIdx(idx);
    playBellTone(400 + idx * 50);
  };

  const handleL9SelectRight = (matchIdx: number) => {
    if (l9SelectedLeftIdx === null) return;
    
    if (l9SelectedLeftIdx === matchIdx) {
      setL9Matches(prev => {
        const u = { ...prev, [matchIdx]: true };
        const finished = [0, 1, 2].every(i => u[i]);
        if (finished) {
          setFeedback(true, "★ 齐论论语简牍重圆！尘封1800余载的帝皇至高儒理《知道篇》在你的拂尘下脱泥吐晖。刘贺留在简侧点朱圈阅的红字，证实了他生前是在将此失传孤本作为自己孤独无依时的灵魂枕木。");
        } else {
          playBellTone(800);
        }
        return u;
      });
      setL9SelectedLeftIdx(null);
    } else {
      setFeedback(false, "✘ 版本对勘失实。句法要义偏错甚远，难以让西汉流失竹简形成中性字字贴合。请再次对读通假字词。");
    }
  };


  return (
    <div className="w-full bg-[#1c1813]/98 border border-[#c9a96e]/35 rounded-xl p-5 md:p-6 shadow-2xl relative animate-fade-in text-left">
      
      {/* Mini-Game header panel */}
      <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-[#c9a96e]/15 pb-4 mb-5 gap-3">
        <div>
          <h3 className="text-md font-bold text-[#c9a96e] tracking-widest flex items-center gap-1.5 uppercase font-serif">
            <span className="text-xl animate-pulse">{level.icon}</span> {level.puzzleTitle}
          </h3>
          <p className="text-[10px] text-[#e8d5a3]/50 tracking-wider mt-1">
            大汉天子及诸侯宗室专属性质鉴盘 · 逆谋考证考卷
          </p>
        </div>
        <div className="flex gap-2 items-center">
          <span className="text-[10px] text-[#e8d5a3]/70 px-2.5 py-1 border border-[#c9a96e]/20 bg-black/40 rounded-full tracking-widest uppercase">
            类型: {
              level.num === 1 ? '时空排序卡牌' :
              level.num === 2 ? '填空式家族族谱互动' :
              level.num === 3 ? '环保流体力学热仿真' :
              level.num === 4 ? '分体套结构釜组装' :
              level.num === 5 ? '编钟律吕演奏（茉莉花）' :
              level.num === 6 ? '大司农金饼平衡薄对账' :
              level.num === 7 ? '黄金矿工滑索捕捞' :
              level.num === 8 ? '漆木挂屏圣贤匹配' : '未央竹简古语对勘'
            }
          </span>
        </div>
      </div>

      <p className="text-xs text-[#f0e9d8]/75 mb-6 leading-relaxed italic border-l-2 border-[#631d1d]/40 pl-3">
        {level.puzzleDesc}
      </p>

      {/* Dynamic inline action notification */}
      {userFeedback && (
        <div className={`p-4 mb-5 rounded-lg border text-xs flex items-center gap-2.5 animate-bounce ${
          userFeedback.success 
            ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-300 shadow-[0_0_10px_rgba(16,185,129,0.1)]' 
            : 'bg-rose-950/50 border-rose-500/40 text-rose-300'
        }`}>
          {userFeedback.success ? <Check className="w-4 h-4 text-emerald-400" /> : <AlertTriangle className="w-4 h-4 text-rose-400" />}
          <span className="font-serif font-bold tracking-wider">{userFeedback.text}</span>
        </div>
      )}

      {/* LEVEL 1: ID_SORTING_TIMELINE */}
      {level.num === 1 && (
        <div className="space-y-4">
          <div className="flex justify-between items-center mb-1">
            <span className="text-[10px] text-[#e8d5a3]/40 tracking-widest uppercase block">
              第一步：由早到晚重排刘贺一生的沉浮节点：
            </span>
            <span className="text-[10px] text-[#c9a96e]/60 font-serif italic">
              提示：可直接拖动卡牌，或使用右边 ↑↓ 按钮排序
            </span>
          </div>
          <div className="space-y-2">
            {l1Timeline.map((item, idx) => {
              const isDragged = draggedL1Index === idx;
              const isOver = dragOverL1Index === idx;
              return (
                <div 
                  key={item} 
                  draggable
                  onDragStart={(e) => handleL1DragStart(e, idx)}
                  onDragOver={(e) => handleL1DragOver(e, idx)}
                  onDrop={(e) => handleL1Drop(e, idx)}
                  onDragEnd={handleL1DragEnd}
                  className={`flex items-center justify-between p-3 border rounded-lg shadow-md transition-all duration-200 cursor-grab active:cursor-grabbing select-none ${
                    isDragged
                      ? 'border-dashed border-[#c9a96e]/50 opacity-40 bg-black/60 scale-[0.98]'
                      : isOver && draggedL1Index !== idx
                        ? 'border-[#c9a96e] bg-[#c9a96e]/10 shadow-[0_0_15px_rgba(201,169,110,0.25)] scale-[1.01]'
                        : 'border-[#c9a96e]/15 bg-[#14120e] hover:border-[#c9a96e]/40'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    {/* Grip Handle Indicator */}
                    <div className="text-[#c9a96e]/50 hover:text-[#c9a96e] transition-colors">
                      <GripVertical className="w-4 h-4 cursor-grab" />
                    </div>
                    
                    <div className="w-5.5 h-5.5 sm:w-6 sm:h-6 bg-[#631d1d]/30 border border-[#631d1d] text-amber-500 rounded-full flex items-center justify-center text-[11px] sm:text-xs font-bold font-serif">
                      {idx + 1}
                    </div>
                    <div className="min-w-0">
                      <span className="text-[11px] sm:text-xs font-bold text-[#f0e9d8] block truncate">{item}</span>
                      <span className="text-[8.5px] sm:text-[9px] text-[#e8d5a3]/40 tracking-tight block mt-0.5 truncate">{l1Labels[item]}</span>
                    </div>
                  </div>

                  <div className="flex gap-1 flex-shrink-0">
                    <button
                      disabled={idx === 0}
                      onClick={() => moveL1Item(idx, 'up')}
                      className="p-1 border border-white/5 hover:border-[#c9a96e] rounded bg-[#1c1813] text-[#c9a96e] disabled:opacity-20 cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    </button>
                    <button
                      disabled={idx === l1Timeline.length - 1}
                      onClick={() => moveL1Item(idx, 'down')}
                      className="p-1 border border-white/5 hover:border-[#c9a96e] rounded bg-[#1c1813] text-[#c9a96e] disabled:opacity-20 cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <button
            onClick={verifyL1Timeline}
            className="w-full mt-3 sm:mt-4 py-2.5 sm:py-3 bg-[#c9a96e] text-black hover:bg-[#e8d5a3] font-bold text-center text-xs tracking-widest rounded-lg transition-all"
          >
            递交身份编年史契印
          </button>
        </div>
      )}
      {level.num === 2 && (
        <div className="space-y-3 sm:space-y-4">
          <div className="bg-[#100e0b]/80 p-3 sm:p-5 rounded-lg border border-[#c9a96e]/15 shadow-inner">
            <h4 className="text-[11px] sm:text-xs font-bold text-[#c9a96e] mb-1 sm:mb-2 tracking-wider sm:tracking-widest text-center uppercase">
              ─── 大汉宗室 ·昌邑侯国世亲谱系 ───
            </h4>
            <p className="text-[9px] sm:text-[10px] text-[#ebd7b5]/50 text-center mb-3 sm:mb-4 leading-relaxed">
              根据“昌邑食官”诸家遗珍与《朝庙世谱》契，正确理清刘贺的帝王血亲序列，以便通过墓道之检
            </p>
            
            {/* Interactive Genealogy Tree Grid */}
            <div className="max-w-xl mx-auto space-y-1.5 sm:space-y-2 relative py-1 sm:py-1.5 animate-fade-in">
              
              {/* Connector lines visual indicator using absolute background elements */}
              <div className="absolute inset-x-8 top-10 bottom-10 border-x border-[#c9a96e]/10 pointer-events-none hidden md:block" />
              
              {/* Tier 1: Grandparents */}
              <div className="grid grid-cols-2 gap-2.5 sm:gap-4 relative z-10">
                {/* Slot A: Grandfather */}
                <div 
                  onDragOver={(e) => handleL2DragOverSlot(e, 'A')}
                  onDragLeave={() => dragOverL2Slot === 'A' && setDragOverL2Slot(null)}
                  onDrop={(e) => handleL2DropOnSlot(e, 'A')}
                  className={`p-1 sm:p-1.5 border rounded-lg flex flex-col items-center transition-all duration-200 relative ${
                    l2Selections.A
                      ? 'bg-[#14120e] border-[#c9a96e]/30 shadow-md'
                      : dragOverL2Slot === 'A'
                        ? 'border-[#c9a96e] bg-[#c9a96e]/15 shadow-[0_0_15px_rgba(201,169,110,0.25)]'
                        : 'bg-black/40 border-[#c9a96e]/20 border-dashed hover:border-[#c9a96e]/40'
                  }`}
                >
                  <span className="text-[8px] sm:text-[9.5px] text-[#e8d5a3]/50 uppercase tracking-widest font-mono mb-1 font-bold select-none text-center">1. 登天子尊仪主位 (Slot A)</span>
                  
                  {l2Selections.A ? (
                    (() => {
                      const char = L2_CHAR_DATA.find(c => c.name === l2Selections.A)!;
                      return (
                        <div 
                          draggable
                          onDragStart={(e) => handleL2DragStartFromSlot(e, 'A', char.name)}
                          className="w-full relative p-1.5 sm:p-2 border border-[#c9a96e]/30 bg-[#1e1a14]/90 flex items-center gap-1.5 sm:gap-2.5 rounded cursor-grab active:cursor-grabbing select-none"
                        >
                          <QAvatar name={char.name} className="w-7 h-7 sm:w-8 sm:h-8 flex-shrink-0" />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between">
                              <span className="text-[11px] sm:text-xs font-bold text-[#ebd7b5] font-serif truncate">{char.name}</span>
                              <span className="text-[7.5px] sm:text-[8px] text-yellow-500/70 uppercase scale-90 shrink-0 font-sans">雄主</span>
                            </div>
                            <p className="text-[8.5px] sm:text-[9.5px] text-gray-500 overflow-hidden text-ellipsis whitespace-nowrap mt-0.5">{char.desc}</p>
                          </div>
                          <button
                            onClick={() => handleL2RemoveFromSlot('A')}
                            className="absolute -top-1.5 -right-1.5 w-4.5 h-4.5 sm:w-5 sm:h-5 bg-red-950/90 border border-red-500/30 hover:bg-red-800 hover:text-white rounded-full flex items-center justify-center text-[9px] sm:text-[10px] text-red-400 cursor-pointer shadow transition-all duration-150"
                            title="撤除角色"
                          >
                            ×
                          </button>
                        </div>
                      );
                    })()
                  ) : (
                    <div className="w-full h-[36px] sm:h-[42px] flex flex-col items-center justify-center border border-white/5 bg-black/25 rounded tracking-wide text-center select-none">
                      <span className="text-[#c9a96e]/30 text-[9px] sm:text-[10px] font-serif">〖 虚位以待 〗</span>
                      <span className="text-[7.5px] sm:text-[8px] text-gray-500 mt-0.5">点选或拖拽填补</span>
                    </div>
                  )}

                  <div className="text-[8.5px] sm:text-[10px] text-gray-400 mt-1 text-center leading-normal h-[16px] sm:h-[20px] flex items-center justify-center select-none overflow-hidden line-clamp-2">
                    西汉极盛君主，颁布承露盘，分封昌邑
                  </div>
                </div>

                {/* Slot B: Grandmother */}
                <div 
                  onDragOver={(e) => handleL2DragOverSlot(e, 'B')}
                  onDragLeave={() => dragOverL2Slot === 'B' && setDragOverL2Slot(null)}
                  onDrop={(e) => handleL2DropOnSlot(e, 'B')}
                  className={`p-1 sm:p-1.5 border rounded-lg flex flex-col items-center transition-all duration-200 relative ${
                    l2Selections.B
                      ? 'bg-[#14120e] border-[#c9a96e]/30 shadow-md'
                      : dragOverL2Slot === 'B'
                        ? 'border-[#c9a96e] bg-[#c9a96e]/15 shadow-[0_0_15px_rgba(201,169,110,0.25)]'
                        : 'bg-black/40 border-[#c9a96e]/20 border-dashed hover:border-[#c9a96e]/40'
                  }`}
                >
                  <span className="text-[8px] sm:text-[9.5px] text-[#e8d5a3]/50 uppercase tracking-widest font-mono mb-1 font-bold select-none text-center">2. 汉掖庭配享尊位 (Slot B)</span>
                  
                  {l2Selections.B ? (
                    (() => {
                      const char = L2_CHAR_DATA.find(c => c.name === l2Selections.B)!;
                      return (
                        <div 
                          draggable
                          onDragStart={(e) => handleL2DragStartFromSlot(e, 'B', char.name)}
                          className="w-full relative p-1.5 sm:p-2 border border-[#c9a96e]/30 bg-[#1e1a14]/90 flex items-center gap-1.5 sm:gap-2.5 rounded cursor-grab active:cursor-grabbing select-none"
                        >
                          <QAvatar name={char.name} className="w-7 h-7 sm:w-8 sm:h-8 flex-shrink-0" />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between">
                              <span className="text-[11px] sm:text-xs font-bold text-[#ebd7b5] font-serif truncate">{char.name}</span>
                              <span className="text-[7.5px] sm:text-[8px] text-pink-400/70 uppercase scale-90 shrink-0 font-sans">佳人</span>
                            </div>
                            <p className="text-[8.5px] sm:text-[9.5px] text-gray-500 overflow-hidden text-ellipsis whitespace-nowrap mt-0.5">{char.desc}</p>
                          </div>
                          <button
                            onClick={() => handleL2RemoveFromSlot('B')}
                            className="absolute -top-1.5 -right-1.5 w-4.5 h-4.5 sm:w-5 sm:h-5 bg-red-950/90 border border-red-500/30 hover:bg-red-800 hover:text-white rounded-full flex items-center justify-center text-[9px] sm:text-[10px] text-red-400 cursor-pointer shadow transition-all duration-150"
                            title="撤除角色"
                          >
                            ×
                          </button>
                        </div>
                      );
                    })()
                  ) : (
                    <div className="w-full h-[36px] sm:h-[42px] flex flex-col items-center justify-center border border-white/5 bg-black/25 rounded tracking-wide text-center select-none">
                      <span className="text-[#c9a96e]/30 text-[9px] sm:text-[10px] font-serif">〖 虚位以待 〗</span>
                      <span className="text-[7.5px] sm:text-[8px] text-gray-500 mt-0.5">点选或拖拽填补</span>
                    </div>
                  )}

                  <div className="text-[8.5px] sm:text-[10px] text-gray-400 mt-1 text-center leading-normal h-[16px] sm:h-[20px] flex items-center justify-center select-none overflow-hidden line-clamp-2">
                    北方佳人绝世倾国，早逝赠孝武皇后之服
                  </div>
                </div>
              </div>

              {/* Tier 2: Parents & Uncles */}
              <div className="grid grid-cols-2 gap-2.5 sm:gap-4 relative z-10">
                {/* Slot D: Uncle */}
                <div 
                  onDragOver={(e) => handleL2DragOverSlot(e, 'D')}
                  onDragLeave={() => dragOverL2Slot === 'D' && setDragOverL2Slot(null)}
                  onDrop={(e) => handleL2DropOnSlot(e, 'D')}
                  className={`p-1 sm:p-1.5 border rounded-lg flex flex-col items-center transition-all duration-200 relative ${
                    l2Selections.D
                      ? 'bg-[#14120e] border-[#c9a96e]/30 shadow-md'
                      : dragOverL2Slot === 'D'
                        ? 'border-[#c9a96e] bg-[#c9a96e]/15 shadow-[0_0_15px_rgba(201,169,110,0.25)]'
                        : 'bg-black/40 border-[#c9a96e]/20 border-dashed hover:border-[#c9a96e]/40'
                  }`}
                >
                  <span className="text-[8px] sm:text-[9.5px] text-[#e8d5a3]/50 uppercase tracking-widest font-mono mb-1 font-bold select-none text-center">3. 未央承统昭宣位 (Slot D)</span>
                  
                  {l2Selections.D ? (
                    (() => {
                      const char = L2_CHAR_DATA.find(c => c.name === l2Selections.D)!;
                      return (
                        <div 
                          draggable
                          onDragStart={(e) => handleL2DragStartFromSlot(e, 'D', char.name)}
                          className="w-full relative p-1.5 sm:p-2 border border-[#c9a96e]/30 bg-[#1e1a14]/90 flex items-center gap-1.5 sm:gap-2.5 rounded cursor-grab active:cursor-grabbing select-none"
                        >
                          <QAvatar name={char.name} className="w-7 h-7 sm:w-8 sm:h-8 flex-shrink-0" />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between">
                              <span className="text-[11px] sm:text-xs font-bold text-[#ebd7b5] font-serif truncate">{char.name}</span>
                              <span className="text-[7.5px] sm:text-[8px] text-sky-400/70 uppercase scale-90 shrink-0 font-sans">天子</span>
                            </div>
                            <p className="text-[8.5px] sm:text-[9.5px] text-gray-500 overflow-hidden text-ellipsis whitespace-nowrap mt-0.5">{char.desc}</p>
                          </div>
                          <button
                            onClick={() => handleL2RemoveFromSlot('D')}
                            className="absolute -top-1.5 -right-1.5 w-4.5 h-4.5 sm:w-5 sm:h-5 bg-red-950/90 border border-red-500/30 hover:bg-red-800 hover:text-white rounded-full flex items-center justify-center text-[9px] sm:text-[10px] text-red-400 cursor-pointer shadow transition-all duration-150"
                            title="撤除角色"
                          >
                            ×
                          </button>
                        </div>
                      );
                    })()
                  ) : (
                    <div className="w-full h-[36px] sm:h-[42px] flex flex-col items-center justify-center border border-white/5 bg-black/25 rounded tracking-wide text-center select-none">
                      <span className="text-[#c9a96e]/30 text-[9px] sm:text-[10px] font-serif">〖 虚位以待 〗</span>
                      <span className="text-[7.5px] sm:text-[8px] text-gray-500 mt-0.5">点选或拖拽填补</span>
                    </div>
                  )}

                  <div className="text-[8.5px] sm:text-[10px] text-gray-400 mt-1 text-center leading-normal h-[16px] sm:h-[20px] flex items-center justify-center select-none overflow-hidden line-clamp-2">
                    武帝幼子，继承未央大统，21岁无嗣而崩
                  </div>
                </div>

                {/* Slot C: Father */}
                <div 
                  onDragOver={(e) => handleL2DragOverSlot(e, 'C')}
                  onDragLeave={() => dragOverL2Slot === 'C' && setDragOverL2Slot(null)}
                  onDrop={(e) => handleL2DropOnSlot(e, 'C')}
                  className={`p-1 sm:p-1.5 border rounded-lg flex flex-col items-center transition-all duration-200 relative ${
                    l2Selections.C
                      ? 'bg-[#14120e] border-[#c9a96e]/30 shadow-md'
                      : dragOverL2Slot === 'C'
                        ? 'border-[#c9a96e] bg-[#c9a96e]/15 shadow-[0_0_15px_rgba(201,169,110,0.25)]'
                        : 'bg-black/40 border-[#c9a96e]/20 border-dashed hover:border-[#c9a96e]/40'
                  }`}
                >
                  <span className="text-[8px] sm:text-[9.5px] text-[#e8d5a3]/50 uppercase tracking-widest font-mono mb-1 font-bold select-none text-center font-bold">4. 昌邑开国首嗣藩位 (Slot C)</span>
                  
                  {l2Selections.C ? (
                    (() => {
                      const char = L2_CHAR_DATA.find(c => c.name === l2Selections.C)!;
                      return (
                        <div 
                          draggable
                          onDragStart={(e) => handleL2DragStartFromSlot(e, 'C', char.name)}
                          className="w-full relative p-1.5 sm:p-2 border border-[#c9a96e]/30 bg-[#1e1a14]/90 flex items-center gap-1.5 sm:gap-2.5 rounded cursor-grab active:cursor-grabbing select-none"
                        >
                          <QAvatar name={char.name} className="w-7 h-7 sm:w-8 sm:h-8 flex-shrink-0" />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between">
                              <span className="text-[11px] sm:text-xs font-bold text-[#ebd7b5] font-serif truncate">{char.name}</span>
                              <span className="text-[7.5px] sm:text-[8px] text-amber-500/70 uppercase scale-90 shrink-0 font-sans">藩王</span>
                            </div>
                            <p className="text-[8.5px] sm:text-[9.5px] text-gray-500 overflow-hidden text-ellipsis whitespace-nowrap mt-0.5">{char.desc}</p>
                          </div>
                          <button
                            onClick={() => handleL2RemoveFromSlot('C')}
                            className="absolute -top-1.5 -right-1.5 w-4.5 h-4.5 sm:w-5 sm:h-5 bg-red-950/90 border border-red-500/30 hover:bg-red-800 hover:text-white rounded-full flex items-center justify-center text-[9px] sm:text-[10px] text-red-400 cursor-pointer shadow transition-all duration-150 animate-fade-in"
                            title="撤除角色"
                          >
                            ×
                          </button>
                        </div>
                      );
                    })()
                  ) : (
                    <div className="w-full h-[36px] sm:h-[42px] flex flex-col items-center justify-center border border-white/5 bg-black/25 rounded tracking-wide text-center select-none">
                      <span className="text-[#c9a96e]/30 text-[9px] sm:text-[10px] font-serif">〖 虚位以待 〗</span>
                      <span className="text-[7.5px] sm:text-[8px] text-gray-500 mt-0.5">点选或拖拽填补</span>
                    </div>
                  )}

                  <div className="text-[8.5px] sm:text-[10px] text-gray-400 mt-1 text-center leading-normal h-[16px] sm:h-[20px] flex items-center justify-center select-none overflow-hidden line-clamp-2">
                    第一代昌邑哀王（首届昌邑王），分封山东，早逝
                  </div>
                </div>
              </div>

              {/* Tier 3: Subject & Successor */}
              <div className="grid grid-cols-2 gap-2.5 sm:gap-4 pt-1 sm:pt-2 relative z-10">
                {/* Slot E: Successor (Han Xuan Di) */}
                <div 
                  onDragOver={(e) => handleL2DragOverSlot(e, 'E')}
                  onDragLeave={() => dragOverL2Slot === 'E' && setDragOverL2Slot(null)}
                  onDrop={(e) => handleL2DropOnSlot(e, 'E')}
                  className={`p-1 sm:p-1.5 border rounded-lg flex flex-col items-center transition-all duration-200 relative ${
                    l2Selections.E
                      ? 'bg-[#14120e] border-[#c9a96e]/30 shadow-md'
                      : dragOverL2Slot === 'E'
                        ? 'border-[#c9a96e] bg-[#c9a96e]/15 shadow-[0_0_15px_rgba(201,169,110,0.25)]'
                        : 'bg-black/40 border-[#c9a96e]/20 border-dashed hover:border-[#c9a96e]/40'
                  }`}
                >
                  <span className="text-[8px] sm:text-[9.5px] text-[#e8d5a3]/50 uppercase tracking-widest font-mono mb-1.5 sm:mb-2 font-bold select-none text-center">5. 当朝中宗治世玺位 (Slot E)</span>
                  
                  {l2Selections.E ? (
                    (() => {
                      const char = L2_CHAR_DATA.find(c => c.name === l2Selections.E)!;
                      return (
                        <div 
                          draggable
                          onDragStart={(e) => handleL2DragStartFromSlot(e, 'E', char.name)}
                          className="w-full relative p-1.5 sm:p-2 border border-[#c9a96e]/30 bg-[#1e1a14]/90 flex items-center gap-1.5 sm:gap-2.5 rounded cursor-grab active:cursor-grabbing select-none"
                        >
                          <QAvatar name={char.name} className="w-7 h-7 sm:w-8 sm:h-8 flex-shrink-0" />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between">
                              <span className="text-[11px] sm:text-xs font-bold text-[#ebd7b5] font-serif truncate">{char.name}</span>
                              <span className="text-[7.5px] sm:text-[8px] text-purple-400/70 uppercase scale-90 shrink-0 font-sans">中宗</span>
                            </div>
                            <p className="text-[8.5px] sm:text-[9.5px] text-gray-500 overflow-hidden text-ellipsis whitespace-nowrap mt-0.5">{char.desc}</p>
                          </div>
                          <button
                            onClick={() => handleL2RemoveFromSlot('E')}
                            className="absolute -top-1.5 -right-1.5 w-4.5 h-4.5 sm:w-5 sm:h-5 bg-red-950/90 border border-red-500/30 hover:bg-red-800 hover:text-white rounded-full flex items-center justify-center text-[9px] sm:text-[10px] text-red-400 cursor-pointer shadow transition-all duration-150 animate-fade-in"
                            title="撤除角色"
                          >
                            ×
                          </button>
                        </div>
                      );
                    })()
                  ) : (
                    <div className="w-full h-[46px] sm:h-[52px] flex flex-col items-center justify-center border border-white/5 bg-black/25 rounded tracking-wide text-center select-none">
                      <span className="text-[#c9a96e]/30 text-[9px] sm:text-[10px] font-serif">〖 虚位以待 〗</span>
                      <span className="text-[7.5px] sm:text-[8px] text-gray-500 mt-0.5">点选或拖拽填补</span>
                    </div>
                  )}

                  <div className="text-[8.5px] sm:text-[10px] text-gray-400 mt-1 sm:mt-2 text-center leading-normal h-[24px] sm:h-[30px] flex items-center justify-center select-none overflow-hidden line-clamp-2">
                    戾太子曾孙，居民间而承大位，御令监视
                  </div>
                </div>

                {/* Main Character: Liu He (Already filled) */}
                <div className="p-1 sm:p-1.5 bg-[#c9a96e]/10 border border-[#c9a96e]/40 rounded-lg flex flex-col items-center shadow-md relative select-none">
                  <span className="absolute top-1 right-1 px-1 py-0.5 bg-[#c9a96e]/20 rounded text-[7.5px] text-[#e8d5a3] font-bold">主角</span>
                  <span className="text-[8px] sm:text-[9px] text-[#e8d5a3]/50 uppercase tracking-widest font-mono mb-1 font-bold z-10 text-center">我之本尊</span>
                  <div className="py-1 px-2 bg-gradient-to-r from-red-950/20 to-amber-950/20 text-center font-bold text-[#f0e9d8] border border-[#c9a96e]/20 text-[11px] sm:text-xs rounded w-full flex items-center gap-1.5 sm:gap-2.5 justify-center">
                    <QAvatar name="刘贺" className="w-7 h-7 sm:w-8 sm:h-8 flex-shrink-0" />
                    <div className="text-left min-w-0">
                      <div className="text-[11px] sm:text-xs font-bold font-serif text-[#c9a96e] truncate">刘贺</div>
                      <div className="text-[7.5px] sm:text-[8px] text-[#ebd7b5]/50 truncate">昌邑王 / 汉废帝</div>
                    </div>
                  </div>
                  <div className="text-[8.5px] sm:text-[10px] text-[#e8d5a3]/60 mt-1 text-center leading-normal h-[16px] sm:h-[20px] flex items-center justify-center select-none overflow-hidden line-clamp-2">
                    即位27天被废，贬豫章海昏，寻常以待
                  </div>
                </div>
              </div>

            </div>

            {/* Shelf Cupboard containing the draggable character profiles */}
            <div className="mt-1.5 pt-1.5 border-t border-[#c9a96e]/10">
              <div className="text-center mb-1.5">
                <span className="px-2.5 py-0.5 bg-amber-950/30 border border-[#c9a96e]/20 rounded-full text-[8.5px] sm:text-[9.5px] text-[#c9a96e] tracking-wider uppercase font-serif inline-block">
                  🏛️ 待归宗之大汉皇家世亲 🏛
                </span>
                <p className="text-[8.5px] sm:text-[9px] text-[#ebd7b5]/40 mt-1 select-none">
                  直接点击卡牌即可【一键自动填空】，再次点击已就位卡牌即可撤回
                </p>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
                {L2_CHAR_DATA.map((char) => {
                  let assignedSlotKey = '';
                  for (const [key, val] of Object.entries(l2Selections)) {
                    if (val === char.name) {
                      assignedSlotKey = key;
                      break;
                    }
                  }
                  
                  const isAssigned = !!assignedSlotKey;
                  
                  return (
                    <div
                      key={char.name}
                      draggable={!isAssigned}
                      onDragStart={(e) => handleL2DragStartFromShelf(e, char.name)}
                      onClick={() => {
                        if (isAssigned) {
                          handleL2RemoveFromSlot(assignedSlotKey);
                        } else {
                          // Find first empty slot among A, B, C, D, E
                          const slotsToTry = ['A', 'B', 'D', 'C', 'E'];
                          const firstEmpty = slotsToTry.find(k => !l2Selections[k]);
                          if (firstEmpty) {
                            const updated = { ...l2Selections, [firstEmpty]: char.name };
                            setL2Selections(updated);
                            playBellTone(450);
                          }
                        }
                      }}
                      className={`p-1 sm:p-1.5 border rounded-lg flex flex-col items-center text-center transition-all duration-300 relative select-none cursor-pointer ${
                        isAssigned
                          ? 'border-dashed border-white/5 bg-black/10 opacity-30'
                          : 'border-[#c9a96e]/20 bg-[#16130f] hover:border-[#c9a96e]/60 hover:bg-[#201c15] hover:shadow-md cursor-grab active:cursor-grabbing'
                      }`}
                    >
                      <QAvatar name={char.name} className="w-6 h-6 sm:w-8 sm:h-8 mb-1 flex-shrink-0" />
                      
                      <div className="text-[11px] sm:text-xs font-bold text-[#ebd7b5] font-serif truncate max-w-full">{char.name}</div>
                      <div className="text-[7.5px] sm:text-[8px] text-[#e8d5a3]/50 scale-90">{char.role}</div>
                      
                      <p className="text-[8.5px] text-gray-500 mt-1 lines-clamp-2 leading-tight hidden text-center md:block">
                        {char.details}
                      </p>

                      {isAssigned && (
                        <div className="absolute inset-0 bg-black/40 rounded-lg flex items-center justify-center">
                          <span className="px-1 py-0.5 bg-[#c9a96e] text-black text-[7.5px] sm:text-[8px] font-bold rounded shadow select-none uppercase">
                            已就位
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

          </div>

          <button
            onClick={verifyL2Genealogy}
            className="w-full py-2.5 sm:py-3.5 bg-[#c9a96e] text-black hover:bg-[#e8d5a3] font-bold text-center text-xs tracking-widest rounded-lg transition-all shadow-md active:scale-[0.98] cursor-pointer font-serif"
          >
            递交大汉宗谱世系印契
          </button>
        </div>
      )}

      {/* LEVEL 3: GOOSE_LAMP_SIMULATION */}
      {level.num === 3 && (
        <div className="space-y-4">
          <div className="bg-[#14120e] p-5 border border-[#c9a96e]/15 rounded-lg relative overflow-hidden">
            
            {/* Simulation dials */}
            <div className="grid grid-cols-3 gap-3 mb-5 text-center">
              <div className="p-2 border border-white/5 bg-black/40 rounded">
                <div className="text-[9px] text-[#e8d5a3]/40 uppercase tracking-widest">二氧化碳净化率</div>
                <div className="text-base font-bold text-emerald-400 font-mono mt-1">{l3C02Ratio}%</div>
              </div>
              <div className="p-2 border border-white/5 bg-black/40 rounded">
                <div className="text-[9px] text-[#e8d5a3]/40 uppercase tracking-widest">剩余焦油 PM2.5</div>
                <div className={`text-base font-bold font-mono mt-1 ${l3Aqi < 100 ? 'text-emerald-400' : l3Aqi < 250 ? 'text-amber-400' : 'text-red-400'}`}>
                  {l3Aqi} <span className="text-[9px] font-sans">mcg</span>
                </div>
              </div>
              <div className="p-2 border border-white/5 bg-black/40 rounded">
                <div className="text-[9px] text-[#e8d5a3]/40 uppercase tracking-widest">照度光通量</div>
                <div className="text-base font-bold text-amber-300 font-mono mt-1">{l3Lumen} LM</div>
              </div>
            </div>

            {/* Simulated Goose vector canvas box with Interactive Spotlight */}
            <div 
              onMouseMove={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const x = ((e.clientX - rect.left) / rect.width) * 200;
                const y = ((e.clientY - rect.top) / rect.height) * 120;
                setSpotlightPos({ x: Math.max(5, Math.min(195, x)), y: Math.max(5, Math.min(115, y)) });
              }}
              onTouchMove={(e) => {
                if (e.touches.length === 0) return;
                const rect = e.currentTarget.getBoundingClientRect();
                const touch = e.touches[0];
                const x = ((touch.clientX - rect.left) / rect.width) * 200;
                const y = ((touch.clientY - rect.top) / rect.height) * 120;
                setSpotlightPos({ x: Math.max(5, Math.min(195, x)), y: Math.max(5, Math.min(115, y)) });
              }}
              onMouseEnter={() => setIsL3Hovered(true)}
              onMouseLeave={() => setIsL3Hovered(false)}
              onTouchStart={() => setIsL3Hovered(true)}
              onTouchEnd={() => setIsL3Hovered(false)}
              className="w-full h-52 bg-[#050403] rounded-lg border-2 border-[#c9a96e]/20 relative overflow-hidden flex items-center justify-center cursor-crosshair select-none group"
            >
              
              {/* Core Siphoning Goose Lamp Cross-Section SVG */}
              <svg className="w-full h-full absolute inset-0 pointer-events-none" viewBox="0 0 200 120">
                <defs>
                  {/* Candle Fire Radial Gradient */}
                  <radialGradient id="l3-fire-grad" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#fffbeb" />
                    <stop offset="30%" stopColor="#f59e0b" />
                    <stop offset="70%" stopColor="#ef4444" stopOpacity="0.8" />
                    <stop offset="100%" stopColor="#7f1d1d" stopOpacity="0" />
                  </radialGradient>

                  {/* Spotlight Soft Beam mask gradient */}
                  <radialGradient id="l3-spotlight-grad" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#000000" stopOpacity="1" />
                    <stop offset="75%" stopColor="#000000" stopOpacity="0.8" />
                    <stop offset="100%" stopColor="#000000" stopOpacity="0" />
                  </radialGradient>

                  {/* Mask definition - Black cuts holes, White obscures */}
                  <mask id="l3-spotlight-mask">
                    <rect x="0" y="0" width="200" height="120" fill="#ffffff" />
                    <circle cx={spotlightPos.x} cy={spotlightPos.y} r="32" fill="url(#l3-spotlight-grad)" />
                  </mask>
                </defs>

                {/* ========================================================
                    BRIGHT DETAILED CANVAS: Drawn elements visible under spotlight
                    ======================================================== */}
                
                {/* 1. Goose Lamp Body Profile (雁颈与雁腹剖面) */}
                <path d="M 120 70 Q 150 50 175 75 Q 190 115 150 115 Q 110 115 115 80 C 110 50 90 20 65 30 Q 50 40 40 50 L 50 60 C 70 45 90 60 95 80 Z" fill="#241a12" stroke="#8c6c4c" strokeWidth="1" />

                {/* 2. Inner cavity (中空导烟管) */}
                <path d="M 45 55 Q 65 40 85 60 C 95 80 110 100 135 100 Q 165 100 165 80 Q 145 65 125 75 C 115 50 90 30 65 40 Z" fill="#140f0a" />

                {/* 3. Water Chamber (盛水腔) inside the belly */}
                <path d="M 115 95 Q 145 90 172 95 C 170 110 155 112 145 112 C 125 112 118 105 115 95 Z" fill="#0c4a6e" fillOpacity="0.7" stroke="#38bdf8" strokeWidth="1" strokeDasharray="3 2" />
                <text x="145" y="106" fill="#38bdf8" fontSize="6" textAnchor="middle" letterSpacing="2">盛水腔</text>

                {/* 4. Fish Head / Mouth Cover (鱼头吸烟罩) */}
                <path d="M 30 60 Q 40 45 55 50 L 45 65 Z" fill="#2d1a0c" stroke="#8c6c4c" strokeWidth="0.75" />
                <circle cx="45" cy="53" r="1.5" fill="#f59e0b" /> {/* Fish Eye */}

                {/* 5. Oil Lamp Plate & Flame (灯盘与火焰) */}
                <rect x="25" y="75" width="25" height="5" rx="2" fill="#1b110a" stroke="#8c6c4c" strokeWidth="1" />
                <line x1="37.5" y1="75" x2="37.5" y2="68" stroke="#fdba74" strokeWidth="1.5" />
                <circle cx="37.5" cy="65" r="4" fill="url(#l3-fire-grad)" className="animate-pulse" />

                {/* ========================================================
                    FLUID FLOW LAYER: Interactive hot smoke particles
                    ======================================================== */}
                {/* Ping warning wave around fire */}
                <circle cx="37.5" cy="65" r="3" className="fill-amber-500/40 animate-ping" />
                <ellipse cx="37.5" cy="65" rx="9" ry="5" className="fill-red-800/10 stroke-red-500/30 stroke-[0.5]" />
                
                {/* Heated rising smoke flowing through curved neck */}
                <path 
                  d="M 37.5 60 C 37.5 50 60 40 80 60 C 95 75 110 95 130 95" 
                  fill="none" 
                  className="stroke-[#ebd7b5] stroke-2 stroke-dasharray-[5,5]" 
                  style={{
                    strokeDashoffset: -l3WaxSlider * 2,
                    opacity: l3WaxSlider / 100,
                    strokeWidth: Math.max(1, l3WaxSlider / 25)
                  }}
                />

                {/* Water siphoning bubble streams (dissolving carbon) */}
                <circle cx="130" cy="100" r={Math.max(1, l3WaxSlider / 15)} className="fill-cyan-400/50 stroke-cyan-300/40 stroke-[0.5]" />
                <circle cx="140" cy="95" r={Math.min(2.5, l3WaxSlider / 20)} className="fill-cyan-400/40" />
                <circle cx="150" cy="102" r={Math.max(1, l3WaxSlider / 25)} className="fill-cyan-400/60" />

                {/* Clean cool air emission outlet */}
                <path 
                  d="M 160 85 C 165 70 175 60 180 40" 
                  fill="none" 
                  className="stroke-emerald-400/40 stroke-1 stroke-dasharray-[4,4]"
                  style={{
                    strokeDashoffset: l3WaxSlider,
                    opacity: (l3WaxSlider > 70 && l3WaxSlider < 90) ? 0.9 : 0.1
                  }}
                />

                {/* ========================================================
                    UPPER MASK LAYER: Dark shadow sheet covering everything except spotlight
                    ======================================================== */}
                <rect x="0" y="0" width="200" height="120" fill="#070605" fillOpacity="0.94" mask="url(#l3-spotlight-mask)" />

                {/* ========================================================
                    SPOTLIGHT TARGET OVERLAY
                    ======================================================== */}
                <circle cx={spotlightPos.x} cy={spotlightPos.y} r="32" fill="none" stroke="#c9a96e" strokeWidth="0.75" strokeOpacity="0.3" strokeDasharray="3 4" />
                <circle cx={spotlightPos.x} cy={spotlightPos.y} r="25" fill="none" stroke="#f59e0b" strokeWidth="0.5" strokeOpacity="0.15" />
                <circle cx={spotlightPos.x} cy={spotlightPos.y} r="1" fill="#f59e0b" fillOpacity="0.8" />
              </svg>

              {/* Dynamic proximity-sensing captions */}
              {(() => {
                const distA = Math.hypot(spotlightPos.x - 37.5, spotlightPos.y - 65);
                const distB = Math.hypot(spotlightPos.x - 80, spotlightPos.y - 50);
                const distC = Math.hypot(spotlightPos.x - 145, spotlightPos.y - 100);

                const opacityA = Math.max(0.1, Math.min(1, (40 - distA) / 30));
                const opacityB = Math.max(0.1, Math.min(1, (40 - distB) / 30));
                const opacityC = Math.max(0.1, Math.min(1, (40 - distC) / 30));

                return (
                  <div className="absolute inset-0 w-full h-full pointer-events-none z-20 select-none">
                    {/* Caption A (Lamp Plate) */}
                    <div 
                      className="absolute p-1.5 px-2 rounded bg-black/80 border border-amber-500/30 backdrop-blur-sm transition-all duration-200 flex flex-col items-center"
                      style={{ 
                        left: '18%', top: '30%', 
                        opacity: opacityA, transform: `translate(-50%, -50%) scale(${0.8 + opacityA * 0.2})` 
                      }}
                    >
                      <span className="text-amber-400 font-bold text-[9px]">● 灯盘与鱼嘴罩</span>
                      <span className="text-gray-400 text-[8px]">产烟区与吸烟罩</span>
                      <div className="w-px h-8 bg-amber-500/50 absolute -bottom-8"></div>
                    </div>

                    {/* Caption B (Neck) */}
                    <div 
                      className="absolute p-1.5 px-2 rounded bg-black/80 border border-[#c9a96e]/30 backdrop-blur-sm transition-all duration-150 flex flex-col items-center"
                      style={{ 
                        left: '40%', top: '20%', 
                        opacity: opacityB, transform: `translate(-50%, -50%) scale(${0.8 + opacityB * 0.2})` 
                      }}
                    >
                      <span className="text-[#ebd7b5] font-bold text-[9px]">● 中空雁颈</span>
                      <span className="text-gray-400 text-[8px]">热虹吸导烟管体</span>
                      <div className="w-px h-6 bg-[#c9a96e]/50 absolute -bottom-6"></div>
                    </div>

                    {/* Caption C (Water Belly) */}
                    <div 
                      className="absolute p-1.5 px-2 rounded bg-black/80 border border-cyan-400/30 backdrop-blur-sm transition-all duration-200 flex flex-col items-center"
                      style={{ 
                        left: '72.5%', top: '55%', 
                        opacity: opacityC, transform: `translate(-50%, -50%) scale(${0.8 + opacityC * 0.2})` 
                      }}
                    >
                      <span className="text-cyan-400 font-bold text-[9px]">● 雁腹盛水腔</span>
                      <span className="text-gray-400 text-[8px]">清水过滤溶解焦尘</span>
                      <div className="w-px h-6 bg-cyan-400/50 absolute -bottom-6"></div>
                    </div>

                    {/* Flashlight tutorial helper */}
                    <div className="absolute bottom-2 right-2 flex items-center gap-1.5 px-2 py-1 rounded bg-amber-950/20 border border-amber-500/10 text-[8px] text-[#ebd7b5]/50 font-serif">
                      <Sparkles className="w-2.5 h-2.5 text-amber-500 animate-pulse" />
                      移动鼠标体验聚光灯探秘结构
                    </div>
                  </div>
                );
              })()}

              {/* Status report badges */}
              <div className="absolute top-2 left-1/2 translate-x-[-50%] text-[8px] sm:text-[9px] uppercase font-bold tracking-wider rounded-md px-3 py-1 bg-black/90 border border-[#c9a96e]/20 shadow-md backdrop-blur pointer-events-none z-30 select-none">
                精密虹吸热仿真: {
                  l3WaxSlider < 40 ? '🔴 极微烟雾 - 虹吸对流停滞' :
                  l3WaxSlider < 72 ? '🟡 虹吸阻滞 - 烟灰少量逸散' :
                  l3WaxSlider <= 88 ? '🟢 热动平衡 - 高效水浴吸聚中' : '🔴 爆沸溢汽 - 清水受沸挥损'
                }
              </div>
            </div>

            {/* Slider */}
            <div className="mt-5 space-y-2">
              <div className="flex items-center justify-between text-xs text-[#ebd7b5]">
                <span>调整灯碗内油脂用量 / 维持引流热虹吸：</span>
                <span className="font-bold text-amber-400 font-mono">{l3WaxSlider}%</span>
              </div>
              <input 
                type="range" 
                min="10" 
                max="100" 
                value={l3WaxSlider}
                onChange={(e) => {
                  setL3WaxSlider(parseInt(e.target.value));
                  playBellTone(200 + parseInt(e.target.value) * 6);
                }}
                className="w-full accent-[#c9a96e] bg-[#221c15] h-1.5 rounded-lg cursor-pointer" 
              />
              <div className="flex justify-between text-[9px] text-white/30 font-sans">
                <span>微弱烛芯 (10%)</span>
                <span className="text-emerald-400 font-bold">中正平衡 (72% - 88%)</span>
                <span>猛油烈焰 (100%)</span>
              </div>
            </div>

            {/* 新增：策划案环保原理解密问答 */}
            <div className="mt-6 border-t border-[#c9a96e]/15 pt-5 space-y-4">
              <div className="flex items-center gap-2 mb-1">
                <span className="w-1.5 h-3 bg-[#c9a96e] rounded-sm" />
                <span className="text-xs font-bold text-[#e8d5a3] tracking-wider font-serif">
                  《青铜雁鱼灯》环保设计常识考核
                </span>
              </div>
              <p className="text-[10px] text-[#ebd7b5]/50 leading-relaxed">
                请在解答大灯过滤及力学原理的同时，调节上方油脂用量至中温虹吸平衡段。
              </p>
              
              <div className="space-y-3.5">
                {level.quizQuestions?.map((qq, qIdx) => {
                  const selectedOpt = l3SelectedAnswer[qIdx];
                  return (
                    <div key={qIdx} className="p-3 bg-black/45 rounded-lg border border-[#c9a96e]/10 space-y-2">
                      <div className="text-[11px] font-bold text-[#ebd7b5] font-serif flex items-start gap-1.5 leading-snug">
                        <span className="text-amber-400 font-mono">Q{qIdx + 1}.</span> 
                        <span>{qq.q}</span>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                        {qq.options.map((opt, optIdx) => {
                          const isActive = selectedOpt === optIdx;
                          return (
                            <button
                              key={optIdx}
                              onClick={() => {
                                setL3SelectedAnswer(prev => ({ ...prev, [qIdx]: optIdx }));
                                playBellTone(180 + optIdx * 30);
                              }}
                              className={`text-left p-2 rounded text-[10px] leading-relaxed font-sans border transition-all cursor-pointer ${
                                isActive
                                  ? 'bg-[#c9a96e]/15 border-[#c9a96e] text-[#f0e9d8] shadow-[inset_0_0_8px_rgba(201,169,110,0.1)]'
                                  : 'bg-[#12100d] border-white/5 text-[#ebd7b5]/50 hover:bg-[#1b1814] hover:border-[#c9a96e]/20'
                              }`}
                            >
                              <span className="font-bold mr-1 font-mono text-[#c9a96e]">{String.fromCharCode(65 + optIdx)}.</span> {opt}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <button
              onClick={verifyL3Purifier}
              className="w-full mt-5 py-2.5 bg-[#c9a96e] hover:bg-[#e8d5a3] text-black font-extrabold text-xs uppercase tracking-widest rounded transition-all flex items-center justify-center gap-1.5 cursor-pointer"
            >
              🔒 锁定流体孔位并校验净化
            </button>
          </div>
        </div>
      )}

      {/* LEVEL 4: BRONZE_COOKER_RECIPE */}
      {level.num === 4 && (
        <div className="space-y-4">
          {l4AssemblyStep === 'stack' ? (
            <div className="space-y-3">
              <div className="flex justify-between items-center mb-1">
                <span className="text-[10px] text-[#e8d5a3]/40 tracking-widest uppercase block">
                  第一阶段：自上而下游冷上冷咬合青铜蒸馏器：
                </span>
                <span className="text-[10px] text-[#c9a96e]/60 font-serif italic">
                  提示：可直接拖动卡牌，或使用右侧 ↑↓ 按钮排序
                </span>
              </div>
              {l4Order.map((pieceId, idx) => {
                const item = level.sortItems?.find(p => p.id === pieceId);
                const isDragged = draggedL4Index === idx;
                const isOver = dragOverL4Index === idx;
                return (
                  <div 
                    key={pieceId} 
                    draggable
                    onDragStart={(e) => handleL4DragStart(e, idx)}
                    onDragOver={(e) => handleL4DragOver(e, idx)}
                    onDrop={(e) => handleL4Drop(e, idx)}
                    onDragEnd={handleL4DragEnd}
                    className={`flex items-center justify-between p-3.5 border rounded-lg shadow-md transition-all duration-200 cursor-grab active:cursor-grabbing select-none ${
                      isDragged
                        ? 'border-dashed border-[#c9a96e]/50 opacity-40 bg-black/60 scale-[0.98]'
                        : isOver && draggedL4Index !== idx
                          ? 'border-[#c9a96e] bg-[#c9a96e]/10 shadow-[0_0_15px_rgba(201,169,110,0.25)] scale-[1.01]'
                          : 'border-[#c9a96e]/20 bg-[#14120e] hover:border-[#c9a96e]/40'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      {/* Grip Handle Indicator */}
                      <div className="text-[#c9a96e]/50 hover:text-[#c9a96e] transition-colors">
                        <GripVertical className="w-4 h-4 cursor-grab" />
                      </div>

                      <span className="w-5 h-5 bg-[#631d1d]/40 border border-[#631d1d] text-[#c9a96e] rounded-full flex items-center justify-center text-xs font-bold font-serif">
                        {idx + 1}
                      </span>
                      <div>
                        <span className="text-xs font-bold text-[#f0e9d8] block">{item?.name}</span>
                      </div>
                    </div>

                    <div className="flex gap-1">
                      <button
                        disabled={idx === 0}
                        onClick={() => handleL1MoveOfL4(idx, 'up')}
                        className="p-1 border border-white/5 hover:border-[#c9a96e] rounded bg-[#1c1813] text-[#c9a96e] disabled:opacity-25"
                      >
                        <ArrowUp className="w-4 h-4" />
                      </button>
                      <button
                        disabled={idx === 2}
                        onClick={() => handleL1MoveOfL4(idx, 'down')}
                        className="p-1 border border-white/5 hover:border-[#c9a96e] rounded bg-[#1c1813] text-[#c9a96e] disabled:opacity-25"
                      >
                        <ArrowDown className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
              <button
                onClick={verifyL4Order}
                className="w-full mt-4 py-3 bg-[#c9a96e] hover:bg-[#e8d5a3] text-black font-extrabold text-xs tracking-wider rounded transition-all"
              >
                点火装配咬合
              </button>
            </div>
          ) : (
            <div className="space-y-4 bg-black/45 p-4 md:p-6 border border-[#c9a96e]/15 rounded-xl">
              <span className="text-[10px] text-[#ebd7b5]/60 tracking-widest block uppercase mb-1 font-serif text-center">
                —— 第二阶段 · 分体鼎器投料秘炼 ——
              </span>

              {/* Master layout for Level 4 focused around the steam cooker with flanking interactive circular ingredients */}
              <div className="space-y-4">
                
                {/* 2. CHASSIS CENTER: THE BRONZE COOKER SCHEMATIC */}
                <div className="w-full space-y-4">
                  
                  {/* Visual Steamer Diagram representation */}
                  <div className="bg-[#12100d] p-3 sm:p-5 border border-[#c9a96e]/15 rounded-lg flex flex-col items-center relative overflow-hidden">
                    <div className="text-xs font-serif font-bold text-[#e8d5a3] mb-1 text-center tracking-widest uppercase flex items-center justify-center gap-1.5 min-h-[1.5rem]">
                      <span className="text-amber-500">⚜</span> 汉代分体甑釜温炉蒸煮与炼丹器 <span>⚜</span>
                    </div>

                    <p className="text-[9px] text-[#ebd7b5]/50 text-center max-w-sm mb-3">
                      直接将两侧原料<span className="text-[#c9a96e] font-semibold">拖动</span>到对应蒸煮部位，或直接<span className="text-[#c9a96e] font-semibold">轻触点击</span>两侧原料圆盘进行一键装/卸。
                    </p>

                    {/* Responsive Ingredient Bar for Mobile/Tablet Screen (Hidden on md/desktop) */}
                    <div className="flex md:hidden flex-wrap justify-center gap-1.5 sm:gap-2.5 max-w-md mx-auto mb-2 p-2 bg-[#120f0c]/60 border border-[#c9a96e]/10 rounded-lg">
                      {[
                        { id: '粘熟芋', label: '🌾 熟芋', emoji: '🌾', desc: '粘熟芋', target: 'zeng' },
                        { id: '黄麦香醅', label: '🍺 麦醅', emoji: '🍺', desc: '黄麦香醅', target: 'zeng' },
                        { id: '山泉清泉', label: '💧 山泉', emoji: '💧', desc: '山泉清泉', target: 'fu' },
                        { id: '大红朱砂', label: '🔴 丹砂', emoji: '🔴', desc: '大红朱砂', target: 'zeng' },
                        { id: '生石硫磺', label: '🧪 硫磺', emoji: '🧪', desc: '生石硫磺', target: 'zeng' },
                        { id: '烧炽木炭', label: '🔥 木炭', emoji: '🔥', desc: '烧炽木炭', target: 'fu' }
                      ].map(ing => {
                        const isPlaced = l4Placement.lid.includes(ing.id) || l4Placement.zeng.includes(ing.id) || l4Placement.fu.includes(ing.id);
                        let slotBadge = '';
                        if (l4Placement.lid.includes(ing.id)) slotBadge = '顶盖';
                        if (l4Placement.zeng.includes(ing.id)) slotBadge = '中甑';
                        if (l4Placement.fu.includes(ing.id)) slotBadge = '釜底';
                        
                        return (
                          <div
                            key={ing.id}
                            draggable
                            onDragStart={(e) => {
                              e.dataTransfer.setData('text/plain', ing.id);
                            }}
                            onClick={() => {
                              if (isPlaced) {
                                handleL4RemoveIngredient(ing.id);
                              } else {
                                handleL4PlaceIngredient(ing.id, ing.target as 'zeng' | 'fu');
                              }
                            }}
                            className={`group w-[46px] h-[46px] sm:w-[52px] sm:h-[52px] rounded-full flex flex-col items-center justify-center border bg-[#120f0c]/95 cursor-grab active:scale-95 transition-all text-center relative ${
                              isPlaced
                                ? 'border-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.45)] bg-[#2e1d0f]'
                                : 'border-[#c9a96e]/20 hover:border-amber-400/50'
                            }`}
                            title={`点击放入/移除 ${ing.desc}`}
                          >
                            <span className="text-sm filter drop-shadow select-none leading-none">{ing.emoji}</span>
                            <span className="text-[7.5px] sm:text-[8px] font-bold text-[#e8d5a3] font-serif leading-none mt-0.5">{ing.label.substring(2)}</span>
                            {slotBadge && (
                              <span className="absolute -top-1 -right-1 px-1 py-0.5 bg-amber-500 text-black text-[6px] font-extrabold rounded-full font-serif scale-90 whitespace-nowrap leading-none">
                                {slotBadge}
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {/* Master Container mapping positions exactly with surrounding ingredients */}
                    <div className="relative w-full max-w-[480px] h-[450px] mx-auto select-none mt-1">
                      
                      {/* Left and Right side hanging lists of ingredients (Flanking column arrangement - Hidden on mobile, only desktop) */}
                      {/* Left Column: 🌾 粘熟芋, 🍺 黄麦香醅, 💧 山泉清泉 */}
                      <div className="hidden md:flex absolute left-[2px] sm:left-[8px] top-[10px] bottom-[10px] w-[66px] flex-col justify-around z-30">
                        {[
                          { id: '粘熟芋', label: '🌾 熟芋', emoji: '🌾', desc: '粘熟芋', target: 'zeng', bgColor: 'border-amber-600/30' },
                          { id: '黄麦香醅', label: '🍺 麦醅', emoji: '🍺', desc: '黄麦香醅', target: 'zeng', bgColor: 'border-yellow-600/30' },
                          { id: '山泉清泉', label: '💧 山泉', emoji: '💧', desc: '山泉清泉', target: 'fu', bgColor: 'border-cyan-600/30' }
                        ].map(ing => {
                          const isPlaced = l4Placement.lid.includes(ing.id) || l4Placement.zeng.includes(ing.id) || l4Placement.fu.includes(ing.id);
                          // Determine actual slot for display name info
                          let slotBadge = '';
                          if (l4Placement.lid.includes(ing.id)) slotBadge = '顶盖';
                          if (l4Placement.zeng.includes(ing.id)) slotBadge = '中甑';
                          if (l4Placement.fu.includes(ing.id)) slotBadge = '釜底';

                          return (
                            <div
                              key={ing.id}
                              draggable
                              onDragStart={(e) => {
                                e.dataTransfer.setData('text/plain', ing.id);
                              }}
                              onClick={() => {
                                if (isPlaced) {
                                  handleL4RemoveIngredient(ing.id);
                                } else {
                                  handleL4PlaceIngredient(ing.id, ing.target as 'zeng' | 'fu');
                                }
                              }}
                              className={`group w-[62px] h-[62px] sm:w-[68px] sm:h-[68px] rounded-full flex flex-col items-center justify-center border-2 bg-[#120f0c]/90 cursor-grab hover:scale-105 active:scale-95 transition-all text-center relative ${
                                isPlaced
                                  ? 'border-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.45)] bg-[#2e1d0f]'
                                  : 'border-[#c9a96e]/30 hover:border-amber-400/60'
                              }`}
                              title={`轻触：放入/取出${slotBadge ? slotBadge : ing.desc}`}
                            >
                              <span className="text-xl sm:text-2xl filter drop-shadow select-none">{ing.emoji}</span>
                              <span className="text-[8.5px] sm:text-[9.5px] font-bold text-[#e8d5a3] font-serif leading-none mt-1">{ing.label}</span>
                              
                              {/* Small status tag overlays */}
                              {isPlaced ? (
                                <span className="absolute -top-1.5 -right-1 px-1 py-0.5 bg-amber-500 text-black text-[7.5px] font-extrabold rounded-full font-serif scale-90 leading-tight">
                                  {slotBadge}
                                </span>
                              ) : (
                                <span className="absolute -bottom-1 text-[7px] text-[#ebd7b5]/30 scale-75 whitespace-nowrap bg-black/40 px-1 rounded">
                                  {ing.target === 'zeng' ? '入中甑' : '入釜底'}
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      {/* Right Column: 🔴 大红朱砂, 🧪 生石硫磺, 🔥 烧炽木炭 (Hidden on mobile) */}
                      <div className="hidden md:flex absolute right-[2px] sm:right-[8px] top-[10px] bottom-[10px] w-[66px] flex-col justify-around z-30">
                        {[
                          { id: '大红朱砂', label: '🔴 丹砂', emoji: '🔴', desc: '大红朱砂', target: 'zeng', bgColor: 'border-red-600/30' },
                          { id: '生石硫磺', label: '🧪 硫磺', emoji: '🧪', desc: '生石硫磺', target: 'zeng', bgColor: 'border-yellow-500/30' },
                          { id: '烧炽木炭', label: '🔥 木炭', emoji: '🔥', desc: '烧炽木炭', target: 'fu', bgColor: 'border-orange-600/30' }
                        ].map(ing => {
                          const isPlaced = l4Placement.lid.includes(ing.id) || l4Placement.zeng.includes(ing.id) || l4Placement.fu.includes(ing.id);
                          let slotBadge = '';
                          if (l4Placement.lid.includes(ing.id)) slotBadge = '顶盖';
                          if (l4Placement.zeng.includes(ing.id)) slotBadge = '中甑';
                          if (l4Placement.fu.includes(ing.id)) slotBadge = '釜底';

                          return (
                            <div
                              key={ing.id}
                              draggable
                              onDragStart={(e) => {
                                e.dataTransfer.setData('text/plain', ing.id);
                              }}
                              onClick={() => {
                                if (isPlaced) {
                                  handleL4RemoveIngredient(ing.id);
                                } else {
                                  handleL4PlaceIngredient(ing.id, ing.target as 'zeng' | 'fu');
                                }
                              }}
                              className={`group w-[62px] h-[62px] sm:w-[68px] sm:h-[68px] rounded-full flex flex-col items-center justify-center border-2 bg-[#120f0c]/90 cursor-grab hover:scale-105 active:scale-95 transition-all text-center relative ${
                                isPlaced
                                  ? 'border-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.45)] bg-[#2e1d0f]'
                                  : 'border-[#c9a96e]/30 hover:border-amber-400/60'
                              }`}
                              title={`轻触：放入/取出${slotBadge ? slotBadge : ing.desc}`}
                            >
                              <span className="text-xl sm:text-2xl filter drop-shadow select-none">{ing.emoji}</span>
                              <span className="text-[8.5px] sm:text-[9.5px] font-bold text-[#e8d5a3] font-serif leading-none mt-1">{ing.label}</span>
                              
                              {/* Small status tag overlays */}
                              {isPlaced ? (
                                <span className="absolute -top-1.5 -right-1 px-1 py-0.5 bg-amber-500 text-black text-[7.5px] font-extrabold rounded-full font-serif scale-90 leading-tight">
                                  {slotBadge}
                                </span>
                              ) : (
                                <span className="absolute -bottom-1 text-[7px] text-[#ebd7b5]/30 scale-75 whitespace-nowrap bg-black/40 px-1 rounded">
                                  {ing.target === 'zeng' ? '入中甑' : '入釜底'}
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>


                      {/* Interactive cooker centering section */}

                      {/* Right Column: 🔴 大红朱砂, 🧪 生石硫磺, 🔥 烧炽木炭 */}
                      <div className="absolute right-[2px] sm:right-[8px] top-[10px] bottom-[10px] w-[66px] flex flex-col justify-around z-30">
                        {[
                          { id: '大红朱砂', label: '🔴 丹砂', emoji: '🔴', desc: '大红朱砂', target: 'zeng', bgColor: 'border-red-600/30' },
                          { id: '生石硫磺', label: '🧪 硫磺', emoji: '🧪', desc: '生石硫磺', target: 'zeng', bgColor: 'border-yellow-500/30' },
                          { id: '烧炽木炭', label: '🔥 木炭', emoji: '🔥', desc: '烧炽木炭', target: 'fu', bgColor: 'border-orange-600/30' }
                        ].map(ing => {
                          const isPlaced = l4Placement.lid.includes(ing.id) || l4Placement.zeng.includes(ing.id) || l4Placement.fu.includes(ing.id);
                          let slotBadge = '';
                          if (l4Placement.lid.includes(ing.id)) slotBadge = '顶盖';
                          if (l4Placement.zeng.includes(ing.id)) slotBadge = '中甑';
                          if (l4Placement.fu.includes(ing.id)) slotBadge = '釜底';

                          return (
                            <div
                              key={ing.id}
                              draggable
                              onDragStart={(e) => {
                                e.dataTransfer.setData('text/plain', ing.id);
                              }}
                              onClick={() => {
                                if (isPlaced) {
                                  handleL4RemoveIngredient(ing.id);
                                } else {
                                  handleL4PlaceIngredient(ing.id, ing.target as 'zeng' | 'fu');
                                }
                              }}
                              className={`group w-[62px] h-[62px] sm:w-[68px] sm:h-[68px] rounded-full flex flex-col items-center justify-center border-2 bg-[#120f0c]/90 cursor-grab hover:scale-105 active:scale-95 transition-all text-center relative ${
                                isPlaced
                                  ? 'border-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.45)] bg-[#2e1d0f]'
                                  : 'border-[#c9a96e]/30 hover:border-amber-400/60'
                              }`}
                              title={`轻触：放入/取出${slotBadge ? slotBadge : ing.desc}`}
                            >
                              <span className="text-xl sm:text-2xl filter drop-shadow select-none">{ing.emoji}</span>
                              <span className="text-[8.5px] sm:text-[9.5px] font-bold text-[#e8d5a3] font-serif leading-none mt-1">{ing.label}</span>
                              
                              {/* Small status tag overlays */}
                              {isPlaced ? (
                                <span className="absolute -top-1.5 -left-1 px-1 py-0.5 bg-amber-500 text-black text-[7.5px] font-extrabold rounded-full font-serif scale-90 leading-tight">
                                  {slotBadge}
                                </span>
                              ) : (
                                <span className="absolute -bottom-1 text-[7px] text-[#ebd7b5]/30 scale-75 whitespace-nowrap bg-black/40 px-1 rounded">
                                  {ing.target === 'zeng' ? '入中甑' : '入釜底'}
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      {/* Cooker centering absolute wrapper (responsive centering layout) */}
                      <div className="absolute left-1/2 -translate-x-1/2 md:left-[70px] md:translate-x-0 top-0 w-[300px] sm:w-[340px] h-full z-10">

                        {/* The gorgeous Vector-3D SVG background */}
                        <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 320 440" fill="none">
                          <defs>
                            <linearGradient id="bronzeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                              <stop offset="0%" stopColor="#302418" />
                              <stop offset="25%" stopColor="#7c6444" />
                              <stop offset="50%" stopColor="#bfa165" />
                              <stop offset="75%" stopColor="#7c6444" />
                              <stop offset="100%" stopColor="#251c12" />
                            </linearGradient>

                            <linearGradient id="bronzeEdge" x1="0%" y1="0%" x2="100%" y2="0%">
                              <stop offset="0%" stopColor="#2c2114" />
                              <stop offset="50%" stopColor="#ffd993" />
                              <stop offset="100%" stopColor="#2c2114" />
                            </linearGradient>

                            <radialGradient id="fireGlow" cx="50%" cy="50%" r="50%">
                              <stop offset="0%" stopColor="#f97316" stopOpacity="0.4" />
                              <stop offset="100%" stopColor="#ea580c" stopOpacity="0" />
                            </radialGradient>
                          </defs>

                          {/* Tripod Stand Shadow */}
                          <ellipse cx="160" cy="385" rx="70" ry="10" fill="rgba(0,0,0,0.6)" />

                          {/* CONDENSATION COLD LEVEL (Background layer of Lid) */}
                          <ellipse cx="160" cy="110" rx="90" ry="12" fill={l4Placement.lid.length > 0 ? "#132c3f" : "#12100d"} stroke="#ebd7b5" strokeWidth="0.5" />

                          {/* TOP LID: 双耳冷凝盖 */}
                          <g 
                            opacity={dragOverSec === 'lid' ? 0.85 : 1} 
                            stroke={dragOverSec === 'lid' ? "#38bdf8" : "#c9a96e"} 
                            strokeWidth={dragOverSec === 'lid' ? 3 : 1.5}
                            style={{ transition: 'all 0.2s ease-in-out' }}
                          >
                            {/* Ears */}
                            <path d="M 68,75 Q 35,75 35,90 T 68,100" stroke="url(#bronzeGrad)" strokeWidth="4" fill="none" />
                            <path d="M 252,75 Q 285,75 285,90 T 252,100" stroke="url(#bronzeGrad)" strokeWidth="4" fill="none" />
                            {/* Dome */}
                            <path d="M 70,105 C 70,50 250,50 250,105 Z" fill="url(#bronzeGrad)" />
                            {/* Rim curve */}
                            <path d="M 66,105 C 66,115 254,115 254,105" fill="none" stroke="url(#bronzeEdge)" strokeWidth="3" />
                            <ellipse cx="160" cy="55" rx="20" ry="6" fill="url(#bronzeGrad)" stroke="#ebd7b5" strokeWidth="1" />
                            {/* Ring decoration */}
                            <circle cx="160" cy="45" r="8" stroke="#ebd7b5" strokeWidth="1.5" fill="none" />
                          </g>

                          {/* Connecting collar */}
                          <rect x="145" y="110" width="30" height="15" fill="url(#bronzeGrad)" opacity="0.8" />
                          <ellipse cx="160" cy="125" rx="20" ry="3" fill="#110e0c" />

                          {/* ZENG CHAMBER (甑腔) */}
                          <g 
                            opacity={dragOverSec === 'zeng' ? 0.85 : 1} 
                            stroke={dragOverSec === 'zeng' ? "#facc15" : "#c9a96e"} 
                            strokeWidth={dragOverSec === 'zeng' ? 3 : 1.5}
                            style={{ transition: 'all 0.2s ease-in-out' }}
                          >
                            {/* Cylindrical wall */}
                            <path d="M 70,125 C 70,125 70,235 70,235 C 70,245 250,245 250,235 C 250,235 250,125 250,125 Z" fill="url(#bronzeGrad)" />
                            {/* Cylindrical rim ellipses for depth */}
                            <ellipse cx="160" cy="125" rx="90" ry="10" fill="#1b1713" stroke="#ebd7b5" strokeWidth="0.5" />
                            <ellipse cx="160" cy="235" rx="90" ry="10" fill="none" stroke="url(#bronzeEdge)" strokeWidth="1.5" />
                            {/* Traditional Chinese cloud designs / 羽纹 */}
                            <path d="M 90,165 Q 125,150 160,165 T 230,165" stroke="#3d2d1d" strokeWidth="1.2" strokeDasharray="4,4" fill="none" opacity="0.7" />
                            <path d="M 90,195 Q 125,180 160,195 T 230,195" stroke="#3d2d1d" strokeWidth="1.2" strokeDasharray="4,4" fill="none" opacity="0.7" />
                            
                            {/* Inner decorative bronze vertical lines */}
                            <line x1="85" y1="125" x2="85" y2="235" stroke="#4a3e2a" strokeWidth="1" opacity="0.4" />
                            <line x1="235" y1="125" x2="235" y2="235" stroke="#4a3e2a" strokeWidth="1" opacity="0.4" />
                          </g>

                          {/* Connecting collar 2 */}
                          <rect x="148" y="243" width="24" height="10" fill="url(#bronzeGrad)" opacity="0.7" />

                          {/* FU POT BASE (底釜/炉口) */}
                          <g 
                            opacity={dragOverSec === 'fu' ? 0.85 : 1} 
                            stroke={dragOverSec === 'fu' ? "#f97316" : "#c9a96e"} 
                            strokeWidth={dragOverSec === 'fu' ? 3 : 1.5}
                            style={{ transition: 'all 0.2s ease-in-out' }}
                          >
                            {/* Rounded pot base */}
                            <path d="M 75,250 C 75,325 245,325 245,250 Z" fill="url(#bronzeGrad)" />
                            <ellipse cx="160" cy="250" rx="85" ry="8" fill="#1b1713" stroke="#ebd7b5" strokeWidth="1" />
                            
                            {/* Tripod legs */}
                            <path d="M 90,305 C 80,315 80,355 75,365 C 90,360 100,335 100,305 Z" fill="#2a1f14" stroke="#ebd7b5" strokeWidth="0.5" />
                            <path d="M 230,305 C 240,315 240,355 245,365 C 230,360 220,335 220,305 Z" fill="#2a1f14" stroke="#ebd7b5" strokeWidth="0.5" />
                            <path d="M 160,315 C 158,335 158,375 160,380 C 162,375 162,335 160,315 Z" fill="#1d150d" stroke="#c9a96e" strokeWidth="0.5" />
                          </g>

                          {/* DYNAMIC ADAPTIVE FLAME SVG (Underneath tripod base) */}
                          {l4TempSlider >= 20 && (
                            <g className="animate-pulse">
                              {/* Outer ambient glow */}
                              <circle cx="160" cy="385" r={30 + l4TempSlider * 0.4} fill="url(#fireGlow)" opacity="0.5" />
                              
                              {/* Generate custom flaming tongues scaled to l4TempSlider */}
                              {(() => {
                                const heightMultiplier = l4TempSlider / 100;
                                const fireIntensity = l4TempSlider >= 90 ? 'high' : l4TempSlider >= 65 ? 'med' : 'low';
                                
                                return (
                                  <>
                                    {/* Flame Left */}
                                    <path 
                                      d={`M 130,385 C 120,${375 - 40 * heightMultiplier} 145,${360 - 65 * heightMultiplier} 145,${345 - 80 * heightMultiplier} C 145,${360 - 50 * heightMultiplier} 150,380 145,385 Z`} 
                                      fill={fireIntensity === 'high' ? "#ef4444" : "#f97316"} 
                                      opacity="0.85" 
                                    />
                                    {/* Flame Right */}
                                    <path 
                                      d={`M 190,385 C 200,${375 - 40 * heightMultiplier} 175,${360 - 65 * heightMultiplier} 175,${345 - 80 * heightMultiplier} C 175,${360 - 50 * heightMultiplier} 170,380 175,385 Z`} 
                                      fill={fireIntensity === 'high' ? "#ef4444" : "#f97316"} 
                                      opacity="0.85" 
                                    />
                                    {/* Flame Center intense tongue */}
                                    <path 
                                      d={`M 145,385 C 135,${365 - 65 * heightMultiplier} 160,${340 - 95 * heightMultiplier} 160,${325 - 110 * heightMultiplier} C 165,${345 - 80 * heightMultiplier} 185,${365 - 40 * heightMultiplier} 175,385 Z`} 
                                      fill={fireIntensity === 'high' ? "#fbbf24" : "#f97316"} 
                                      opacity="0.9" 
                                    />
                                    {/* Core Yellow Hot Hearth */}
                                    <path 
                                      d={`M 152,385 C 148,${370 - 30 * heightMultiplier} 160,${355 - 45 * heightMultiplier} 160,${345 - 55 * heightMultiplier} C 160,${355 - 35 * heightMultiplier} 172,${370 - 20 * heightMultiplier} 168,385 Z`} 
                                      fill="#fef08a" 
                                      opacity="0.95" 
                                    />
                                  </>
                                );
                              })()}
                            </g>
                          )}

                          {/* DYNAMIC PHYSICAL INGREDIENTS SVG PORTRAITS */}
                          
                          {/* Zeng Compartment Contents Visual Render */}
                          {l4Placement.zeng.map((ing, i) => {
                            const xPos = 110 + (i % 3) * 50;
                            const yPos = 165 + Math.floor(i / 3) * 35;
                            
                            if (ing === '粘熟芋') {
                              return (
                                <g key={ing} opacity="0.9">
                                  <circle cx={xPos} cy={yPos} r="15" fill="#a78b54" stroke="#5a4721" strokeWidth="1" />
                                  <circle cx={xPos + 3} cy={yPos - 2} r="10" fill="#ccac6c" stroke="none" />
                                  <text x={xPos} y={yPos + 3} textAnchor="middle" fontSize="7px" fill="#2d1d04" fontWeight="bold" stroke="#ffd993" strokeWidth="0.1">🌾熟芋</text>
                                </g>
                              );
                            }
                            if (ing === '黄麦香醅') {
                              return (
                                <g key={ing} opacity="0.95">
                                  <rect x={xPos - 15} y={yPos - 12} width="30" height="24" rx="4" fill="#ca8a04" stroke="#fef08a" strokeWidth="1px" />
                                  <path d={`M ${xPos - 10},${yPos + 4} L ${xPos + 10},${yPos - 8}`} stroke="#fef08a" strokeWidth="1.2" />
                                  <text x={xPos} y={yPos + 5} textAnchor="middle" fontSize="7px" fill="#451a03" fontWeight="black" stroke="#fef08a" strokeWidth="0.1">🍺麦醅</text>
                                </g>
                              );
                            }
                            if (ing === '大红朱砂') {
                              return (
                                <g key={ing} className="animate-pulse" opacity="1">
                                  <polygon points={`${xPos},${yPos - 15} ${xPos + 12},${yPos} ${xPos},${yPos + 15} ${xPos - 12},${yPos}`} fill="#dc2626" stroke="#fca5a5" strokeWidth="1.2" />
                                  <polygon points={`${xPos},${yPos - 15} ${xPos + 5},${yPos} ${xPos},${yPos + 15} ${xPos - 5},${yPos}`} fill="#991b1b" />
                                  <text x={xPos} y={yPos + 3} textAnchor="middle" fontSize="7px" fill="#ffffff" fontWeight="black">🔴丹砂</text>
                                </g>
                              );
                            }
                            if (ing === '生石硫磺') {
                              return (
                                <g key={ing} opacity="0.95">
                                  <polygon points={`${xPos - 13},${yPos - 7} ${xPos},${yPos - 14} ${xPos + 13},${yPos - 7} ${xPos + 13},${yPos + 7} ${xPos},${yPos + 14} ${xPos - 13},${yPos + 7}`} fill="#eab308" stroke="#fef08a" strokeWidth="1" />
                                  <text x={xPos} y={yPos + 3} textAnchor="middle" fontSize="7px" fill="#422006" fontWeight="bold">🧪硫磺</text>
                                </g>
                              );
                            }
                            return null;
                          })}

                          {/* Fu Compartment Contents Visual Render */}
                          {l4Placement.fu.map((ing, i) => {
                            const xPos = 135 + i * 50;
                            const yPos = 285;
                            
                            if (ing === '山泉清泉') {
                              return (
                                <g key={ing}>
                                  <path d="M 85,282 C 110,274 135,290 160,282 C 185,274 210,290 235,282 L 235,305 C 195,315 125,315 85,305 Z" fill="#0369a1" opacity="0.45" />
                                  <path d="M 85,285 C 110,278 135,293 160,285 C 185,278 210,293 235,285 L 235,305 C 195,315 125,315 85,305 Z" fill="#0284c7" opacity="0.35" stroke="#38bdf8" strokeWidth="1" />
                                  <circle cx="110" cy="292" r="3" fill="#ffffff" opacity="0.6" className="animate-bounce" />
                                  <circle cx="160" cy="289" r="2" fill="#ffffff" opacity="0.5" />
                                  <circle cx="210" cy="294" r="3.5" fill="#ffffff" opacity="0.4" />
                                  <text x="160" y="302" textAnchor="middle" fontSize="8.5px" fill="#b3e1ff" fontWeight="extrabold" stroke="#0369a1" strokeWidth="0.5">山泉盛满 (100°C 汽化源)</text>
                                </g>
                              );
                            }
                            if (ing === '烧炽木炭') {
                              return (
                                <g key={ing}>
                                  <g transform={`translate(${xPos - 150}, 0)`}>
                                    <rect x="135" y="278" width="30" height="12" rx="2" fill="#1c1917" stroke="#ea580c" strokeWidth="1" />
                                    <rect x="135" y="278" width="30" height="4" fill="#f97316" opacity="0.85" />
                                    <rect x="155" y="282" width="35" height="10" rx="2" fill="#1c1917" stroke="#ea580c" strokeWidth="1" transform="rotate(15, 160, 288)" />
                                    <rect x="155" y="282" width="35" height="4" fill="#f97316" opacity="0.85" transform="rotate(15, 160, 288)" />
                                    <text x="160" y="301" textAnchor="middle" fontSize="8.5px" fill="#fed7aa" fontWeight="extrabold">🔥 炼炉极高能木炭 (炽热)</text>
                                  </g>
                                </g>
                              );
                            }
                            return null;
                          })}

                        </svg>

                        {/* Interactive Drag & Drop Hot Zones (Absolute positioned) */}
                        

                      {/* ZONE A: Double-Eared Cold Lid */}
                      <div
                        onDragOver={(e) => {
                          e.preventDefault();
                          setDragOverSec('lid');
                        }}
                        onDragLeave={() => setDragOverSec(null)}
                        onDrop={(e) => {
                          e.preventDefault();
                          setDragOverSec(null);
                          const ingId = e.dataTransfer.getData('text/plain');
                          if (ingId) handleL4PlaceIngredient(ingId, 'lid');
                        }}
                        className={`absolute left-[45px] top-[15px] w-[230px] h-[95px] rounded-t-3xl border border-dashed flex flex-col items-center justify-center transition-all ${
                          dragOverSec === 'lid'
                            ? 'bg-sky-500/10 border-sky-400 scale-[1.02]'
                            : l4Placement.lid.length > 0
                              ? 'bg-transparent border-[#ebd7b5]/10 hover:border-sky-500/20'
                              : 'bg-transparent border-[#c9a96e]/15 hover:border-sky-500/30'
                        }`}
                      >
                        <span className="text-[8px] uppercase tracking-widest font-mono font-bold text-sky-400/80 mb-0.5">
                          上层：冷凝耳盖 (Lid)
                        </span>
                        
                        {l4Placement.lid.length === 0 ? (
                          <span className="text-[7.5px] text-[#ebd7b5]/30 text-center px-1">
                            【 保持虚空作冷凝壁 】
                          </span>
                        ) : (
                          <div className="flex flex-wrap gap-1 justify-center z-20">
                            {l4Placement.lid.map(x => (
                              <span key={x} className="px-1.5 py-0.5 bg-sky-950/80 border border-sky-500/30 text-sky-300 text-[8px] rounded flex items-center gap-0.5">
                                {x}
                                <button onClick={(e) => { e.stopPropagation(); handleL4RemoveIngredient(x); }} className="text-red-400 font-bold hover:text-red-200 ml-0.5 text-[9px]">×</button>
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* ZONE B: Mid Steamer Chamber */}
                      <div
                        onDragOver={(e) => {
                          e.preventDefault();
                          setDragOverSec('zeng');
                        }}
                        onDragLeave={() => setDragOverSec(null)}
                        onDrop={(e) => {
                          e.preventDefault();
                          setDragOverSec(null);
                          const ingId = e.dataTransfer.getData('text/plain');
                          if (ingId) handleL4PlaceIngredient(ingId, 'zeng');
                        }}
                        className={`absolute left-[45px] top-[125px] w-[230px] h-[115px] border border-dashed flex flex-col items-center justify-center transition-all ${
                          dragOverSec === 'zeng'
                            ? 'bg-yellow-500/10 border-yellow-400 scale-[1.02]'
                            : l4Placement.zeng.length > 0
                              ? 'bg-transparent border-[#ebd7b5]/10 hover:border-yellow-500/20'
                              : 'bg-transparent border-[#c9a96e]/15 hover:border-yellow-500/30'
                        }`}
                      >
                        <span className="text-[8px] uppercase tracking-widest font-mono font-bold text-yellow-400/80 mb-1">
                          中层：青铜甑腔 (Zeng)
                        </span>

                        {l4Placement.zeng.length === 0 ? (
                          <span className="text-[7.5px] text-[#e8d5a3]/40 text-center px-3 leading-relaxed">
                            🌾 拖入【粘熟芋/麦香醅】蒸粮<br />🔴 或放【丹砂/硫磺】炼丹
                          </span>
                        ) : (
                          <div className="flex flex-wrap gap-1 justify-center z-20 max-w-[190px]">
                            {l4Placement.zeng.map(x => (
                              <span key={x} className="px-2 py-0.5 bg-amber-950/90 border border-amber-500/40 text-amber-200 text-[8px] font-bold rounded flex items-center gap-1 shadow-sm">
                                {x}
                                <button onClick={(e) => { e.stopPropagation(); handleL4RemoveIngredient(x); }} className="text-red-400 font-bold hover:text-red-200 ml-1 text-[9px]">×</button>
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* ZONE C: Heat Pot Base */}
                      <div
                        onDragOver={(e) => {
                          e.preventDefault();
                          setDragOverSec('fu');
                        }}
                        onDragLeave={() => setDragOverSec(null)}
                        onDrop={(e) => {
                          e.preventDefault();
                          setDragOverSec(null);
                          const ingId = e.dataTransfer.getData('text/plain');
                          if (ingId) handleL4PlaceIngredient(ingId, 'fu');
                        }}
                        className={`absolute left-[45px] top-[250px] w-[230px] h-[105px] rounded-b-2xl border border-dashed flex flex-col items-center justify-center transition-all ${
                          dragOverSec === 'fu'
                            ? 'bg-orange-500/10 border-orange-400 scale-[1.02]'
                            : l4Placement.fu.length > 0
                              ? 'bg-transparent border-[#ebd7b5]/10 hover:border-[#f97316]/20'
                              : 'bg-transparent border-[#c9a96e]/15 hover:border-[#f97316]/30'
                        }`}
                      >
                        <span className="text-[8px] uppercase tracking-widest font-mono font-bold text-orange-400/80 mb-1">
                          底层：承重釜底 (Fu)
                        </span>

                        {l4Placement.fu.length === 0 ? (
                          <span className="text-[7.5px] text-orange-400/40 text-center px-4 leading-relaxed">
                            💧 放入【山泉清泉】以沸蒸汽<br />🔥 或放入【烧炽木炭】以供烈火
                          </span>
                        ) : (
                          <div className="flex flex-wrap gap-1 justify-center z-20">
                            {l4Placement.fu.map(x => (
                              <span key={x} className="px-2 py-0.5 bg-orange-950/90 border border-orange-500/40 text-orange-200 text-[8px] font-bold rounded flex items-center gap-1 shadow-sm">
                                {x}
                                <button onClick={(e) => { e.stopPropagation(); handleL4RemoveIngredient(x); }} className="text-red-400 font-bold hover:text-red-200 ml-1 text-[9px]">×</button>
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                    </div>

                  </div>

                  {/* Fire heat slider */}
                    <div className="w-full mt-4 p-3 bg-[#110e0c] rounded border border-[#c9a96e]/10 space-y-2">
                      <div className="flex justify-between text-xs text-[#ebd7b5]">
                        <span className="flex items-center gap-1"><Flame className="w-3.5 h-3.5 text-orange-500 animate-pulse" /> 调节炉底下层火候：</span>
                        <span className="font-bold text-orange-400 font-mono">{l4TempSlider}%</span>
                      </div>
                      <input 
                        type="range" 
                        min="20" 
                        max="100" 
                        value={l4TempSlider}
                        onChange={(e) => {
                          setL4TempSlider(parseInt(e.target.value));
                          playBellTone(150 + parseInt(e.target.value) * 4);
                        }}
                        className="w-full accent-orange-500 bg-[#2b170c] h-1 rounded cursor-pointer" 
                      />
                      <div className="flex justify-between text-[8px] text-[#ebd7b5]/40 uppercase font-sans">
                        <span>文火中温 (20% - 50%)</span>
                        <span className="text-amber-500 font-bold">酿酒最佳黄火 (65% - 85%)</span>
                        <span className="text-red-500 font-bold">炼丹九重暴火 (&gt;= 90%)</span>
                      </div>
                    </div>

                  </div>

                  {/* 3. TARGET RECIPES (BOTTOM SUMMARY PANEL) */}
                  <div className="bg-[#1c1914] p-4 border border-[#c9a96e]/15 rounded-lg space-y-3">
                    <div className="text-xs font-bold text-[#e8d5a3] tracking-wider border-b border-white/5 pb-2 font-serif text-center">
                      成功炼造物标的清单 (请按配方执行化合)
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                      
                      {/* Target A: 果芋烧酒 */}
                      <div className="p-3 bg-black/45 border border-amber-950/45 rounded-lg flex flex-col justify-between">
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-amber-200 font-serif">🌾 蒸馏物 A：果芋高白白酒</span>
                            <span className="text-[8.5px] px-1 py-0.5 bg-amber-500/10 text-amber-400 border border-amber-500/20 rounded font-mono">25度度数</span>
                          </div>
                          <p className="text-[9.5px] text-[#ebd7b5]/50 leading-relaxed mt-1 font-serif">
                            中层甑腔置放：<span className="text-amber-200">「粘熟芋」</span>与<span className="text-amber-200">「黄麦香醅」</span>；底层釜内注满：<span className="text-amber-200">「山泉清泉」</span>。炉底下需维持中温黄火（65% - 85%）。
                          </p>
                        </div>
                        <button
                          onClick={() => handleL4BrewExecute('drink')}
                          className="w-full mt-3.5 py-2 bg-amber-800/20 hover:bg-amber-800/40 border border-amber-500/40 hover:border-amber-400 text-amber-200 text-[10px] font-bold rounded flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          🌾 开始「蒸馏果芋烧酒」炼制
                        </button>
                      </div>

                      {/* Target B: 避妖长生丹 */}
                      <div className="p-3 bg-black/45 border border-red-950/45 rounded-lg flex flex-col justify-between">
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-red-200 font-serif">🔮 蒸馏物 B：方仙避妖金白长生丹</span>
                            <span className="text-[8.5px] px-1 py-0.5 bg-red-500/10 text-red-400 border border-red-400/20 rounded font-mono">少府丹砂</span>
                          </div>
                          <p className="text-[9.5px] text-[#ebd7b5]/50 leading-relaxed mt-1 font-serif">
                            中层甑腔置放：<span className="text-red-200">「大红朱砂」</span>与<span className="text-red-200">「生石硫磺」</span>；底层釜底填充：<span className="text-red-200">「烧炽木炭」</span>。炉底火度升值需不低于 90% 暴火。
                          </p>
                        </div>
                        <button
                          onClick={() => handleL4BrewExecute('elixir')}
                          className="w-full mt-3.5 py-2 bg-red-800/20 hover:bg-red-800/40 border border-red-500/40 hover:border-red-400 text-red-200 text-[10px] font-bold rounded flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          🔮 开始「方仙避妖长生丹」炼制
                        </button>
                      </div>

                    </div>
                  </div>

                  <div className="text-center pt-2">
                    <button
                      onClick={() => setL4AssemblyStep('stack')}
                      className="text-[9px] text-[#ebd7b5]/50 underline hover:text-[#c9a96e]"
                    >
                      ← 返回第一阶段釜甑部件重构
                    </button>
                  </div>

                </div>

              </div>
            </div>
          )}
        </div>
      )}

      {/* LEVEL 5: MUSIC_CHIME_BIANZHONG */}
      {level.num === 5 && (
        <div className="space-y-4">
          <div className="bg-[#14120e] p-5 border border-[#c9a96e]/20 rounded-lg text-center relative overflow-hidden">
            
            {/* Play progress */}
            <div className="mb-4 flex items-center justify-between">
              <div>
                <span className="text-[10px] text-amber-500 font-bold uppercase tracking-wider block">大汉宗室古律调：茉莉花</span>
                <span className="text-[13px] font-serif text-[#f0e9d8] mt-0.5 block">
                  目标宫阶：{L5_TARGET_SEQUENCE.map((s, idx) => (
                    <span 
                      key={idx} 
                      className={`mx-1 text-sm font-bold ${
                        idx < l5CorrectCount 
                          ? 'text-emerald-400 font-extrabold underline' 
                          : 'text-[#e8d5a3]/45'
                      }`}
                    >
                      {s}
                    </span>
                  ))}
                </span>
              </div>
              <button
                onClick={resetL5Play}
                className="px-3 py-1 border border-white/10 hover:border-red-500/50 text-[9px] text-white/50 hover:text-red-400 rounded bg-black/40 transition-all uppercase"
              >
                重置音序
              </button>
            </div>

            {/* Suspended Bells display panel */}
            <div className="flex justify-center items-end gap-3.5 py-6 border-b border-white/5 relative">
              
              {/* Radial sonic circular wave when matched note */}
              {l5CorrectCount > 0 && (
                <div 
                  className="absolute inset-0 bg-radial-[circle,rgba(201,169,110,0.04),transparent] border-2 border-[#c9a96e]/10 rounded-full animate-ping pointer-events-none" 
                  key={l5CorrectCount} 
                />
              )}

              {l5Chimes.map((ch, cIndex) => {
                const isActive = l5PlayHistory[l5PlayHistory.length - 1] === ch.note;
                const matchCheck = L5_TARGET_SEQUENCE[l5PlayHistory.length - 1] === ch.note;
                return (
                  <button
                    key={ch.key}
                    id={`chime-${ch.note}`}
                    onClick={() => clickL5Chime(ch.note, ch.freq)}
                    className={`relative w-16 group flex flex-col items-center cursor-pointer transition-all ${
                      isActive 
                        ? 'translate-y-1.5' 
                        : 'hover:translate-y-0.5'
                    }`}
                  >
                    {/* Hanging rope line */}
                    <div className="w-[1.5px] h-9 bg-stone-500/60 mb-1 group-hover:bg-[#c9a96e]" />
                    
                    {/* Bronze bell frame */}
                    <div className={`p-2 border-2 rounded-t-xl rounded-b-md flex flex-col items-center justify-between ${
                      isActive
                        ? matchCheck 
                          ? 'bg-emerald-950/50 border-emerald-400 text-emerald-300 scale-105 shadow-lg'
                          : 'bg-rose-950/50 border-rose-400 text-rose-300 scale-105'
                        : 'bg-[#1c1813] hover:border-[#c9a96e]/60 border-[#c9a96e]/25 text-[#ebd7b5]'
                    }`}
                    style={{ height: `${80 + cIndex * 6}px` }} // Vary height for scale sizing visually
                    >
                      <span className="text-xl">{ch.symbol}</span>
                      <div className="flex flex-col items-center">
                        <span className="text-xs font-serif font-extrabold tracking-widest">{ch.note}</span>
                        <span className="text-[8px] font-mono opacity-40 mt-0.5">{ch.key}</span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="mt-4 flex items-center justify-center gap-2">
              <span className="text-[10px] text-emerald-500 font-bold block">
                {l5CorrectCount === 0 ? '🎼 指引：请按顺序敲击：徵 -> 徵 -> 羽 -> 宫 -> 宫 -> 羽 -> 徵' : `🎹 时空对齐进度：(${l5CorrectCount}/7)`}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* LEVEL 6: GOLD_RECKON_TABLE */}
      {level.num === 6 && (
        <div className="space-y-4">
          {/* Phase 1: Show Cabinet Presentation */}
          {l6GameStep === 'cabinet' && (
            <div className="p-5 bg-gradient-to-b from-[#1c1813] to-[#120f0b] border border-[#c9a96e]/25 rounded-xl text-center space-y-6 animate-fade-in relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-[#c9a96e]/5 blur-3xl rounded-full" />
              
              <div className="space-y-2">
                <span className="text-[10px] text-[#c9a96e] font-bold tracking-[0.2em] uppercase block">
                  —— 场景：{level.title} ——
                </span>
                <p className="text-xs text-[#ebd7b5]/75 max-w-lg mx-auto leading-relaxed">
                  进入展区，满目金光——成堆的金饼在展柜中排列展示，在射灯投射下熠熠生辉、摄人心魄。这是大汉列侯考古史上无与伦比的浩大财富丰碑。
                </p>
              </div>

              {/* Glowing Interactive Cabinet Visualizer */}
              <div className="relative max-w-xs mx-auto p-4 border border-[#c9a96e]/30 bg-black/60 rounded-lg shadow-inner group">
                <div className="absolute inset-0 bg-[#ebd7b5]/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
                
                {/* Simulated Stacked Gold Coins inside Glass */}
                <div className="grid grid-cols-4 gap-2.5 p-3">
                  {Array.from({ length: 12 }).map((_, i) => (
                    <div 
                      key={i} 
                      className="w-10 h-10 rounded-full bg-gradient-to-tr from-[#9d7d43] via-[#f7d070] to-[#fff3bd] shadow-lg flex items-center justify-center font-bold font-serif text-[10px] text-[#5c4314] cursor-pointer transform hover:scale-110 active:scale-95 transition-all outline-double outline-1 outline-amber-700/40 relative"
                      style={{
                        transform: `translateY(${Math.sin(i) * 3}px) rotate(${i * 25}deg)`,
                      }}
                    >
                      金
                      <div className="absolute inset-0 rounded-full bg-white/15 animate-ping" style={{ animationDuration: '3s', animationDelay: `${i * 200}ms` }} />
                    </div>
                  ))}
                </div>
                <div className="text-[9px] text-amber-500/60 mt-3 tracking-widest font-mono">
                  [ 2F 金色海昏 · 385枚高成色金饼窖藏 ]
                </div>
              </div>

              {/* AI Guidance Voice bubble */}
              <div className="p-3 bg-amber-950/20 border border-[#c9a96e]/15 rounded-lg max-w-md mx-auto text-left relative">
                <div className="absolute -top-2 left-6 w-3 h-3 bg-amber-900 border-l border-t border-[#c9a96e]/15 transform rotate-45" />
                <span className="text-xs font-serif font-bold text-[#c9a96e] block mb-1">
                  📢 导览AI：
                </span>
                <p className="text-xs text-[#ebd7b5]/90 italic leading-relaxed">
                  "快看，密使！那边有一堆亮闪闪的东西是什么，快过去探个究竟！"
                </p>
              </div>

              <button
                onClick={() => {
                  setL6GameStep('photo_magnifier');
                  playBellTone(220);
                }}
                className="px-6 py-2.5 bg-[#c9a96e] hover:bg-[#ebd7b5] text-black text-xs font-extrabold uppercase tracking-widest rounded transition-all cursor-pointer inline-flex items-center gap-2 shadow-lg"
              >
                🔍 跨步走近金饼展柜（拍照/放大镜）
              </button>
            </div>
          )}

          {/* Phase 2: Photoshoot & Magnifier loupe */}
          {l6GameStep === 'photo_magnifier' && (
            <div className="p-5 bg-gradient-to-b from-[#161410] to-[#0e0d0b] border border-[#c9a96e]/20 rounded-xl space-y-6 animate-fade-in">
              <div className="flex justify-between items-center border-b border-white/5 pb-2.5">
                <span className="text-xs font-bold text-[#ebd7b5]">密使随带：拍照识遗 & 放大镜解译</span>
                <span className="text-[10px] text-amber-500/80 uppercase font-mono tracking-widest bg-amber-950/40 px-2 py-0.5 rounded border border-amber-500/20">
                  热点 A & B 探测中
                </span>
              </div>

              {/* Hotspot A: Camera tool */}
              <div className="p-4 bg-black/40 border border-white/5 rounded-lg space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[#ebd7b5] font-serif font-semibold">【热点A：金饼重重 · 拍照检测】</span>
                  {l6PhotoTaken && <span className="text-[10px] text-emerald-400 font-bold">✓ 拍摄识别完成</span>}
                </div>

                {!l6PhotoTaken ? (
                  <button
                    onClick={() => {
                      setL6PhotoTaken(true);
                      playBellTone(120);
                      setTimeout(() => playBellTone(500), 100);
                    }}
                    className="w-full py-4 border border-dashed border-[#c9a96e]/40 hover:border-[#c9a96e] bg-[#241d13]/40 rounded-lg flex flex-col items-center justify-center gap-2 group transition-all cursor-pointer"
                  >
                    <span className="text-2xl group-hover:scale-110 transition-transform">📷</span>
                    <span className="text-xs text-[#ebd7b5] font-extrabold">点击进行【拍照识别】调取文物背景案牍</span>
                    <span className="text-[9px] text-[#ebd7b5]/40">此操作将触发大司农御库背景对核</span>
                  </button>
                ) : (
                  <div className="p-3 bg-amber-950/20 border border-[#c9a96e]/15 rounded-md space-y-2 animate-fade-in text-left">
                    <span className="text-[11px] text-[#c9a96e] font-extrabold block">📑 拍照识别成功 - 考证案一：</span>
                    <div className="text-[11px] text-[#ebd7b5]/85 space-y-1.5 leading-relaxed font-sans">
                      <p>• <strong>汉金标准：</strong> 西汉黄金货币，质纯无比，每块足重 <strong>250克</strong>（汉代一斤）。</p>
                      <p>• <strong>数量冠冕：</strong> 刘贺墓共出土 <strong>385块</strong> 金饼，总重 <strong>115公斤（价值今1.1亿元）</strong>，数量位居列侯墓考古发掘全国第一。</p>
                      <p>• <strong>酎金制度：</strong> 汉朝诸候每年按人口比例向先祖助祭庙堂贡纳金。成色稍有差降便遭“削地夺爵”，是朝廷集权钳制重器。</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Hotspot B: Magnifier filter on Coins */}
              <div className="p-4 bg-black/40 border border-white/5 rounded-lg space-y-3.5">
                <span className="text-xs text-[#ebd7b5] font-serif font-semibold block">【热点B：时空放大镜 · 目击墨书文字】</span>
                <p className="text-[11px] text-[#ebd7b5]/50 leading-relaxed">
                  请点击下方的古代金饼，使用手机的高清光学镜，放大审视千百年泥沙侵蚀下，其上残存之大汉工匠亲刻的“墨书记录”！
                </p>

                {/* Coins Deck for zooming */}
                <div className="grid grid-cols-5 gap-2 pt-2">
                  {Object.keys(L6_COINS_DATA).map(coinId => {
                    const c = L6_COINS_DATA[coinId];
                    const isExamined = l6ExaminedCoins[coinId];
                    const isSelected = l6Magnified === coinId;
                    return (
                      <button
                        key={coinId}
                        onClick={() => {
                          setL6Magnified(coinId);
                          setL6ExaminedCoins(prev => ({ ...prev, [coinId]: true }));
                          playBellTone(150 + c.yearNum * 3);
                        }}
                        className={`relative aspect-square rounded-full flex flex-col items-center justify-center cursor-pointer transition-all border ${
                          isSelected 
                            ? 'bg-amber-400/20 border-amber-400 scale-105 shadow-lg shadow-amber-400/10'
                            : 'bg-gradient-to-tr from-[#664b1d] to-[#deb353] border-[#ebd7b5]/20 hover:border-[#c9a96e]/60'
                        }`}
                      >
                        <span className="text-base">🪙</span>
                        <span className="text-[8px] opacity-80 mt-1 scale-90 font-mono text-[#ebd7b5]">{c.name.substring(0,2)}</span>
                        {isExamined && (
                          <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-emerald-500 rounded-full text-white text-[8px] font-bold flex items-center justify-center">✓</span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Loupe zooming simulation panel */}
                {l6Magnified && (
                  <div className="p-3.5 border-2 border-double border-[#c9a96e]/30 bg-[#120f0c] rounded-lg space-y-2 animate-fade-in relative">
                    <div className="absolute top-2 right-2 w-5 h-5 bg-amber-400/10 border border-amber-400/30 rounded-full flex items-center justify-center text-[10px] text-amber-400 font-mono">🔍</div>
                    <span className="text-[11px] text-amber-400 font-bold block font-serif">
                       🔍 【放大镜析出】 {L6_COINS_DATA[l6Magnified].name} 详图:
                    </span>
                    <div className="flex items-center gap-3">
                      <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-[#9d7d43] via-[#ebd7b5] to-[#fff3bd] shrink-0 outline outline-double outline-accent flex items-center justify-center shadow-lg transform rotate-12">
                        <span className="text-xs font-serif text-[#4d3810] font-extrabold rotate-45">墨书</span>
                      </div>
                      <div className="text-[11px] text-[#ebd7b5]/90 space-y-1">
                        <div>原印年份：<span className="text-amber-300 font-bold">{L6_COINS_DATA[l6Magnified].year}</span></div>
                        <div className="py-0.5 px-1.5 bg-black rounded text-[10px] text-emerald-400 font-mono border border-emerald-950">
                          {L6_COINS_DATA[l6Magnified].calligraphy}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                <div className="text-center text-[10px] text-[#ebd7b5]/30 mt-1">
                  墨书已阅：({Object.keys(l6ExaminedCoins).length} / 5)
                </div>
              </div>

              {/* Progress threshold validation */}
              <button
                disabled={!l6PhotoTaken || Object.keys(l6ExaminedCoins).length < 5}
                onClick={() => {
                  setL6GameStep('sorting_game');
                  playBellTone(200);
                }}
                className={`w-full py-3 text-xs font-bold uppercase tracking-wider rounded transition-all cursor-pointer ${
                  l6PhotoTaken && Object.keys(l6ExaminedCoins).length >= 5
                    ? 'bg-[#c9a96e] hover:bg-[#ebd7b5] text-black shadow-lg'
                    : 'bg-white/5 border border-white/5 text-white/20 cursor-not-allowed'
                }`}
              >
                {!l6PhotoTaken || Object.keys(l6ExaminedCoins).length < 5
                  ? '🔒 请先完成照相并使用放大镜查看完所有5块金饼墨书'
                  : '👉 全数据入录！转至第三步【算账对账总机屏】'}
              </button>
            </div>
          )}

          {/* Phase 3: Interactive Sorting & Categorizing & Ledger Board */}
          {l6GameStep === 'sorting_game' && (
            <div className="p-4 bg-gradient-to-b from-[#181512] to-[#0c0a08] border border-[#c9a96e]/20 rounded-xl space-y-6">
              
              {/* Task 1: Chronological Ordering */}
              <div className="space-y-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[#c9a96e] font-serif font-extrabold flex items-center gap-1">
                    <span>➊</span> 按墨书记录的时间顺序排列金饼(由古至今)
                  </span>
                  <button 
                    onClick={() => {
                      setL6CoinsOrder(L6_CORRECT_ORDER);
                      playBellTone(600);
                    }}
                    className="text-[9px] text-[#c9a96e] hover:underline bg-[#c9a96e]/10 border border-[#c9a96e]/20 px-1.5 py-0.5 rounded cursor-pointer"
                  >
                    按年速排
                  </button>
                </div>
                
                <p className="text-[10px] text-[#ebd7b5]/40 leading-relaxed">
                  大汉年代表提示：前75年 (昌邑十年) ➜ 前74年 (昌邑十一年) ➜ 前65年 (元康元年) ➜ 前63年 (元康三年) ➜ 前59年 (神爵三年)。
                </p>

                {/* List design of coins to move */}
                <div className="space-y-1.5">
                  {l6CoinsOrder.map((coinId, index) => {
                    const c = L6_COINS_DATA[coinId];
                    return (
                      <div 
                        key={coinId} 
                        className="p-2 border border-white/5 bg-black/40 rounded flex items-center justify-between text-[11px]"
                      >
                        <div className="flex items-center gap-2">
                          <span className="w-5 h-5 rounded-full bg-amber-500/20 text-[#ebd7b5]/90 text-[10px] font-bold flex items-center justify-center font-mono">
                            {index + 1}
                          </span>
                          <span className="font-bold text-[#ebd7b5]">{c.name}</span>
                          <span className="text-[9px] text-amber-500/60 font-mono font-semibold">({c.year})</span>
                        </div>

                        {/* Order controllers */}
                        <div className="flex gap-1">
                          <button
                            disabled={index === 0}
                            onClick={() => moveCoinInOrder(index, 'up')}
                            className="w-6 h-6 rounded flex items-center justify-center border border-white/10 hover:border-[#c9a96e] hover:bg-white/5 text-[10px] text-[#ebd7b5] cursor-pointer disabled:opacity-20"
                          >
                            ▲
                          </button>
                          <button
                            disabled={index === l6CoinsOrder.length - 1}
                            onClick={() => moveCoinInOrder(index, 'down')}
                            className="w-6 h-6 rounded flex items-center justify-center border border-white/10 hover:border-[#c9a96e] hover:bg-white/5 text-[10px] text-[#ebd7b5] cursor-pointer disabled:opacity-20"
                          >
                            ▼
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Task 2: Era Categorization */}
              <div className="space-y-3 pt-2 border-t border-white/5">
                <span className="text-xs text-[#c9a96e] font-serif font-extrabold block">
                  ➋ 划分金饼至历史事件节点
                </span>
                <p className="text-[10px] text-[#ebd7b5]/40 leading-relaxed">
                  将被夺取宗庙祭祖权前（元康三年前即前期）与剥夺后（元康三年至神爵三年即后期）的金饼归入正确分类：
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1.5">
                  {/* Category Before zone */}
                  <div className="p-3 border border-white/5 bg-black/20 rounded-md space-y-2">
                    <span className="text-[10px] text-emerald-400 font-extrabold tracking-widest block border-b border-emerald-950/40 pb-1">
                      📁 元康三年前（缴祖供金期）
                    </span>
                    <div className="space-y-1">
                      {Object.keys(L6_COINS_DATA).map(coinId => {
                        const chosen = l6CoinsCategory[coinId];
                        if (chosen !== 'before') return null;
                        return (
                          <div key={coinId} className="p-1 px-1.5 bg-emerald-950/20 border border-emerald-800/30 rounded text-[9px] flex justify-between items-center text-[#ebd7b5]/90 animate-fade-in">
                            <span>{L6_COINS_DATA[coinId].name}</span>
                            <span className="text-[8px] text-emerald-500 font-mono">{L6_COINS_DATA[coinId].year.split(' ')[0]}</span>
                          </div>
                        );
                      })}
                      {Object.values(l6CoinsCategory).filter(v => v === 'before').length === 0 && (
                        <div className="text-[9px] text-white/20 italic p-2 text-center">空闲归档区</div>
                      )}
                    </div>
                  </div>

                  {/* Category After zone */}
                  <div className="p-3 border border-white/5 bg-black/20 rounded-md space-y-2">
                    <span className="text-[10px] text-amber-500 font-extrabold tracking-widest block border-b border-amber-950/40 pb-1">
                      📁 剥夺祭祖后（无奈囤积期）
                    </span>
                    <div className="space-y-1">
                      {Object.keys(L6_COINS_DATA).map(coinId => {
                        const chosen = l6CoinsCategory[coinId];
                        if (chosen !== 'after') return null;
                        return (
                          <div key={coinId} className="p-1 px-1.5 bg-amber-950/20 border border-amber-800/30 rounded text-[9px] flex justify-between items-center text-[#ebd7b5]/90 animate-fade-in">
                            <span>{L6_COINS_DATA[coinId].name}</span>
                            <span className="text-[8px] text-amber-500 font-mono">{L6_COINS_DATA[coinId].year.split(' ')[0]}</span>
                          </div>
                        );
                      })}
                      {Object.values(l6CoinsCategory).filter(v => v === 'after').length === 0 && (
                        <div className="text-[9px] text-white/20 italic p-2 text-center">空闲归档区</div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Mini sorting assigner handles */}
                <div className="p-2.5 bg-black/50 border border-white/5 rounded-md space-y-2">
                  <span className="text-[9px] text-[#ebd7b5]/40 uppercase tracking-wider block">分配选择器（点击快速放置分类）：</span>
                  <div className="flex flex-wrap gap-1.5">
                    {Object.keys(L6_COINS_DATA).map(coinId => (
                      <div key={coinId} className="flex flex-col gap-1 border border-white/5 p-1 px-1.5 rounded bg-black/30">
                        <span className="text-[9px] text-[#ebd7b5] text-center font-bold block">{L6_COINS_DATA[coinId].name.substring(0,4)}</span>
                        <div className="flex gap-1 justify-center">
                          <button
                            onClick={() => assignCoinCategory(coinId, 'before')}
                            className={`p-0.5 px-1 text-[8px] rounded cursor-pointer ${
                              l6CoinsCategory[coinId] === 'before' 
                                ? 'bg-emerald-800 border border-emerald-400 text-white' 
                                : 'bg-[#1a1c1a]/50 border border-white/5 text-emerald-600'
                            }`}
                          >
                            置前
                          </button>
                          <button
                            onClick={() => assignCoinCategory(coinId, 'after')}
                            className={`p-0.5 px-1 text-[8px] rounded cursor-pointer ${
                              l6CoinsCategory[coinId] === 'after' 
                                ? 'bg-amber-800 border border-amber-400 text-white' 
                                : 'bg-[#221c16]/50 border border-white/5 text-amber-500'
                            }`}
                          >
                            置后
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Task 3: Ledger balancing comparison sheet */}
              <div className="space-y-3 pt-2 border-t border-white/5">
                <span className="text-xs text-[#c9a96e] font-serif font-extrabold block">
                  ➌ 核验大司农大账薄 (两事件核平衡)
                </span>
                <p className="text-[10px] text-[#ebd7b5]/40 leading-relaxed">
                  请根据历史考证与展览叙述，在账册相应单元格内填入正确数值来平衡资产（点击速发建议字写即可）：
                </p>

                {/* Interactive Ledger form */}
                <div className="border border-[#c9a96e]/20 rounded-lg overflow-hidden text-left bg-black/40">
                  <table className="w-full text-[10px] text-left">
                    <thead>
                      <tr className="bg-[#1c1813] text-[#c9a96e] border-b border-[#c9a96e]/20">
                        <th className="p-2 font-serif font-extrabold w-20 border-r border-[#c9a96e]/10">时期</th>
                        <th className="p-2 font-serif border-r border-[#c9a96e]/10">应缴酎金 (块/年)</th>
                        <th className="p-2 font-serif border-r border-[#c9a96e]/10">实际持有金饼数</th>
                        <th className="p-2 font-serif">其间差距/状态</th>
                      </tr>
                    </thead>
                    <tbody>
                      {/* Period 1 Row */}
                      <tr className="border-b border-white/5 font-sans">
                        <td className="p-2 bg-black/20 font-serif text-[#ebd7b5] border-r border-[#c9a96e]/10">剥夺祭祖前<br /><span className="text-[8px] opacity-40">(前63-前59年)</span></td>
                        {/* Earn entry */}
                        <td className="p-2 border-r border-[#c9a96e]/10 space-y-1">
                          <input 
                            type="text"
                            placeholder="如 约10块"
                            value={l6TableAnswers.beforeEarn}
                            onChange={(e) => setL6TableAnswers(v => ({ ...v, beforeEarn: e.target.value }))}
                            className="w-full bg-black/60 border border-white/10 text-[#ebd7b5] p-1 rounded font-mono text-[9px] focus:border-[#c9a96e] outline-none"
                          />
                          <button 
                            onClick={() => {
                              setL6TableAnswers(v => ({ ...v, beforeEarn: '约10块' }));
                              playBellTone(140);
                            }}
                            className="text-[8px] bg-white/5 text-[#ebd7b5]/50 px-1 py-0.5 rounded shadow cursor-pointer block hover:bg-[#c9a96e]/10"
                          >
                            建议/填: 约10块
                          </button>
                        </td>
                        {/* Store entry */}
                        <td className="p-2 border-r border-[#c9a96e]/10 space-y-1">
                          <input 
                            type="text"
                            placeholder="如 约120块"
                            value={l6TableAnswers.beforeStore}
                            onChange={(e) => setL6TableAnswers(v => ({ ...v, beforeStore: e.target.value }))}
                            className="w-full bg-black/60 border border-white/10 text-[#ebd7b5] p-1 rounded font-mono text-[9px] focus:border-[#c9a96e] outline-none"
                          />
                          <button 
                            onClick={() => {
                              setL6TableAnswers(v => ({ ...v, beforeStore: '约120块' }));
                              playBellTone(160);
                            }}
                            className="text-[8px] bg-white/5 text-[#ebd7b5]/50 px-1 py-0.5 rounded shadow cursor-pointer block hover:bg-[#c9a96e]/10"
                          >
                            建议/填: 约120块
                          </button>
                        </td>
                        {/* Gap entry */}
                        <td className="p-2 space-y-1">
                          <input 
                            type="text"
                            placeholder="如 超出约12倍"
                            value={l6TableAnswers.beforeGap}
                            onChange={(e) => setL6TableAnswers(v => ({ ...v, beforeGap: e.target.value }))}
                            className="w-full bg-black/60 border border-white/10 text-[#ebd7b5] p-1 rounded font-mono text-[9px] focus:border-[#c9a96e] outline-none"
                          />
                          <button 
                            onClick={() => {
                              setL6TableAnswers(v => ({ ...v, beforeGap: '超出约12倍' }));
                              playBellTone(180);
                            }}
                            className="text-[8px] bg-white/5 text-[#ebd7b5]/50 px-1 py-0.5 rounded shadow cursor-pointer block hover:bg-[#c9a96e]/10"
                          >
                            建议/填: 超出约12倍
                          </button>
                        </td>
                      </tr>

                      {/* Period 2 Row */}
                      <tr className="font-sans">
                        <td className="p-2 bg-black/20 font-serif text-[#ebd7b5] border-r border-[#c9a96e]/10">剥夺祭祖后<br /><span className="text-[8px] opacity-40">(前59-前49年)</span></td>
                        {/* Earn entry */}
                        <td className="p-2 border-r border-[#c9a96e]/10 space-y-1">
                          <input 
                            type="text"
                            placeholder="如 约10块"
                            value={l6TableAnswers.afterEarn}
                            onChange={(e) => setL6TableAnswers(v => ({ ...v, afterEarn: e.target.value }))}
                            className="w-full bg-black/60 border border-white/10 text-[#ebd7b5] p-1 rounded font-mono text-[9px] focus:border-[#c9a96e] outline-none"
                          />
                          <button 
                            onClick={() => {
                              setL6TableAnswers(v => ({ ...v, afterEarn: '约10块（但不得参与祭祀）' }));
                              playBellTone(140);
                            }}
                            className="text-[8px] bg-white/5 text-[#ebd7b5]/50 px-1 py-0.5 rounded shadow cursor-pointer block hover:bg-[#c9a96e]/10 text-ellipsis overflow-hidden whitespace-nowrap"
                          >
                            选择建议/填
                          </button>
                        </td>
                        {/* Store entry */}
                        <td className="p-2 border-r border-[#c9a96e]/10 space-y-1">
                          <input 
                            type="text"
                            placeholder="如 约265块"
                            value={l6TableAnswers.afterStore}
                            onChange={(e) => setL6TableAnswers(v => ({ ...v, afterStore: e.target.value }))}
                            className="w-full bg-black/60 border border-white/10 text-[#ebd7b5] p-1 rounded font-mono text-[9px] focus:border-[#c9a96e] outline-none"
                          />
                          <button 
                            onClick={() => {
                              setL6TableAnswers(v => ({ ...v, afterStore: '约265块' }));
                              playBellTone(160);
                            }}
                            className="text-[8px] bg-white/5 text-[#ebd7b5]/50 px-1 py-0.5 rounded shadow cursor-pointer block hover:bg-[#c9a96e]/10"
                          >
                            建议/填: 约265块
                          </button>
                        </td>
                        {/* Gap entry */}
                        <td className="p-2 space-y-1">
                          <input 
                            type="text"
                            placeholder="如 无法进献，囤积"
                            value={l6TableAnswers.afterGap}
                            onChange={(e) => setL6TableAnswers(v => ({ ...v, afterGap: e.target.value }))}
                            className="w-full bg-black/60 border border-white/10 text-[#ebd7b5] p-1 rounded font-mono text-[9px] focus:border-[#c9a96e] outline-none"
                          />
                          <button 
                            onClick={() => {
                              setL6TableAnswers(v => ({ ...v, afterGap: '无法进献，囤积' }));
                              playBellTone(190);
                            }}
                            className="text-[8px] bg-white/5 text-[#ebd7b5]/50 px-1 py-0.5 rounded shadow cursor-pointer block hover:bg-[#c9a96e]/10"
                          >
                            建议/填: 无法进献，囤积
                          </button>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              <button
                onClick={verifyL6Ledger}
                className="w-full mt-3 py-3.5 bg-[#c9a96e] hover:bg-[#ebd7b5] text-black font-extrabold text-xs uppercase tracking-widest rounded transition-all cursor-pointer shadow-lg hover:scale-[1.01]"
              >
                提交大司农金钱薄印证结算
              </button>
            </div>
          )}

          {/* Phase 4: Completed, showing final metrics, AI voice & 3 Questions interactive gateway */}
          {l6GameStep === 'completed' && (
            <div className="p-4 bg-gradient-to-b from-[#181512] to-[#110e0b] border border-[#ebd7b5]/20 rounded-xl space-y-5 animate-fade-in text-left">
              
              {/* Solved Ledger Display */}
              <div className="p-3.5 bg-emerald-950/25 border border-emerald-500/30 rounded-lg text-left space-y-1.5">
                <div className="flex items-center gap-1.5 text-emerald-400 text-xs font-bold uppercase">
                  <span>✦</span>
                  <span>大司农金钱通关结账平衡薄</span>
                </div>
                
                <p className="text-[11px] text-[#ebd7b5]/90 leading-relaxed font-sans">
                  <strong>AI 史学分析断语：</strong>
                  "被剥夺祭祖权利后，海昏侯即使想缴纳酎金也没资格了——所以这些黄金只能囤积在府中。但即便如此，他的黄金储量也远超正常列侯水平。这是一份用黄金封缄的、永远不准送到未央宫祖庙先人身旁的，被截断的刘氏子弟的叹息。"
                </p>
              </div>

              {/* Time Manager query description */}
              <div className="p-4 bg-amber-950/25 border border-amber-500/20 rounded-lg space-y-2">
                <span className="text-xs font-serif font-extrabold text-[#c9a96e] tracking-wider block">
                  🛡️ 时空管理者的究极疑问：
                </span>
                <p className="text-[11px] text-[#ebd7b5]/90 italic leading-relaxed">
                  "385块金饼，115公斤黄金，折算如今市价约合1.1亿元人民币。刘贺一个被废、受严酷监控耳目林立、终身不得赎返的列侯，怎么可能享有并持有如此惊人的黄金财富？这到底是他用来暗中买通关卡、图谋复辟不轨的军饷资金，还是仅仅由于无法上贡、迫不得已的时代绝境积淀？"
                </p>
                <span className="text-[10px] text-amber-500/70 font-bold block mt-3">
                  💡 档案特快：你可以就本关金饼之核心历史遗留，向时空管理者提出最多三个问题解决疑团：
                </span>
              </div>

              {/* Interactive Questionnaire gateway (3-Questions system) */}
              <div className="space-y-2 pt-2">
                <div className="flex justify-between items-center text-[10px] text-[#ebd7b5]/50">
                  <span>提问中心 (4道精选题库)</span>
                  <span className="font-extrabold text-[#c9a96e]">已提问：{l6QAsAsked.length} / 3</span>
                </div>

                <div className="space-y-2">
                  {[
                    {
                      id: 1,
                      q: "问题1：汉代列侯的正常收入是多少？",
                      a: "大司农档案：海昏侯食邑四千户，年收入约20万钱（折合黄金约50金）。按此计算，十年总收入约500金。385块金饼（每块约一斤）价值远超其合法收入。"
                    },
                    {
                      id: 2,
                      q: "问题2：这些金饼的来源是什么？",
                      a: "墨书分析显示，部分金饼标注“昌邑”字样，可能来自昌邑封地的积累。另有部分标注进献人姓名，可能是下属和地方官员的“贡献”。不排除有通过赏赐、继承等合法途径获得的。"
                    },
                    {
                      id: 3,
                      q: "问题3：囤积这么多黄金违法吗？",
                      a: "汉律并未规定列侯持有黄金的上限。但数量异常庞大时，可能引发朝廷关注。值得注意的是，汉宣帝从未因此事对刘贺采取行动——可能是在等待更明确的谋反证据。"
                    },
                    {
                      id: 4,
                      q: "问题4：其他列侯有多少黄金？",
                      a: "对比资料：同期列侯墓葬出土金饼通常在20-80块之间。海昏侯的385块是已发现列侯墓中数量最多的，超过第二名近5倍。这个差距显然不能用正常收入差异解释。"
                    }
                  ].map(qa => {
                    const isAsked = l6QAsAsked.includes(qa.id);
                    const disabledClick = l6QAsAsked.length >= 3 && !isAsked;

                    return (
                      <div key={qa.id} className="border border-white/5 bg-black/60 rounded-md overflow-hidden text-left">
                        <button
                          disabled={disabledClick}
                          onClick={() => {
                            if (isAsked) {
                              setL6QAsAsked(prev => prev.filter(x => x !== qa.id));
                            } else {
                              setL6QAsAsked(prev => [...prev, qa.id]);
                            }
                            playBellTone(280 + qa.id * 30);
                          }}
                          className={`w-full p-2.5 text-xs font-serif font-extrabold text-[#ebd7b5] flex justify-between items-center text-left transition-colors cursor-pointer ${
                            isAsked 
                              ? 'bg-amber-950/20 text-[#c9a96e]' 
                              : disabledClick 
                                ? 'opacity-30 cursor-not-allowed'
                                : 'hover:bg-white/5'
                          }`}
                        >
                          <span>{qa.q}</span>
                          <span className="text-[10px]">{isAsked ? '▲ 折叠回答' : '▼ 查看管理者案牒'}</span>
                        </button>

                        {isAsked && (
                          <div className="p-3 bg-[#16130f] border-t border-white/5 text-[11px] text-[#ebd7b5]/85 leading-relaxed font-sans animate-slide-down">
                            {qa.a}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Progress warning guard */}
              <div className="text-center pt-2">
                <span className="text-[10px] text-emerald-500 font-bold block">
                  ✓ 本关卡拼图线索已调取！金币解译分析载入成功。请继续收集物证碎片。
                </span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* LEVEL 7: GOLDEN_GRABBER_GAME */}
      {level.num === 7 && (
        <div className="bg-[#14120e] p-5 border border-[#c9a96e]/20 rounded-lg text-center relative overflow-hidden">
          
          <div className="flex justify-between items-center text-[10px] text-[#e8d5a3]/50 mb-3">
            <span>机械钩爪摇摆角：{Math.floor(l7HookAngle)}°</span>
            <span>黄金采集进度: {Object.keys(l7Captured).length}/3</span>
          </div>

          {/* Swinging crane mechanical arena */}
          <div className="w-full h-32 border-b border-[#c9a96e]/10 relative mb-4 bg-black/40 rounded-lg overflow-hidden">
            {/* Cable rope rendering */}
            <div 
              style={{ 
                transform: `rotate(${l7HookAngle}deg)`, 
                transformOrigin: 'top center',
                height: `${l7ClawDepth}px` 
              }}
              className="absolute top-0 left-1/2 w-0.5 bg-gradient-to-b from-[#c9a96e] to-[#6b5b3a] transition-all duration-75 z-10"
            >
              {/* Grab claw symbol */}
              <div className="absolute bottom-[-24px] left-[-22px] text-[#c9a96e] text-[40px] font-serif font-extrabold animate-pulse drop-shadow-[0_0_8px_rgba(201,169,110,0.8)]">
                {l7IsGrabbing ? '﹄' : '﹃'}
              </div>
            </div>

            {/* Target vectors hanging inside arena */}
            {!l7Captured['horse_gold'] && (
              <div className="absolute left-[20%] bottom-3 text-center animate-bounce">
                <span className="text-2xl block">🐴</span>
                <span className="text-[8px] text-amber-500 font-serif block">褭蹏金 (侧刻)</span>
              </div>
            )}
            
            {!l7Captured['gold_cake'] && (
              <div className="absolute left-[45%] bottom-5 text-center">
                <span className="text-xl block">🪙</span>
                <span className="text-[8px] text-amber-300 font-serif block">金饼 (大底)</span>
              </div>
            )}

            {!l7Captured['lin_gold'] && (
              <div className="absolute right-[20%] bottom-3 text-center animate-bounce">
                <span className="text-2xl block">🦄</span>
                <span className="text-[8px] text-amber-500 font-serif block">麟趾金 (侧刻)</span>
              </div>
            )}
          </div>

          {/* Collectible tiers stats */}
          <div className="grid grid-cols-3 gap-3 my-4">
            <div className={`p-3 border rounded-lg transition-all ${
              l7Captured['horse_gold'] 
                ? 'bg-[#c9a96e]/20 border-[#c9a96e] text-amber-300' 
                : 'bg-[#1c1813] border-white/10 opacity-45'
            }`}>
              <div className="text-lg">🐴</div>
              <div className="text-[10px] font-bold mt-1">褭蹏马蹄金 (捕获：{l7Captured['horse_gold'] ? '成功' : '未捕获'})</div>
            </div>

            <div className={`p-3 border rounded-lg transition-all ${
              l7Captured['gold_cake'] 
                ? 'bg-[#c9a96e]/20 border-[#c9a96e] text-amber-300' 
                : 'bg-[#1c1813] border-white/10 opacity-45'
            }`}>
              <div className="text-lg">🪙</div>
              <div className="text-[10px] font-bold mt-1">贡纳大金饼 (捕获：{l7Captured['gold_cake'] ? '成功' : '未捕获'})</div>
            </div>

            <div className={`p-3 border rounded-lg transition-all ${
              l7Captured['lin_gold'] 
                ? 'bg-[#c9a96e]/20 border-[#c9a96e] text-amber-300' 
                : 'bg-[#1c1813] border-white/10 opacity-45'
            }`}>
              <div className="w-8 h-8">
                <img src="/gold_hoof.png" alt="麟趾金" className="w-full h-full object-contain" />
              </div>
              <div className="text-[10px] font-bold mt-1">麟趾瑞兽金 (捕获：{l7Captured['lin_gold'] ? '成功' : '未捕获'})</div>
            </div>
          </div>

          <button
            onClick={triggerHook}
            disabled={l7IsGrabbing}
            className="w-full py-3 bg-gradient-to-r from-[#c9a96e] to-[#6b5b3a] text-black font-extrabold text-xs tracking-widest rounded-lg transition-all hover:scale-[1.01] active:scale-95 disabled:opacity-40"
          >
            {l7IsGrabbing ? '⚡ 锁轴发射索回索中...' : '🎯 瞄准发射重力合金钓索'}
          </button>
        </div>
      )}

      {/* LEVEL 8: KOUNZI_LACQUER_SCREEN - TRANSLATION TASK */}
      {level.num === 8 && (
        <div className="space-y-5 animate-fade-in">
          <div className="p-5 bg-[#14120e] border border-[#c9a96e]/20 rounded-xl relative overflow-hidden shadow-inner">
            <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/rice-paper-2.png')] opacity-10 mix-blend-overlay pointer-events-none" />
            <div className="flex items-center gap-3 mb-3 pb-2 border-b border-[#c9a96e]/10">
              <img src="/confucius_mirror.png" alt="孔子像漆衣镜" className="w-10 h-10 object-contain drop-shadow-[0_0_8px_rgba(201,169,110,0.4)]" />
              <span className="text-[10px] text-[#c9a96e] tracking-widest uppercase font-serif">《论语》竹简漆书原文勘核：</span>
            </div>
            <p className="text-xl md:text-2xl font-serif text-[#ebd7b5] leading-loose tracking-[0.15em] text-center px-4 py-6 font-bold shadow-sm">
              {level.translationData?.original || "孔子曰：弟子入则孝，出则悌，谨而信，泛爱众而亲仁。行有余力，则以学文。"}
            </p>
          </div>

          {!l8Submitted ? (
            <div className="space-y-4">
              <div className="space-y-2">
                <div className="flex justify-between items-center mb-1">
                  <label className="text-[11px] text-[#e8d5a3]/60 tracking-wider">第一步：将古文翻译为现代汉语译文</label>
                  <button 
                    onClick={() => {
                      setL8AiHelperOpen(!l8AiHelperOpen);
                      playBellTone(300);
                    }}
                    className="text-xs sm:text-sm font-bold text-amber-300 bg-gradient-to-r from-amber-900/60 to-orange-900/60 px-4 py-2 rounded-lg border border-amber-500/50 hover:from-amber-800/80 hover:to-orange-800/80 flex items-center justify-center gap-2.5 cursor-pointer transition-all shadow-[0_0_15px_rgba(217,119,6,0.4)] animate-pulse hover:animate-none hover:scale-105"
                  >
                    <img src="/time_manager.png" alt="时空管理者" className="w-6 h-6 object-contain rounded-md drop-shadow-md" />
                    召唤时空管理者解密
                  </button>
                </div>
                
                {l8AiHelperOpen && (
                  <div className="p-4 mb-3 bg-black/80 border-2 border-amber-500/40 rounded-lg text-xs md:text-sm text-[#ebd7b5]/90 space-y-3 animate-slide-down shadow-[0_0_20px_rgba(217,119,6,0.15)]">
                    <div className="font-bold text-amber-400 flex items-center gap-2 text-sm md:text-base border-b border-amber-500/30 pb-2">
                      <img src="/time_manager.png" alt="时空管理者" className="w-5 h-5 object-contain rounded-sm" />
                      时空管理者词法揭秘：
                    </div>
                    <ul className="space-y-1.5 pl-1">
                      <li>• “<span className="text-[#c9a96e] font-bold">入则孝，出则悌</span>”：<span className="opacity-80">入指在家，孝顺父母；出指在外，敬爱兄长。</span></li>
                      <li>• “<span className="text-[#c9a96e] font-bold">谨而信</span>”：<span className="opacity-80">做事谨慎，做人诚实守信。</span></li>
                      <li>• “<span className="text-[#c9a96e] font-bold">泛爱众而亲仁</span>”：<span className="opacity-80">博爱大众，并且亲近有仁德的人。</span></li>
                      <li>• “<span className="text-[#c9a96e] font-bold">行有余力，则以学文</span>”：<span className="opacity-80">如果做好了这些品德修养还有余力，就去学习文献典籍。</span></li>
                    </ul>
                  </div>
                )}
                
                <textarea 
                  className="w-full bg-[#1c1813] border border-[#c9a96e]/30 rounded-lg p-3 text-sm text-[#f0e9d8] min-h-[80px] focus:outline-none focus:border-[#c9a96e] transition-colors leading-relaxed placeholder:text-white/10"
                  placeholder="例如：孔子说：年轻人在家要孝顺父母..."
                  value={l8Translation}
                  onChange={e => setL8Translation(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <label className="text-[11px] text-[#e8d5a3]/60 tracking-wider">第二步：总结这段话传达的核心思想（刘贺试图借此明示什么心境？）</label>
                <textarea 
                  className="w-full bg-[#1c1813] border border-[#c9a96e]/30 rounded-lg p-3 text-sm text-[#f0e9d8] min-h-[80px] focus:outline-none focus:border-[#c9a96e] transition-colors leading-relaxed placeholder:text-white/10"
                  placeholder="提示：关于做人与做学问的优先级..."
                  value={l8CoreIdea}
                  onChange={e => setL8CoreIdea(e.target.value)}
                />
              </div>

              <button
                onClick={handleL8Submit}
                className="w-full py-3.5 bg-gradient-to-r from-[#c9a96e] to-[#6b5b3a] hover:from-[#ebd7b5] text-black font-extrabold text-sm tracking-widest rounded-lg transition-all hover:scale-[1.01] active:scale-95 cursor-pointer uppercase shadow-lg"
              >
                📝 提交释文，勘验古镜
              </button>
            </div>
          ) : (
            <div className="space-y-4 animate-slide-down">
              <div className="p-4 bg-emerald-950/20 border border-emerald-500/30 rounded-lg">
                <span className="text-[11px] text-emerald-400 font-bold block mb-2">【大司农参考译文比对】</span>
                <p className="text-sm text-[#ebd7b5] leading-relaxed mb-4 pb-4 border-b border-white/5">
                  <span className="text-white/40 text-xs mr-2">译文：</span>
                  {level.translationData?.referenceTranslation}
                </p>
                <p className="text-sm text-[#ebd7b5] leading-relaxed">
                  <span className="text-white/40 text-xs mr-2">核心思想：</span>
                  {level.translationData?.referenceCoreIdea}
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* LEVEL 9: LOST_QI_LUN_SCROLL */}
      {level.num === 9 && (
        <div className="space-y-4">
          <span className="text-[10px] text-[#e8d5a3]/40 tracking-widest uppercase block mb-2 font-sans">
            对勘失传齐论语《知道篇》与通行鲁论版：
          </span>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
            {/* Bamboo left elements */}
            <div className="space-y-3">
              <div className="flex items-center gap-2 mb-1">
                <img src="/qilun_bamboo.png" alt="齐论竹简" className="w-8 h-8 object-contain" />
                <span className="text-[10px] text-amber-500 font-bold">【齐论语·出土竹简原文】</span>
              </div>
              {l9BambooLefts.map((text, idx) => {
                const bMatched = l9Matches[idx];
                const bSelected = l9SelectedLeftIdx === idx;
                return (
                  <button
                    key={idx}
                    onClick={() => handleL9SelectLeft(idx)}
                    disabled={bMatched}
                    className={`w-full p-4 border text-left text-xs font-serif rounded-lg transition-all cursor-pointer relative ${
                      bMatched
                        ? 'bg-emerald-950/10 border-emerald-500/10 text-emerald-400/40 line-through'
                        : bSelected
                          ? 'bg-[#c9a96e]/20 border-[#c9a96e] text-white shadow'
                          : 'bg-[#14120e] hover:bg-[#201d17] border-[#c9a96e]/25 text-[#ebd7b5] leading-relaxed'
                    }`}
                  >
                    {/* Bamboo vertical slats shape decor */}
                    <div className="absolute left-1 top-0 bottom-0 w-[1.5px] bg-[#c9a96e]/20" />
                    <div className="absolute right-1 top-0 bottom-0 w-[1.5px] bg-[#c9a96e]/20" />
                    <span className="pl-3 block font-serif tracking-widest">{text}</span>
                  </button>
                );
              })}
            </div>

            {/* Vernacular rights translation boxes */}
            <div className="space-y-3">
              <span className="text-[10px] text-[#c9a96e] font-bold block mb-1">【后世白话文释经版本】</span>
              {l9VernacularRights.map((item, idx) => {
                const bMatched = l9Matches[item.matchIdx];
                return (
                  <button
                    key={idx}
                    onClick={() => handleL9SelectRight(item.matchIdx)}
                    disabled={bMatched || l9SelectedLeftIdx === null}
                    className={`w-full p-3 border text-left text-xs rounded-lg transition-all cursor-pointer leading-relaxed ${
                      bMatched
                        ? 'bg-emerald-950/20 border-emerald-500/30 text-emerald-300 font-bold line-through'
                        : l9SelectedLeftIdx === null
                          ? 'bg-black/20 border-white/5 opacity-40'
                          : 'bg-[#14120e] hover:bg-[#631d1d]/20 border-[#c9a96e]/20 text-[#ebd7b5]'
                    }`}
                  >
                    💡 {item.text} {bMatched && "✓ 勘合"}
                  </button>
                );
              })}
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
