import React, { useState, useEffect, useRef } from 'react';
import { Level, Shard, GameProfile } from '../types';
import MiniGame from './MiniGame';
import ShardSelector from './ShardSelector';
import AiCompanion from './AiCompanion';
import { MapPin, ArrowRight, ArrowLeft, RefreshCw, BookOpen, Clock, HelpCircle, CheckCircle, GripVertical, Music, Volume2, ShieldAlert, Sparkles } from 'lucide-react';

interface LevelScreenProps {
  key?: any;
  level: Level;
  levelIndex: number;
  profile: GameProfile;
  selfieImage?: string | null;
  selectedShards: number[];
  onToggleShard: (lvlIdx: number, shard: Shard) => void;
  onConfirmShards: (lvlIdx: number) => void;
  onFinishLevel: () => void;
  chatHistory: { role: 'user' | 'assistant'; text: string }[];
  onAddChatMessage: (message: { role: 'user' | 'assistant'; text: string }) => void;
}

export default function LevelScreen({
  level,
  levelIndex,
  profile,
  selfieImage,
  selectedShards,
  onToggleShard,
  onConfirmShards,
  onFinishLevel,
  chatHistory,
  onAddChatMessage
}: LevelScreenProps) {
  const lvl1ScrollContainerRef = useRef<HTMLDivElement | null>(null);
  const lvl2ScrollContainerRef = useRef<HTMLDivElement | null>(null);
  const lvl3ScrollContainerRef = useRef<HTMLDivElement | null>(null);

  const [subStep, setSubStep] = useState<'discover' | 'info' | 'puzzle' | 'shards' | 'chat'>('discover');
  const [isScanning, setIsScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [scanCompleted, setScanCompleted] = useState(false);
  const [showHintBox, setShowHintBox] = useState(false);

  // Physical AR Camera state/refs
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hasCamera, setHasCamera] = useState<boolean>(false);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);

  // AI Voice states and Speech Synthesis controls
  const [isPlayingVoice, setIsPlayingVoice] = useState<boolean>(true);
  const [currentlySpeakingText, setCurrentlySpeakingText] = useState<string | null>(null);

  // Cross-level game & search search-clues/hints
  const [lvl2GameHintRequested, setLvl2GameHintRequested] = useState<boolean>(false);
  const [lvl3GameHintRequested, setLvl3GameHintRequested] = useState<boolean>(false);
  const [lvl4HintRequested, setLvl4HintRequested] = useState<boolean>(false);
  const [lvl4GameHintRequested, setLvl4GameHintRequested] = useState<boolean>(false);
  const [lvl5GameHintRequested, setLvl5GameHintRequested] = useState<boolean>(false);
  const [lvl6HintRequested, setLvl6HintRequested] = useState<boolean>(false);
  const [lvl6GameHintRequested, setLvl6GameHintRequested] = useState<boolean>(false);
  const [lvl7HintRequested, setLvl7HintRequested] = useState<boolean>(false);
  const [lvl7GameHintRequested, setLvl7GameHintRequested] = useState<boolean>(false);

  // Speech synthesis engine for the immersive AI Voice companions
  const playVoice = (text: string) => {
    try {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        
        // Clean out specific symbols/brackets for cleaner reading
        const cleanedText = text
          .replace(/【[^】]+】/g, '')
          .replace(/[“”（）()[\]{}""'']/g, '')
          .replace(/of/gi, '的')
          .trim();

        // Android TTS limit & Queue fix: split by punctuation and play SEQUENTIALLY
        const chunks = cleanedText.match(/[^。！？；!?;\n]+[。！？；!?;\n]?/g) || [cleanedText];
        const validChunks = chunks.map(c => c.trim()).filter(c => c.length > 0);

        if (validChunks.length === 0) return;

        const voices = window.speechSynthesis.getVoices();
        const zhVoice = voices.find(v => v.lang === 'zh-CN' || v.lang.includes('zh'));

        setCurrentlySpeakingText(text);

        let currentChunkIndex = 0;

        const playNextChunk = () => {
          if (currentChunkIndex >= validChunks.length) {
            setCurrentlySpeakingText(null);
            return;
          }

          const chunk = validChunks[currentChunkIndex];
          const utterance = new SpeechSynthesisUtterance(chunk);
          utterance.lang = 'zh-CN';
          utterance.rate = 0.95;
          utterance.pitch = 0.95;

          if (zhVoice) {
            utterance.voice = zhVoice;
          }

          utterance.onend = () => {
            currentChunkIndex++;
            playNextChunk();
          };

          utterance.onerror = (e) => {
            console.warn("Speech chunk error", e);
            currentChunkIndex++;
            playNextChunk(); // Skip broken chunk and continue
          };

          // Protect utterance from aggressive Android garbage collection by attaching to window
          (window as any).__utterance = utterance;

          window.speechSynthesis.speak(utterance);
        };

        playNextChunk();
      }
    } catch (e) {
      console.warn("Speech synthesis error", e);
    }
  };




  const stopVoice = () => {
    try {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    } catch (e) {}
    setCurrentlySpeakingText(null);
  };

  // Stop speaker audio on cleanup / component unload / page switch
  useEffect(() => {
    return () => {
      stopVoice();
    };
  }, []);



  // ===================================
  // LEVEL 1 SPECIFIC CUSTOM 7-STEP FLOW
  // ===================================
  const [lvl1Step, setLvl1Step] = useState<number>(1);
  const [lvl1HintRequested, setLvl1HintRequested] = useState<boolean>(false);
  const [lvl1Scanned1, setLvl1Scanned1] = useState<boolean>(false);
  const [lvl1Scanned2, setLvl1Scanned2] = useState<boolean>(false);
  const [lvl1Scanning, setLvl1Scanning] = useState<boolean>(false);
  const [lvl1ScanProgress, setLvl1ScanProgress] = useState<number>(0);
  const [lvl1ScanTarget, setLvl1ScanTarget] = useState<'seal1' | 'seal2'>('seal1');
  
  // Custom sorting cards (shuffled initial order)
  const [lvl1Timeline, setLvl1Timeline] = useState<string[]>(['皇帝', '海昏侯', '昌邑王', '平民']);
  const lvl1TimelineCorrectOrder = ['昌邑王', '皇帝', '平民', '海昏侯'];
  const [lvl1SortingMessage, setLvl1SortingMessage] = useState<string | null>(null);
  const [lvl1TimelineCorrect, setLvl1TimelineCorrect] = useState<boolean>(false);
  const [lvl1ShowRulesHint, setLvl1ShowRulesHint] = useState<boolean>(false);
  const [draggedL1Index, setDraggedL1Index] = useState<number | null>(null);
  const [dragOverL1Index, setDragOverL1Index] = useState<number | null>(null);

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
    
    const list = [...lvl1Timeline];
    const item = list[draggedL1Index];
    list.splice(draggedL1Index, 1);
    list.splice(targetIdx, 0, item);
    setLvl1Timeline(list);
    
    setDraggedL1Index(null);
    setDragOverL1Index(null);
    playPulseSound(340 + targetIdx * 40);
  };

  const handleL1DragEnd = () => {
    setDraggedL1Index(null);
    setDragOverL1Index(null);
  };

  // Q&As preset
  const [lvl1QuestionsAsked, setLvl1QuestionsAsked] = useState<number[]>([]);
  const [lvl1CustomQuery, setLvl1CustomQuery] = useState<string>('');
  const [lvl1CustomAnswers, setLvl1CustomAnswers] = useState<{q: string, a: string}[]>([]);
  const [lvl1AiTyping, setLvl1AiTyping] = useState<boolean>(false);

  // ===================================
  // LEVEL 2 SPECIFIC CUSTOM 7-STEP FLOW
  // ===================================
  const [lvl2Step, setLvl2Step] = useState<number>(1);
  const [lvl2HintRequested, setLvl2HintRequested] = useState<boolean>(false);
  const [lvl2Scanned1, setLvl2Scanned1] = useState<boolean>(false); // 锺
  const [lvl2Scanned2, setLvl2Scanned2] = useState<boolean>(false); // 鼎
  const [lvl2Scanned3, setLvl2Scanned3] = useState<boolean>(false); // 甗
  const [lvl2Scanning, setLvl2Scanning] = useState<boolean>(false);
  const [lvl2ScanProgress, setLvl2ScanProgress] = useState<number>(0);
  const [lvl2ScanTarget, setLvl2ScanTarget] = useState<'zhong' | 'ding' | 'yan'>('zhong');
  
  const [lvl2PuzzleCorrect, setLvl2PuzzleCorrect] = useState<boolean>(false);
  const [lvl2QuestionsAsked, setLvl2QuestionsAsked] = useState<number[]>([]);
  const [lvl2CustomQuery, setLvl2CustomQuery] = useState<string>('');
  const [lvl2CustomAnswers, setLvl2CustomAnswers] = useState<{q: string, a: string}[]>([]);
  const [lvl2AiTyping, setLvl2AiTyping] = useState<boolean>(false);

  // ===================================
  // LEVEL 3 SPECIFIC CUSTOM 7-STEP FLOW
  // ===================================
  const [lvl3Step, setLvl3Step] = useState<number>(1);
  const [lvl3HintRequested, setLvl3HintRequested] = useState<boolean>(false);
  const [lvl3Scanned1, setLvl3Scanned1] = useState<boolean>(false); // 雁鱼灯
  const [lvl3Scanning, setLvl3Scanning] = useState<boolean>(false);
  const [lvl3ScanProgress, setLvl3ScanProgress] = useState<number>(0);
  
  const [lvl3QuestionsAsked, setLvl3QuestionsAsked] = useState<number[]>([]);
  const [lvl3CustomQuery, setLvl3CustomQuery] = useState<string>('');
  const [lvl3CustomAnswers, setLvl3CustomAnswers] = useState<{q: string, a: string}[]>([]);
  const [lvl3AiTyping, setLvl3AiTyping] = useState<boolean>(false);
  
  const [smokeVelocity, setSmokeVelocity] = useState<number>(30); // Slider control for smoke density/speed
  const [lvl3SelectedAnswers, setLvl3SelectedAnswers] = useState<(number | null)[]>([null, null, null]);
  const [lvl3PuzzleCorrect, setLvl3PuzzleCorrect] = useState<boolean>(false);
  const [lvl3ShowExplain, setLvl3ShowExplain] = useState<boolean>(false);

  // Spotlight active interactive coordinates and tracking States for Hotspot B
  const [spotlightPos, setSpotlightPos] = useState<{x: number, y: number}>({ x: 35, y: 55 });
  const [spottedLamp, setSpottedLamp] = useState<boolean>(false);
  const [spottedNeck, setSpottedNeck] = useState<boolean>(false);
  const [spottedBelly, setSpottedBelly] = useState<boolean>(false);
  const [spottedWater, setSpottedWater] = useState<boolean>(false);

  const handleSpotlightMove = (e: React.MouseEvent<HTMLDivElement> | React.TouchEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    let clientX = 0, clientY = 0;
    if ('touches' in e) {
      if (e.touches.length === 0) return;
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = e.clientX;
      clientY = e.clientY;
    }
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    
    // Convert to percentage bounds
    const xPercent = Math.max(0, Math.min(100, (x / rect.width) * 100));
    const yPercent = Math.max(0, Math.min(100, (y / rect.height) * 100));
    setSpotlightPos({ x: xPercent, y: yPercent });

    // Check overlap with target zones
    // Lamp Tray: near 28% - 46% x, 40% - 62% y
    if (xPercent >= 22 && xPercent <= 48 && yPercent >= 38 && yPercent <= 64) {
      if (!spottedLamp) {
        setSpottedLamp(true);
        playPulseSound(400);
      }
    }
    // Goose Neck: near 44% - 64% x, 18% - 45% y
    if (xPercent >= 42 && xPercent <= 66 && yPercent >= 16 && yPercent <= 48) {
      if (!spottedNeck) {
        setSpottedNeck(true);
        playPulseSound(430);
      }
    }
    // Goose Belly: near 50% - 74% x, 50% - 74% y
    if (xPercent >= 48 && xPercent <= 76 && yPercent >= 48 && yPercent <= 74) {
      if (!spottedBelly) {
        setSpottedBelly(true);
        playPulseSound(460);
      }
    }
    // Water Container: near 50% - 74% x, 75% - 94% y
    if (xPercent >= 48 && xPercent <= 76 && yPercent >= 74 && yPercent <= 95) {
      if (!spottedWater) {
        setSpottedWater(true);
        playPulseSound(500);
      }
    }
  };

  const snapToSpot = (spot: 'lamp' | 'neck' | 'belly' | 'water') => {
    if (spot === 'lamp') {
      setSpotlightPos({ x: 35, y: 55 });
      setSpottedLamp(true);
    } else if (spot === 'neck') {
      setSpotlightPos({ x: 54, y: 32 });
      setSpottedNeck(true);
    } else if (spot === 'belly') {
      setSpotlightPos({ x: 62, y: 65 });
      setSpottedBelly(true);
    } else if (spot === 'water') {
      setSpotlightPos({ x: 62, y: 84 });
      setSpottedWater(true);
    }
    playPulseSound(550);
  };

  const lvl4ScrollContainerRef = useRef<HTMLDivElement | null>(null);
  const lvl5ScrollContainerRef = useRef<HTMLDivElement | null>(null);

  // ===================================
  // LEVEL 5 SPECIFIC CUSTOM 7-STEP FLOW
  // ===================================
  const [lvl5Step, setLvl5Step] = useState<number>(1);
  const [lvl5HintRequested, setLvl5HintRequested] = useState<boolean>(false);
  const [lvl5Scanned, setLvl5Scanned] = useState<boolean>(false);
  const [lvl5Scanning, setLvl5Scanning] = useState<boolean>(false);
  const [lvl5ScanProgress, setLvl5ScanProgress] = useState<number>(0);

  const [lvl5QuestionsAsked, setLvl5QuestionsAsked] = useState<number[]>([]);
  const [lvl5CustomQuery, setLvl5CustomQuery] = useState<string>('');
  const [lvl5CustomAnswers, setLvl5CustomAnswers] = useState<{q: string, a: string}[]>([]);
  const [lvl5AiTyping, setLvl5AiTyping] = useState<boolean>(false);

  // Level 5 gameplay states
  const [lvl5PlayHistory, setLvl5PlayHistory] = useState<string[]>([]);
  const [lvl5Difficulty, setLvl5Difficulty] = useState<'easy' | 'normal' | 'hard'>('easy');
  const [lvl5CorrectCount, setLvl5CorrectCount] = useState<number>(0);
  const [lvl5IsFinished, setLvl5IsFinished] = useState<boolean>(false);
  const [lvl5Feedback, setLvl5Feedback] = useState<{ success: boolean; text: string } | null>(null);

  // Level 5 supplementary variables
  const L5_TARGET_SEQUENCE = ['角', '角', '徵', '羽', '宫', '宫', '羽', '徵'];
  const l5Bells = [
    { note: '宫', num: '1', name: 'Gong', freq: 1046.50 }, // C6
    { note: '商', num: '2', name: 'Shang', freq: 1174.66 }, // D6
    { note: '角', num: '3', name: 'Jue', freq: 659.25 },   // E5
    { note: '清角', num: '4', name: 'Chih', freq: 698.46 }, // F5
    { note: '徵', num: '5', name: 'Zhi', freq: 783.99 },   // G5
    { note: '羽', num: '6', name: 'Yu', freq: 880.00 },    // A5
    { note: '变宫', num: '7', name: 'Bian', freq: 987.77 }  // B5
  ];
  const lvl5QAs = [
    {
      q: "海昏侯墓的编钟有什么僭越之处？",
      a: "🚫 礼制僭越。列侯仅可悬挂二堵，海昏侯墓悬挂了三堵，属王级规制。",
      voice: "海昏侯墓出土了两套青铜编钟，共14件。其悬挂的钟架长达三堵，属于诸侯王以上级别。而刘贺的法定身份只是‘列侯’，列侯理应只能悬挂左右二堵。这是在音乐礼仪制度上的彻底僭越。"
    },
    {
      q: "宣帝安插了诸多密探，为何不就此弹劾刘贺？",
      a: "👁️ 并非军机。雅乐不构成谋反实质，宣帝或许视其为玩物丧志。",
      voice: "因为乐悬陈列属于内宅深闺之雅好，且礼乐活动并非招兵买马的军事谋反，并不直接威胁王权。朝廷可能认为这只是刘贺玩物丧志、精神寄托的一种表现，不值得以此借口迫害功臣遗属。"
    },
    {
      q: "编钟背后的音乐造诣如何？",
      a: "🎵 极高修养。陪葬乐器保存完好音律精准，刘贺绝非俗瘿荒诞之辈。",
      voice: "刘贺不仅在墓中陪葬了这套诸侯王级编钟，还出土了数套漆瑟、大型编磬。出土编钟至今仍音律完美，佐证了刘贺拥有极高的古雅音乐造诣与艺术修养，非一介俗瘿荒诞之辈。"
    }
  ];

  // ===================================
  // LEVEL 7 SPECIFIC CUSTOM 7-STEP FLOW
  // ===================================
  const [lvl7Step, setLvl7Step] = useState<number>(1);
  const [lvl7Scanned, setLvl7Scanned] = useState<boolean>(false);
  const [lvl7Scanning, setLvl7Scanning] = useState<boolean>(false);
  const [lvl7ScanProgress, setLvl7ScanProgress] = useState<number>(0);

  // Hook details for gold miner minigame
  const [lvl7HookAngle, setLvl7HookAngle] = useState<number>(0);
  const [lvl7HookStatus, setLvl7HookStatus] = useState<'swinging' | 'extending' | 'retracting' | 'grabbing'>('swinging');
  const [lvl7HookLength, setLvl7HookLength] = useState<number>(0);
  const [lvl7GrabbingIndex, setLvl7GrabbingIndex] = useState<number | null>(null);
  const [lvl7SwingDir, setLvl7SwingDir] = useState<number>(1); // 1 = right, -1 = left

  // Targets state
  const [lvl7Targets, setLvl7Targets] = useState([
    { id: 0, x: 110, y: 110, radius: 24, name: '褭蹏金（马蹄金）', type: 'horse', grabbed: false, currentX: 110, currentY: 110 },
    { id: 1, x: 290, y: 190, radius: 24, name: '麟趾金', type: 'unicorn', grabbed: false, currentX: 290, currentY: 190 },
    { id: 2, x: 200, y: 280, radius: 28, name: '普通金饼', type: 'cake', grabbed: false, currentX: 200, currentY: 280 },
    { id: 3, x: 80, y: 190, radius: 20, name: '沉重淤泥石', type: 'rock', grabbed: false, currentX: 80, currentY: 190 },
    { id: 4, x: 310, y: 110, radius: 18, name: '散碎青铜', type: 'rock', grabbed: false, currentX: 310, currentY: 110 },
    { id: 5, x: 150, y: 210, radius: 36, name: '巨型花岗岩', type: 'heavy_rock', grabbed: false, currentX: 150, currentY: 210 },
    { id: 6, x: 340, y: 270, radius: 25, name: '废弃陶片', type: 'rock', grabbed: false, currentX: 340, currentY: 270 },
    { id: 7, x: 90, y: 270, radius: 22, name: '散落五铢钱', type: 'small_gold', grabbed: false, currentX: 90, currentY: 270 }
  ]);
  const [lvl7GrabOrderedCount, setLvl7GrabOrderedCount] = useState<number>(0);
  const [lvl7MinerSolved, setLvl7MinerSolved] = useState<boolean>(false);
  const [lvl7MinerFeedback, setLvl7MinerFeedback] = useState<string | null>(null);

  // Puzzle / Jigsaw details
  const [lvl7PuzzleSolved, setLvl7PuzzleSolved] = useState<boolean>(false);
  const [lvl7PuzzleTiles, setLvl7PuzzleTiles] = useState<number[]>([1, 4, 0, 7, 3, 5, 2, 6, 8]); // Shuffled 3x3 tiles
  const [lvl7SelectedTileIdx, setLvl7SelectedTileIdx] = useState<number | null>(null);

  // Q&A and Chat Section
  const [lvl7QuestionsAsked, setLvl7QuestionsAsked] = useState<number[]>([]);
  const [lvl7CustomQuery, setLvl7CustomQuery] = useState<string>('');
  const [lvl7CustomAnswers, setLvl7CustomAnswers] = useState<{q: string, a: string}[]>([]);
  const [lvl7AiTyping, setLvl7AiTyping] = useState<boolean>(false);

  const lvl7QAs = [
    {
      q: "汉武帝为什么要铸造马蹄金和麟趾金？",
      a: "🌟 协瑞兆吉。武帝得天马与麒麟，故改金币形制赏赐诸侯以示恩宠。",
      voice: "据《汉书》记载，太始二年武帝“更黄金为麟趾褭蹏，以协瑞焉”——因获得天马和麒麟，认为是大瑞之兆，故改革金币形制赏赐诸侯。这本质上是帝王展示权威和恩宠的手段。"
    },
    {
      q: "海昏侯的马蹄金数量是否正常？",
      a: "💼 数量正常。此乃第一代昌邑王受武帝赏赐之物，异常的是被完好保留至今。",
      voice: "赏赐记录显示，昌邑哀王刘髆作为武帝之子，获得赏赐较多。刘贺继承后，这批金器成为家族遗产。数量本身不异常——异常的是他如此完整地保留了下来。"
    },
    {
      q: "保留祖传金器有什么政治含义吗？",
      a: "👑 执拗留恋。虽是臣子本分，但也暴露出对昔日皇族荣耀的极度不舍。",
      voice: "这是一个双面证据：一方面，保留皇帝赏赐是臣子本分；另一方面，如此精心保管并且精心用丝织金囊存放，说明刘贺在幽暗失意中，对昔日昌邑家族的皇族荣耀具有极强的执拗留恋。"
    },
    {
      q: "刘贺对自己的列侯身份满意吗？",
      a: "🛡️ 隐居避世。显然不甘心，但毫无政治动作，处于极度的自我保护中。",
      voice: "综合多方信息来看，刘贺对自己从皇帝到列侯的降级显然不甘心。但他采取的态度似乎是“隐居避世”而非“积极反抗”。他在海昏十年间，没有与朝臣或外藩往来——更像是在自我保护。"
    }
  ];

  // ===================================
  // LEVEL 6 SPECIFIC CUSTOM 7-STEP FLOW
  // ===================================
  const lvl6ScrollContainerRef = useRef<HTMLDivElement | null>(null);
  const [lvl6Step, setLvl6Step] = useState<number>(1);
  const [lvl6Scanned, setLvl6Scanned] = useState<boolean>(false);
  const [lvl6Scanning, setLvl6Scanning] = useState<boolean>(false);
  const [lvl6ScanProgress, setLvl6ScanProgress] = useState<number>(0);

  // Active indices for magnified gold cakes (from 0 to 4 correspond to the list of 5 gold cakes)
  const [lvl6SelectedGoldCake, setLvl6SelectedGoldCake] = useState<number | null>(null);

  // Puzzle stage
  const [lvl6GameStage, setLvl6GameStage] = useState<'sort' | 'classify' | 'compare' | 'done'>('sort');

  const initialGoldCakesList = [
    { id: 'cake-2', name: '元康二年墨书金饼', yearText: '元康二年 (前64年)', period: 'before', desc: '墨书字样极其工整：“昌邑十一月辛巳，贺酎金...”，属承袭宗庙之盛礼。', yearNum: 64 },
    { id: 'cake-4', name: '元康三年墨书金饼', yearText: '元康三年 (前63年)', period: 'before', desc: '墨书字样：“元康三年九月，海昏侯贺...”，当年九月即因政见被罢免祭祖权之始。', yearNum: 63 },
    { id: 'cake-5', name: '神爵二年墨书金饼', yearText: '神爵二年 (前60年)', period: 'after', desc: '字迹墨书：“神爵二年...”，代表遭废降封为海昏侯三年后，财币有增无减。', yearNum: 60 },
    { id: 'cake-1', name: '五凤二年墨书金饼', yearText: '五凤二年 (前56年)', period: 'after', desc: '墨书写着：“海昏侯臣贺酎金五凤二年...”，虽积存此币却无由上缴帝京。', yearNum: 56 },
    { id: 'cake-3', name: '甘露三年墨书金饼', yearText: '甘露三年 (前51年)', period: 'after', desc: '墨书载有：“甘露三年，豫章大守臣寿...”，乃是刘贺病逝前不久的囤金。', yearNum: 51 },
  ];
  
  // Sorted items container
  const [lvl6SortedList, setLvl6SortedList] = useState<typeof initialGoldCakesList>([]);
  // Classified items container
  const [lvl6ClassifiedBefore, setLvl6ClassifiedBefore] = useState<string[]>([]); // holds ids of cakes classified into before
  const [lvl6ClassifiedAfter, setLvl6ClassifiedAfter] = useState<string[]>([]);  // holds ids of cakes classified into after

  const [lvl6InputActual, setLvl6InputActual] = useState<string>('');
  const [lvl6InputRequired, setLvl6InputRequired] = useState<string>('');
  const [lvl6ComparisonSolved, setLvl6ComparisonSolved] = useState<boolean>(false);
  const [lvl6CalculatorFeedback, setLvl6CalculatorFeedback] = useState<string | null>(null);

  // Q&A and Chat Section
  const [lvl6QuestionsAsked, setLvl6QuestionsAsked] = useState<number[]>([]);
  const [lvl6CustomQuery, setLvl6CustomQuery] = useState<string>('');
  const [lvl6CustomAnswers, setLvl6CustomAnswers] = useState<{q: string, a: string}[]>([]);
  const [lvl6AiTyping, setLvl6AiTyping] = useState<boolean>(false);

  const lvl6QAs = [
    {
      q: "汉代列侯的正常收入是多少？",
      a: "💰 远超上限。海昏侯十年合法收入约500金，出土却多达385斤（约1000斤黄金量）。",
      voice: "大司农档案：海昏侯年收入正常约为50金。十年总收入约500金。而刘贺随葬出土多达385金，每块足重一斤，如此巨额财富，远胜其合法岁入累积上限。"
    },
    {
      q: "这些金饼的来源是什么？",
      a: "📜 三重来源：昌邑国遗产、旧部私奉、以及昔日为帝为王时的赏赐。",
      voice: "金饼墨书表明：部分是继承自生父的第一代昌邑国遗产；部分是旧部的忠心私奉；还有昔日登基为帝、在位27天内甚至之前为王时的中央厚重赏赐。"
    },
    {
      q: "囤积这么多黄金违法吗？",
      a: "⚖️ 汉律未限，但极其敏感。数额离奇往往是大逆谋反的最直接资金辅证。",
      voice: "《大汉律令》并未设限列侯持金总额。但数额离奇往往是谋反资金辅证。宣帝始终未对金饼资产展开调查，也显示了宣帝对这笔被剥夺宗庙权后无法进献而滞留积压的老账心知肚明。"
    },
    {
      q: "其他列侯有多少黄金？",
      a: "👑 绝无仅有。寻常列侯仅20至80块，385块暗示了数代封国财富的聚合。",
      voice: "汉墓发掘对比数据清晰：寻常列侯葬身之所，金饼数量一般仅在20至80块之间。刘贺的385块在汉代列侯大墓中是绝无仅有的冠军！这说明其中暗藏了数代封国财富的聚合。"
    }
  ];

  const playBeautifulBell = (baseFreq: number) => {
    try {
      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioContext();
      
      const playOsc = (freq: number, type: OscillatorType, vol: number, decay: number) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, ctx.currentTime);
        gain.gain.setValueAtTime(vol, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + decay);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + decay);
      };

      // Additive synthesis for a rich bronze bell sound
      playOsc(baseFreq, 'sine', 0.6, 2.5);
      playOsc(baseFreq * 2, 'sine', 0.2, 2.0);
      playOsc(baseFreq * 2.4, 'sine', 0.1, 1.5);
      playOsc(baseFreq * 3, 'triangle', 0.05, 1.0);
    } catch (e) {}
  };

  const handleLvl5BellClick = (bell: { note: string; freq: number }) => {
    // Play Rich Bell Sound
    playBeautifulBell(bell.freq);
    
    // Check if the clicked bell matches the expected note in the sequence
    const expectedNote = L5_TARGET_SEQUENCE[lvl5CorrectCount];
    if (bell.note === expectedNote) {
      const nextCount = lvl5CorrectCount + 1;
      setLvl5CorrectCount(nextCount);
      setLvl5Feedback({ success: true, text: `✓ 妙哉！成功合律敲击 “${bell.note}” 音！` });
      
      if (nextCount === L5_TARGET_SEQUENCE.length) {
        setLvl5IsFinished(true);
        setLvl5Feedback({ success: true, text: `🎉 雅乐《茉莉花》曲终收律！编钟震荡回荡！由于五声音谐完全是王爵级别，您发现了刘贺僭越礼乐的直接铁证！` });
      }
    } else {
      // In hard mode, clicking the wrong bell resets progress to be highly challenging! In other modes, it just tells you wrong
      if (lvl5Difficulty === 'hard') {
        setLvl5CorrectCount(0);
        setLvl5Feedback({ success: false, text: `❌ 节奏出轴！在【困难模式】下，点错 “${bell.note}” 将会导致古调全线崩断，清零重敲！` });
      } else {
        setLvl5Feedback({ success: false, text: `❌ 律差错音！期望下一个音是 “${expectedNote}”，而敲击音为 “${bell.note}”。` });
      }
    }
  };

  // ===================================
  // LEVEL 4 SPECIFIC CUSTOM 7-STEP FLOW
  // ===================================
  const [lvl4Step, setLvl4Step] = useState<number>(1);
  const [lvl4Scanned, setLvl4Scanned] = useState<boolean>(false);
  const [lvl4Scanning, setLvl4Scanning] = useState<boolean>(false);
  const [lvl4ScanProgress, setLvl4ScanProgress] = useState<number>(0);
  
  const [lvl4QuestionsAsked, setLvl4QuestionsAsked] = useState<number[]>([]);
  const [lvl4CustomQuery, setLvl4CustomQuery] = useState<string>('');
  const [lvl4CustomAnswers, setLvl4CustomAnswers] = useState<{q: string, a: string}[]>([]);
  const [lvl4AiTyping, setLvl4AiTyping] = useState<boolean>(false);

  // Cooking state
  const [cookedTaro, setCookedTaro] = useState<boolean>(false);
  const [cookedWine, setCookedWine] = useState<boolean>(false);
  const [cookedElixir, setCookedElixir] = useState<boolean>(false);
  
  const [selectedTarget, setSelectedTarget] = useState<'taro' | 'wine' | 'elixir'>('taro');
  const [lvl4Placements, setLvl4Placements] = useState<string[]>([]);
  const [lvl4FireSlider, setLvl4FireSlider] = useState<number>(50);
  const [lvl4Feedback, setLvl4Feedback] = useState<{success: boolean; text: string} | null>(null);
  useEffect(() => {
    // Determine the current step based on levelIndex
    const currentStep =
      levelIndex === 0 ? lvl1Step :
      levelIndex === 1 ? lvl2Step :
      levelIndex === 2 ? lvl3Step :
      levelIndex === 3 ? lvl4Step :
      levelIndex === 4 ? lvl5Step :
      levelIndex === 5 ? lvl6Step :
      levelIndex === 6 ? lvl7Step :
      levelIndex === 7 ? 1 :
      levelIndex === 8 ? 1 : 1;

    // Step 1: Intros
    if (currentStep === 1) {
      if (levelIndex === 0) playVoice('大汉列侯的随身私章，竟是大违汉制律例的“玉质螭钮”，这意味着他生前有着远胜列侯的无上身份。让我们从主棺椁内，先寻找他最为核心的随身信物——刘贺螭纽玉印。去相对应的展区扫描对核。');
      if (levelIndex === 1) playVoice('密使，海昏侯的背景需要好好调查一番。已知他在成为皇帝前，来自昌邑王国。在这个展区有三件青铜器，一眼就能看出它们来自昌邑国——因为它们身上刻着同一个标记。去找找看。');
      if (levelIndex === 2) playVoice('接下来我们或许可以从海昏侯的日常生活中找找线索。去找出一件他的生活用品——是一盏精美的摆件，既能照明，又暗藏巧思。');
      if (levelIndex === 3) playVoice('在海昏侯国庞大的食礼文化中，存在一个横跨两千年的双层谜题。看，展区中央这尊巨大的青铜蒸煮器，它不仅结构精巧，上层为甑（蒸笼），下层为釜（煮锅），更有精密高超的无缝套插。有学者断言它可作低温蒸馏，是中国极早的高度酒精蒸馏锅；亦有考论指其为道家炼药、寻求金丹长生的九转器。现在，请抬起你的时空观测镜，对它进行高维扫描，揭示重组起居底蕴的第一个证据词案！');
      if (levelIndex === 4) playVoice('接下来，我们需要前往海昏侯最庞大的“礼乐圣地”——钟磬乐悬展区（9号位）。在那震耳欲聋、余音绕梁的乐器中，是否也掩盖着不为人知的叹息呢？密使，去找寻那套恢宏排架上的青铜编钟吧。');
      if (levelIndex === 5) playVoice('钟声已静，但谜题未解。我看到前面是一片金灿灿的光芒，闪耀得令人睁不开眼。请密使移步前往2楼1号展台——黄金之谜展区。那一堆堆累千斤的“酎金大谜”正深藏其中。走近这片财富，感受历史带来的最后震撼吧。');
      if (levelIndex === 6) playVoice('金圆如饼记录着酎金制度的夺回。而在这些真金堆中，还有更令未央大殿感到心头猛颤的圣物——带有麒麟与天马神瑞的御制马蹄金和麟趾金。请密使移步前往2楼金色海昏展区2号展位黄金展柜。在这片金色光辉前，倾听那神异金币背后的政治绝响。');
      if (levelIndex === 7) playVoice('金器固然华美，但要真正了解一个人的思想，还要看他平时的信仰。密使，去寻找一面屏风和一面镜子，上面画着一个人——那可能是汉代最早的圣人画像。');
      if (levelIndex === 8) playVoice('我们终于来到了最后的谜题。这是两千年来最震动学术界的一项发现。去寻找那些静静躺在展柜里的竹简，它们被称为《齐论》。');
    }

    // Step 2: Scanning Action
    if (currentStep === 2) {
      playVoice('开启时空扫描仪，对准物证特征进行提取录入。');
    }

    // Step 4 & 5: Story A & Story B Conclusions
    if (currentStep === 4 && level.storyA) {
      playVoice(level.storyA);
    }
    if (currentStep === 5 && level.storyB) {
      playVoice(level.storyB);
    }

  }, [levelIndex, level, lvl1Step, lvl2Step, lvl3Step, lvl4Step, lvl5Step, lvl6Step, lvl7Step]);

  // Level 4 scroll to bottom on state updates
  useEffect(() => {
    if (lvl4ScrollContainerRef.current) {
      setTimeout(() => {
        if (lvl4ScrollContainerRef.current) {
          lvl4ScrollContainerRef.current.scrollTo({
            top: lvl4ScrollContainerRef.current.scrollHeight,
            behavior: 'smooth'
          });
        }
      }, 80);
    }
  }, [lvl4QuestionsAsked, lvl4CustomAnswers, lvl4AiTyping, lvl4Step]);

  // Level 5 scroll to bottom on state updates
  useEffect(() => {
    if (lvl5ScrollContainerRef.current) {
      setTimeout(() => {
        if (lvl5ScrollContainerRef.current) {
          lvl5ScrollContainerRef.current.scrollTo({
            top: lvl5ScrollContainerRef.current.scrollHeight,
            behavior: 'smooth'
          });
        }
      }, 80);
    }
  }, [lvl5QuestionsAsked, lvl5CustomAnswers, lvl5AiTyping, lvl5Step]);

  // Level 6 scroll to bottom on state updates
  useEffect(() => {
    if (lvl6ScrollContainerRef.current) {
      setTimeout(() => {
        if (lvl6ScrollContainerRef.current) {
          lvl6ScrollContainerRef.current.scrollTo({
            top: lvl6ScrollContainerRef.current.scrollHeight,
            behavior: 'smooth'
          });
        }
      }, 80);
    }
  }, [lvl6QuestionsAsked, lvl6CustomAnswers, lvl6AiTyping, lvl6Step]);

  // Level 1 scroll to bottom on state updates
  useEffect(() => {
    if (lvl1ScrollContainerRef.current) {
      setTimeout(() => {
        if (lvl1ScrollContainerRef.current) {
          lvl1ScrollContainerRef.current.scrollTo({
            top: lvl1ScrollContainerRef.current.scrollHeight,
            behavior: 'smooth'
          });
        }
      }, 80);
    }
  }, [lvl1QuestionsAsked, lvl1CustomAnswers, lvl1AiTyping, lvl1Step]);

  // Level 2 scroll to bottom on state updates
  useEffect(() => {
    if (lvl2ScrollContainerRef.current) {
      setTimeout(() => {
        if (lvl2ScrollContainerRef.current) {
          lvl2ScrollContainerRef.current.scrollTo({
            top: lvl2ScrollContainerRef.current.scrollHeight,
            behavior: 'smooth'
          });
        }
      }, 80);
    }
  }, [lvl2QuestionsAsked, lvl2CustomAnswers, lvl2AiTyping, lvl2Step]);

  // Level 3 scroll to bottom on state updates
  useEffect(() => {
    if (lvl3ScrollContainerRef.current) {
      setTimeout(() => {
        if (lvl3ScrollContainerRef.current) {
          lvl3ScrollContainerRef.current.scrollTo({
            top: lvl3ScrollContainerRef.current.scrollHeight,
            behavior: 'smooth'
          });
        }
      }, 80);
    }
  }, [lvl3QuestionsAsked, lvl3CustomAnswers, lvl3AiTyping, lvl3Step]);

  // Sync auto-voicing of text when entering search steps across levels
  useEffect(() => {
    // If voice toggle is muted, do not trigger auto-voicing
    if (!isPlayingVoice) {
      stopVoice();
      return;
    }

    // Determine the active text according to level and step
    let activeVoiceText = '';
    if (levelIndex === 0 && lvl1Step === 1) {
      activeVoiceText = `大汉列侯的随身私章，竟是大违汉制律例的“玉质螭钮”，这意味着他生前有着远胜列侯的无上身份。让我们从主棺椁内，先寻找他最为核心的随身信物——刘贺螭纽玉印。去相对应的展区扫描对核。`;
    } else if (levelIndex === 1 && lvl2Step === 1) {
      activeVoiceText = `密使，海昏侯的背景需要好好调查一番。已知他在成为皇帝前，来自昌邑王国。在这个展区有三件青铜器，一眼就能看出它们来自昌邑国——因为它们身上刻着同一个标记。去找找看。`;
    } else if (levelIndex === 2 && lvl3Step === 1) {
      activeVoiceText = `接下来我们或许可以从海昏侯的日常生活中找找线索。去找出一件他的生活用品——是一盏精美的摆件，既能照明，又暗藏巧思。`;
    } else if (levelIndex === 3 && lvl4Step === 1) {
      activeVoiceText = `在海昏侯国庞大的食礼文化中，存在一个横跨两千年的双层谜题。看，展区中央这尊巨大的青铜蒸煮器，它不仅结构精巧，上层为甑（蒸笼），下层为釜（煮锅），更有精密高超的无缝套插。有学者断言它可作低温蒸馏，是中国极早的高度酒精蒸馏锅；亦有考论指其为道家炼药、寻求金丹长生的九转器。现在，请抬起你的时空观测镜，对它进行高维扫描，揭示重组起居底蕴的第一个证据词案！`;
    } else if (levelIndex === 4 && lvl5Step === 1) {
      activeVoiceText = `接下来，我们需要前往海昏侯最庞大的“礼乐圣地”——钟磬乐悬展区（9号位）。在那震耳欲聋、余音绕梁的乐器中，是否也掩盖着不为人知的叹息呢？密使，去找寻那套恢宏排架上的青铜编钟吧。`;
    } else if (levelIndex === 5 && lvl6Step === 1) {
      activeVoiceText = `钟声已静，但谜题未解。我看到前面是一片金灿灿的光芒，闪耀得令人睁不开眼。请密使移步前往2楼1号展台——黄金之谜展区。那一堆堆累千斤的“酎金大谜”正深藏其中。走近这片财富，感受历史带来的最后震撼吧。`;
    } else if (levelIndex === 6 && lvl7Step === 1) {
      activeVoiceText = `金圆如饼记录着酎金制度的夺回。而在这些真金堆中，还有更令未央大殿感到心头猛颤的圣物——带有麒麟与天马神瑞的御制马蹄金 and 麟趾金。请密使移步前往2楼金色海昏展区2号展位黄金展柜。在这片金色光辉前，倾听那神异金币背后的政治绝响。`;
    }

    if (activeVoiceText) {
      // Little delay to ensure browser transition animations complete nicely
      const timer = setTimeout(() => {
        playVoice(activeVoiceText);
      }, 500);
      return () => clearTimeout(timer);
    } else {
      // If navigating to other steps, stop vocalizer smoothly
      stopVoice();
    }
  }, [levelIndex, lvl1Step, lvl2Step, lvl3Step, lvl4Step, lvl5Step, lvl6Step, lvl7Step, isPlayingVoice]);

  // 同步滚动辅助，当关卡、步骤或子界面切换时，自动将用户的视口定位至最新交互卡片，符合流畅直觉
  useEffect(() => {
    let targetId = '';
    if (levelIndex === 0) {
      targetId = `lvl1-step-${lvl1Step}`;
    } else if (levelIndex === 1) {
      targetId = `lvl2-step-${lvl2Step}`;
    } else if (levelIndex === 2) {
      targetId = `lvl3-step-${lvl3Step}`;
    } else if (levelIndex === 3) {
      targetId = `lvl4-step-${lvl4Step}`;
    } else if (levelIndex === 4) {
      targetId = `lvl5-step-${lvl5Step}`;
    } else if (levelIndex === 5) {
      targetId = `lvl6-step-${lvl6Step}`;
    } else {
      targetId = `substep-panel-${subStep}`;
    }

    const scrollToTarget = (id: string) => {
      const element = document.getElementById(id);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    };

    setTimeout(() => {
      scrollToTarget(targetId);
    }, 150);
  }, [levelIndex, lvl1Step, lvl2Step, lvl3Step, lvl4Step, lvl5Step, lvl6Step, subStep]);

  // 当时空线索排序产生结果或炉温温控蒸煮得出成效时，自动滚屏对齐至结果提示框
  useEffect(() => {
    if (levelIndex === 0 && lvl1SortingMessage) {
      setTimeout(() => {
        const doc = document.getElementById('lvl1-sorting-feedback');
        if (doc) doc.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 100);
    }
  }, [lvl1SortingMessage, levelIndex]);

  useEffect(() => {
    if (levelIndex === 3 && lvl4Feedback) {
      setTimeout(() => {
        const doc = document.getElementById('lvl4-cooker-feedback');
        if (doc) doc.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 100);
    }
  }, [lvl4Feedback, levelIndex]);

  // Level 2 puzzle scroll to bottom on success
  useEffect(() => {
    if (levelIndex === 1 && lvl2PuzzleCorrect) {
      setTimeout(() => {
        const doc = document.getElementById('lvl2-puzzle-feedback');
        if (doc) doc.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 100);
    }
  }, [lvl2PuzzleCorrect, levelIndex]);

  // Level 3 puzzle scroll to bottom on success
  useEffect(() => {
    if (levelIndex === 2 && lvl3PuzzleCorrect) {
      setTimeout(() => {
        const doc = document.getElementById('lvl3-puzzle-feedback');
        if (doc) doc.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 100);
    }
  }, [lvl3PuzzleCorrect, levelIndex]);

  // Hints scroll behavior on show
  useEffect(() => {
    if (showHintBox) {
      setTimeout(() => {
        const doc = document.getElementById('default-puzzle-hint');
        if (doc) doc.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 100);
    }
  }, [showHintBox]);

  useEffect(() => {
    if (lvl1HintRequested) {
      setTimeout(() => {
        const doc = document.getElementById('lvl1-hint-box');
        if (doc) doc.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 100);
    }
  }, [lvl1HintRequested]);

  useEffect(() => {
    if (lvl2HintRequested) {
      setTimeout(() => {
        const doc = document.getElementById('lvl2-hint-box');
        if (doc) doc.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 100);
    }
  }, [lvl2HintRequested]);

  const lvl3QAs = [
    {
      q: "这样的釭灯在当时是什么级别的配置？",
      a: "👑 诸侯王级专属。雁鱼釭灯同类仅见于中山靖王等王墓，列侯使用属严重僭越。",
      voice: "少府器物档案显示，青铜雁鱼釭灯属于高级贵族用器。同类器物在中山靖王刘胜墓、满城汉墓中也有出土——都是诸侯王级别。作为列侯拥有此物，在形制上确有超规之嫌。"
    },
    {
      q: "海昏侯府还有多少类似的生活用品？",
      a: "📦 数量惊人。出土青铜器3000余件，漆器2000余件，远超一般列侯。",
      voice: "根据墓葬出土器物清单，海昏侯墓共出土青铜器3000余件、漆器2000余件。这个数量远超一般列侯墓葬，接近诸侯王级别——但这批器物中有相当一部分是昌邑王府旧物，并非在海昏侯任上添置。"
    },
    {
      q: "这些器物是刘贺自己购置还是继承所得？",
      a: "📜 昌邑旧物。大量铭文显示“昌邑食官”，说明多数是从昌邑搬来的遗产。",
      voice: "铭文分析显示，带有“昌邑食官”“昌邑九年”“昌邑十一年”等铭文的器物占相当比例，说明大批器物是从昌邑带来的旧物。海昏侯本人可能只是保留而非新增。"
    },
    {
      q: "汉宣帝知道这些器物的存在吗？",
      a: "👁️ 帝王心术。地方官员屡次上报，但宣帝未作处理，视为生活排场。",
      voice: "地方官员需定期上报诸侯情况。豫章郡太守的上报记录中确有提及海昏侯府用度“如故昌邑王时”。汉宣帝对此未作处理——可能认为这只是生活排场，无关政治。"
    }
  ];

  const lvl4QAs = [
    {
      q: "炼丹耗费大吗？刘贺有这个财力吗？",
      a: "💰 耗费极巨。对于被废的刘贺而言是极大负担，足见其求仙意志。",
      voice: "炼丹需要源源不断购入朱砂、硫磺、雄黄、木炭，对于已被废黜、削减户口的刘贺而言，这是一笔极重的心力与财富负担，需要极其执着的求仙意志。"
    },
    {
      q: "如果这不是炼丹和酿酒，难道只是日常做饭？",
      a: "🍲 祭祀蒸食。西汉重孝道，作为海昏侯，他需要制作精致的宗庙祭祀蒸食。",
      voice: "有可能。西汉时期人们极度重视孝道与蒸尝之礼。刘贺即便身处荒僻，作为海昏侯，他也要制作美味精致的宗庙祭祀蒸食，这也是当时日常生活极为核心的一部分。"
    },
    {
      q: "史书里有对刘贺炼丹的相关记载吗？",
      a: "📖 无明文记载。但《汉书》称其“多疾病”，出土朱砂佐证了他可能在寻求解脱。",
      voice: "《汉书》中无刘贺直接炼丹的明文，但记载他“多疾病”、“动作荒谬”。而海昏侯墓中出土了许多炼丹相关的器皿与矿物，极力佐证了刘贺可能通过长生丹药或五石散来治病与寻求解脱。"
    }
  ];

  const handleLvl4AskCustomQuery = () => {
    if (!lvl4CustomQuery.trim()) return;
    setLvl4AiTyping(true);
    const userQ = lvl4CustomQuery;
    setLvl4CustomQuery('');

    let mockAns = "密使，青铜蒸煮器出土于二楼礼乐雁飨展区（8号位），其分上下两层：上层是甑，下层是釜。这具精美器皿集古代多重工艺之大成，既支持日常生活烹饪熟食，亦暗合了早期蒸馏酒提纯或方仙道家炼丹之炉鼎用法。";
    
    const qLower = userQ.toLowerCase();
    if (qLower.includes("耗") || qLower.includes("财力") || qLower.includes("钱") || qLower.includes("费用") || qLower.includes("成本")) {
      mockAns = "炼丹需要源源不断购入朱砂、硫磺、雄黄、木炭，对于已被废黜、削减户口的刘贺而言，这是一笔极重的心力与财富负担，需要极其执着的求仙意志。";
    } else if (qLower.includes("做饭") || qLower.includes("日常") || qLower.includes("烹饪") || qLower.includes("芋头") || qLower.includes("主食")) {
      mockAns = "有可能。西汉时期人们极度重视孝道与蒸尝之礼。刘贺即便身处荒僻，作为海昏侯，他也要制作美味精致的宗庙祭祀蒸食，这也是当时日常生活极为核心的一部分。";
    } else if (qLower.includes("记载") || qLower.includes("史书") || qLower.includes("汉书") || qLower.includes("出土") || qLower.includes("证据")) {
      mockAns = "《汉书》中无刘贺直接炼丹的明文，但记载他“多疾病”、“动作荒谬”。而海昏侯墓中出土了许多炼丹相关的器皿与矿物（朱砂等），这极力佐证了刘贺可能通过长生丹药或五石散来治病与寻求解脱。";
    }

    setTimeout(() => {
      const shortAns = mockAns.split('。')[0] + '。';
      setLvl4CustomAnswers(prev => [...prev, { q: userQ, a: "💬 " + shortAns }]);
      setLvl4AiTyping(false);
      playPulseSound(680);
      playVoice(mockAns);
    }, 1100);
  };

  const lvl2QAs = [
    {
      q: "李夫人对刘贺有什么影响？",
      a: "🩸 权力之血。其祖母李夫人一系曾卷入立储斗争，家族充满权力暗流。",
      voice: "李夫人以“倾国倾城”之貌得汉武帝宠爱。她的兄长李广利曾试图立刘髆为太子。这段充满权力斗争的家族史，深深影响了刘贺的早年生活。"
    },
    {
      q: "霍光为什么选择刘贺当皇帝？",
      a: "傀儡候选。19岁、在封地长大、朝中无根基，容易被权臣控制。",
      voice: "汉昭帝崩后，霍光不愿立年长有主见的刘胥，选择了年仅19岁、朝中无根基的昌邑王刘贺。选他，恰恰因为他好控制。"
    },
    {
      q: "刘贺被废的真实原因是什么？",
      a: "⚔️ 权力洗牌。即位后迅速提拔昌邑旧臣，触动了霍光集团的核心利益。",
      voice: "诏书虽列举1127条罪状，但核心原因是刘贺即位后迅速提拔自己的昌邑旧臣，触动了霍光集团的权力根基。27天内的权力之争才是本质。"
    },
    {
      q: "汉宣帝为什么又封刘贺为海昏侯？",
      a: "🛡️ 安抚与监控并重。认为刘贺不足为惧，借此彰显皇恩。",
      voice: "汉宣帝铲除霍氏势力后，认为刘贺不足忌。封侯既是安抚，也是监控。诏书中不宜奉宗庙之礼的条款，是有意削弱他的政治地位。"
    }
  ];

  // Card details
  const cardDetails: { [key: string]: { label: string, year: string, desc: string } } = {
    '昌邑王': { label: '昌邑王', year: '首嗣袭封', desc: '少年承嗣袭绍封国国统，受王金印紫绶，诸侯一方，在封地备极尊荣' },
    '皇帝': { label: '皇帝', year: '入承九五', desc: '天子崩逝无嗣，应召奉迎大位，仓促登基，然受制于中朝权臣，早早废黜' },
    '平民': { label: '平民', year: '黜归庶人', desc: '帝号罢黜之后退为齐民，遣还旧王邸幽禁闭户，受朝廷重兵严密防备' },
    '海昏侯': { label: '海昏侯', year: '迁授江南', desc: '宣帝肃清朝堂亲政后，改授赐封江南蛮荒瘴疠列侯，远徙豫章，油尽灯枯' }
  };

  const lvl1QAs = [
    {
      q: "这方玉印是什么时候制作的？",
      a: "👑 制作于昌邑王时期。采用诸侯王级的“螭纽”，严重逾越列侯规制。",
      voice: "该印制作于刘贺承袭昌邑王时期。其“螭纽”规格极大，绝非列侯标准，表明他在奉诏即宣天子的短短27天间，曾诏令赶制此印章以宣威主权。"
    },
    {
      q: "被废黜后为什么他能保留这方玉印？",
      a: "👁️ 汉宣帝的柔性监视。明知僭越却不收回，是对他的怀柔与暗中提防。",
      voice: "天子废黜之后允许名义上留置贴身器物。然而此螭纽玉印明显规格逾度。长安对此心知肚明而并未收回，体现了汉宣帝对他的柔性监视与微妙怀柔。"
    },
    {
      q: "“大刘记印”和这方玉印有何内在关联？",
      a: "⚖️ 极度矛盾的双面性格。一方是张扬的螭纽白玉，一方是本分的龟纽私印。",
      voice: "“大刘记印”是以典型汉代官制制作的龟纽私印，是列侯标准标志；而螭纽玉印则极为张扬。两方印章说明刘贺生前性格多面而极度矛盾。"
    },
    {
      q: "海昏侯的列侯身份是否名副其实？",
      a: "🚫 只有待遇，没有政治权力。被剥夺了“奉宗庙朝聘之礼”。",
      voice: "宗正诏令核心声明：刘贺不宜得奉宗庙朝聘之礼。也就是说，他仅保留了列侯的生活资源待遇，却被彻底剥夺了参政及拜祖的政治权利。"
    }
  ];

  // Up-down reordering helper
  const shiftLvl1TimelineItem = (idx: number, dir: 'up' | 'down') => {
    const list = [...lvl1Timeline];
    if (dir === 'up' && idx > 0) {
      [list[idx], list[idx - 1]] = [list[idx - 1], list[idx]];
    } else if (dir === 'down' && idx < list.length - 1) {
      [list[idx], list[idx + 1]] = [list[idx + 1], list[idx]];
    }
    setLvl1Timeline(list);
    playPulseSound(340 + idx * 40);
  };

  const handleLvl1CheckTimelineOrder = () => {
    const isMatched = JSON.stringify(lvl1Timeline) === JSON.stringify(lvl1TimelineCorrectOrder);
    if (isMatched) {
      setLvl1TimelineCorrect(true);
      playPulseSound(880);
      setLvl1SortingMessage("🎉 印证契合！昌邑王（首嗣袭封）→ 皇帝（入承九五）→ 平民（黜归庶人）→ 海昏侯（迁授江南）！密使已完美调取大汉宗正府密档，重组刘贺波澜壮阔的生涯轨迹。");
    } else {
      setLvl1TimelineCorrect(false);
      playPulseSound(220);
      setLvl1SortingMessage("❌ 岁月秩序乖夺！刘贺并非先去江右，而是被监视幽禁十余年后，才赐封海昏。请依时间顺序仔细调整顺序！");
    }
  };

  // Simulated scanner logic
  const runLvl1CameraScan = (target: 'seal1' | 'seal2') => {
    setLvl1Scanning(true);
    setLvl1ScanProgress(0);
    playPulseSound(440);
    
    let cur = 0;
    const interval = setInterval(() => {
      cur += Math.floor(Math.random() * 12) + 12;
      if (cur >= 100) {
        cur = 100;
        clearInterval(interval);
        playPulseSound(880);
        setTimeout(() => {
          setLvl1Scanning(false);
          if (target === 'seal1') {
            setLvl1Scanned1(true); playVoice('扫描成功，证据已收录。');
          } else {
            setLvl1Scanned2(true); playVoice('扫描成功，证据已收录。');
          }
        }, 400);
      } else {
        setLvl1ScanProgress(cur);
        playPulseSound(350 + cur * 4);
      }
    }, 100);
  };

  // Custom chat logic
  const handleAskCustomQuery = () => {
    if (!lvl1CustomQuery.trim()) return;
    setLvl1AiTyping(true);
    const userQ = lvl1CustomQuery;
    setLvl1CustomQuery('');

    let mockAns = "密使，这是一个极其深远的历史疑点。根据少府未央记和豫章大吏的监视书柬，刘贺一生在大位与庶人间大起大落。这枚玉印虽然有些许规格不合，但这更可能是刘贺在经历了极其惨烈的罢黜后，唯一只属于名义或情感依托的私人物件。";
    
    if (userQ.includes("谋反") || userQ.includes("野心") || userQ.includes("造反") || userQ.includes("不服")) {
      mockAns = "对于刘贺是否有意反叛，虽然宣帝元康三年（前63年）豫章太守对少帝曾频频密报其言辞不满。但在海昏大墓最终出土的文物中，并无任何私藏大中型兵、护甲的迹证，只有大量的精致随葬青铜编钟、足赤金饼，这证明刘贺晚年已经毫无兵权染指，仅仅是在幽居中做私人哀思。";
    } else if (userQ.includes("印纽") || userQ.includes("白玉") || userQ.includes("螭纽") || userQ.includes("规制")) {
      mockAns = "按汉家玺章志，列侯私印只允许使用铜质龟纽。而这方玉印使用白玉并圆雕螭纽（百虫之首、龙子之一），它的形神规制已迫逼皇权等级，若被廷尉纠举则为死罪。他将其携至墓内，可见其终生未曾真正剪灭自尊。";
    } else if (userQ.includes("皇帝") || userQ.includes("被废") || userQ.includes("霍光")) {
      mockAns = "元平元年（前74年），刘贺受权臣霍光迎立登极。可二十特天后就被太后诏书废黜，并冠以一千一百余件荒唐失德的控诉。霍光此举行在震慑，并以此终结昌邑一派在长安的根系，刘贺也由此瞬间从帝落为庶人。";
    }

    setTimeout(() => {
      const shortAns = mockAns.split('。')[0] + '。';
      setLvl1CustomAnswers(prev => [...prev, { q: userQ, a: "💬 " + shortAns }]);
      setLvl1AiTyping(false);
      playPulseSound(680);
      playVoice(mockAns);
    }, 1100);
  };

  const runLvl2CameraScan = (target: 'zhong' | 'ding' | 'yan') => {
    setLvl2Scanning(true);
    setLvl2ScanTarget(target);
    setLvl2ScanProgress(0);
    playPulseSound(440);
    
    let cur = 0;
    const interval = setInterval(() => {
      cur += Math.floor(Math.random() * 12) + 12;
      if (cur >= 100) {
        cur = 100;
        clearInterval(interval);
        playPulseSound(880);
        setTimeout(() => {
          setLvl2Scanning(false);
          if (target === 'zhong') {
            setLvl2Scanned1(true); playVoice('扫描成功，证据已收录。');
          } else if (target === 'ding') {
            setLvl2Scanned2(true); playVoice('扫描成功，证据已收录。');
          } else if (target === 'yan') {
            setLvl2Scanned3(true); playVoice('扫描成功，证据已收录。');
          }
        }, 400);
      } else {
        setLvl2ScanProgress(cur);
        playPulseSound(350 + cur * 4);
      }
    }, 100);
  };

  const handleLvl2AskCustomQuery = () => {
    if (!lvl2CustomQuery.trim()) return;
    setLvl2AiTyping(true);
    const userQ = lvl2CustomQuery;
    setLvl2CustomQuery('');

    let mockAns = "密使，您所提的问询已触发【时空大档案·昌邑谱牒】。昌邑哀王在山东留下的这批‘昌邑食官’重器规格和汉武帝李夫人世家息息相关，预示着刘贺并不是临时被推出来的普通百姓，而是手握重权富贵并流淌着极高贵血液的武帝血胤。";
    
    if (userQ.includes("野心") || userQ.includes("密谋") || userQ.includes("谋反") || userQ.includes("造反")) {
      mockAns = "关于刘贺的‘权力基因与野心’，其祖母李夫人一脉的兄长李广利确实染指过立太子大案。尽管刘贺本人即位时仅19岁，且在27天内因提拔旧臣而被废，但他骨子里确实流着汉武帝开拓进取与李氏外戚家族不安分的权力血液。现代史学家认为废帝斗争主要源于政治经验不足，而非预谋叛变。";
    } else if (userQ.includes("食官") || userQ.includes("青铜") || userQ.includes("铭文") || userQ.includes("食器")) {
      mockAns = "‘昌邑食官’是昌邑王府专属伙食内膳机构。这批青铜器上铭刻有昌邑食官印章与容量等字样。这些物件虽然作为生活食器流转江右，但在极度讲究尊卑礼仪的古汉，这是只有顶层封王王亲才能享有的太官饮食特权，伴随海昏侯一生，彰现他非凡的身世地位。";
    } else if (userQ.includes("封侯") || userQ.includes("宣帝") || userQ.includes("原因")) {
      mockAns = "汉宣帝即位后对堂兄刘贺的感情极为微妙。宣帝虽然剪除了霍光，但他也不能恢复刘贺的王位。将其降封为海昏侯并监视起来，既是大汉法理对高贵武帝宗室的尊崇安抚，也是对昌邑旧势力可能复苏的一种无形防御。";
    }

    setTimeout(() => {
      const shortAns = mockAns.split('。')[0] + '。';
      setLvl2CustomAnswers(prev => [...prev, { q: userQ, a: "💬 " + shortAns }]);
      setLvl2AiTyping(false);
      playPulseSound(680);
      playVoice(mockAns);
    }, 1100);
  };

  const runLvl3CameraScan = () => {
    setLvl3Scanning(true);
    setLvl3ScanProgress(0);
    playPulseSound(440);
    
    let cur = 0;
    const interval = setInterval(() => {
      cur += Math.floor(Math.random() * 12) + 12;
      if (cur >= 100) {
        cur = 100;
        clearInterval(interval);
        playPulseSound(880);
        setTimeout(() => {
          setLvl3Scanning(false);
          setLvl3Scanned1(true); playVoice('扫描成功，证据已收录。');
        }, 400);
      } else {
        setLvl3ScanProgress(cur);
        playPulseSound(350 + cur * 4);
      }
    }, 100);
  };

  const runLvl4CameraScan = () => {
    setLvl4Scanning(true);
    setLvl4ScanProgress(0);
    playPulseSound(440);
    
    let cur = 0;
    const interval = setInterval(() => {
      cur += Math.floor(Math.random() * 12) + 12;
      if (cur >= 100) {
        cur = 100;
        clearInterval(interval);
        playPulseSound(880);
        setTimeout(() => {
          setLvl4Scanning(false);
          setLvl4Scanned(true); playVoice('扫描成功，证据已收录。');
        }, 400);
      } else {
        setLvl4ScanProgress(cur);
        playPulseSound(350 + cur * 4);
      }
    }, 100);
  };

  const runLvl5CameraScan = () => {
    setLvl5Scanning(true);
    setLvl5ScanProgress(0);
    playPulseSound(440);
    
    let cur = 0;
    const interval = setInterval(() => {
      cur += Math.floor(Math.random() * 12) + 12;
      if (cur >= 100) {
        cur = 100;
        clearInterval(interval);
        playPulseSound(880);
        setTimeout(() => {
          setLvl5Scanning(false);
          setLvl5Scanned(true); playVoice('扫描成功，证据已收录。');
          setLvl5Step(3); // Auto-advancing immediately to Step 3 of Level 5
        }, 400);
      } else {
        setLvl5ScanProgress(cur);
        playPulseSound(350 + cur * 4);
      }
    }, 100);
  };

  const handleLvl5AskCustomQuery = () => {
    if (!lvl5CustomQuery.trim()) return;
    setLvl5AiTyping(true);
    const userQ = lvl5CustomQuery;
    setLvl5CustomQuery('');

    let mockAns = "密使，青铜编钟出土于展柜内。成套编钟是高贵身份与礼仪制度的无尚体现。这套编钟达到三堵诸侯王级配置，显然已超过了列侯的法定待遇，构成了汉律底线上的僭越摩擦。估计在其深夜的轻敲之下，昌邑的旧音依旧让他在蛮荒的江右获得短暂的心头慰藉。";
    
    const qLower = userQ.toLowerCase();
    if (qLower.includes("规制") || qLower.includes("法律") || qLower.includes("等级") || qLower.includes("规格")) {
      mockAns = "太常寺《礼乐志》规定：'天子八佾，诸侯六佾，大夫四佾。'编钟作为礼乐重器，其规制与等级严格对应。列侯按规制应使用四佾（判悬二堵）的标准，而刘贺出土的是诸侯王级别的轩悬三堵。在汉朝这是公然的僭越。";
    } else if (qLower.includes("昌邑") || qLower.includes("旧物") || qLower.includes("祖传") || qLower.includes("留下")) {
      mockAns = "编钟上部分刻有'昌邑'字样，佐证了其中很大一部分是第一代昌邑王、刘贺生父刘髆承袭王府随运而来的遗余旧藏，其余部分则是被废后增补。这说明僭越规制的铜钟大概是在昌邑王时代便已铸就。";
    } else if (qLower.includes("宣帝") || qLower.includes("皇帝") || qLower.includes("监听") || qLower.includes("上报")) {
      mockAns = "汉宣帝虽然安设眼眼监听，但豫章太守和扬州刺史在上书中始终未敢对此做文章。大概由于乐悬陈设属于深闺大雅之物，外番耳目未能轻窥、或者中央朝廷本就对此等清雅雅玩睁一只闭一只眼，避免过度捕风捉影。";
    } else if (qLower.includes("懂音乐") || qLower.includes("音乐") || qLower.includes("修养") || qLower.includes("懂") || qLower.includes("乐器")) {
      mockAns = "海昏侯不仅出土了编钟，还有古琴、漆瑟、排箫等多种高端皇家乐器相伴，多件乐悬保养精当。其墓中亦含有大笔古音乐论竹简遗存，折射此废帝在文化与管弦音律上极具大师级艺术造诣，并非一介俗粗恶少。";
    }

    setTimeout(() => {
      const shortAns = mockAns.split('。')[0] + '。';
      setLvl5CustomAnswers(prev => [...prev, { q: userQ, a: "💬 " + shortAns }]);
      setLvl5AiTyping(false);
      playPulseSound(680);
      playVoice(mockAns);
    }, 1100);
  };

  const runLvl6CameraScan = () => {
    setLvl6Scanning(true);
    setLvl6ScanProgress(0);
    playPulseSound(440);
    
    let cur = 0;
    const interval = setInterval(() => {
      cur += Math.floor(Math.random() * 12) + 12;
      if (cur >= 100) {
        cur = 100;
        clearInterval(interval);
        playPulseSound(880);
        setTimeout(() => {
          setLvl6Scanning(false);
          setLvl6Scanned(true); playVoice('扫描成功，证据已收录。');
        }, 400);
      } else {
        setLvl6ScanProgress(cur);
        playPulseSound(350 + cur * 4);
      }
    }, 100);
  };

  const handleLvl6AskCustomQuery = () => {
    if (!lvl6CustomQuery.trim()) return;
    setLvl6AiTyping(true);
    const userQ = lvl6CustomQuery;
    setLvl6CustomQuery('');

    let mockAns = "密使，这385块重约115公斤的黄金金饼堪称震古烁今的巨量物证，墨书上的字样字迹揭示了它们各自起伏曲折的分期来历。这不仅昭示了汉代贵族内部惊人的财富沉淀，更是刘贺这位前皇帝、前昌邑王在帝座退场后最真实沉默的财富写卷。";
    
    const qLower = userQ.toLowerCase();
    if (qLower.includes("正常") || qLower.includes("收入") || qLower.includes("奉给") || qLower.includes("年收") || qLower.includes("工资")) {
      mockAns = "大司农档案：海昏侯食邑四千户，年收入正常约为20万钱（折合黄金约50金）。按此计算，十年总收入约500金。而其随葬竟出土 385 金，每块足重一斤（约250克），如此巨额财富，远胜其合法岁入累积上限。";
    } else if (qLower.includes("来源") || qLower.includes("部分") || qLower.includes("名字") || qLower.includes("哪里来") || qLower.includes("进献人")) {
      mockAns = "金饼墨书研究表明：部分标注有“昌邑”字样，代表继承自生父刘髆的第一代昌邑国遗产；另有部分金饼印刻着多位属吏、功臣的名字，极可能是旧部及郡县属下的忠心私奉。另外，刘贺昔日登基为帝、在位27天内，甚至之前为王时的中央厚重赏赐，也是重要底积。";
    } else if (qLower.includes("违法") || qLower.includes("限制") || qLower.includes("汉律") || qLower.includes("违法吗") || qLower.includes("罪")) {
      mockAns = "《大汉律令》并未设限列侯持金总额。囤积大量私人黄金并不直接构成死罪，但如果数目离奇惊现，往往是大逆谋反的最直接资金辅证。汉宣帝在其晚年始终未对金饼资产展开调查收抄，也显示了宣帝对这笔被剥夺宗庙权后无法进献而滞留积压的老账心知肚明，在等待更有力的不轨端倪。";
    } else if (qLower.includes("其他") || qLower.includes("别的人") || qLower.includes("列侯有多少") || qLower.includes("对比")) {
      mockAns = "汉墓发掘对比数据清晰：寻常列侯葬身之所，金饼数量一般仅在20至80块之间。刘贺的385块在汉代列侯大墓中是绝无仅有的冠军！是第二名大墓存储额的数倍以上。这说明其中暗藏了数代封国财富的聚合，而非单一豫章食邑的所得。";
    }

    setTimeout(() => {
      const shortAns = mockAns.split('。')[0] + '。';
      setLvl6CustomAnswers(prev => [...prev, { q: userQ, a: "💬 " + shortAns }]);
      setLvl6AiTyping(false);
      playPulseSound(680);
      playVoice(mockAns);
    }, 1100);
  };

  const runLvl7CameraScan = () => {
    setLvl7Scanning(true);
    setLvl7ScanProgress(0);
    playPulseSound(440);
    
    let cur = 0;
    const interval = setInterval(() => {
      cur += Math.floor(Math.random() * 12) + 12;
      if (cur >= 100) {
        cur = 100;
        clearInterval(interval);
        playPulseSound(880);
        setTimeout(() => {
          setLvl7Scanning(false);
          setLvl7Scanned(true); playVoice('扫描成功，证据已收录。');
        }, 400);
      } else {
        setLvl7ScanProgress(cur);
        playPulseSound(350 + cur * 4);
      }
    }, 100);
  };

  const handleLvl7AskCustomQuery = () => {
    if (!lvl7CustomQuery.trim()) return;
    setLvl7AiTyping(true);
    const userQ = lvl7CustomQuery;
    setLvl7CustomQuery('');

    let mockAns = "密使，这些精美绝伦的马蹄金与麟趾金套件，具有极其耀眼独特的皇族荣耀印记。它们是汉武帝太始二年赏赐昌邑家族的无上尊贵传家荣誉。刘贺对其珍藏，说明他虽然失去了皇帝和王爵之位，但内心依然坚定地守护着自己身上大汉正统血脉的高贵尊严。";
    
    const qLower = userQ.toLowerCase();
    if (qLower.includes("制造") || qLower.includes("铸造") || qLower.includes("武帝") || qLower.includes("瑞") || qLower.includes("为什么")) {
      mockAns = "据《汉书·武帝纪》记载，太始二年武帝“更黄金为麟趾褭蹏，以协瑞焉”——因获得天马（大宛汗血宝马）和麒麟（或为长颈鹿），认为是大瑞之兆，故改革金币形制赏赐诸侯。这本质上是帝王展示权威和恩宠的手段。";
    } else if (qLower.includes("数量") || qLower.includes("多少") || qLower.includes("正常")) {
      mockAns = "太常寺赏赐记录显示，昌邑哀王刘髆作为武帝之子，在太始二年获得马蹄金和麟趾金的赏赐数量确实较多。刘贺继承后，这批金器成为家族遗产的一部分。数量本身不异常——异常的是他如此完整地保留了下来。";
    } else if (qLower.includes("含义") || qLower.includes("政治") || qLower.includes("保留") || qLower.includes("遗产")) {
      mockAns = "这是一个双面证据：一方面，保留皇帝赏赐是臣子本分；另一方面，如此精心保管并且精心用丝织金囊存放，说明刘贺在幽暗失意中，对昔日昌邑家族的皇族荣耀具有极强的执犹留恋。";
    } else if (qLower.includes("满意") || qLower.includes("列侯") || qLower.includes("甘心") || qLower.includes("态度")) {
      mockAns = "综合多方信息来看，刘贺对自己从皇帝到列侯的降级显然不甘心。但他采取的态度似乎是“隐居避世”而非“积极反抗”。他在海昏十年间，没有与任何朝廷大臣建立联系，也没有与外藩往来——更像是在自我保护。";
    }

    setTimeout(() => {
      const shortAns = mockAns.split('。')[0] + '。';
      setLvl7CustomAnswers(prev => [...prev, { q: userQ, a: "💬 " + shortAns }]);
      setLvl7AiTyping(false);
      playPulseSound(680);
      playVoice(mockAns);
    }, 1100);
  };

  const handleLvl3AskCustomQuery = () => {
    if (!lvl3CustomQuery.trim()) return;
    setLvl3AiTyping(true);
    const userQ = lvl3CustomQuery;
    setLvl3CustomQuery('');

    let mockAns = "密使，您所提的问询已触发【时空大档案·海昏常器】。这一尊青铜雁鱼釭灯中空的结构及大雁衔鱼造型不仅极具艺术意象，更能无烟吸油对流。这充分显露了汉代王公内苑起居生活极其文雅、考究的审美追求。";
    
    const qLower = userQ.toLowerCase();
    if (qLower.includes("级别") || qLower.includes("规格") || qLower.includes("贵族") || qLower.includes("配置") || qLower.includes("等级")) {
      mockAns = "少府器物档案与《汉家玺章乐律志》显示：青铜雁鱼釭灯属于大汉最高等级贵族用器。同种流体力学釭灯在中山靖王刘胜墓、满城汉墓中也有出土——都是声名显赫的诸侯王。刘贺作为列侯持有此物，确实严重超标、属于形制僭越。";
    } else if (qLower.includes("类似") || qLower.includes("多少") || qLower.includes("用品") || qLower.includes("数量") || qLower.includes("生活")) {
      mockAns = "经海昏侯大墓起居葬册核实：墓中出土的青铜生活用器达3000余件、漆木器2000余件。如此海量的奢华用品远超一般列侯规制而逼近诸侯王。但这其中大半是其在昌邑王府任上的积年旧物随行迁徙，并非在豫章封任时额外置办。";
    } else if (qLower.includes("自己") || qLower.includes("购置") || qLower.includes("继承") || qLower.includes("来源") || qLower.includes("拿来")) {
      mockAns = "铭文比对分析：这大批带有“昌邑食官”及昌邑纪年字样的器皿，均系刘贺奉嗣、管理王府常设机构时留下的旧物。刘贺只是作为昌邑家族承袭人合法予以留存和随同搬运，并无在海昏任内一己之私采造的情形。";
    } else if (qLower.includes("宣帝") || qLower.includes("皇帝") || qLower.includes("知道") || qLower.includes("太守") || qLower.includes("刺史") || qLower.includes("监视")) {
      mockAns = "汉家起居密报：豫章郡太守与扬州刺史监控极严，曾就刘贺府邸“生活用度等如故昌邑王时”多次密呈未央。汉宣帝知晓刘贺用度豪奢，但认为这只是王侯生活的惯常享受、无涉兵车军机，因而未予纠责问罪。";
    }

    setTimeout(() => {
      const shortAns = mockAns.split('。')[0] + '。';
      setLvl3CustomAnswers(prev => [...prev, { q: userQ, a: "💬 " + shortAns }]);
      setLvl3AiTyping(false);
      playPulseSound(680);
      playVoice(mockAns);
    }, 1100);
  };

  const renderCustomLevel1 = () => {
    return (
      <div className="w-full max-w-4xl mx-auto space-y-6 animate-fade-in relative font-sans">
        {/* Step Checkpoint Navbar HUD */}
        <div className="w-full bg-[#1c1813]/90 border border-[#c9a96e]/30 rounded-xl p-3 sm:p-4 text-center relative overflow-hidden shadow-xl">
          <div className="absolute top-0 right-0 p-1 bg-[#c9a96e]/10 border-l border-b border-[#c9a96e]/20 text-[9px] font-mono text-[#c9a96e] uppercase tracking-widest hidden sm:block">
            时空精探 · 历史控制台
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="text-left">
              <span className="text-[10px] text-[#c9a96e]/80 uppercase tracking-widest font-bold block">
                时空探索 · 第一关身份勘定
              </span>
              <h3 className="text-lg font-bold text-white tracking-wider flex items-center gap-2">
                <span className="text-[#c9a96e]">🔱</span> {level.title} — “刘贺”螭纽玉印
              </h3>
            </div>
            {/* Step badges */}
            <div className="flex flex-wrap items-center gap-1">
              {[1, 2, 3, 4, 5, 6, 7].map((num) => {
                const stepLabels = ["导寻", "双扫", "排序", "疑问", "提问", "线索", "碎片"];
                const isCurrent = lvl1Step === num;
                const isPassed = lvl1Step > num;
                return (
                  <button
                    key={num}
                    onClick={() => {
                      if (num < lvl1Step) setLvl1Step(num);
                    }}
                    disabled={num > lvl1Step && !lvl1TimelineCorrect}
                    className={`text-[10px] px-2 py-0.5 rounded transition-all flex items-center gap-1 ${
                      isCurrent
                        ? 'bg-[#c9a96e]/20 border border-[#c9a96e] text-[#e8d5a3] font-bold shadow-md'
                        : isPassed
                          ? 'bg-[#182a1e] border border-emerald-800 text-emerald-400'
                          : 'bg-black/30 border border-white/5 text-stone-500 cursor-not-allowed'
                    }`}
                  >
                    <span>{num}</span>
                    <span className="hidden sm:inline font-serif">{stepLabels[num - 1]}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* STEP 1: AI引导寻物 */}
        {lvl1Step === 1 && (
          <div id="lvl1-step-1" className="bg-[#14120e] border border-[#c9a96e]/30 rounded-xl p-6 md:p-8 space-y-6 shadow-2xl relative animate-fade-in text-left">
            <div className="space-y-6 max-w-3xl mx-auto">
              <div className="px-4 py-3 bg-[#c9a96e]/5 border border-[#c9a96e]/20 rounded-xl space-y-2 relative">
                <span className="text-[10px] text-amber-400/80 font-bold font-mono tracking-widest block uppercase">【时空大密使 · AI语音引导】</span>
                <p className="text-sm text-[#ebd7b5] leading-relaxed font-serif">
                  “🔍 重点提示：大汉列侯的随身私章，竟是大违汉制律例的‘玉质螭钮’，这意味着他生前有着远胜列侯的无上身份。”
                </p>
                <div id="voice-control-l1" className="mt-3 flex items-center justify-between bg-amber-500/5 px-3 py-1.5 border border-amber-500/10 rounded-lg">
                  <div className="flex items-center gap-2">
                    <div className={`w-1.5 h-1.5 rounded-full ${currentlySpeakingText ? 'bg-emerald-500 animate-pulse' : 'bg-stone-600'}`} />
                    <span className="text-[10.5px] text-stone-400 font-sans">
                      {currentlySpeakingText ? '🔊 正在播放AI语音讲解...' : '🔇 语音播放已暂停'}
                    </span>
                  </div>
                  <div className="flex gap-2 font-sans">
                    <button
                      onClick={() => {
                        playPulseSound(450);
                        if (currentlySpeakingText) {
                          stopVoice();
                        } else {
                          playVoice(`大汉列侯的随身私章，竟是大违汉制律例的“玉质螭钮”，这意味着他生前有着远胜列侯的无上身份。让我们从主棺椁内，先寻找他最为核心的随身信物——刘贺螭纽玉印。去相对应的展区扫描对核。`);
                        }
                      }}
                      className="px-2 py-0.5 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 rounded text-[10px] text-amber-300 font-bold cursor-pointer transition-colors"
                    >
                      {currentlySpeakingText ? '⏹️ 停止' : '▶️ 播放'}
                    </button>
                    <button
                      onClick={() => {
                        setIsPlayingVoice(!isPlayingVoice);
                        playPulseSound(400);
                      }}
                      className="px-2 py-0.5 bg-stone-500/10 hover:bg-stone-500/20 border border-stone-500/20 rounded text-[10px] text-stone-400 font-bold cursor-pointer transition-colors"
                    >
                      {isPlayingVoice ? '自动播放: 开启' : '自动播放: 关闭'}
                    </button>
                  </div>
                </div>
                <div className="text-[11px] text-stone-500 italic mt-2 border-t border-white/5 pt-2 font-serif">
                  提示：第一关是探明刘贺终老时的身份困境。先在大厅寻找这尊无价的螭纽玉印，随后我们将开启多维扫描，重组他曲折的一生轨迹。
                </div>
              </div>

              {/* Museum Scene Overview & Interactive Hotspots */}
              <div className="p-4 bg-black/60 border border-[#c9a96e]/15 rounded-xl space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-xs font-bold text-[#c9a96e] font-serif">🏛️ 游玩场景：金色海昏 · 主棺遗珍</h4>
                    <p className="text-[10px] text-stone-500 mt-0.5">位置：1F 海昏侯国展区（4号位 · 主棺内棺中部）</p>
                  </div>
                  <button
                    onClick={() => {
                      setLvl1HintRequested(true);
                      playPulseSound(500);
                    }}
                    className="px-3 py-1 bg-[#c9a96e]/10 border border-[#c9a96e]/30 rounded-md text-[10px] text-amber-400 hover:bg-[#c9a96e]/20 transition-all cursor-pointer font-bold font-sans"
                  >
                    获取地点线索
                  </button>
                </div>

                {lvl1HintRequested && (
                  <div id="lvl1-hint-box" className="p-3 bg-amber-500/5 border border-dashed border-amber-500/25 rounded-lg text-[11px] text-[#ebd7b5]/90 space-y-1.5 font-serif animate-fade-in">
                    <p className="font-bold">📍 密探小笺线索：</p>
                    <p>“此章就出土于遗址第一层的‘主棺墓室最中央’，在贴身防腐衾被衣袋内中，保存完好未受盗扰。”</p>
                  </div>
                )}
              </div>

              <div className="pt-2 text-center">
                <button
                  onClick={() => {
                    setLvl1Step(2);
                    playPulseSound(580);
                  }}
                  className="px-8 py-3 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-extrabold text-xs uppercase tracking-widest rounded-lg shadow-xl inline-flex items-center gap-1.5 cursor-pointer transition-all duration-300 hover:scale-105"
                >
                  已在展柜前，开启相机扫描双印 <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: 双扫 */}
        {lvl1Step === 2 && (
          <div id="lvl1-step-2" className="bg-[#14120e] border border-[#c9a96e]/30 rounded-xl p-6 md:p-8 space-y-6 shadow-2xl relative animate-fade-in text-left">
            <div className="space-y-4">
              <div className="text-center space-y-1">
                <span className="text-[10px] text-[#c9a96e] font-mono tracking-widest uppercase block">二号环节：螭纽与正印印文对核扫描</span>
                <p className="text-xs text-stone-400">依次对齐识别展柜内的两枚玉色名章印，开启宗正府古籍校审</p>
              </div>

              {/* Holographic scanner viewport */}
              <div className="max-w-xl mx-auto aspect-video rounded-xl border border-red-950/40 bg-black relative overflow-hidden flex flex-col items-center justify-center p-4">
                <div className="absolute top-2 left-2 text-[8px] font-mono text-[#c9a96e]/60">时空仪对核版本: 1.0</div>
                <div className="absolute top-2 right-2 text-[8px] font-mono text-red-500 animate-pulse">● 识别模式: 诸章扫谱</div>
                <div className="absolute bottom-2 left-2 text-[8px] font-mono text-stone-600">系统校准: 已对准主墓首饰箱</div>
                <div className="absolute bottom-2 right-2 text-[8px] font-mono text-[#c9a96e]/60">地点: 1楼海昏主棺内棺</div>

                {lvl1Scanning ? (
                  <div className="w-full text-center space-y-3 relative z-10 animate-pulse">
                    <span className="text-3xl animate-spin block">🌀</span>
                    <p className="text-xs font-mono text-[#c9a96e]">【时空对偶仪 · 印纹图像拼接中... {lvl1ScanProgress}%】</p>
                    <div className="w-48 h-1 bg-stone-900 mx-auto rounded-full overflow-hidden">
                      <div className="bg-amber-500 h-full transition-all" style={{ width: `${lvl1ScanProgress}%` }} />
                    </div>
                  </div>
                ) : (
                  <div className="w-full space-y-4 text-center z-10">
                    <div className="grid grid-cols-2 gap-4 max-w-sm mx-auto">
                      {/* Token 1 */}
                      <button
                        disabled={lvl1Scanned1}
                        onClick={() => runLvl1CameraScan('seal1')}
                        className={`p-3 border rounded-lg transition-all ${
                          lvl1Scanned1
                            ? 'border-emerald-600 bg-emerald-950/20 text-emerald-400'
                            : 'border-amber-500/20 bg-amber-950/10 text-amber-300 hover:border-amber-400'
                        }`}
                      >
                        <img src="/liu_he_seal.png" alt="刘贺螭纽玉印" className="w-12 h-12 object-contain mx-auto mb-1 drop-shadow-[0_0_8px_rgba(255,255,255,0.3)]" />
                        <span className="text-[10px] block font-semibold">【刘贺】螭纽白玉印</span>
                        <span className="text-[9px] text-stone-500 block mt-1">
                          {lvl1Scanned1 ? '已录入 ✅' : '点此模拟拍照扫描'}
                        </span>
                      </button>

                      {/* Token 2 */}
                      <button
                        disabled={lvl1Scanned2 || !lvl1Scanned1}
                        onClick={() => runLvl1CameraScan('seal2')}
                        className={`p-3 border rounded-lg transition-all ${
                          !lvl1Scanned1
                            ? 'border-white/5 bg-transparent text-stone-600 cursor-not-allowed'
                            : lvl1Scanned2
                              ? 'border-emerald-600 bg-emerald-950/20 text-[#22c55e]'
                              : 'border-amber-500/20 bg-amber-950/10 text-amber-300 hover:border-amber-400'
                        }`}
                      >
                        <img src="/daliu_seal.png" alt="大刘记印龟纽玉印" className="w-12 h-12 object-contain mx-auto mb-1 drop-shadow-[0_0_8px_rgba(200,255,200,0.3)]" />
                        <span className="text-[10px] block font-semibold">【大刘记印】龟钮玉印</span>
                        <span className="text-[9px] text-stone-500 block mt-1">
                          {!lvl1Scanned1 ? '需先扫第一枚' : lvl1Scanned2 ? '已录入 ✅' : '点此模拟拍照扫描'}
                        </span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Laser scan horizontal line */}
                {lvl1Scanning && (
                  <div className="absolute left-0 right-0 h-[2px] bg-amber-400/80 shadow-[0_0_8px_rgba(245,158,11,0.8)] animate-bounce" />
                )}
              </div>

              {/* Fact sheets rendered on scans */}
              {(lvl1Scanned1 || lvl1Scanned2) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-3xl mx-auto pt-2 animate-fade-in text-left">
                  {lvl1Scanned1 && (
                    <div className="p-4 bg-[#1a1712] border border-amber-500/20 rounded-lg space-y-2 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="text-amber-400">✅</span>
                        <span className="font-extrabold text-white text-xs">对核成功：“刘贺”螭纽白玉印</span>
                      </div>
                      <p className="text-[#ebd7b5]/80 font-serif leading-relaxed">
                        材质为名贵和田白玉。虽然其尺寸名目为列侯私印印文书体（“刘贺”阴法），然而上方雕工所用的“螭纽”是我国古代诸侯甚至高居帝皇阶次的极制限印。列侯常例仅配用“龟纽”，其身份僭越极为耐人寻味。
                      </p>
                    </div>
                  )}

                  {lvl1Scanned2 && (
                    <div className="p-4 bg-[#1a1712] border border-amber-500/20 rounded-lg space-y-2 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="text-amber-400">✅</span>
                        <span className="font-extrabold text-white text-xs">对核成功：“大刘记印”龟钮玉印</span>
                      </div>
                      <p className="text-[#ebd7b5]/80 font-serif leading-relaxed">
                        “大刘记印”是刘贺身为大汉宗室在日常封君及私享生活的简章，龟钮完全遵循其被封海昏侯时的官品编制。印文粗厚、自守中庸，与其贴身随佩的螭纽玉印具有巨大冲突，第一枚“刘贺”佩扣在规制上远超大刘记印！
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Progress arrow to next section */}
              {lvl1Scanned1 && lvl1Scanned2 && (
                <div className="pt-4 text-center">
                  <button
                    onClick={() => {
                      setLvl1Step(3);
                      playPulseSound(580);
                    }}
                    className="px-6 py-2.5 bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-600 hover:to-amber-500 text-black font-extrabold text-xs tracking-wider rounded-lg shadow-lg flex items-center gap-1.5 mx-auto transition-transform hover:scale-105 cursor-pointer"
                  >
                    解锁刘贺身世大事纪排序 <CheckCircle className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* STEP 3: 互动解谜——身份排序 */}
        {lvl1Step === 3 && (
          <div id="lvl1-step-3" className="bg-[#14120e] border border-[#c9a96e]/30 rounded-xl p-6 md:p-8 space-y-6 shadow-2xl relative animate-fade-in text-left">
            <div className="space-y-4">
              <div className="border-l-2 border-amber-500 pl-3">
                <span className="text-[10px] font-mono text-amber-400/80 uppercase flex items-center justify-center gap-1">【<img src="/time_manager.png" alt="AI" className="w-3.5 h-3.5 rounded-full inline" />时空管理者的追问质疑】</span>
                <span className="text-sm text-white font-serif tracking-wider font-extrabold">
                  “大汉列侯的随身私章，大违礼制私刻玉质螭纽，除非……他不仅仅是一个列侯。请将刘贺波折一生的政治身份，按时间先后予以归排。”
                </span>
              </div>

              {/* Layout cards column */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-3xl mx-auto items-center pt-2">
                <div className="space-y-2">
                  <p className="text-[10px] text-stone-400 uppercase tracking-widest font-mono">
                    👉 当前时间履历轴（点击箭头上下层移，使之变成汉志纪年正序）：
                  </p>
                  
                  {lvl1Timeline.map((idKey, index) => {
                    const info = cardDetails[idKey];
                    const isDragged = draggedL1Index === index;
                    const isOver = dragOverL1Index === index;

                    return (
                      <div
                        key={idKey}
                        draggable
                        onDragStart={(e) => handleL1DragStart(e, index)}
                        onDragOver={(e) => handleL1DragOver(e, index)}
                        onDrop={(e) => handleL1Drop(e, index)}
                        onDragEnd={handleL1DragEnd}
                        className={`p-3 border rounded-lg flex items-center justify-between transition-all shadow-md select-none cursor-grab active:cursor-grabbing ${
                          isDragged
                            ? 'border-dashed border-amber-500/50 opacity-40 bg-black/60 scale-[0.98]'
                            : isOver && draggedL1Index !== index
                              ? 'border-amber-500 bg-amber-500/10 shadow-[0_0_15px_rgba(245,158,11,0.25)] scale-[1.01]'
                              : 'bg-[#1c1813] border-amber-500/10 hover:border-amber-500/30'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <div className="text-amber-500/50 hover:text-amber-400 transition-colors transform group-hover:scale-110">
                            <GripVertical className="w-4 h-4" />
                          </div>
                          <div className="space-y-0.5">
                            <span className="text-xs font-bold text-white tracking-wider flex items-center gap-1.5 flex-wrap">
                              <span className="text-amber-400/80 font-mono">#{index + 1}</span> {info.label} — <span className="text-amber-500 font-mono text-[9px]">{info.year}</span>
                            </span>
                            <span className="text-[10px] text-stone-400 font-serif leading-relaxed block">{info.desc}</span>
                          </div>
                        </div>
                        
                        {/* Control buttons */}
                        <div className="flex flex-col gap-1 flex-shrink-0">
                          <button
                            disabled={index === 0}
                            onClick={() => shiftLvl1TimelineItem(index, 'up')}
                            className="p-1 bg-black/40 text-stone-500 hover:text-amber-400 disabled:opacity-20 rounded transition-colors cursor-pointer"
                          >
                            <span className="text-[11px] block text-center font-bold">▲</span>
                          </button>
                          <button
                            disabled={index === lvl1Timeline.length - 1}
                            onClick={() => shiftLvl1TimelineItem(index, 'down')}
                            className="p-1 bg-black/40 text-stone-500 hover:text-amber-400 disabled:opacity-20 rounded transition-colors cursor-pointer"
                          >
                            <span className="text-[11px] block text-center font-bold">▼</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="p-4 bg-black/50 border border-[#c9a96e]/15 rounded-xl space-y-4 shadow-inner">
                  {lvl1ShowRulesHint ? (
                    <div className="space-y-3 bg-amber-500/5 p-3 rounded-lg border border-amber-500/20 animate-fade-in text-left">
                      <div className="flex justify-between items-center border-b border-white/5 pb-1.5 mb-1.5">
                        <span className="text-xs text-[#c9a96e] font-bold font-serif">💡 宗正府汉帝王制规则分析：</span>
                        <button
                          onClick={() => setLvl1ShowRulesHint(false)}
                          className="text-[10px] text-amber-400/60 hover:text-amber-400 focus:outline-none"
                        >
                          收起 ✕
                        </button>
                      </div>
                      <div className="text-[11.5px] text-[#ebd7b5]/85 space-y-2 leading-relaxed font-serif">
                        <p>刘贺一生身份颠沛极其惨绝：</p>
                        <p>1. <strong className="text-amber-400">承袭封国</strong>：即幼之年继哀王统，昌邑藩王。</p>
                        <p>2. <strong className="text-amber-400">登极天子</strong>：登基入承九五，旬月受废。</p>
                        <p>3. <strong className="text-amber-400">废黜幽闭</strong>：降为布衣，重兵严防。</p>
                        <p>4. <strong className="text-amber-400">列侯江南</strong>：宣帝亲政，奉封海昏侯，终病殁。</p>
                      </div>
                    </div>
                  ) : (
                    <div className="p-6 bg-amber-500/5 border border-dashed border-amber-500/20 rounded-lg text-center space-y-2">
                      <span className="text-lg block">⏳</span>
                      <p className="text-[11.5px] text-stone-400 max-w-xs mx-auto">
                        如果你在按时间重组刘贺生平时遇到困难，可以向时空管理者申请调阅汉制档案提示。
                      </p>
                      <button
                        onClick={() => {
                          setLvl1ShowRulesHint(true);
                          playPulseSound(500);
                        }}
                        className="text-xs text-amber-300 hover:text-amber-200 hover:underline font-bold transition-all focus:outline-none cursor-pointer"
                      >
                        💡 申请查看历史纪年提示（含解答参考）
                      </button>
                    </div>
                  )}
                  
                  <button
                    onClick={handleLvl1CheckTimelineOrder}
                    className="w-full py-2.5 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/40 text-amber-400 hover:text-amber-300 font-extrabold text-xs uppercase tracking-wider rounded-lg transition-colors cursor-pointer"
                  >
                    验对身份纪年排序
                  </button>
                </div>
              </div>

              {lvl1SortingMessage && (
                <div id="lvl1-sorting-feedback" className={`p-4 rounded-lg text-xs leading-relaxed max-w-3xl mx-auto animate-fade-in ${
                  lvl1TimelineCorrect ? 'bg-[#182a1e] text-emerald-400 border border-emerald-800' : 'bg-red-950/10 text-red-400 border border-red-900/30'
                }`}>
                  {lvl1SortingMessage}
                </div>
              )}

              {lvl1TimelineCorrect && (
                <div className="pt-4 text-center">
                  <button
                    onClick={() => {
                      setLvl1Step(4);
                      playPulseSound(580);
                    }}
                    className="px-6 py-2.5 bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-600 hover:to-amber-500 text-black font-extrabold text-xs tracking-wider rounded-lg shadow-lg flex items-center gap-1.5 mx-auto transition-transform hover:scale-105"
                  >
                    听取时空管理者的疑问疑问 <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>
        )}


        {/* STEP 4: 时空管理者的疑问 */}
        {lvl1Step === 4 && (
          <div id="lvl1-step-4" className="bg-[#14120e] border border-[#c9a96e]/30 rounded-xl p-6 md:p-8 space-y-6 shadow-2xl relative animate-fade-in">
            <div className="space-y-5 max-w-2xl mx-auto text-center">
              <div className="w-16 h-16 rounded-full bg-[#1c1813] border-2 border-amber-500 flex items-center justify-center text-3xl mx-auto animate-pulse">
                👁️
              </div>
              
              <div className="space-y-2">
                <span className="text-[10px] text-amber-400/80 font-mono tracking-widest block uppercase font-bold">【历史宿命之诘问】</span>
                <p className="text-lg font-serif text-white tracking-widest leading-relaxed py-2">
                  “🔍 重点提示：一方玉质螭纽，刘贺至死扣在遗骨...”
                </p>
                <div className="p-3 bg-amber-500/5 text-[#ebd7b5]/80 border border-amber-500/10 rounded-lg text-xs">
                  历史在这里遮着重重迷意。时空管理者向你派发了<b>「三问特权」</b>——你可就各方不合常理的漏洞对管理者进行调查、提问，帮助你在后面挑出合理的线索证据印照。
                </div>
              </div>

              <div className="pt-2">
                <button
                  onClick={() => {
                    setLvl1Step(5);
                    playPulseSound(580);
                  }}
                  className="px-6 py-2.5 bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-600 hover:to-amber-500 text-black font-extrabold text-xs tracking-wider rounded-lg shadow-lg flex items-center gap-1.5 mx-auto transition-transform hover:scale-105"
                >
                  开启密使三问探究 →
                </button>
              </div>
            </div>
          </div>
        )}

        {/* STEP 5: 玩家提问（三问环节） */}
        {lvl1Step === 5 && (
          <div id="lvl1-step-5" className="bg-[#14120e] border border-[#c9a96e]/30 rounded-xl p-4 sm:p-6 shadow-2xl relative animate-fade-in text-left">
            <div className="space-y-4 max-w-3xl mx-auto">
              {/* Header HUD */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-white/5 pb-3 gap-2">
                <div>
                  <span className="text-[10px] text-[#c9a96e] uppercase tracking-widest font-mono font-bold block">密使专属多维大询论</span>
                  <h4 className="text-sm font-bold text-white tracking-wide font-serif">五号环节：疑罪及法礼三问质疑</h4>
                </div>
                <div className="text-[10px] font-mono text-[#c9a96e] bg-[#c9a96e]/10 px-2 py-0.5 rounded border border-[#c9a96e]/20 self-start font-sans">
                  已发问数: {lvl1QuestionsAsked.length}/3 · {3 - lvl1QuestionsAsked.length > 0 ? `还能提问 ${3 - lvl1QuestionsAsked.length} 次` : '预设提问已满'}
                </div>
              </div>

              {/* Integrated Dialogue Console */}
              <div className="w-full bg-[#0c0a08]/90 border border-[#c9a96e]/20 rounded-xl overflow-hidden shadow-xl flex flex-col h-[480px] font-sans">
                
                {/* Scrollable Dialogue Stream */}
                <div ref={lvl1ScrollContainerRef} className="flex-1 overflow-y-auto p-4 space-y-4 no-scrollbar bg-black/60">
                  
                  {/* Assistant Initial Greeting */}
                  <div className="flex items-start gap-2.5 text-left animate-fade-in">
                    <span className="w-7 h-7 rounded-full bg-emerald-950 border border-emerald-800 flex items-center justify-center text-[10px] shrink-0 text-emerald-400 font-mono">👁️</span>
                    <div className="space-y-1 max-w-[85%]">
                      <span className="text-[9px] text-[#c9a96e]/80 uppercase tracking-widest font-mono font-bold block">【时空破壁局 · 档案监管史】</span>
                      <div className="bg-emerald-950/20 border border-emerald-900/30 text-[#e2f0e5] p-3 rounded-r-xl rounded-bl-xl text-[11.5px] leading-relaxed font-serif">
                        “🔍 重点提示：密使，这枚刘贺偏印在规制上存在...”
                      </div>
                    </div>
                  </div>

                  {/* Render Dialogues of Asked Questions */}
                  {lvl1QuestionsAsked.map((idxKey) => {
                    const obj = lvl1QAs[idxKey];
                    return (
                      <div key={`preset-${idxKey}`} className="space-y-4">
                        {/* User Question */}
                        <div className="flex items-start gap-2.5 justify-end animate-fade-in">
                          <div className="space-y-1 max-w-[85%] text-right font-serif">
                            <span className="text-[9px] text-amber-500/80 uppercase tracking-widest font-mono font-bold block font-sans">【时空密使】</span>
                            <div className="bg-amber-950/20 border border-amber-500/20 text-[#ebd7b5] p-3 rounded-l-xl rounded-tr-xl text-[11.5px] leading-relaxed font-serif text-left">
                              {obj.q}
                            </div>
                          </div>
                          <span className="w-7 h-7 rounded-full bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-[10px] shrink-0 font-bold text-amber-400 font-sans">使</span>
                        </div>

                        {/* AI Answer */}
                        <div className="flex items-start gap-2.5 text-left animate-fade-in">
                          <span className="w-7 h-7 rounded-full bg-emerald-950 border border-emerald-800 flex items-center justify-center text-[10px] shrink-0 text-emerald-400 font-mono">👁️</span>
                          <div className="space-y-1 max-w-[85%] font-serif">
                            <span className="text-[9px] text-emerald-400/80 uppercase tracking-widest font-mono font-bold block font-sans">【时空破壁局 · 回复】</span>
                            <div className="bg-[#121f16] border border-emerald-900/40 text-[#ebd7b5]/90 p-3 rounded-r-xl rounded-bl-xl text-[11.5px] leading-relaxed font-serif">
                              {obj.a}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {/* Custom Free QAs answers */}
                  {lvl1CustomAnswers.map((item, i) => (
                    <div key={`custom-${i}`} className="space-y-4">
                      {/* User Custom Question */}
                      <div className="flex items-start gap-2.5 justify-end animate-fade-in">
                        <div className="space-y-1 max-w-[85%] text-right font-serif">
                          <span className="text-[9px] text-amber-500/80 uppercase tracking-widest font-mono font-bold block font-sans">【时空密使 · 自由追问】</span>
                          <div className="bg-[#1a1208] border border-amber-500/20 text-[#ebd7b5]/85 p-3 rounded-l-xl rounded-tr-xl text-[11.5px] leading-relaxed font-serif text-left">
                            {item.q}
                          </div>
                        </div>
                        <span className="w-7 h-7 rounded-full bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-[10px] shrink-0 text-amber-400 font-sans font-bold">使</span>
                      </div>

                      {/* AI Response */}
                      <div className="flex items-start gap-2.5 text-left animate-fade-in">
                        <span className="w-7 h-7 rounded-full bg-emerald-950 border border-emerald-800 flex items-center justify-center text-[10px] shrink-0 text-emerald-400 font-mono">👁️</span>
                        <div className="space-y-1 max-w-[85%] font-serif">
                          <span className="text-[9px] text-emerald-400/80 uppercase tracking-widest font-mono font-bold block font-sans">【时空破壁局 · 自动辩析】</span>
                          <div className="bg-[#121f16] border border-emerald-900/40 text-[#ebd7b5]/90 p-3 rounded-r-xl rounded-bl-xl text-[11.5px] leading-relaxed font-serif">
                            {item.a}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}

                  {/* Simulated AI Typing bubble */}
                  {lvl1AiTyping && (
                    <div className="flex items-start gap-2.5 text-left animate-fade-in">
                      <span className="w-7 h-7 rounded-full bg-emerald-950 border border-emerald-800 flex items-center justify-center text-[10px] shrink-0 text-emerald-400 font-mono animate-pulse">⏰</span>
                      <div className="space-y-1">
                        <span className="text-[9px] text-emerald-400/80 uppercase tracking-widest font-mono font-bold block">【正在检索调档...】</span>
                        <div className="bg-emerald-950/10 border border-dashed border-emerald-900/30 p-2.5 rounded-lg text-xs font-serif text-emerald-300">
                          <span className="animate-pulse">正在破壁破译历史信纸并回溯，请稍耐候...</span>
                        </div>
                      </div>
                    </div>
                  )}

                </div>

                {/* Footer Controls containing options and query input */}
                <div className="border-t border-[#c9a96e]/20 bg-[#16120e] p-3 sm:p-4 space-y-3 shrink-0">
                  
                  {/* Preset Quick replies chips */}
                  {lvl1QuestionsAsked.length < 3 ? (
                    <div className="space-y-1.5 text-left font-sans">
                      <span className="text-[9px] text-[#c9a96e]/80 tracking-widest uppercase font-mono font-bold block mb-1">
                        📂 可选质询课题 (点击向监管使提问):
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {lvl1QAs.map((item, idx) => {
                          const alreadyAsked = lvl1QuestionsAsked.includes(idx);
                          if (alreadyAsked) return null;
                          return (
                            <button
                              key={idx}
                              onClick={() => {
                                setLvl1QuestionsAsked(prev => [...prev, idx]);
                                playPulseSound(500);
                                if (item.voice) playVoice(item.voice);
                              }}
                              title={item.q}
                              className="text-left font-serif text-[11px] p-2 bg-black/40 border border-white/15 rounded-lg text-stone-200 hover:border-amber-500/50 hover:bg-[#201c16] hover:text-[#ebd7b5] cursor-pointer transition-all flex items-start gap-1.5 duration-250 font-medium font-sans w-full min-h-[44px]"
                            >
                              <span className="text-[9px] font-sans font-bold bg-[#c9a96e]/20 text-amber-400 px-1 py-0.5 rounded shrink-0 mt-0.5">问题 {idx+1}</span>
                              <span className="whitespace-normal break-words leading-tight flex-1">{item.q}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <div className="bg-amber-950/20 border border-dashed border-amber-900/30 p-2 rounded-lg text-center text-xs text-[#ebd7b5]/80 font-serif">
                       🔒 本关预设三问次数已满，历史古籍切面已完全锁封！您可以继续做自定义探疑，或点击下方按钮进阶证据裁夺。
                    </div>
                  )}

                  {/* Free chat input */}
                  {lvl1QuestionsAsked.length < 3 && (
                    <div className="pt-1.5 border-t border-white/5 space-y-1 text-left font-sans">
                      <span className="text-[9.5px] font-mono text-stone-500 uppercase tracking-widest block">✍️ 自定义手书词句质询时空：</span>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={lvl1CustomQuery}
                          onChange={(e) => setLvl1CustomQuery(e.target.value)}
                          placeholder="例：刘贺有谋反的证据吗？/ 螭纽白玉有什么讲究？..."
                          className="flex-grow bg-black/60 border border-[#c9a96e]/25 text-[#ebd7b5] placeholder-stone-600 rounded-lg px-3 py-2 text-xs outline-none focus:border-amber-400 font-serif"
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleAskCustomQuery();
                          }}
                        />
                        <button
                          disabled={lvl1AiTyping || !lvl1CustomQuery.trim()}
                          onClick={handleAskCustomQuery}
                          className="px-4 py-2 bg-amber-600 hover:bg-amber-500 text-black text-xs font-bold rounded-lg transition-colors cursor-pointer shrink-0 font-sans"
                        >
                          {lvl1AiTyping ? '调卷中...' : '提交追问'}
                        </button>
                      </div>
                    </div>
                  )}

                </div>

              </div>

              {/* Progress Button */}
              {(lvl1QuestionsAsked.length > 0 || lvl1CustomAnswers.length > 0) && (
                <div className="pt-2 text-center">
                  <button
                    onClick={() => {
                      setLvl1Step(6);
                      playPulseSound(580);
                    }}
                    className="px-8 py-3 bg-[#c9a96e] text-black font-extrabold text-xs uppercase tracking-widest rounded-lg shadow-xl hover:bg-[#e8d5a3] cursor-pointer transition-all duration-300"
                  >
                    锁定并收纳搜集核心证据 <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}

            </div>
          </div>
        )}

        {/* STEP 6: 线索选择 */}
        {lvl1Step === 6 && (
          <div id="lvl1-step-6" className="bg-[#14120e] border border-[#c9a96e]/30 rounded-xl p-6 md:p-8 space-y-6 shadow-2xl relative animate-fade-in">
            <div className="space-y-4">
              <div className="text-center space-y-1">
                <span className="text-[10px] text-amber-400/80 font-mono tracking-widest uppercase block">六号环节：线索裁夺与搜藏</span>
                <h4 className="text-sm font-bold text-white tracking-wide font-serif">请从本次勘探得出的证据中，至多选定 3 条收纳入案：</h4>
                <p className="text-[10px] text-stone-500">这些证据将作为最后的终审判词底气</p>
              </div>

              {/* Evidence cards matching the levels.ts shards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-3xl mx-auto pt-2">
                {level.shards.map((item) => {
                  const isSelected = selectedShards.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        onToggleShard(0, item);
                        playPulseSound(isSelected ? 300 : 600);
                      }}
                      className={`p-4 border text-left rounded-xl transition-all relative cursor-pointer flex gap-3 items-start group ${
                        isSelected
                          ? 'border-amber-500 bg-[#251f15] text-[#ebd7b5] shadow-lg'
                          : 'border-white/5 bg-black/30 text-stone-400 hover:border-amber-500/30'
                      }`}
                    >
                      <div className="mt-1">
                        <div className={`w-4 h-4 rounded-full border flex items-center justify-center text-[9px] shrink-0 ${
                          isSelected ? 'border-amber-500 bg-amber-500 text-black font-extrabold' : 'border-stone-700'
                        }`}>
                          {isSelected && "✓"}
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <span className="text-[10px] font-sans tracking-widest uppercase block text-amber-400/80">核心证据 #{item.id}</span>
                        <p className="text-xs font-serif leading-relaxed text-white/90">{item.text}</p>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Validation of selection count */}
              <div className="pt-4 text-center space-y-3">
                <p className="text-[10px] text-stone-400">
                  当前已选定数：<strong className="text-amber-400">{selectedShards.length}</strong> / 3 件
                </p>
                
                {selectedShards.length >= 1 && selectedShards.length <= 3 ? (
                  <button
                    onClick={() => {
                      setLvl1Step(7);
                      playPulseSound(880);
                    }}
                    className="px-6 py-2.5 bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-600 hover:to-amber-500 text-black font-extrabold text-xs tracking-wider rounded-lg shadow-lg flex items-center gap-1.5 mx-auto transition-transform hover:scale-105"
                  >
                    归入密信囊并收取拼图 <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <div className="text-[11px] text-[#ebd7b5]/50 italic">
                    请至少选定 1 条、且不多于 3 条证据以封档案
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* STEP 7: 获得密信拼图 */}
        {lvl1Step === 7 && (
          <div id="lvl1-step-7" className="bg-[#14120e] border border-[#c9a96e]/30 rounded-xl p-6 md:p-8 space-y-6 shadow-2xl relative overflow-hidden animate-fade-in text-center">
            {/* Ambient golden lighting pulse */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full bg-[#c9a96e]/5 blur-3xl pointer-events-none" />

            <div className="max-w-md mx-auto space-y-6 relative z-10">
              <span className="text-4xl block animate-bounce">🏺</span>
              
              <div className="space-y-1.5">
                <span className="text-[10px] text-amber-400 font-extrabold uppercase font-mono tracking-[0.2em] block">
                  —— 关卡挑战完成 ——
                </span>
                <h4 className="text-base font-bold text-white tracking-widest font-serif">
                  恭喜密使！荣获第一枚历史密信拼图
                </h4>
              </div>

              {/* Shard visual container mirroring 1/9th portion */}
              <div className="group relative w-48 h-48 mx-auto rounded-xl border border-[#c9a96e]/40 bg-[#16120e] p-2 flex items-center justify-center shadow-2xl transition-transform duration-500 hover:rotate-3">
                <div className="absolute inset-0 bg-gradient-to-br from-[#c9a96e]/10 to-transparent rounded-xl" />
                
                <div className="text-center space-y-3">
                  {selfieImage ? (
                    <div className="relative w-40 h-40 mx-auto rounded-lg overflow-hidden border-2 border-amber-500/50 shadow-inner">
                      <img 
                        src={selfieImage} 
                        className="w-full h-full object-cover scale-[300%] origin-top-left" 
                        style={{ clipPath: 'inset(0% 66% 66% 0%)' }} 
                        referrerPolicy="no-referrer"
                        alt="时空合成画像碎片" 
                      />
                      <div className="absolute inset-0 bg-[#c9a96e]/10 mix-blend-color" />
                      <div className="absolute inset-x-0 bottom-0 bg-black/80 py-1 text-[8px] font-mono text-amber-400 uppercase tracking-widest">
                        正中左 1/9 密信残页
                      </div>
                    </div>
                  ) : (
                    <div className="w-36 h-36 mx-auto rounded-lg bg-[#251f15] border border-amber-500/25 flex flex-col items-center justify-center p-3">
                      <div className="w-12 h-12 rounded-full border border-dashed border-amber-500/40 flex items-center justify-center text-amber-300 font-mono text-xs animate-pulse">
                        1/9
                      </div>
                      <span className="text-[9px] text-[#ebd7b5]/60 font-serif block mt-2">
                        时空合成画像碎片
                      </span>
                    </div>
                  )}
                  <p className="text-[10px] text-stone-500 font-serif">
                    背面：刘贺绝密信札一角-墨迹残留
                  </p>
                </div>
              </div>

              {/* AI voice character bubble */}
              <div className="p-4 bg-[#1a1712] border border-amber-500/10 rounded-xl space-y-1.5 text-left text-xs font-serif leading-relaxed relative">
                <span className="text-[9px] text-amber-400 font-extrabold uppercase font-mono tracking-widest flex items-center justify-center gap-1.5">【<img src="/time_manager.png" alt="AI" className="w-3.5 h-3.5 rounded-full inline" />时空管理者 · 秘音引导】</span>
                <p className="text-[#ebd7b5]/90">
                  “第一块拼图已收入你的密信囊中。前方还有更多线索——让我们先去看看刘贺的家世渊源。”
                </p>
              </div>

              <div className="pt-2">
                <button
                  onClick={onFinishLevel}
                  className="px-8 py-3 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-extrabold text-xs uppercase tracking-widest rounded-lg shadow-xl inline-flex items-center gap-1.5 cursor-pointer transition-all duration-300 hover:scale-105 active:scale-95"
                >
                  晋级第二关口：家世起伏渊源 <ArrowRight className="w-4.5 h-4.5" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderCustomLevel2 = () => {
    return (
      <div className="w-full max-w-4xl mx-auto space-y-6 animate-fade-in relative font-sans">
        {/* Step Checkpoint Navbar HUD */}
        <div className="w-full bg-[#1c1813]/90 border border-[#c9a96e]/30 rounded-xl p-3 sm:p-4 text-center relative overflow-hidden shadow-xl">
          <div className="absolute top-0 right-0 p-1 bg-[#c9a96e]/10 border-l border-b border-[#c9a96e]/20 text-[9px] font-mono text-[#c9a96e] uppercase tracking-widest hidden sm:block">
            刘贺世家·昌邑世系 历史控制台
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="text-left">
              <span className="text-[10px] text-[#c9a96e]/80 uppercase tracking-widest font-bold block">
                时空探索 · 第二关家庭背景
              </span>
              <h3 className="text-lg font-bold text-white tracking-wider flex items-center gap-2 font-serif">
                <span className="text-[#c9a96e]">🍲</span> “昌邑食官”青铜锺 — 昌邑旧物 & 宗室根脉
              </h3>
            </div>
            {/* Step badges */}
            <div className="flex flex-wrap items-center gap-1">
              {[1, 2, 3, 4, 5, 6, 7].map((num) => {
                const stepLabels = ["导寻", "三扫", "族谱", "疑窦", "提问", "裁断", "拼图"];
                const isCurrent = lvl2Step === num;
                const isPassed = lvl2Step > num;
                return (
                  <button
                    key={num}
                    onClick={() => {
                      if (num < lvl2Step) setLvl2Step(num);
                    }}
                    disabled={num > lvl2Step && !lvl2PuzzleCorrect}
                    className={`text-[10px] px-2 py-0.5 rounded transition-all flex items-center gap-1 ${
                      isCurrent
                        ? 'bg-[#c9a96e]/20 border border-[#c9a96e] text-[#e8d5a3] font-bold shadow-md'
                        : isPassed
                          ? 'bg-[#182a1e] border border-emerald-800 text-emerald-400'
                          : 'bg-black/30 border border-white/5 text-stone-500 cursor-not-allowed'
                    }`}
                  >
                    <span>{num}</span>
                    <span className="hidden sm:inline font-serif">{stepLabels[num - 1]}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* STEP 1: AI引导寻物 */}
        {lvl2Step === 1 && (
          <div id="lvl2-step-1" className="bg-[#14120e] border border-[#c9a96e]/30 rounded-xl p-6 md:p-8 space-y-6 shadow-2xl relative animate-fade-in text-left">
            <div className="space-y-6 max-w-3xl mx-auto">
              <div className="px-4 py-3 bg-[#c9a96e]/5 border border-[#c9a96e]/20 rounded-xl space-y-2 relative">
                <span className="text-[10px] text-amber-400/80 font-bold font-mono tracking-widest block uppercase">【时空大密使 · AI语音引导】</span>
                <p className="text-sm text-[#ebd7b5] leading-relaxed font-serif">
                  “🔍 重点提示：密使，海昏侯的背景需要好好调查一番。”
                </p>
                <div id="voice-control-l2" className="mt-3 flex items-center justify-between bg-amber-500/5 px-3 py-1.5 border border-amber-500/10 rounded-lg">
                  <div className="flex items-center gap-2">
                    <div className={`w-1.5 h-1.5 rounded-full ${currentlySpeakingText ? 'bg-emerald-500 animate-pulse' : 'bg-stone-600'}`} />
                    <span className="text-[10.5px] text-stone-400 font-sans">
                      {currentlySpeakingText ? '🔊 正在播放AI语音讲解...' : '🔇 语音播放已暂停'}
                    </span>
                  </div>
                  <div className="flex gap-2 font-sans">
                    <button
                      onClick={() => {
                        playPulseSound(450);
                        if (currentlySpeakingText) {
                          stopVoice();
                        } else {
                          playVoice(`密使，海昏侯的背景需要好好调查一番。已知他在成为皇帝前，来自昌邑王国。在这个展区有三件青铜器，一眼就能看出它们来自昌邑国——因为它们身上刻着同一个标记。去找找看。`);
                        }
                      }}
                      className="px-2 py-0.5 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 rounded text-[10px] text-amber-300 font-bold cursor-pointer transition-colors"
                    >
                      {currentlySpeakingText ? '⏹️ 停止' : '▶️ 播放'}
                    </button>
                    <button
                      onClick={() => {
                        setIsPlayingVoice(!isPlayingVoice);
                        playPulseSound(400);
                      }}
                      className="px-2 py-0.5 bg-stone-500/10 hover:bg-stone-500/20 border border-stone-500/20 rounded text-[10px] text-stone-400 font-bold cursor-pointer transition-colors"
                    >
                      {isPlayingVoice ? '自动播放: 开启' : '自动播放: 关闭'}
                    </button>
                  </div>
                </div>
                <div className="text-[11px] text-stone-500 italic mt-2 border-t border-white/5 pt-2 font-serif">
                  提示：通过照片识别这些象征贵胄身份的青铜重器，能解锁绝密档案。而在现场，还配备有大汉帝脉的完整世系轴图和多媒体族谱拼图面板。
                </div>
              </div>

              {/* Museum Scene Overview & Interactive Hotspots */}
              <div className="p-4 bg-black/60 border border-[#c9a96e]/15 rounded-xl space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-xs font-bold text-[#c9a96e] font-serif">🏛️ 游玩场景：刘贺世家 · 昌邑溯源</h4>
                    <p className="text-[10px] text-stone-500 mt-0.5">位置：西汉海昏侯国遗址博物馆 1F 刘贺世家展区（4号位）</p>
                  </div>
                  <button
                    onClick={() => {
                      setLvl2HintRequested(true);
                      playPulseSound(500);
                    }}
                    className="text-xs bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-300 px-3 py-1 rounded transition-colors cursor-pointer"
                  >
                    💡 申请定位透镜
                  </button>
                </div>

                {lvl2HintRequested && (
                  <div id="lvl2-hint-box" className="text-xs text-[#ebd7b5]/90 space-y-2 bg-[#1e1a14] p-3 border border-amber-500/20 rounded-lg animate-fade-in font-serif">
                    <p className="font-semibold text-amber-400">🔍 定位线索提示：</p>
                    <p>【物像特征】：展柜里并列陈列着三件气宇不凡的西汉铜器（盛酒锺、炊煮鼎、蒸食甗）。请贴近这组器皿并对准瓶身小篆铭文，让管理局对核装置识别出“昌邑食官”字印。</p>
                  </div>
                )}

                {/* Dark-red museum visual representation with blinky hotspots */}
                <div className="relative w-full aspect-[21/9] rounded-lg border border-red-950 bg-gradient-to-b from-[#241111]/80 to-[#120505] overflow-hidden flex flex-col items-center justify-center p-3 text-center">
                  <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(185,28,28,0.1)_0%,transparent_100%)]" />
                  
                  <div className="relative z-10 space-y-1">
                    <span className="text-[10px] text-red-500 font-mono tracking-widest block uppercase">【 1F 展区·暗红色陈列室模拟图 】</span>
                    <p className="text-[9px] text-[#ebd7b5]/60 max-w-md mx-auto">展厅内华灯微冷，正橱柜摆放着三只古朴铜器，展柜上方悬挂谱系金图，右侧设有族谱屏。</p>
                  </div>

                  {/* Hotspots wrapper */}
                  <div className="absolute inset-0 z-20 pointer-events-auto">
                    {/* Hotspot A: Bronzes */}
                    <div className="absolute left-[25%] top-[55%] -translate-x-1/2 -translate-y-1/2 group">
                      <div className="w-5 h-5 rounded-full bg-amber-500/30 border border-amber-400 flex items-center justify-center cursor-pointer animate-ping absolute" />
                      <div className="w-5 h-5 rounded-full bg-amber-500/50 border border-amber-400 flex items-center justify-center cursor-pointer relative font-bold text-[9px] text-white">
                        A
                      </div>
                      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 w-44 bg-black/95 text-[9.5px] p-2 rounded-lg border border-[#c9a96e]/30 shadow-xl opacity-0 scale-95 group-hover:opacity-100 group-hover:scale-100 transition-all text-left pointer-events-none text-stone-300 font-serif leading-relaxed">
                        <strong className="text-amber-400">热点 A：青铜器展柜</strong>
                        <p className="mt-0.5">并列展示刻有“昌邑食官”铭文的三大重器，为王府盛宴之具。</p>
                      </div>
                    </div>

                    {/* Hotspot B: Family Tree Screen */}
                    <div className="absolute left-[50%] top-[40%] -translate-x-1/2 -translate-y-1/2 group">
                      <div className="w-5 h-5 rounded-full bg-[#c9a96e]/30 border border-[#ebd7b5] flex items-center justify-center cursor-pointer animate-ping absolute" />
                      <div className="w-5 h-5 rounded-full bg-[#c9a96e]/50 border border-[#ebd7b5] flex items-center justify-center cursor-pointer relative font-bold text-[9px] text-white">
                        B
                      </div>
                      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 w-44 bg-black/95 text-[9.5px] p-2 rounded-lg border border-[#c9a96e]/30 shadow-xl opacity-0 scale-95 group-hover:opacity-100 group-hover:scale-100 transition-all text-left pointer-events-none text-stone-300 font-serif leading-relaxed">
                        <strong className="text-amber-400">热点 B：族谱屏</strong>
                        <p className="mt-0.5">多媒体交互大屏，待填补拼对的大汉皇家血脉谱系缺遗。</p>
                      </div>
                    </div>

                    {/* Hotspot C: Imperial譜 */}
                    <div className="absolute left-[75%] top-[30%] -translate-x-1/2 -translate-y-1/2 group">
                      <div className="w-5 h-5 rounded-full bg-red-500/30 border border-red-400 flex items-center justify-center cursor-pointer animate-ping absolute" />
                      <div className="w-5 h-5 rounded-full bg-red-500/50 border border-red-400 flex items-center justify-center cursor-pointer relative font-bold text-[9px] text-white">
                        C
                      </div>
                      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 w-44 bg-black/95 text-[9.5px] p-2 rounded-lg border border-[#c9a96e]/30 shadow-xl opacity-0 scale-95 group-hover:opacity-100 group-hover:scale-100 transition-all text-left pointer-events-none text-stone-300 font-serif leading-relaxed">
                        <strong className="text-red-400">热点 C：帝王谱系图</strong>
                        <p className="mt-0.5">悬于展区上方的庄重卷轴，记录由汉武帝绵延至宣帝的承嗣渊源。</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-2 text-center">
                <button
                  onClick={() => {
                    setLvl2Step(2);
                    playPulseSound(580);
                  }}
                  className="px-8 py-3 bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-500 hover:to-amber-600 text-black font-extrabold text-xs uppercase tracking-widest rounded-lg shadow-lg flex items-center gap-1.5 mx-auto cursor-pointer transition-transform duration-200 hover:scale-105"
                >
                  对准标记进行全息拍照匹配 <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: 拍照讲解 */}
        {lvl2Step === 2 && (
          <div id="lvl2-step-2" className="bg-[#14120e] border border-[#c9a96e]/30 rounded-xl p-6 md:p-8 space-y-6 shadow-2xl relative animate-fade-in text-left">
            <div className="space-y-4">
              <div className="text-center space-y-1">
                <span className="text-[10px] text-[#c9a96e] font-mono tracking-widest uppercase block">二号环节：昌邑膳器青铜铭文频扫</span>
                <p className="text-xs text-stone-400">依次对齐识别展柜内的三件青铜膳食礼器，开启长安内署讲解</p>
              </div>

              {/* Holographic scanner viewport */}
              <div className="max-w-xl mx-auto aspect-video rounded-xl border border-red-950/40 bg-black relative overflow-hidden flex flex-col items-center justify-center p-4">
                <div className="absolute top-2 left-2 text-[8px] font-mono text-[#c9a96e]/60">时空仪对核版本: 2.1</div>
                <div className="absolute top-2 right-2 text-[8px] font-mono text-red-500 animate-pulse">● 识别模式: 诸形频扫</div>
                <div className="absolute bottom-2 left-2 text-[8px] font-mono text-stone-600">系统校准: 已锁定</div>
                <div className="absolute bottom-2 right-2 text-[8px] font-mono text-[#c9a96e]/60">地点: 1楼刘贺世家4号位展区</div>

                {lvl2Scanning ? (
                  <div className="w-full text-center space-y-3 relative z-10 animate-pulse">
                    <span className="text-3xl animate-spin block">🌀</span>
                    <p className="text-xs font-mono text-[#c9a96e]">【时空对偶仪 · 铭文图像拼接中... {lvl2ScanProgress}%】</p>
                    <div className="w-48 h-1 bg-stone-900 mx-auto rounded-full overflow-hidden">
                      <div className="bg-amber-500 h-full transition-all" style={{ width: `${lvl2ScanProgress}%` }} />
                    </div>
                  </div>
                ) : (
                  <div className="w-full space-y-4 text-center z-10">
                    <div className="grid grid-cols-3 gap-2 sm:gap-4 max-w-lg mx-auto">
                      {/* Bronze 1: Zhong */}
                      <button
                        disabled={lvl2Scanned1}
                        onClick={() => runLvl2CameraScan('zhong')}
                        className={`p-2.5 border rounded-lg transition-all ${
                          lvl2Scanned1
                            ? 'border-emerald-600 bg-emerald-950/20 text-emerald-400'
                            : 'border-[#c9a96e]/20 bg-amber-950/10 text-[#ebd7b5] hover:border-[#c9a96e]'
                        }`}
                      >
                        <img src="/changyi_zhong.png" alt="昌邑食官青铜锺" className="w-12 h-12 object-contain mx-auto mb-1 drop-shadow-[0_0_8px_rgba(201,169,110,0.4)]" />
                        <span className="text-[10px] block font-semibold font-serif">【昌邑食官】青铜锺</span>
                        <span className="text-[8.5px] text-stone-500 block mt-1 leading-tight">
                          {lvl2Scanned1 ? '已载入 ✅' : '点此录入盛酒器'}
                        </span>
                      </button>

                      {/* Bronze 2: Ding */}
                      <button
                        disabled={lvl2Scanned2 || !lvl2Scanned1}
                        onClick={() => runLvl2CameraScan('ding')}
                        className={`p-2.5 border rounded-lg transition-all ${
                          !lvl2Scanned1
                            ? 'border-white/5 bg-transparent text-stone-700 cursor-not-allowed'
                            : lvl2Scanned2
                              ? 'border-emerald-600 bg-emerald-950/20 text-emerald-400'
                              : 'border-[#c9a96e]/20 bg-amber-950/10 text-[#ebd7b5] hover:border-[#c9a96e]'
                        }`}
                      >
                        <img src="/changyi_ding.png" alt="昌邑食官青铜鼎" className="w-12 h-12 object-contain mx-auto mb-1 drop-shadow-[0_0_8px_rgba(201,169,110,0.4)]" />
                        <span className="text-[10px] block font-semibold font-serif">【昌邑食官】青铜鼎</span>
                        <span className="text-[8.5px] text-stone-500 block mt-1 leading-tight">
                          {!lvl2Scanned1 ? '需先扫第一器' : lvl2Scanned2 ? '已载入 ✅' : '点此录入炊煮器'}
                        </span>
                      </button>

                      {/* Bronze 3: Yan */}
                      <button
                        disabled={lvl2Scanned3 || !lvl2Scanned2}
                        onClick={() => runLvl2CameraScan('yan')}
                        className={`p-2.5 border rounded-lg transition-all ${
                          !lvl2Scanned2
                            ? 'border-white/5 bg-transparent text-stone-700 cursor-not-allowed'
                            : lvl2Scanned3
                              ? 'border-emerald-600 bg-emerald-950/20 text-emerald-400'
                              : 'border-[#c9a96e]/20 bg-amber-950/10 text-[#ebd7b5] hover:border-[#c9a96e]'
                        }`}
                      >
                        <img src="/changyi_yan.png" alt="昌邑食官青铜甗" className="w-12 h-12 object-contain mx-auto mb-1 drop-shadow-[0_0_8px_rgba(201,169,110,0.4)]" />
                        <span className="text-[10px] block font-semibold font-serif">【昌邑食官】青铜甗</span>
                        <span className="text-[8.5px] text-stone-500 block mt-1 leading-tight">
                          {!lvl2Scanned2 ? '需先扫前两器' : lvl2Scanned3 ? '已载入 ✅' : '点此录入蒸食器'}
                        </span>
                      </button>
                    </div>
                  </div>
                )}

                {lvl2Scanning && (
                  <div className="absolute left-0 right-0 h-[2px] bg-red-500/80 shadow-[0_0_8px_rgba(239,68,68,0.8)] animate-bounce" />
                )}
              </div>

              {/* Explanations */}
              {(lvl2Scanned1 || lvl2Scanned2 || lvl2Scanned3) && (
                <div className="space-y-3 max-w-2xl mx-auto pt-2 animate-fade-in font-serif">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    {lvl2Scanned1 && (
                      <div className="p-3 bg-[#171410] border border-[#c9a96e]/25 rounded-lg space-y-1">
                        <strong className="text-amber-400 text-[11px]">🍶 青铜锺（酒具）说明</strong>
                        <p className="text-stone-400 text-[10px] leading-relaxed">“昌邑食官”刻于高圈足，作为专看管盛酒之用，证实昌邑膳署的完备尊仪。</p>
                      </div>
                    )}
                    {lvl2Scanned2 && (
                      <div className="p-3 bg-[#171410] border border-[#c9a96e]/25 rounded-lg space-y-1">
                        <strong className="text-amber-400 text-[11px]">🍖 青铜鼎（炊具）说明</strong>
                        <p className="text-stone-400 text-[10px] leading-relaxed">鼎身附有刻字，用以祭天和宗室分肉，是西汉高级宗亲身份的不刊之论。</p>
                      </div>
                    )}
                    {lvl2Scanned3 && (
                      <div className="p-3 bg-[#171410] border border-[#c9a96e]/25 rounded-lg space-y-1">
                        <strong className="text-amber-400 text-[11px]">💨 青铜甗（蒸具）说明</strong>
                        <p className="text-stone-400 text-[10px] leading-relaxed">双耳分体甑鬲，蒸汽穿流虹对。这套极讲究分餐和洁净的用器是地位的辅证。</p>
                      </div>
                    )}
                  </div>

                  {lvl2Scanned1 && lvl2Scanned2 && lvl2Scanned3 && (
                    <div className="p-4 bg-[#1e1a14] border border-[#c9a96e]/40 rounded-xl space-y-2 mt-4 text-xs">
                      <span className="text-[10px] font-mono text-amber-500 tracking-wider block font-bold">【时空大档案·全盘拼接解析】</span>
                      <p className="text-[#ebd7b5]/90 leading-relaxed text-xs">
                        “密使，这三件器皿上的‘昌邑食官’字样，向我们述说了一段不凡的历史。它们是刘贺作为第一代昌邑王一脉世袭地位的铁证，表明刘贺自降生便生活在钟鸣鼎食的至高王室权力中心。即使此后被废、流落海昏，他依然固执地将这些刻有昌邑王家印记的重器带在身边，不仅作为膳食之用，更是他心中王族血统的无声捍卫。”
                      </p>
                    </div>
                  )}
                </div>
              )}

              {lvl2Scanned1 && lvl2Scanned2 && lvl2Scanned3 && (
                <div className="pt-4 text-center">
                  <button
                    onClick={() => {
                      setLvl2Step(3);
                      playPulseSound(580);
                    }}
                    className="px-6 py-2.5 bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-600 hover:to-amber-500 text-black font-extrabold text-xs tracking-wider rounded-lg shadow-lg flex items-center gap-1.5 mx-auto transition-transform hover:scale-105 cursor-pointer"
                  >
                    前往三号环节：宗族谱表密契拼对 <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* STEP 3: 互动解谜——族谱拼图 */}
        {lvl2Step === 3 && (
          <div id="lvl2-step-3" className="bg-[#14120e] border border-[#c9a96e]/30 rounded-xl p-5 md:p-8 space-y-6 shadow-2xl relative animate-fade-in text-left">
            <div className="space-y-4">
              <div className="text-center space-y-1">
                <span className="text-[10px] text-[#c9a96e] font-mono tracking-widest uppercase block">三号环节：大汉宗室世牒缺陷拼补</span>
                <p className="text-xs text-stone-400">请拖拽或点击底部的大汉王室卡牌，使诸大尊属各归其系</p>
              </div>

              {/* AI bubble prompt */}
              <div className="p-3.5 bg-amber-950/20 border border-[#c9a96e]/15 rounded-xl space-y-1 font-serif text-xs">
                <span className="text-[9.5px] text-amber-400 font-extrabold tracking-widest">【时空伴读者 · 世统引导】</span>
                <p className="text-[#ebd7b5]/90">
                  “昌邑王这一支的血脉来历可不简单。屏幕上是一张不完整的家族族谱，请将刘彻武帝、李夫人、刘髆、刘贺、刘询（刘病已）汉宣帝、刘弗陵等人物，放置到正确的分支位置上。”
                </p>
              </div>

              <div className="flex justify-between items-center bg-black/30 p-2.5 rounded-lg border border-amber-500/10">
                <span className="text-[10px] text-stone-400">若在理清复杂的汉朝皇族谱系时遇到困难，可以向时空伴读者索要家族树杈关联：</span>
                <button
                  onClick={() => {
                    setLvl2GameHintRequested(!lvl2GameHintRequested);
                    playPulseSound(500);
                  }}
                  className="px-2.5 py-1 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] rounded font-bold cursor-pointer transition-colors shrink-0"
                >
                  {lvl2GameHintRequested ? '收起提示 ✕' : '💡 获取寻找线索提示'}
                </button>
              </div>

              {lvl2GameHintRequested && (
                <div id="lvl2-game-hint" className="p-3 bg-amber-500/5 border border-dashed border-amber-500/20 rounded-lg text-xs leading-relaxed text-[#ebd7b5] animate-fade-in font-serif space-y-1">
                  <p className="font-bold text-amber-400">🔍 世谱代系线索小笺：</p>
                  <p>【世谱关系】：汉武帝刘彻 与 宠妃李夫人 诞下了 昌邑王刘髆。刘髆 传位给子 刘贺。刘贺 曾受召即位天子27天。汉宣帝刘询（刘病已） 则是武帝大太子之曾孙，在刘贺受废后接过了帝系正统。您可以根据长幼、代系及君臣关系，把每个人物卡拖拽到它相连的分支树杈上。</p>
                </div>
              )}

              {/* Preserve existing genealogy dragging styling and widget intact (rendered directly inside the level box) */}
              <div className="border border-[#c9a96e]/20 rounded-xl p-4 bg-black/40 shadow-inner relative">
                <MiniGame level={level} onComplete={() => { setLvl2PuzzleCorrect(true); playPulseSound(880); }} />
              </div>

              {/* Explanatory insights triggered once solved */}
              {lvl2PuzzleCorrect && (
                <div className="p-4 bg-[#1a2d1d] border border-emerald-800/40 rounded-xl space-y-2 text-xs font-serif leading-relaxed animate-fade-in">
                  <span className="text-[10px] text-emerald-400 font-mono tracking-widest font-extrabold uppercase block font-sans">✓ 大汉王权血脉拼合成功 · 解密词卷：</span>
                  <div className="space-y-1 text-emerald-200">
                    <p>• <strong>汉武帝宠妃李夫人</strong>是刘贺的亲生祖母，倾国佳人早逝，其兄李广利则是统领重兵的贰师大将军；</p>
                    <p>• 首嗣首王<strong>昌邑哀王刘髆</strong>英逝后，年仅5岁的刘贺继承第一代昌邑王的鼎重王统；</p>
                    <p>• 核心承玺人<strong>汉昭帝</strong>（武帝小儿子）21岁无子嗣崩逝，霍光强臣集团由此选择并迎接年轻的刘贺赶赴未央宫继承大宝；</p>
                    <p>• 刘贺登基二十七天骤废后，霍光集团立汉武帝戾大太子曾孙<strong>刘病已</strong>即位——即今日朝廷正主<strong>汉宣帝</strong>。</p>
                  </div>
                </div>
              )}

              {lvl2PuzzleCorrect && (
                <div className="pt-2 text-center">
                  <button
                    onClick={() => {
                      setLvl2Step(4);
                      playPulseSound(580);
                    }}
                    className="px-6 py-2.5 bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-600 hover:to-amber-500 text-black font-extrabold text-xs tracking-wider rounded-lg shadow-lg flex items-center gap-1.5 mx-auto transition-transform hover:scale-105 cursor-pointer"
                  >
                    探析时空管理者的历史疑问 <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* STEP 4: 时空管理者的疑问 */}
        {lvl2Step === 4 && (
          <div id="lvl2-step-4" className="bg-[#14120e] border border-[#c9a96e]/30 rounded-xl p-6 md:p-8 space-y-6 shadow-2xl relative animate-fade-in text-left">
            <div className="space-y-6 max-w-2xl mx-auto font-serif">
              <div className="text-center space-y-1">
                <span className="text-[10px] text-[#c9a96e] font-mono tracking-widest uppercase block font-sans">四号环节：时空纠结枢纽 · 疑问</span>
                <h4 className="text-base font-bold text-white tracking-widest leading-relaxed">时空局总管对刘贺一生的千古双向评诂</h4>
              </div>

              <div className="px-4 py-3 bg-[#c9a96e]/5 border border-[#c9a96e]/20 rounded-xl space-y-2 relative">
                <span className="text-[10px] text-amber-400/80 font-bold font-mono tracking-widest block uppercase font-sans">【管理法座秘言】</span>
                <p className="text-sm text-[#ebd7b5] leading-relaxed italic">
                  “从祖母李夫人得宠，到父亲刘髆封王，再到自己被选中继承大统——刘贺的一生似乎被更大的力量推着走。他是野心勃勃的阴谋家，还是大时代中的一枚棋子？”
                </p>
              </div>

              {/* The Two Dissonant Perspectives on his noble bloodline */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                <div className="p-4 bg-[#231212]/30 border border-red-950/40 rounded-xl space-y-2">
                  <span className="text-[10px] text-red-400 font-extrabold uppercase font-sans tracking-wide block">⚖️ 倾向一：暗含篡玺的野心政谋客</span>
                  <p className="text-[11px] text-stone-400 leading-normal">
                    其骨子里刻满李氏家族一贯推波夺嫡的权力印痕。入主承天大位便迅速拉拢三百多昌邑心腹，极力架空霍光。这二十七日乃是一场高傲野心家的反攻。
                  </p>
                </div>

                <div className="p-4 bg-[#141e25]/30 border border-sky-950/40 rounded-xl space-y-2">
                  <span className="text-[10px] text-sky-400 font-extrabold uppercase font-sans tracking-wide block">♟️ 倾向二：身不由己的傀儡废纸牌</span>
                  <p className="text-[11px] text-stone-400 leading-normal">
                    因无朝堂根基才被霍光随意迎上做挡箭牌。在朝期间毫无真正政权，所做仅是不甘沦为摆设的垂死抗争，最终沦为霍光家族杀鸡儆猴的垫脚冤魂。
                  </p>
                </div>
              </div>

              <div className="pt-2 text-center">
                <button
                  onClick={() => {
                    setLvl2Step(5);
                    playPulseSound(580);
                  }}
                  className="px-6 py-2.5 bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-600 hover:to-amber-500 text-black font-extrabold text-xs tracking-wider rounded-lg shadow-lg flex items-center gap-1.5 mx-auto transition-transform hover:scale-105 cursor-pointer"
                >
                  向时空管理者提问（开启三问环节） <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* STEP 5: 玩家提问（三问环节） */}
        {lvl2Step === 5 && (
          <div id="lvl2-step-5" className="bg-[#14120e] border border-[#c9a96e]/30 rounded-xl p-4 sm:p-6 shadow-2xl relative animate-fade-in text-left">
            <div className="space-y-4 max-w-3xl mx-auto">
              {/* Header HUD */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-white/5 pb-3 gap-2">
                <div>
                  <span className="text-[10px] text-[#c9a96e] uppercase tracking-widest font-mono font-bold block">密使专属多维大询论</span>
                  <h4 className="text-sm font-bold text-white tracking-wide font-serif">五号环节：大汉王统疑澜质谱</h4>
                </div>
                <div className="text-[10px] font-mono text-[#c9a96e] bg-[#c9a96e]/10 px-2 py-0.5 rounded border border-[#c9a96e]/20 self-start font-sans font-bold">
                  已发问数: {lvl2QuestionsAsked.length}/3 · {3 - lvl2QuestionsAsked.length > 0 ? `还能提问 ${3 - lvl2QuestionsAsked.length} 次` : '预设提问已满'}
                </div>
              </div>

              {/* Integrated Dialogue Console */}
              <div className="w-full bg-[#0c0a08]/90 border border-[#c9a96e]/20 rounded-xl overflow-hidden shadow-xl flex flex-col h-[480px] font-sans">
                
                {/* Scrollable Dialogue Stream */}
                <div ref={lvl2ScrollContainerRef} className="flex-1 overflow-y-auto p-4 space-y-4 no-scrollbar bg-black/60">
                  
                  {/* Assistant Initial Greeting */}
                  <div className="flex items-start gap-2.5 text-left animate-fade-in">
                    <span className="w-7 h-7 rounded-full bg-emerald-950 border border-emerald-800 flex items-center justify-center text-[10px] shrink-0 text-emerald-400 font-mono">👁️</span>
                    <div className="space-y-1 max-w-[85%]">
                      <span className="text-[9px] text-[#c9a96e]/80 uppercase tracking-widest font-mono font-bold block">【时空破壁局 · 档案监管史】</span>
                      <div className="bg-emerald-950/20 border border-emerald-900/30 text-[#e2f0e5] p-3 rounded-r-xl rounded-bl-xl text-[11.5px] leading-relaxed font-serif">
                        “🔍 重点提示：密使，有关昌邑王府与大汉世系，...”
                      </div>
                    </div>
                  </div>

                  {/* Render Dialogues of Asked Questions */}
                  {lvl2QuestionsAsked.map((idxKey) => {
                    const obj = lvl2QAs[idxKey];
                    return (
                      <div key={`preset-${idxKey}`} className="space-y-4">
                        {/* User Question */}
                        <div className="flex items-start gap-2.5 justify-end animate-fade-in">
                          <div className="space-y-1 max-w-[85%] text-right font-serif">
                            <span className="text-[9px] text-amber-500/80 uppercase tracking-widest font-mono font-bold block font-sans">【时空密使】</span>
                            <div className="bg-amber-950/20 border border-amber-500/20 text-[#ebd7b5] p-3 rounded-l-xl rounded-tr-xl text-[11.5px] leading-relaxed font-serif text-left">
                              {obj.q}
                            </div>
                          </div>
                          <span className="w-7 h-7 rounded-full bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-[10px] shrink-0 font-bold text-amber-400 font-sans">使</span>
                        </div>

                        {/* AI Answer */}
                        <div className="flex items-start gap-2.5 text-left animate-fade-in">
                          <span className="w-7 h-7 rounded-full bg-emerald-950 border border-emerald-800 flex items-center justify-center text-[10px] shrink-0 text-emerald-400 font-mono">👁️</span>
                          <div className="space-y-1 max-w-[85%] font-serif">
                            <span className="text-[9px] text-emerald-400/80 uppercase tracking-widest font-mono font-bold block font-sans">【时空破壁局 · 档案核对】</span>
                            <div className="bg-[#121f16] border border-emerald-900/40 text-[#ebd7b5]/90 p-3 rounded-r-xl rounded-bl-xl text-[11.5px] leading-relaxed font-serif">
                              {obj.a}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {/* Custom Free QAs answers */}
                  {lvl2CustomAnswers.map((item, i) => (
                    <div key={`custom-${i}`} className="space-y-4">
                      {/* User Custom Question */}
                      <div className="flex items-start gap-2.5 justify-end animate-fade-in">
                        <div className="space-y-1 max-w-[85%] text-right font-serif">
                          <span className="text-[9px] text-amber-500/80 uppercase tracking-widest font-mono font-bold block font-sans">【时空密使 · 自定义追问】</span>
                          <div className="bg-[#1a1208] border border-amber-500/20 text-[#ebd7b5]/85 p-3 rounded-l-xl rounded-tr-xl text-[11.5px] leading-relaxed font-serif text-left">
                            {item.q}
                          </div>
                        </div>
                        <span className="w-7 h-7 rounded-full bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-[10px] shrink-0 text-amber-400 font-sans font-bold">使</span>
                      </div>

                      {/* AI Response */}
                      <div className="flex items-start gap-2.5 text-left animate-fade-in">
                        <span className="w-7 h-7 rounded-full bg-emerald-950 border border-emerald-800 flex items-center justify-center text-[10px] shrink-0 text-emerald-400 font-mono">👁️</span>
                        <div className="space-y-1 max-w-[85%] font-serif">
                          <span className="text-[9px] text-emerald-400/80 uppercase tracking-widest font-mono font-bold block font-sans">【时空破壁局 · 自动考记】</span>
                          <div className="bg-[#121f16] border border-emerald-900/40 text-[#ebd7b5]/90 p-3 rounded-r-xl rounded-bl-xl text-[11.5px] leading-relaxed font-serif">
                            {item.a}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}

                  {/* Simulated AI Typing bubble */}
                  {lvl2AiTyping && (
                    <div className="flex items-start gap-2.5 text-left animate-fade-in">
                      <span className="w-7 h-7 rounded-full bg-emerald-950 border border-emerald-800 flex items-center justify-center text-[10px] shrink-0 text-emerald-400 font-mono animate-pulse">⏰</span>
                      <div className="space-y-1">
                        <span className="text-[9px] text-emerald-400/80 uppercase tracking-widest font-mono font-bold block">【正在研对汉书氏世系...】</span>
                        <div className="bg-emerald-950/10 border border-dashed border-emerald-900/30 p-2.5 rounded-lg text-xs font-serif text-emerald-300">
                          <span className="animate-pulse">正在破壁破译历史信纸并回溯，请稍耐候...</span>
                        </div>
                      </div>
                    </div>
                  )}

                </div>

                {/* Footer Controls containing options and query input */}
                <div className="border-t border-[#c9a96e]/20 bg-[#16120e] p-3 sm:p-4 space-y-3 shrink-0">
                  
                  {/* Preset Quick replies chips */}
                  {lvl2QuestionsAsked.length < 3 ? (
                    <div className="space-y-1.5 text-left font-sans">
                      <span className="text-[9px] text-[#c9a96e]/80 tracking-widest uppercase font-mono font-bold block mb-1">
                        📂 可选辩证课题 (点击向历史提问):
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {lvl2QAs.map((item, idx) => {
                          const alreadyAsked = lvl2QuestionsAsked.includes(idx);
                          if (alreadyAsked) return null;
                          return (
                            <button
                              key={idx}
                              onClick={() => {
                                setLvl2QuestionsAsked(prev => [...prev, idx]);
                                playPulseSound(500);
                                if (item.voice) playVoice(item.voice);
                              }}
                              title={item.q}
                              className="text-left font-serif text-[11px] p-2 bg-black/40 border border-white/15 rounded-lg text-stone-200 hover:border-amber-500/50 hover:bg-[#201c16] hover:text-[#ebd7b5] cursor-pointer transition-all flex items-start gap-1.5 duration-250 font-medium font-sans w-full min-h-[44px]"
                            >
                              <span className="text-[9px] font-sans font-bold bg-[#c9a96e]/20 text-amber-400 px-1 py-0.5 rounded shrink-0 mt-0.5">问题 {idx+1}</span>
                              <span className="whitespace-normal break-words leading-tight flex-1">{item.q}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <div className="bg-amber-950/20 border border-dashed border-amber-900/30 p-2 rounded-lg text-center text-xs text-[#ebd7b5]/80 font-serif">
                       🔒 昌邑食官预设辩证三问次数已满。您可以输入自定义题目进一步追查，或点击下方按钮前往第三关。
                    </div>
                  )}

                  {/* Free chat input */}
                  {lvl2QuestionsAsked.length < 3 && (
                    <div className="pt-1.5 border-t border-white/5 space-y-1 text-left font-sans">
                      <span className="text-[9.5px] font-mono text-stone-500 uppercase tracking-widest block">✍️ 手写质求（输入对于昌邑旧物的核心疑难）:</span>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={lvl2CustomQuery}
                          onChange={(e) => setLvl2CustomQuery(e.target.value)}
                          placeholder="例：昌邑食官锺是哪里铸造的？/ 为什么要把这个钟埋在九江？..."
                          className="flex-grow bg-black/60 border border-[#c9a96e]/25 text-[#ebd7b5] placeholder-stone-600 rounded-lg px-3 py-2 text-xs outline-none focus:border-amber-400 font-serif"
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleLvl2AskCustomQuery();
                          }}
                        />
                        <button
                          disabled={lvl2AiTyping || !lvl2CustomQuery.trim()}
                          onClick={handleLvl2AskCustomQuery}
                          className="px-4 py-2 bg-amber-600 hover:bg-amber-500 text-black text-xs font-bold rounded-lg transition-colors cursor-pointer shrink-0 font-sans"
                        >
                          {lvl2AiTyping ? '检索中...' : '提交追问'}
                        </button>
                      </div>
                    </div>
                  )}

                </div>

              </div>

              {/* Progress Button */}
              {(lvl2QuestionsAsked.length > 0 || lvl2CustomAnswers.length > 0) && (
                <div className="pt-2 text-center">
                  <button
                    onClick={() => {
                      onFinishLevel();
                      playPulseSound(880);
                    }}
                    className="px-8 py-3 bg-[#c9a96e] text-black font-extrabold text-xs uppercase tracking-widest rounded-lg shadow-xl hover:bg-[#e8d5a3] cursor-pointer transition-all duration-300 font-sans"
                  >
                    解锁并晋级第三关：青铜雁鱼灯 🧪
                  </button>
                </div>
              )}

            </div>
          </div>
        )}
      </div>
    );
  };

  const renderCustomLevel3 = () => {
    return (
      <div className="w-full max-w-4xl mx-auto space-y-6 animate-fade-in relative font-sans">
        {/* Step Checkpoint Navbar HUD */}
        <div className="w-full bg-[#1c1813]/90 border border-[#c9a96e]/30 rounded-xl p-3 sm:p-4 text-center relative overflow-hidden shadow-xl">
          <div className="absolute top-0 right-0 p-1 bg-[#c9a96e]/10 border-l border-b border-[#c9a96e]/20 text-[9px] font-mono text-[#c9a96e] uppercase tracking-widest hidden sm:block">
            西汉环保设计 科学互动站
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 font-serif">
            <div className="text-left font-sans">
              <span className="text-[10px] text-[#c9a96e]/80 uppercase tracking-widest font-sans font-bold block">
                时空探索 · 第三关日常生活
              </span>
              <h3 className="text-sm sm:text-base md:text-lg font-bold text-white tracking-wider flex items-center gap-2 font-serif">
                <span className="text-[#c9a96e]">🪔</span> 青铜雁鱼釭灯 — 环保先河与日常起居（二楼3号位）
              </h3>
            </div>
            {/* Step badges */}
            <div className="flex flex-wrap items-center gap-1 justify-center sm:justify-end">
              {[1, 2, 3, 4, 5, 6, 7].map((num) => {
                const stepLabels = ["导言", "实扫", "流探", "考问", "三问", "思择", "残页"];
                const isCurrent = lvl3Step === num;
                const isPassed = lvl3Step > num;
                return (
                  <button
                    key={num}
                    onClick={() => {
                      if (num < lvl3Step) setLvl3Step(num);
                    }}
                    disabled={num > lvl3Step && !lvl3PuzzleCorrect}
                    className={`text-[10px] px-2 py-0.5 rounded transition-all flex items-center gap-1 ${
                      isCurrent
                        ? 'bg-amber-500 text-black font-extrabold shadow-md'
                        : isPassed
                          ? 'bg-emerald-950/40 border border-emerald-900/60 text-emerald-400 font-medium hover:bg-emerald-950/60'
                          : 'bg-[#1c1813] border border-white/5 text-stone-500 opacity-50 cursor-not-allowed'
                    }`}
                  >
                    <span>{num}</span>
                    <span>{stepLabels[num - 1]}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* STEP 1: AI引导寻物 */}
        {lvl3Step === 1 && (
          <div id="lvl3-step-1" className="bg-[#14120e] border border-[#c9a96e]/30 rounded-xl p-6 md:p-8 space-y-6 shadow-2xl relative animate-fade-in text-left">
            <div className="max-w-2xl mx-auto space-y-6">
              <div className="flex items-center gap-3 border-b border-white/5 pb-3">
                <span className="text-2xl">🏺</span>
                <div className="font-sans">
                  <h4 className="text-white font-extrabold text-sm tracking-wide font-serif">第一环节：AI语音引导寻物</h4>
                  <p className="text-[10px] text-stone-400">在展厅中寻找精美的汉代生活灯具</p>
                </div>
              </div>

              {/* Character dialog bubble */}
              <div className="flex items-start gap-4 font-sans">
                <div className="w-12 h-12 rounded-full bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-2xl shrink-0">
                  👁️
                </div>
                <div className="space-y-2 flex-grow">
                  <span className="text-[10px] text-amber-400 font-extrabold uppercase tracking-wide block">【时空破壁局 · 时空原声】</span>
                  <div className="bg-amber-950/20 border border-amber-500/10 text-[#ebd7b5] p-4 rounded-xl text-xs sm:text-sm font-serif leading-relaxed relative">
                    <div className="absolute -top-2 left-6 w-0 h-0 border-x-4 border-x-transparent border-b-[8px] border-b-amber-950/25" />
                    “接下来我们或许可以从海昏侯的日常生活中找找线索。去找出一件他的生活用品——是一盏精美的摆件，既能照明，又暗藏巧思。”
                  </div>
                  
                  <div id="voice-control-l3" className="mt-2 flex items-center justify-between bg-amber-500/5 px-3 py-1.5 border border-amber-500/10 rounded-lg">
                    <div className="flex items-center gap-1.5">
                      <div className={`w-1.5 h-1.5 rounded-full ${currentlySpeakingText ? 'bg-emerald-500 animate-pulse' : 'bg-stone-600'}`} />
                      <span className="text-[10px] text-stone-400">
                        {currentlySpeakingText ? '🔊 AI语音播放中...' : '🔇 语音播放已暂停'}
                      </span>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => {
                          playPulseSound(450);
                          if (currentlySpeakingText) {
                            stopVoice();
                          } else {
                            playVoice(`接下来我们或许可以从海昏侯的日常生活中找找线索。去找出一件他的生活用品——是一盏精美的摆件，既能照明，又暗藏巧思。`);
                          }
                        }}
                        className="px-2 py-0.5 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 rounded text-[9.5px] text-amber-300 font-bold cursor-pointer transition-colors"
                      >
                        {currentlySpeakingText ? '停止' : '播放'}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Clue hint selector */}
              <div className="p-4 bg-black/60 border border-[#c9a96e]/15 rounded-xl space-y-4 font-sans text-left">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-xs font-bold text-[#c9a96e] font-serif">🏛️ 游玩场景：礼乐雁飨 · 生活之光</h4>
                    <p className="text-[10px] text-stone-500 mt-0.5">位置：2F 礼乐雁飨展区（3号位）</p>
                  </div>
                  <button
                    onClick={() => {
                      setLvl3HintRequested(!lvl3HintRequested);
                      playPulseSound(500);
                    }}
                    className="px-3 py-1 bg-[#c9a96e]/10 border border-[#c9a96e]/30 rounded-md text-[10px] text-amber-400 hover:bg-[#c9a96e]/20 transition-all cursor-pointer font-bold shrink-0"
                  >
                    {lvl3HintRequested ? '收起提示 ✕' : '💡 获取寻找线索提示'}
                  </button>
                </div>

                {lvl3HintRequested && (
                  <div id="lvl3-hint-box" className="p-3 bg-amber-500/5 border border-dashed border-amber-500/25 rounded-lg text-xs leading-relaxed text-[#ebd7b5]/90 space-y-1 animate-fade-in font-serif">
                    <p className="font-bold text-amber-400">📍 雁鱼灯寻找线索小笺：</p>
                    <p>【物像特征】：展柜中陈列着精美的雁鱼形釭灯（雁衔鱼造型）。大雁站立在细长的底盘上，嘴里衔着一条大鱼，大鱼的身体则是灯座的烟道。请将相机对准这一具有精美彩绘的大雁，开启大雁剖面与水溶解吸收路径分析。</p>
                  </div>
                )}
              </div>

              {/* Artifact graphic */}
              <div className="aspect-[21/9] rounded-xl border border-white/5 bg-[#12100e] overflow-hidden relative flex items-center justify-center p-4">
                <div className="absolute inset-0 bg-gradient-to-br from-amber-500/5 to-transparent z-0" />
                <div className="relative z-10 text-center space-y-2 font-sans">
                  <span className="text-4xl animate-pulse block">🪔</span>
                  <span className="text-[10px] text-stone-500 font-mono block">2F 金色海昏 —— 礼乐雁飨展区（3号位）</span>
                </div>
              </div>

              <div className="text-center pt-2 font-sans">
                <button
                  onClick={() => {
                    setLvl3Step(2);
                    playPulseSound(580);
                  }}
                  className="px-8 py-3 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-extrabold text-xs uppercase tracking-widest rounded-lg shadow-xl cursor-pointer transition-all duration-300"
                >
                  我已找到，开启主相机拍照识别 →
                </button>
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: 拍照识别 */}
        {lvl3Step === 2 && (
          <div id="lvl3-step-2" className="bg-[#14120e] border border-[#c9a96e]/30 rounded-xl p-6 md:p-8 space-y-6 shadow-2xl relative animate-fade-in text-left font-serif">
            <div className="max-w-2xl mx-auto space-y-6">
              <div className="border-l-2 border-amber-500 pl-3">
                <span className="text-[10px] font-mono text-amber-400 block uppercase font-sans">【拍照并识别检验 · 热点A（展柜内文物）】</span>
                <span className="text-sm text-white font-extrabold block">
                  “密使，青铜大雁衔置之鱼，即是古人点火烟流集纳的秘密。请开启透镜，开始扫描这盏精奇的青铜雁鱼釭灯。”
                </span>
              </div>

              {!lvl3Scanned1 ? (
                <div className="space-y-5">
                  {/* Camera Viewfinder */}
                  <div className="w-56 h-56 mx-auto rounded-full border border-dashed border-amber-500/35 flex items-center justify-center relative bg-[#12100d] overflow-hidden">
                    <div className="absolute inset-1 border border-[#c9a96e]/10 rounded-full animate-pulse" />
                    <div className="absolute inset-4 border border-dashed border-[#c9a96e]/20 rounded-full animate-spin-slow" />
                    <img src="/goose_fish_lamp.png" alt="青铜雁鱼釭灯" className="w-3/4 h-3/4 object-contain animate-bounce drop-shadow-[0_0_15px_rgba(201,169,110,0.5)] z-10" />
                  </div>

                  {lvl3Scanning && (
                    <div className="space-y-1.5 font-mono text-[9px] text-amber-400 text-left bg-black p-3.5 border border-[#c9a96e]/20 rounded">
                      <div className="flex justify-between items-center text-amber-500">
                        <span>&gt; 目标对象：青铜雁鱼釭灯 2F-3号位</span>
                        <span className="animate-pulse">[ 测绘中 ]</span>
                      </div>
                      <div className="flex justify-between text-emerald-400">
                        <span>&gt; 多级流体过滤空腔算法叠置：</span>
                        <span>[对流正常]</span>
                      </div>
                      <div className="w-full bg-[#1c1813] h-1.5 rounded overflow-hidden mt-1 font-sans">
                        <div className="bg-amber-500 h-full transition-all duration-100" style={{ width: `${lvl3ScanProgress}%` }} />
                      </div>
                    </div>
                  )}

                  <button
                    disabled={lvl3Scanning}
                    onClick={runLvl3CameraScan}
                    className="px-6 py-2 bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-500 text-black font-extrabold text-xs tracking-wider rounded-lg block mx-auto shadow-md disabled:opacity-45 cursor-pointer font-sans"
                  >
                    {lvl3Scanning ? '🔍 透镜扫描识别中...' : '📸 拍照并开始检测识别'}
                  </button>
                </div>
              ) : (
                <div className="space-y-6 animate-fade-in">
                  <div className="border border-emerald-500/30 bg-emerald-950/10 rounded-xl p-5 border-l-4 border-l-emerald-500 space-y-4">
                    <div className="flex items-center gap-2">
                      <span className="text-2xl text-emerald-400">✅</span>
                      <div>
                        <h4 className="text-white font-extrabold text-sm tracking-wide font-serif">扫描匹配成功！获得文物高清三维图像</h4>
                        <p className="text-[10px] text-stone-400">国家文物库编号：MC-H-BR-03 / 高53cm · 西汉青铜精铸</p>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-white/5">
                      <div className="p-3 bg-[#1c1813]/60 rounded-lg border border-white/5 text-xs">
                        <span className="text-[#c9a96e] font-serif font-extrabold block mb-0.5">🏺 文物数据</span>
                        <p className="text-stone-400 leading-relaxed text-[11px] font-serif">高53cm，青铜铸造。全器呈大雁回首衔鱼造型，生动逼真，比例匀称优雅。</p>
                      </div>
                      <div className="p-3 bg-[#1c1813]/60 rounded-lg border border-white/5 text-xs">
                        <span className="text-[#c9a96e] font-serif font-extrabold block mb-0.5">💨 核心原理</span>
                        <p className="text-stone-400 leading-relaxed text-[11px] font-serif">釭灯指能吸烟的灯。油脂烟尘随热气通过衔鱼、经中空雁颈导入大雁腹腔，大雁腹中盛水，烟尘溶于水中，达到“环保无烟”！</p>
                      </div>
                      <div className="p-3 bg-[#1c1813]/60 rounded-lg border border-white/5 text-xs">
                        <span className="text-[#c9a96e] font-serif font-extrabold block mb-0.5">🧠 工艺巧思</span>
                        <p className="text-stone-400 leading-relaxed text-[11px] font-serif">西汉工匠已完全掌握空气对流、防尘防焦油的科学设计，将高超的艺术与实用的物理特性有机融合。</p>
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 text-center font-sans font-bold">
                    <button
                      onClick={() => {
                        setLvl3Step(3);
                        playPulseSound(580);
                      }}
                      className="px-8 py-3 bg-[#c9a96e] text-black font-extrabold text-xs uppercase tracking-widest rounded-lg shadow-xl hover:bg-[#e8d5a3] cursor-pointer transition-all duration-300"
                    >
                      前往开启3D烟雾物理模拟与工作答题 →
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* STEP 3: 互动解谜——烟雾流向与3D烟雾模拟问答 */}
        {lvl3Step === 3 && (
          <div id="lvl3-step-3" className="bg-[#14120e] border border-[#c9a96e]/30 rounded-xl p-6 md:p-8 space-y-6 shadow-2xl relative animate-fade-in text-left">
            <div className="space-y-6">
              
              <div className="border-l-2 border-amber-500 pl-3">
                <span className="text-[10px] font-mono text-amber-400/80 block uppercase font-sans">【互动解谜 · 热点B（三维烟流模拟）与 热点C（原原理结）】</span>
                <span className="text-sm text-white font-serif tracking-wider font-extrabold block">
                  “密使，请拖动滑块调节油烟强度，并在大雁剖面上摩擦移动探照灯探明所有环保对流部位。随后作答右侧关于釭灯物理原理的疑问。”
                </span>
              </div>

              <div className="flex justify-between items-center bg-black/30 p-2.5 rounded-lg border border-amber-500/10 font-sans">
                <span className="text-[10px] text-stone-400">若在探查釭灯环保通路或回答过滤介质原理有疑问，可获取时空线索：</span>
                <button
                  onClick={() => {
                    setLvl3GameHintRequested(!lvl3GameHintRequested);
                    playPulseSound(500);
                  }}
                  className="px-2.5 py-1 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] rounded font-bold cursor-pointer transition-colors shrink-0"
                >
                  {lvl3GameHintRequested ? '收起提示 ✕' : '💡 获取寻找线索提示'}
                </button>
              </div>

              {lvl3GameHintRequested && (
                <div id="lvl3-game-hint" className="p-3 bg-amber-500/5 border border-dashed border-amber-500/20 rounded-lg text-xs leading-relaxed text-[#ebd7b5] animate-fade-in font-serif space-y-1">
                  <p className="font-bold text-amber-400">🔍 釭灯对流通路与原理线索小笺：</p>
                  <p>【大科学雁灯环保妙用】：将雁嘴、中空大雁长颈与蓄满清水的圆润雁腹连通起来。燃烧所产生的具有剧毒一氧化碳和黑灰尘烟，通过导烟鱼身吸入中空的大雁长颈，进入内部储满清水的大腹腔中。清水将尘烟废气安全吸滤溶解净化，从而实现两千年前的先进“环保无油烟”！因此提示您拖动探照灯摩擦雁灯的所有连通节点，并回答：釭灯是通过中空的【雁颈】导入水体过滤废烟的。</p>
                </div>
              )}

              {/* 3D Smoke animation canvas widget */}
              <div className="grid grid-cols-1 md:grid-cols-5 gap-6 border border-white/5 bg-black/55 rounded-xl p-4 md:p-6 items-stretch">
                
                {/* Visual rendering column */}
                <div className="md:col-span-3 flex flex-col justify-between space-y-4">
                  
                  {/* Spotlight HUD and interactive mask container */}
                  <div className="flex flex-col bg-stone-950/80 border border-white/5 p-4 rounded-xl relative space-y-4 shadow-inner">
                    <div className="flex justify-between items-center text-[9px] font-mono text-[#c9a96e] border-b border-white/5 pb-2">
                      <span className="font-sans font-bold flex items-center gap-1.5 animate-pulse">
                        🕵️ 探照控制对流通路探察:
                      </span>
                      <span className="flex items-center gap-2">
                        <span>雁灯剖面探干:</span>
                        <span>
                          {((spottedLamp ? 1 : 0) + (spottedNeck ? 1 : 0) + (spottedBelly ? 1 : 0) + (spottedWater ? 1 : 0))} / 4
                        </span>
                      </span>
                    </div>

                    {/* HUD showing what's discovered */}
                    <div className="grid grid-cols-4 gap-1.5 text-[8.5px] font-mono bg-black/40 p-2 rounded border border-white/5 font-sans">
                      <span className="flex items-center gap-1">
                        <span className={`w-1.5 h-1.5 rounded-full ${spottedLamp ? 'bg-emerald-400' : 'bg-red-500 animate-pulse'}`}></span>
                        灯盘产烟: {spottedLamp ? '已探' : '待索'}
                      </span>
                      <span className="flex items-center gap-1">
                        <span className={`w-1.5 h-1.5 rounded-full ${spottedNeck ? 'bg-emerald-400' : 'bg-red-500 animate-pulse'}`}></span>
                        中空雁颈: {spottedNeck ? '已探' : '待索'}
                      </span>
                      <span className="flex items-center gap-1">
                        <span className={`w-1.5 h-1.5 rounded-full ${spottedBelly ? 'bg-emerald-400' : 'bg-red-500 animate-pulse'}`}></span>
                        大雁腹腔: {spottedBelly ? '已探' : '待索'}
                      </span>
                      <span className="flex items-center gap-1">
                        <span className={`w-1.5 h-1.5 rounded-full ${spottedWater ? 'bg-emerald-400' : 'bg-red-500 animate-pulse'}`}></span>
                        澄清水溶解: {spottedWater ? '已探' : '待索'}
                      </span>
                    </div>

                    {/* Interactive Spotlight Canvas Box */}
                    <div 
                      onClick={(e) => handleSpotlightMove(e as any)}
                      onMouseMove={handleSpotlightMove}
                      onTouchMove={handleSpotlightMove}
                      className="relative w-full aspect-[4/3] bg-[#0c0a08] rounded-lg border border-[#c9a96e]/15 overflow-hidden flex flex-col items-center justify-between p-4 min-h-[250px] cursor-crosshair group select-none"
                    >
                      <span className="absolute top-2 left-2 text-[8px] font-mono text-stone-500 uppercase tracking-widest z-20">
                        🕵️ CHRONOS SPOTLIGHT / 探照釭灯环保吸烟路径量化透视图 (热点B)
                      </span>

                      {/* DUAL-LAYER SVGS */}
                      {/* Dark Under-layer base */}
                      <div className="absolute inset-x-0 inset-y-0 flex items-center justify-center w-full h-full filter brightness-[0.25] saturate-[0.1] blur-[0.2px] transition-all duration-300">
                        <svg viewBox="0 0 200 160" className="w-[200px] h-auto overflow-visible">
                          <defs>
                            <linearGradient id="bronzeDark3_custom" x1="0%" y1="0%" x2="100%" y2="100%">
                              <stop offset="0%" stopColor="#3d4934" />
                              <stop offset="50%" stopColor="#252d1f" />
                              <stop offset="100%" stopColor="#12180f" />
                            </linearGradient>
                          </defs>

                          {/* Water container background representing shadow */}
                          <rect x="75" y="105" width="70" height="33" rx="8" fill="rgba(20, 40, 50, 0.15)" stroke="#333" strokeWidth="1" />
                          <ellipse cx="65" cy="75" rx="14" ry="4" fill="#222" stroke="#444" strokeWidth="1" />
                          <ellipse cx="110" cy="100" rx="36" ry="24" fill="url(#bronzeDark3_custom)" />
                          <path d="M 60 48 Q 50 56, 75 58" fill="none" stroke="#2a3322" strokeWidth="3" />
                          <rect x="52" y="55" width="22" height="11" rx="3" fill="#444" stroke="#222" strokeWidth="1" />
                          <path d="M 94 45 C 50 30, 80 85, 78 100" fill="none" stroke="url(#bronzeDark3_custom)" strokeWidth="12" strokeLinecap="round" />
                          <circle cx="94" cy="45" r="11" fill="url(#bronzeDark3_custom)" />
                          <rect x="95" y="122" width="6" height="15" fill="#1c2117" />
                          <rect x="120" y="122" width="6" height="15" fill="#1c2117" />
                        </svg>
                      </div>

                      {/* Fully Illuminated Active Layer with ClipPath */}
                      <div 
                        className="absolute inset-x-0 inset-y-0 flex items-center justify-center w-full h-full select-none pointer-events-none transition-all duration-300"
                        style={{
                          clipPath: (spottedLamp && spottedNeck && spottedBelly && spottedWater)
                            ? 'circle(120% at 50% 50%)' 
                            : `circle(20% at ${spotlightPos.x}% ${spotlightPos.y}%)`,
                          transition: (spottedLamp && spottedNeck && spottedBelly && spottedWater) ? 'clip-path 1.5s ease-in-out' : 'clip-path 0.12s ease-out'
                        }}
                      >
                        <svg viewBox="0 0 200 160" className="w-[200px] h-auto overflow-visible animate-fade-in">
                          <defs>
                            <radialGradient id="flameGlowActive3_custom" cx="50%" cy="50%" r="50%">
                              <stop offset="0%" stopColor="#f59e0b" stopOpacity={0.4 + (smokeVelocity / 150)} />
                              <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
                            </radialGradient>
                            <linearGradient id="bronzeActive3_custom" x1="0%" y1="0%" x2="100%" y2="100%">
                              <stop offset="0%" stopColor="#6b7c52" />
                              <stop offset="50%" stopColor="#434e35" />
                              <stop offset="100%" stopColor="#252d19" />
                            </linearGradient>
                          </defs>

                          {/* Water interior with high clarity/smoke mix */}
                          <rect 
                            x="75" 
                            y="105" 
                            width="70" 
                            height="33" 
                            rx="8"
                            fill={`rgba(${20 + smokeVelocity * 0.4}, ${150 - smokeVelocity * 1.1}, ${180 - smokeVelocity * 1.3}, ${0.14 + smokeVelocity * 0.0035})`}
                            stroke={`rgba(${30 + smokeVelocity * 1.5}, ${160 - smokeVelocity}, 200, 0.45)`}
                            strokeWidth="1.5"
                          />
                          
                          {/* Water inner labels */}
                          <text x="110" y="125" fill="#f1f5f9" fontSize="6.5" textAnchor="middle" className="font-serif font-bold">
                            {smokeVelocity === 0 ? "盛水腔(清水待滤)" : `炭晶粒子溶解中: ${Math.min(100, Math.floor(smokeVelocity * 1.2))}%`}
                          </text>

                          {/* Lamp fire container */}
                          <ellipse cx="65" cy="75" rx="14" ry="4" fill="#4d3b24" stroke="#c9a96e" strokeWidth="1" />
                          
                          {/* Flame dynamic effect */}
                          {smokeVelocity > 0 && (
                            <>
                              <circle cx="65" cy="72" r={6 + smokeVelocity/20} fill="url(#flameGlowActive3_custom)" className="animate-pulse" />
                              <path 
                                d="M62 74 C 62 65, 68 65, 65 60 C 62 65, 68 65, 68 74 Z" 
                                fill="#f43f5e" 
                                className="animate-pulse origin-bottom" 
                                style={{ transform: `scale(${1 + smokeVelocity/100})`, transformOrigin: '65px 74px' }}
                              />
                              <path 
                                d="M63.5 74 C 63.5 68, 66.5 68, 65 64 C 63.5 68, 66.5 68, 66.5 74 Z" 
                                fill="#fbbf24" 
                                className="animate-pulse origin-bottom" 
                                style={{ transform: `scale(${1 + smokeVelocity/120})`, transformOrigin: '65px 74px' }}
                              />
                            </>
                          )}

                          {/* Support and outline */}
                          <path d="M 60 48 Q 50 56, 75 58" fill="none" stroke="#8da075" strokeWidth="2.5" />
                          
                          {/* Fish held */}
                          <rect x="52" y="55" width="22" height="11" rx="3" fill="#a88e6a" stroke="#d9b685" strokeWidth="1" />
                          <circle cx="56" cy="60" r="1.5" fill="black" />
                          <path d="M 50 60 L 45 57 L 45 63 Z" fill="#a88e6a" />

                          {/* Goose Body tube */}
                          <path d="M 94 45 C 50 30, 80 85, 78 100" fill="none" stroke="url(#bronzeActive3_custom)" strokeWidth="12" strokeLinecap="round" />
                          <circle cx="94" cy="45" r="11" fill="url(#bronzeActive3_custom)" />
                          <circle cx="91" cy="43" r="1.5" fill="#fbbf24" />
                          <circle cx="91" cy="43" r="0.6" fill="black" />
                          <path d="M 90 51 Q 78 54, 73 57" fill="none" stroke="url(#bronzeActive3_custom)" strokeWidth="6" strokeLinecap="round" />

                          <ellipse cx="110" cy="100" rx="36" ry="24" fill="url(#bronzeActive3_custom)" stroke="#c9a96e" strokeWidth="0.5" />
                          <rect x="95" y="122" width="6" height="15" fill="#1f2619" />
                          <rect x="120" y="122" width="6" height="15" fill="#1f2619" />
                          <path d="M 90 137 L 105 137 L 98 133 Z" fill="#1f2619" />
                          <path d="M 115 137 L 130 137 L 123 133 Z" fill="#1f2619" />

                          <ellipse cx="114" cy="98" rx="22" ry="12" fill="#586749" stroke="#ebd7b5" strokeWidth="0.5" opacity="0.8" />
                          <line x1="100" y1="98" x2="132" y2="98" stroke="#252d19" strokeWidth="1" />

                          {/* SMOKE FLOW OVERLAY ANIMS */}
                          {smokeVelocity > 0 && (
                            <>
                              <circle cx="65" cy="68" r="2.5" fill="#f3f4f6" opacity="0.6" className="animate-ping" />
                              <circle cx="62" cy="64" r="3.5" fill="#cbd5e1" opacity="0.7" className="animate-pulse" />

                              <path 
                                id="smokeLinePath3_custom"
                                d="M 68 58 C 76 58, 85 45, 93 45 C 72 32, 85 85, 81 100 C 81 115, 100 115, 110 115"
                                fill="none"
                                stroke="#f8fafc"
                                strokeWidth="4"
                                strokeDasharray="5 10"
                                className="animate-pulse"
                                style={{ 
                                  strokeDashoffset: `calc(var(--time, 0) * ${smokeVelocity})`,
                                  animation: `dash 1s linear infinite` 
                                }}
                              />
                            </>
                          )}
                        </svg>
                      </div>

                      {/* Moving light ring */}
                      {!(spottedLamp && spottedNeck && spottedBelly && spottedWater) && (
                        <div 
                          className="absolute w-24 h-24 border border-amber-400 rounded-full select-none pointer-events-none bg-amber-400/5 mix-blend-screen shadow-[0_0_20px_rgba(251,191,36,0.3)] flex items-center justify-center"
                          style={{
                            left: `${spotlightPos.x}%`,
                            top: `${spotlightPos.y}%`,
                            transform: 'translate(-50%, -50%)',
                            transition: 'left 0.1s ease-out, top 0.1s ease-out'
                          }}
                        >
                          <span className="text-[7px] text-amber-300 font-mono scale-90 px-1 bg-black/60 rounded border border-amber-500/20 shadow animate-pulse">
                            聚光🔍
                          </span>
                        </div>
                      )}
                    </div>

                    <style>{`
                      @keyframes dash {
                        to {
                          stroke-dashoffset: -20px;
                        }
                      }
                    `}</style>

                    {/* Telemetry Labels Overlay */}
                    <div className="w-full flex justify-between px-2 text-[10px] font-mono text-stone-500 border-t border-white/5 pt-2 mt-2 z-25 bg-black/40 p-1 rounded">
                      <span className="flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></span>
                        油脂温度: {smokeVelocity === 0 ? "常温" : `${40 + smokeVelocity * 2.8}℃`}
                      </span>
                      <span className="flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-blue-400"></span>
                        吸道虹吸风速: {smokeVelocity === 0 ? "无" : `${smokeVelocity}L/M`}
                      </span>
                    </div>
                  </div>

                  {/* Hotspot manual snapping shortcuts */}
                  <div className="space-y-2 bg-[#1c1813]/60 border border-[#c9a96e]/20 p-3 rounded-lg font-sans">
                    <span className="text-[10px] text-[#ebd7b5]/80 font-bold block mb-1">🔍 聚光探测热点快捷聚焦 (点击或在上方探照灯下移动):</span>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                      <button
                        onClick={() => snapToSpot('lamp')}
                        className={`px-2 py-1 text-left text-[10px] rounded border transition-all ${
                          spottedLamp 
                            ? 'bg-emerald-950/20 border-emerald-800 text-emerald-400 font-medium' 
                            : 'bg-black/30 border-white/5 text-[#ebd7b5]/60 hover:border-amber-500/30'
                        }`}
                      >
                        灯盘区 {spottedLamp ? '✅' : '🔴'}
                      </button>
                      <button
                        onClick={() => snapToSpot('neck')}
                        className={`px-2 py-1 text-left text-[10px] rounded border transition-all ${
                          spottedNeck 
                            ? 'bg-emerald-950/20 border-emerald-800 text-emerald-400 font-medium' 
                            : 'bg-black/30 border-white/5 text-[#ebd7b5]/60 hover:border-amber-500/30'
                        }`}
                      >
                        中空雁颈 {spottedNeck ? '✅' : '🔴'}
                      </button>
                      <button
                        onClick={() => snapToSpot('belly')}
                        className={`px-2 py-1 text-left text-[10px] rounded border transition-all ${
                          spottedBelly 
                            ? 'bg-emerald-950/20 border-emerald-800 text-emerald-400 font-medium' 
                            : 'bg-black/30 border-white/5 text-[#ebd7b5]/60 hover:border-amber-500/30'
                        }`}
                      >
                        雁腹腔 {spottedBelly ? '✅' : '🔴'}
                      </button>
                      <button
                        onClick={() => snapToSpot('water')}
                        className={`px-2 py-1 text-left text-[10px] rounded border transition-all ${
                          spottedWater 
                            ? 'bg-emerald-950/20 border-emerald-800 text-emerald-400 font-medium' 
                            : 'bg-black/30 border-white/5 text-[#ebd7b5]/60 hover:border-amber-500/30'
                        }`}
                      >
                        盛水腔 {spottedWater ? '✅' : '🔴'}
                      </button>
                    </div>
                  </div>

                  {/* Range slider */}
                  <div className="space-y-1 bg-black/40 border border-white/5 p-3 rounded-lg font-serif">
                    <div className="flex justify-between items-center text-xs text-[#ebd7b5] font-sans">
                      <span className="font-bold flex items-center gap-1">🎛️ 拖曳控制烟雾浓度 (热点B)</span>
                      <span className="font-mono text-amber-400 font-bold">{smokeVelocity}%</span>
                    </div>
                    <input 
                      type="range"
                      min="0"
                      max="100"
                      value={smokeVelocity}
                      onChange={(e) => {
                        setSmokeVelocity(parseInt(e.target.value));
                        playPulseSound(250 + parseInt(e.target.value) * 1.5);
                        if (parseInt(e.target.value) > 75) {
                          playPulseSound(520);
                        }
                      }}
                      className="w-full accent-amber-500 bg-stone-800 h-1.5 rounded-lg appearance-none outline-none cursor-pointer"
                    />
                    <p className="text-[10px] text-stone-400 leading-tight">
                      大雁衔住的鱼腹是天然的集烟腔（拢烟罩），产生的炭黑烟尘遇热上升，被负对流无情抽吸进密封的中空雁颈管道，再向下倾泄入雁腹。
                    </p>
                  </div>
                </div>

                {/* Question panel column */}
                <div className="md:col-span-2 space-y-4 flex flex-col justify-between">
                  <div className="space-y-4">
                    <span className="text-[10px] font-mono bg-amber-500/10 text-amber-300 border border-amber-500/30 px-2 py-0.5 rounded uppercase font-bold text-center block tracking-widest font-sans">
                       热点C · 釭灯原理解密 
                    </span>

                    <div className="space-y-3.5 max-h-[300px] overflow-y-auto no-scrollbar pr-0.5">
                      {level.quizQuestions?.map((item, qIdx) => {
                        const selectedAns = lvl3SelectedAnswers[qIdx];
                        return (
                          <div key={qIdx} className="space-y-1.5 border-b border-white/5 pb-2 last:border-b-0">
                            <h5 className="text-[11.5px] font-serif text-white font-bold leading-relaxed flex gap-1 items-start">
                              <span className="text-amber-400">{qIdx + 1}.</span>
                              <span>{item.q}</span>
                            </h5>
                            
                            <div className="space-y-1">
                              {item.options.map((opt, oIdx) => {
                                const isChosen = selectedAns === oIdx;
                                const isCorrect = oIdx === item.answer;
                                return (
                                  <button
                                    key={oIdx}
                                    onClick={() => {
                                      const next = [...lvl3SelectedAnswers];
                                      next[qIdx] = oIdx;
                                      setLvl3SelectedAnswers(next);
                                      
                                      if (isCorrect) {
                                        playPulseSound(660);
                                      } else {
                                        playPulseSound(180);
                                      }

                                      const allSelected = next.every(ans => ans !== null);
                                      if (allSelected) {
                                        const allCorrect = next.every((ans, idx) => ans === level.quizQuestions![idx].answer);
                                        if (allCorrect) {
                                          setLvl3PuzzleCorrect(true);
                                          playPulseSound(880);
                                        }
                                      }
                                    }}
                                    className={`w-full text-left font-sans text-[10.5px] p-2 rounded transition-all leading-relaxed flex items-center justify-between gap-1.5 border ${
                                      selectedAns !== null
                                        ? isChosen
                                          ? isCorrect
                                            ? 'bg-emerald-950/20 border-emerald-500 text-emerald-300 font-bold'
                                            : 'bg-red-950/25 border-red-850 text-red-300'
                                          : isCorrect
                                            ? 'bg-emerald-950/10 border-emerald-900/40 text-emerald-400 opacity-70'
                                            : 'bg-transparent border-white/5 text-stone-600 opacity-40'
                                        : 'bg-black/30 border-white/5 text-stone-300 hover:border-amber-500/20 hover:bg-stone-900/30 cursor-pointer'
                                    }`}
                                  >
                                    <span>{opt}</span>
                                    {selectedAns !== null && isChosen && (
                                      <span className="shrink-0 text-[10px]">
                                        {isCorrect ? "✅ 对" : "❌ 错"}
                                      </span>
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                            
                            {selectedAns !== null && (
                              <p className="text-[9.5px] text-[#ebd7b5]/50 leading-tight bg-black/20 p-1.5 rounded border border-white/5 font-serif">
                                {item.explain}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Fully correct success block */}
                  {lvl3PuzzleCorrect && (
                    <div id="lvl3-puzzle-feedback" className="bg-emerald-950/10 border border-emerald-600/30 rounded-lg p-3 space-y-1.5 animate-fade-in text-xs leading-relaxed font-serif text-emerald-300">
                      <span className="text-[10px] font-sans font-extrabold uppercase bg-emerald-500/10 text-emerald-400 px-1.5 py-0.5 rounded block text-center mb-1">
                        ❇️ 完美解密釭灯环保本源 ❇
                      </span>
                      <p className="text-[11px] text-[#ebd7b5]/90">
                        <strong>全部答对！</strong> 汉代釭灯的设计体现了古人对“洁净”的追求。这盏灯不仅是一件照明工具，更反映了使用者对生活品质的要求——海昏侯的日常并非粗鄙荒淫，而是有审美、有讲究的。
                      </p>
                    </div>
                  )}

                </div>
              </div>

              {/* Step Navigation Button once correct */}
              {lvl3PuzzleCorrect && (
                <div className="pt-2 text-center animate-fade-in font-sans">
                  <button
                    onClick={() => {
                      setLvl3Step(4);
                      playPulseSound(580);
                    }}
                    className="px-8 py-3 bg-gradient-to-r from-[#c9a96e] to-[#b39255] text-black font-extrabold text-xs uppercase tracking-widest rounded-lg shadow-xl hover:bg-[#e8d5a3] cursor-pointer transition-all duration-300"
                  >
                    研判其日常奢华是否形制僭越 →
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* STEP 4: 时空管理者的疑问 */}
        {lvl3Step === 4 && (
          <div id="lvl3-step-4" className="bg-[#14120e] border border-[#c9a96e]/30 rounded-xl p-6 md:p-8 space-y-6 shadow-2xl relative animate-fade-in text-center font-serif">
            <div className="space-y-5 max-w-2xl mx-auto">
              <div className="w-14 h-14 rounded-full bg-[#1c1813] border-2 border-amber-500 flex items-center justify-center text-3xl mx-auto animate-pulse">
                👁️
              </div>
              
              <div className="space-y-2 text-left sm:text-center">
                <span className="text-[10px] text-amber-400/80 font-sans font-mono tracking-widest block uppercase font-bold text-center">【历史归途之宿命考问】</span>
                <p className="text-base text-white tracking-wider leading-relaxed py-2 text-center">
                  “一盏如此精巧的环保灯，说明海昏侯的生活并非史书所写的荒淫无度。然而，这样的奢华器物，是一个安分守己的臣子应该拥有的吗？海昏侯到底是一个精致的生活家，还是一个沉迷享乐的废帝？”
                </p>
                <div className="p-3.5 bg-amber-500/5 text-[#ebd7b5]/80 border border-amber-500/10 rounded-lg text-xs leading-relaxed text-left">
                  日常之雅气仍在。时空古案已对大汉大吏及少府库簿进行合并调阅，并授予密使<b>「三问特权」</b>：你可就这盏釭灯的出土形制、墓中生活器量及朝廷监控，发出定格质询。
                </div>
              </div>

              <div className="pt-2 font-sans">
                <button
                  onClick={() => {
                    setLvl3Step(5);
                    playPulseSound(580);
                  }}
                  className="px-6 py-2.5 bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-500 text-black font-extrabold text-xs tracking-wider rounded-lg shadow-lg flex items-center gap-1.5 mx-auto transition-transform hover:scale-105 cursor-pointer"
                >
                  开启历史密使三问探究 →
                </button>
              </div>
            </div>
          </div>
        )}

        {/* STEP 5: 玩家提问（三问环节） */}
        {lvl3Step === 5 && (
          <div id="lvl3-step-5" className="bg-[#14120e] border border-[#c9a96e]/30 rounded-xl p-4 sm:p-6 shadow-2xl relative animate-fade-in text-left">
            <div className="space-y-4 max-w-3xl mx-auto">
              {/* Header HUD */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-white/5 pb-3 gap-2">
                <div>
                  <span className="text-[10px] text-[#c9a96e] uppercase tracking-widest font-mono font-bold block">密使专属多维大询论</span>
                  <h4 className="text-sm font-bold text-white tracking-wide font-serif">五号环节：常规用品及大汉礼仪三问质疑</h4>
                </div>
                <div className="text-[10px] font-mono text-[#c9a96e] bg-[#c9a96e]/10 px-2 py-0.5 rounded border border-[#c9a96e]/20 self-start font-sans font-bold">
                  已发问数: {lvl3QuestionsAsked.length}/3 · {3 - lvl3QuestionsAsked.length > 0 ? `还能提问 ${3 - lvl3QuestionsAsked.length} 次` : '预设提问已满'}
                </div>
              </div>

              {/* Integrated Dialogue Console */}
              <div className="w-full bg-[#0c0a08]/90 border border-[#c9a96e]/20 rounded-xl overflow-hidden shadow-xl flex flex-col h-[480px] font-sans">
                
                {/* Scrollable Dialogue Stream */}
                <div ref={lvl3ScrollContainerRef} className="flex-1 overflow-y-auto p-4 space-y-4 no-scrollbar bg-black/60">
                  
                  {/* Assistant Initial Greeting */}
                  <div className="flex items-start gap-2.5 text-left animate-fade-in">
                    <span className="w-7 h-7 rounded-full bg-emerald-950 border border-emerald-800 flex items-center justify-center text-[10px] shrink-0 text-emerald-400 font-mono">👁️</span>
                    <div className="space-y-1 max-w-[85%]">
                      <span className="text-[9px] text-[#c9a96e]/80 uppercase tracking-widest font-mono font-bold block">【时空破壁局 · 档案监管史】</span>
                      <div className="bg-emerald-950/20 border border-emerald-900/30 text-[#e2f0e5] p-3 rounded-r-xl rounded-bl-xl text-[11.5px] leading-relaxed font-serif">
                        “🔍 重点提示：密使，这尊青铜雁鱼釭灯中空的结...”
                      </div>
                    </div>
                  </div>

                  {/* Render Dialogues of Asked Questions */}
                  {lvl3QuestionsAsked.map((idxKey) => {
                    const obj = lvl3QAs[idxKey];
                    return (
                      <div key={`preset-${idxKey}`} className="space-y-4">
                        {/* User Question */}
                        <div className="flex items-start gap-2.5 justify-end animate-fade-in">
                          <div className="space-y-1 max-w-[85%] text-right font-serif">
                            <span className="text-[9px] text-amber-500/80 uppercase tracking-widest font-mono font-bold block font-sans">【时空密使】</span>
                            <div className="bg-amber-950/20 border border-amber-500/20 text-[#ebd7b5] p-3 rounded-l-xl rounded-tr-xl text-[11.5px] leading-relaxed font-serif text-left">
                              {obj.q}
                            </div>
                          </div>
                          <span className="w-7 h-7 rounded-full bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-[10px] shrink-0 font-bold text-amber-400 font-sans">使</span>
                        </div>

                        {/* AI Answer */}
                        <div className="flex items-start gap-2.5 text-left animate-fade-in">
                          <span className="w-7 h-7 rounded-full bg-emerald-950 border border-emerald-800 flex items-center justify-center text-[10px] shrink-0 text-emerald-400 font-mono">👁️</span>
                          <div className="space-y-1 max-w-[85%] font-serif">
                            <span className="text-[9px] text-emerald-400/80 uppercase tracking-widest font-mono font-bold block font-sans">【时空破壁局 · 档案核对】</span>
                            <div className="bg-[#121f16] border border-emerald-900/40 text-[#ebd7b5]/90 p-3 rounded-r-xl rounded-bl-xl text-[11.5px] leading-relaxed font-serif">
                              {obj.a}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {/* Custom Free QAs answers */}
                  {lvl3CustomAnswers.map((item, i) => (
                    <div key={`custom-${i}`} className="space-y-4">
                      {/* User Custom Question */}
                      <div className="flex items-start gap-2.5 justify-end animate-fade-in">
                        <div className="space-y-1 max-w-[85%] text-right font-serif">
                          <span className="text-[9px] text-amber-500/80 uppercase tracking-widest font-mono font-bold block font-sans">【时空密使 · 自定义追问】</span>
                          <div className="bg-[#1a1208] border border-amber-500/20 text-[#ebd7b5]/85 p-3 rounded-l-xl rounded-tr-xl text-[11.5px] leading-relaxed font-serif text-left">
                            {item.q}
                          </div>
                        </div>
                        <span className="w-7 h-7 rounded-full bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-[10px] shrink-0 text-amber-400 font-sans font-bold">使</span>
                      </div>

                      {/* AI Response */}
                      <div className="flex items-start gap-2.5 text-left animate-fade-in">
                        <span className="w-7 h-7 rounded-full bg-emerald-950 border border-emerald-800 flex items-center justify-center text-[10px] shrink-0 text-emerald-400 font-mono">👁️</span>
                        <div className="space-y-1 max-w-[85%] font-serif">
                          <span className="text-[9px] text-emerald-400/80 uppercase tracking-widest font-mono font-bold block font-sans">【时空破壁局 · 自动辩析】</span>
                          <div className="bg-[#121f16] border border-emerald-900/40 text-[#ebd7b5]/90 p-3 rounded-r-xl rounded-bl-xl text-[11.5px] leading-relaxed font-serif">
                            {item.a}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}

                  {/* Simulated AI Typing bubble */}
                  {lvl3AiTyping && (
                    <div className="flex items-start gap-2.5 text-left animate-fade-in">
                      <span className="w-7 h-7 rounded-full bg-emerald-950 border border-emerald-800 flex items-center justify-center text-[10px] shrink-0 text-emerald-400 font-mono animate-pulse">⏰</span>
                      <div className="space-y-1">
                        <span className="text-[9px] text-emerald-400/80 uppercase tracking-widest font-mono font-bold block">【正在研对汉书氏世系...】</span>
                        <div className="bg-emerald-950/10 border border-dashed border-emerald-900/30 p-2.5 rounded-lg text-xs font-serif text-emerald-300">
                          <span className="animate-pulse">正在破壁破译历史信纸并回溯，请稍耐候...</span>
                        </div>
                      </div>
                    </div>
                  )}

                </div>

                {/* Footer Controls containing options and query input */}
                <div className="border-t border-[#c9a96e]/20 bg-[#16120e] p-3 sm:p-4 space-y-3 shrink-0">
                  
                  {/* Preset Quick replies chips */}
                  {lvl3QuestionsAsked.length < 3 ? (
                    <div className="space-y-1.5 text-left font-sans">
                      <span className="text-[9px] text-[#c9a96e]/80 tracking-widest uppercase font-mono font-bold block mb-1">
                        📂 可选质询课题 (点击向监管使提问):
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {lvl3QAs.map((item, idx) => {
                          const alreadyAsked = lvl3QuestionsAsked.includes(idx);
                          if (alreadyAsked) return null;
                          return (
                            <button
                              key={idx}
                              onClick={() => {
                                setLvl3QuestionsAsked(prev => [...prev, idx]);
                                playPulseSound(500);
                                if (item.voice) playVoice(item.voice);
                              }}
                              className="text-left font-serif text-[11px] p-2 bg-black/40 border border-white/15 rounded-lg text-stone-200 hover:border-amber-500/50 hover:bg-[#201c16] hover:text-[#ebd7b5] cursor-pointer transition-all flex items-center gap-1.5 duration-250 font-medium font-sans"
                            >
                              <span className="text-[9px] font-sans font-bold bg-[#c9a96e]/20 text-amber-400 px-1 py-0.5 rounded shrink-0">问题 {idx+1}</span>
                              <span className="whitespace-normal break-words leading-tight">{item.q}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <div className="bg-amber-950/20 border border-dashed border-amber-900/30 p-2 rounded-lg text-center text-xs text-[#ebd7b5]/80 font-serif">
                       🔒 本关预设三问次数已满，历史古籍切面已完全锁封！您可以继续做自定义探疑，或点击下方按钮进阶证据裁夺。
                    </div>
                  )}

                  {/* Free chat input */}
                  {lvl3QuestionsAsked.length < 3 && (
                    <div className="pt-1.5 border-t border-white/5 space-y-1 text-left font-sans">
                      <span className="text-[9.5px] font-mono text-stone-500 uppercase tracking-widest block">✍️ 自定义手书词句质询时空：</span>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={lvl3CustomQuery}
                          onChange={(e) => setLvl3CustomQuery(e.target.value)}
                          placeholder="例：规格有什么僭越吗？/ 豫章太守有没有告发他？..."
                          className="flex-grow bg-black/60 border border-[#c9a96e]/25 text-[#ebd7b5] placeholder-stone-600 rounded-lg px-3 py-2 text-xs outline-none focus:border-amber-400 font-serif"
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleLvl3AskCustomQuery();
                          }}
                        />
                        <button
                          disabled={lvl3AiTyping || !lvl3CustomQuery.trim()}
                          onClick={handleLvl3AskCustomQuery}
                          className="px-4 py-2 bg-amber-600 hover:bg-amber-500 text-black text-xs font-bold rounded-lg transition-colors cursor-pointer shrink-0 font-sans"
                        >
                          {lvl3AiTyping ? '调卷中...' : '提交追问'}
                        </button>
                      </div>
                    </div>
                  )}

                </div>

              </div>

              {/* Progress Button */}
              {lvl3QuestionsAsked.length >= 1 && (
                <div className="pt-4 text-center animate-fade-in pb-1">
                  <button
                    onClick={() => {
                      setLvl3Step(6);
                      playPulseSound(580);
                    }}
                    className="px-6 py-2.5 bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-500 text-black font-extrabold text-xs tracking-widest rounded-lg shadow-lg flex items-center gap-1 mx-auto transition-transform hover:scale-105 cursor-pointer"
                  >
                    进阶第六环节：线索裁夺与修缮 →
                  </button>
                </div>
              )}

            </div>
          </div>
        )}

        {/* STEP 6: 线索选择 */}
        {lvl3Step === 6 && (
          <div id="lvl3-step-6" className="bg-[#14120e] border border-[#c9a96e]/30 rounded-xl p-6 md:p-8 space-y-6 shadow-2xl relative animate-fade-in text-left">
            <div className="space-y-4">
              <div className="text-center space-y-1">
                <span className="text-[10px] text-amber-400 font-mono tracking-widest uppercase block font-bold">六号环节：线索裁夺与搜藏</span>
                <h4 className="text-sm font-bold text-white tracking-wide font-serif">请从本次勘探得出的证据中，至多选定 3 条收纳入案：</h4>
                <p className="text-[10px] text-stone-500">这些证据将作为最后给汉宣帝的终审判词底气</p>
              </div>

              {/* Evidence cards matching levels.ts shards for Level 3 */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-3xl mx-auto pt-2">
                {level.shards.map((item) => {
                  const isSelected = selectedShards.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        onToggleShard(2, item); // levelIndex is 2 (Level 3)
                        playPulseSound(isSelected ? 300 : 600);
                      }}
                      className={`p-4 border text-left rounded-xl transition-all relative cursor-pointer flex gap-3 items-start group ${
                        isSelected
                          ? 'border-amber-500 bg-[#251f15] text-[#ebd7b5] shadow-lg shadow-amber-500/5'
                          : 'border-white/5 bg-black/40 text-stone-400 hover:border-amber-500/30'
                      }`}
                    >
                      <div className="mt-1 shrink-0">
                        <div className={`w-4 h-4 rounded-full border flex items-center justify-center text-[9px] shrink-0 font-sans ${
                          isSelected ? 'border-amber-500 bg-amber-500 text-black font-extrabold' : 'border-stone-700'
                        }`}>
                          {isSelected ? "✓" : ""}
                        </div>
                      </div>
                      <div className="space-y-1">
                        <span className="text-[10px] font-sans tracking-widest uppercase block text-amber-400/80 font-bold">核心证据 #{item.id}</span>
                        <p className="text-xs leading-relaxed text-white/90">{item.text}</p>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Validation of selection count */}
              <div className="pt-4 text-center space-y-3 font-sans">
                <p className="text-[10px] text-stone-400">
                  当前已选定秘密证据：<strong className="text-amber-400">{level.shards.filter(s => selectedShards.includes(s.id)).length}</strong> / 3 件
                </p>
                
                {level.shards.filter(s => selectedShards.includes(s.id)).length >= 1 && level.shards.filter(s => selectedShards.includes(s.id)).length <= 3 ? (
                  <button
                    onClick={() => {
                      setLvl3Step(7);
                      playPulseSound(880);
                    }}
                    className="px-6 py-2.5 bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-500 text-black font-extrabold text-xs tracking-wider rounded-lg shadow-lg flex items-center gap-1.5 mx-auto transition-transform hover:scale-105 cursor-pointer"
                  >
                    归入密言锦囊并提炼拼图碎片 <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <div className="text-[11px] text-[#ebd7b5]/50 italic text-center font-serif">
                    请至少选定 1 条、且不多于 3 条证据以封档，作为提交给未央宫的论据
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* STEP 7: 获得卷轴拼图 */}
        {lvl3Step === 7 && (
          <div id="lvl3-step-7" className="bg-[#14120e] border border-[#c9a96e]/30 rounded-xl p-6 md:p-8 space-y-6 shadow-2xl relative overflow-hidden animate-fade-in text-center font-serif">
            {/* Ambient golden lighting pulse */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full bg-[#c9a96e]/5 blur-3xl pointer-events-none" />

            <div className="max-w-md mx-auto space-y-6 relative z-10 text-center">
              <span className="text-4xl block animate-bounce select-none">🪔</span>
              
              <div className="space-y-1.5 text-center">
                <span className="text-[10px] text-amber-400 font-extrabold uppercase font-mono tracking-[0.2em] block text-center">
                  —— 关卡挑战完成 ——
                </span>
                <h4 className="text-base font-bold text-white tracking-widest font-serif text-center">
                  恭喜密使！荣获第三枚历史密信拼图
                </h4>
                <p className="text-xs text-[#ebd7b5]/70 leading-relaxed text-center font-sans">
                  你解开了釭灯中的流体力学与起居情丝，刘贺寝室里最明亮的一抹温光已被留存。
                </p>
              </div>

              {/* Simulated custom piece rendering */}
              <div className="w-32 h-32 mx-auto bg-black/80 rounded-lg p-2.5 border-2 border-amber-500/40 relative flex items-center justify-center shadow-2xl group overflow-hidden">
                <div className="absolute inset-0 bg-amber-500/5 animate-pulse" />
                <span className="text-4xl font-mono opacity-80 group-hover:scale-110 transition-transform duration-300 select-none">🧩</span>
                <div className="absolute bottom-1 right-1 text-[8px] font-mono text-amber-500">PIECE_03</div>
              </div>

              <div className="p-4 bg-black/40 rounded-xl border border-white/5 text-left space-y-2.5 font-sans">
                <span className="font-bold flex items-center gap-1 text-xs text-[#ebd7b5]">🔊 伴游声音引语：</span>
                <p className="text-[11px] leading-relaxed text-stone-300">
                  “密使，你已成功锁紧第三枚历史密信拼图。大雁首衔肥鱼、油烟消解于水，大汉列侯日常起居的考究竟如此纤毫毕现。接下去，我们将前往二楼第6位展台——‘炊具里的重大机密’。那尊庞大繁复的青铜蒸煮器，到底是用于炼长生外丹，还是煮一尊温和的粮米烧酒？我们在滚滚蒸汽中，拨开晚年刘贺的面容。”
                </p>
              </div>

              <div className="pt-2 font-sans text-center">
                <button
                  onClick={onFinishLevel}
                  className="px-8 py-3 bg-gradient-to-r from-[#c9a96e] to-[#b39255] text-black font-extrabold text-xs uppercase tracking-widest rounded-lg shadow-xl hover:bg-[#e8d5a3] cursor-pointer transition-all duration-300 transform hover:scale-105 inline-flex items-center gap-1 mx-auto"
                >
                  进阶第四关口：蒸煮器之章 <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  {/* ==========================================================
      LEVEL 4: 青铜双层蒸煮器 (Bronze Steam Cooker)
      ========================================================== */}
  const renderCustomLevel4 = () => {
    return (
      <div className="w-full max-w-4xl mx-auto space-y-6 animate-fade-in relative font-sans">
        {/* Step Checkpoint Navbar HUD */}
        <div className="w-full bg-[#1c1813]/90 border border-[#c9a96e]/30 rounded-xl p-3 sm:p-4 text-center relative overflow-hidden shadow-xl">
          <div className="absolute top-0 right-0 p-1 bg-[#c9a96e]/10 border-l border-b border-[#c9a96e]/20 text-[9px] font-mono text-[#c9a96e] uppercase tracking-widest hidden sm:block">
            西汉多维功用 蒸馏物理学
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 font-serif">
            <div className="text-left font-sans">
              <span className="text-[10px] text-[#c9a96e]/80 uppercase tracking-widest font-sans font-bold block">
                时空探索 · 第四关日常物品
              </span>
              <h3 className="text-sm sm:text-base md:text-lg font-bold text-white tracking-wider flex items-center gap-2 font-serif">
                <span className="text-[#c9a96e]">⚗️</span> 青铜多功用双套蒸釜器 — 蒸馏物理与大汉起居（二楼6号位）
              </h3>
            </div>
            {/* Step badges */}
            <div className="flex flex-wrap items-center gap-1 justify-center sm:justify-end">
              {[1, 2, 3, 4, 5, 6, 7].map((num) => {
                const stepLabels = ["导言", "实扫", "煮物", "考问", "大询", "思择", "残页"];
                const isCurrent = lvl4Step === num;
                const isPassed = lvl4Step > num;

                return (
                  <button
                    key={num}
                    onClick={() => {
                      if (num < lvl4Step) setLvl4Step(num);
                    }}
                    disabled={num > lvl4Step}
                    className={`text-[10px] px-2 py-0.5 rounded border transition-all ${
                      isCurrent
                        ? 'border-amber-500 bg-amber-500/20 text-[#ebd7b5] font-bold'
                        : isPassed
                          ? 'border-emerald-500/20 bg-emerald-950/15 text-emerald-400'
                          : 'border-white/5 bg-transparent text-stone-600'
                    }`}
                  >
                    {num}. {stepLabels[num - 1]}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* STEP 1: AI引导寻物 */}
        {lvl4Step === 1 && (
          <div id="lvl4-step-1" className="bg-[#14120e] border border-[#c9a96e]/30 rounded-xl p-6 md:p-8 text-center space-y-6 shadow-2xl relative animate-fade-in">
            <div className="max-w-xl mx-auto space-y-6">
              <div className="w-16 h-16 rounded-full bg-[#1c1813] border-2 border-amber-500 flex items-center justify-center text-4xl mx-auto shadow-lg shadow-amber-500/10">
                ⚗️
              </div>
              <div className="space-y-2 text-left sm:text-center">
                <span className="text-[10.5px] text-amber-400 font-sans tracking-widest block font-bold uppercase text-center">第一环节：AI语音检索引导 （Hotspot A）</span>
                <h4 className="text-base font-bold text-white font-serif tracking-wide text-center">寻找西汉多层双温蒸馏灶鼎</h4>
              </div>

              <div className="p-4 bg-black/40 rounded-xl border border-white/5 text-left space-y-3 font-sans text-xs">
                <span className="font-bold text-amber-400 flex items-center gap-1">🗣️ AI 领航伴游音声：</span>
                <p className="text-stone-300 leading-relaxed text-[11px]">
                  “在海昏侯国庞大的食礼文化中，存在一个横跨两千年的双层谜题。看，展区中央这尊巨大的青铜蒸煮器，它不仅结构精巧，上层为甑（蒸笼），下层为釜（煮锅），更有精密高超 of 无缝套插。有学者断言它可作低温蒸馏，是中国极早的高度酒精蒸馏锅；亦有考论指其为道家炼药、寻求金丹长生的九转器。现在，请抬起你的时空观测镜，对它进行高维扫描，揭示重组起居底蕴的第一个证据词案！”
                </p>

                <div id="voice-control-l4" className="mt-2 flex items-center justify-between bg-amber-500/5 px-2.5 py-1.5 border border-amber-500/10 rounded-lg">
                  <div className="flex items-center gap-1.5">
                    <div className={`w-1.5 h-1.5 rounded-full ${currentlySpeakingText ? 'bg-emerald-500 animate-pulse' : 'bg-stone-600'}`} />
                    <span className="text-[10px] text-stone-400">
                      {currentlySpeakingText ? '🔊 AI讲解播音中...' : '🔇 语音播音暂停'}
                    </span>
                  </div>
                  <button
                    onClick={() => {
                      playPulseSound(450);
                      if (currentlySpeakingText) {
                        stopVoice();
                      } else {
                        playVoice(`在海昏侯国庞大的食礼文化中，存在一个横跨两千年的双层谜题。看，展区中央这尊巨大的青铜蒸煮器，它不仅结构精巧，上层为甑（蒸笼），下层为釜（煮锅），更有精密高超的无缝套插。有学者断言它可作低温蒸馏，是中国极早的高度酒精蒸馏锅；亦有考论指其为道家炼药、寻求金丹长生的九转器。现在，请抬起你的时空观测镜，对它进行高维扫描，揭示重组起居底蕴的第一个证据词案！`);
                      }
                    }}
                    className="px-2 py-0.5 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 rounded text-[9.5px] text-amber-300 font-bold cursor-pointer transition-colors"
                  >
                    {currentlySpeakingText ? '停止' : '播放'}
                  </button>
                </div>
              </div>

              {/* Clue Hint for Level 4 Step 1 */}
              <div className="p-4 bg-stone-900/60 border border-[#c9a96e]/15 rounded-xl space-y-3 font-sans text-left">
                <div className="flex justify-between items-center">
                  <div className="text-xs">
                    <span className="font-bold text-[#c9a96e] block font-serif">🏛️ 游玩场景：膳食蒸馏 · 甑釜高悬</span>
                    <span className="text-[10px] text-stone-500 block">位置：1F 膳食蒸馏展区（5号位）</span>
                  </div>
                  <button
                    onClick={() => {
                      setLvl4HintRequested(!lvl4HintRequested);
                      playPulseSound(500);
                    }}
                    className="px-2.5 py-1 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] rounded font-bold cursor-pointer transition-colors font-sans shrink-0"
                  >
                    {lvl4HintRequested ? '收起提示 ✕' : '💡 获取寻找线索提示'}
                  </button>
                </div>

                {lvl4HintRequested && (
                  <div id="lvl4-hint-box" className="p-3 bg-amber-500/5 border border-dashed border-amber-500/20 rounded-lg text-xs leading-relaxed text-[#ebd7b5] animate-fade-in font-serif">
                    <p className="font-bold text-amber-400">📍 蒸馏酒釜寻找线索小笺：</p>
                    <p>【物像特征】：展区中央一尊巨大的带有精密套插结构的青铜蒸煮设备，上盖（甑）与下腹（釜）完美扣合。请对准插口与下侧盛水和燃料的底部，进行热力路径 and 馏流轨迹扫描。</p>
                  </div>
                )}
              </div>

              <button
                onClick={() => {
                  setLvl4Step(2);
                  playPulseSound(580);
                }}
                className="px-8 py-3 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 text-black font-extrabold text-xs uppercase tracking-widest rounded-lg shadow-xl cursor-pointer transition-transform hover:scale-105 inline-flex items-center gap-1.5"
              >
                开启时空探测摄底扫描（Hotspot A）
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: 拍照辨识 */}
        {lvl4Step === 2 && (
          <div id="lvl4-step-2" className="bg-[#14120e] border border-[#c9a96e]/30 rounded-xl p-6 md:p-8 space-y-6 shadow-2xl relative animate-fade-in text-center font-sans">
            <div className="max-w-2xl mx-auto space-y-6">
              <div className="space-y-1">
                <span className="text-[10px] text-amber-400 font-mono tracking-widest block uppercase font-bold">第二环节：高维测绘与照片分析</span>
                <h4 className="text-sm font-bold text-white font-serif text-center">拍照识别器身结构 · 展开三维力学对流剖析</h4>
              </div>

              {/* Fake Photo capture viewport style */}
              <div className="border border-[#c9a96e]/30 rounded-xl overflow-hidden aspect-video max-w-md mx-auto relative group bg-black shadow-2xl">
                {!scanCompleted ? (
                  <>
                    <video ref={videoRef} playsInline muted className="hidden" />
                    <div className="absolute inset-0 flex flex-col items-center justify-center space-y-4">
                      {isScanning ? (
                        <div className="space-y-3 px-6 text-center w-full max-w-xs">
                          <div className="w-10 h-10 border-4 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto animate-flicker" />
                          <div className="text-[11px] text-stone-400 font-mono">
                            高光谱极线共振红外扫描中: {scanProgress}%
                          </div>
                          <div className="w-full bg-stone-900 h-1.5 rounded-full overflow-hidden border border-white/5">
                            <div className="bg-[#c9a96e] h-full transition-all duration-100" style={{ width: `${scanProgress}%` }} />
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-3 p-4">
                          <img src="/bronze_steamer.png" alt="青铜蒸煮器" className="w-24 h-24 object-contain mx-auto drop-shadow-[0_0_15px_rgba(201,169,110,0.5)] animate-bounce" />
                          <p className="text-[11px] text-[#ebd7b5]/70 max-w-xs font-serif leading-relaxed">
                            请对准展柜中央的双腔釜甑蒸汽套件，点击拍摄以通过时空透镜对流分析其装插结构。
                          </p>
                          <button
                            onClick={handleStartScan}
                            className="px-4 py-2 bg-amber-600 hover:bg-amber-500 text-black text-xs font-bold rounded-lg cursor-pointer transition-colors"
                          >
                            📸 自动捕捉拍照识别
                          </button>
                        </div>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center bg-emerald-950/20">
                    <div className="p-4 space-y-2">
                      <span className="text-emerald-400 text-3xl">✓</span>
                      <h5 className="text-xs font-extrabold text-white font-serif">高维测绘识别锁紧成功！</h5>
                      <p className="text-[10px] text-stone-400 max-w-xs font-sans">
                        已成功分离出釜底蓄水红外谱成分与甑上淀粉微粒指征。
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {scanCompleted && (
                <div className="space-y-4 animate-fade-in text-left font-sans max-w-2xl mx-auto">
                  <div className="bg-[#1c1813] border border-[#c9a96e]/20 p-4 rounded-xl space-y-2 text-xs">
                    <span className="text-[11px] text-[#ebd7b5] block font-extrabold font-serif">🏛️ 时空古物智能精解：青铜双套蒸煮器</span>
                    <p className="text-stone-300 leading-relaxed text-[11.5px] font-sans">
                      青铜蒸煮器——汉代“功能顶礼组合”。釜（下层锅）注温清水，用以剧烈受热，箅子（中层承接板）分布有气眼；甑（上导流体）放置稻麦、芋头以容纳热汽熏蒸，并覆以重力冷凝盖。该器具代表当时最深湛的密闭和引流冷却技能，不论是烧酒亦或是方仙外丹，均能在文武火候变换下高热转化。
                    </p>
                  </div>

                  <button
                    onClick={() => {
                      setLvl4Step(3);
                      playPulseSound(580);
                    }}
                    className="w-full py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 text-black font-extrabold text-xs tracking-wider rounded-lg shadow-lg flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    进入蒸煮釜实况调节：开启控温游戏 →
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* STEP 3: Steam Cooker Mini-Game interface */}
        {lvl4Step === 3 && (
          <div id="lvl4-step-3" className="bg-[#14120e] border border-[#c9a96e]/30 rounded-xl p-3 sm:p-5 shadow-2xl relative animate-fade-in text-left">
            <div className="space-y-4">
              <div className="text-center space-y-0.5">
                <span className="text-[9px] text-amber-400 font-mono tracking-widest block uppercase font-bold font-sans">第三环节：秘炼蒸煮大考验 （Hotspot B & C）</span>
                <h4 className="text-xs sm:text-sm font-bold text-white tracking-wide font-serif">请依次成功炼制以下三样西汉成品，收集历史卷轴：</h4>
                <p className="text-[10px] text-stone-500 font-sans">挑选正确原料、剔除跨时空干扰项、拉动滑条调整火候以触发蒸汽蒸馏</p>
              </div>

              <div className="flex justify-between items-center bg-black/30 p-2.5 rounded-lg border border-amber-500/10 font-sans">
                <span className="text-[10px] text-stone-400">若在提炼物料组合或调控三大火候遇到瓶颈，可获取秘炼提示：</span>
                <button
                  onClick={() => {
                    setLvl4GameHintRequested(!lvl4GameHintRequested);
                    playPulseSound(500);
                  }}
                  className="px-2.5 py-1 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] rounded font-bold cursor-pointer transition-colors shrink-0"
                >
                  {lvl4GameHintRequested ? '收起提示 ✕' : '💡 获取寻找线索提示'}
                </button>
              </div>

              {lvl4GameHintRequested && (
                <div id="lvl4-game-hint" className="p-3 bg-amber-500/5 border border-dashed border-amber-500/20 rounded-lg text-xs leading-relaxed text-[#ebd7b5] animate-fade-in font-serif space-y-1">
                  <p className="font-bold text-amber-400">🔍 秘炼釜灶与配比线索小笺：</p>
                  <p className="whitespace-pre-line">【炼制配比要诀】：
1. 熟芋头：放入【生芋头】、或【稻谷/麦粒】等原料，将火力设在【中温（40%-60%）】之间，即可熟成最正宗的西汉家常主食；
2. 蒸馏美酒：放入【酿造浊酒】作为母液原液，借助甗甑的多层巧妙套合，将火温精确调至【中高温（65%-85%）】触发气液蒸馏冷凝；
3. 祛病金丹：放入【朱砂】、【铅丹】与【蜂蜜】，调至【极高温（&gt;85%）】开启道家九转金丹炼制。不同配方对应滑块需按刻度仔细调节火温。</p>
                </div>
              )}

              {/* Badges */}
              <div className="grid grid-cols-3 gap-2">
                {[
                  { key: 'taro', label: '🌾 熟芋头', status: cookedTaro },
                  { key: 'wine', label: '🍶 蒸馏美酒', status: cookedWine },
                  { key: 'elixir', label: '🔴 祛病金丹', status: cookedElixir }
                ].map((target) => (
                  <button
                    key={target.key}
                    onClick={() => {
                      setSelectedTarget(target.key as any);
                      setLvl4Placements([]);
                      setLvl4Feedback(null);
                      playPulseSound(400);
                    }}
                    className={`p-1.5 sm:p-2 rounded-lg border text-center transition-all cursor-pointer ${
                      selectedTarget === target.key
                        ? 'border-amber-500 bg-amber-500/10 text-white font-bold'
                        : 'border-white/5 bg-black/40 text-stone-500 hover:text-stone-300'
                    }`}
                  >
                    <div className="text-[10px] sm:text-xs flex items-center justify-center gap-1 font-sans">
                      <span>{target.label}</span>
                      {target.status ? (
                        <span className="text-[9px] text-emerald-400 font-bold font-sans">✓ 已成</span>
                      ) : (
                        <span className="text-[9px] text-stone-600 font-sans">待煮</span>
                      )}
                    </div>
                  </button>
                ))}
              </div>

              {/* Sub Game Layout: Forced Side-by-Side on all screens via tight grid columns */}
              <div className="grid grid-cols-12 gap-2.5 pt-1">
                
                {/* Visual shelf - Col span 5 (Compact layout for phone screen width) */}
                <div className="col-span-5 bg-[#0a0806] border border-white/5 rounded-xl p-2 flex flex-col justify-between space-y-2 font-sans min-h-[220px]">
                  <div className="flex items-center justify-between border-b border-white/5 pb-1 shrink-0">
                    <span className="text-[9px] text-[#c9a96e] uppercase tracking-widest font-mono font-bold">配料架 (Hotspot C)</span>
                    <span className="text-[8px] text-stone-400">限选3样</span>
                  </div>

                  <div className="grid grid-cols-2 gap-1 overflow-y-auto max-h-[155px] pr-0.5 no-scrollbar flex-1">
                    {[
                      { id: 'taro_raw', name: '生芋头', icon: '🥔' },
                      { id: 'water', name: '水', icon: '💧' },
                      { id: 'rice', name: '稻米', icon: '🍚' },
                      { id: 'wheat', name: '黄麦', icon: '🌾' },
                      { id: 'cinnabar', name: '朱砂粉', icon: '🔴' },
                      { id: 'sulfur', name: '硫磺块', icon: '🧪' },
                      { id: 'potato', name: '土豆(明代)', icon: '🥔' },
                      { id: 'sweet_potato', name: '红薯(明代)', icon: '🍠' },
                      { id: 'leaves', name: '树叶', icon: '🍃' },
                      { id: 'stone', name: '坚硬石头', icon: '🪨' },
                      { id: 'iron', name: '生铁块', icon: '⚙️' },
                      { id: 'soybeans', name: '大豆', icon: '🫘' },
                      { id: 'lotus_leaf', name: '荷叶', icon: '🪷' }
                    ].map((item) => {
                      const isSelected = lvl4Placements.includes(item.name);
                      return (
                        <button
                          key={item.id}
                          onClick={() => {
                            if (isSelected) {
                              setLvl4Placements(prev => prev.filter(n => n !== item.name));
                              playPulseSound(300);
                            } else {
                              if (lvl4Placements.length >= 3) {
                                playPulseSound(180);
                                return;
                              }
                              setLvl4Placements(prev => [...prev, item.name]);
                              playPulseSound(500);
                            }
                            setLvl4Feedback(null);
                          }}
                          className={`p-1 sm:p-1.5 rounded-md border text-left flex items-center gap-1.5 transition-all cursor-pointer text-[9px] sm:text-xs whitespace-normal break-all leading-snug ${
                            isSelected
                              ? 'border-amber-400 bg-amber-500/10 text-amber-300 font-bold'
                              : 'border-white/5 bg-black/40 text-stone-400 hover:border-white/10 hover:text-[#ebd7b5]'
                          }`}
                          title={item.name}
                        >
                          <span className="text-xs select-none shrink-0">{item.icon}</span>
                          <span className="break-words leading-tight">{item.name}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Active Placements inside shelf box to save vertical height */}
                  <div className="bg-black/60 rounded-lg p-1 border border-white/5 space-y-0.5 shrink-0">
                    <span className="text-[8px] text-[#c9a96e] font-sans tracking-widest block font-bold">已入器 ({lvl4Placements.length}/3)：</span>
                    <div className="flex flex-wrap gap-1 min-h-[16px] items-center">
                      {lvl4Placements.length === 0 ? (
                        <span className="text-[8px] text-stone-600 block pl-1">暂空</span>
                      ) : (
                        lvl4Placements.map(name => (
                          <span
                            key={name}
                            onClick={() => {
                              setLvl4Placements(prev => prev.filter(n => n !== name));
                              playPulseSound(300);
                              setLvl4Feedback(null);
                            }}
                            className="text-[8px] bg-amber-950/40 text-amber-300 border border-amber-500/20 px-1 py-0.25 rounded flex items-center gap-0.5 cursor-pointer hover:border-red-500/50"
                          >
                            {name} <span className="text-[6px] text-stone-500">×</span>
                          </span>
                        ))
                      )}
                    </div>
                  </div>
                </div>

                {/* Right controls - Col span 7 for Steam dynamics and Fire slider */}
                <div className="col-span-7 bg-[#0a0806] border border-white/5 rounded-xl p-2 flex flex-col justify-between space-y-2 font-sans relative overflow-hidden min-h-[220px]">
                  <div className="flex items-center justify-between border-b border-white/5 pb-1 shrink-0">
                    <span className="text-[9px] text-stone-400 uppercase tracking-widest font-mono">蒸汽对流演示 (Hotspot B)</span>
                    <span className="text-[8px] text-amber-400 font-bold">
                      目标: {selectedTarget === 'taro' ? '🌾芋头' : selectedTarget === 'wine' ? '🍶美酒' : '🔴金丹'}
                    </span>
                  </div>

                  {/* Dynamic interactive SVG cooker */}
                  <div className="flex-1 flex items-center justify-center min-h-[110px] relative">
                    <svg viewBox="0 0 220 145" className="w-full max-h-[115px] drop-shadow-xl select-none">
                      {/* Top Lid */}
                      <path d="M 70,45 L 110,15 L 150,45 Z" fill="none" stroke="#8c775a" strokeWidth="3" />
                      <path d="M 110,15 C 110,15 104,10 110,5 C 116,10 110,15 110,15 Z" fill="#8c775a" />
                      <text x="110" y="38" fill="#8c775a" fontSize="7" textAnchor="middle" opacity="0.7">冷凝仓</text>

                      {/* Upper Steamer Basket */}
                      <rect x="70" y="45" width="80" height="40" rx="2" fill="none" stroke="#c9a96e" strokeWidth="3" />
                      <line x1="70" y1="85" x2="150" y2="85" stroke="#c9a96e" strokeWidth="3" strokeDasharray="4 2" />
                      <text x="110" y="68" fill="#8c775a" fontSize="8" textAnchor="middle" opacity="0.7" className="font-serif">【甑·蒸笼】</text>

                      {/* Render ingredients in upper steamer */}
                      {lvl4Placements.map((name, idx) => {
                        if (name === '水') return null;
                        const count = lvl4Placements.filter(n => n !== '水').length;
                        let xOffset = 110;
                        if (count > 1) {
                          xOffset = 85 + idx * 25;
                        }
                        return (
                          <g key={name} transform={`translate(${xOffset}, 60)`}>
                            <circle r="9" fill="#1c1813" stroke="#ebd7b5" strokeWidth="1" />
                            <text y="2.5" fontSize="6.5" fill="#ebd7b5" textAnchor="middle" fontWeight="bold">{name.substring(0,2)}</text>
                          </g>
                        );
                      })}

                      {/* Lower Boiler Pot */}
                      <path d="M 70,85 C 70,85 62,115 110,115 C 158,115 150,85 150,85 Z" fill="none" stroke="#b39255" strokeWidth="3" />
                      <text x="110" y="100" fill="#8c775a" fontSize="8" textAnchor="middle" opacity="0.7" className="font-serif">【釜·底锅】</text>

                      {/* If water is present in lower pot, render boil effect */}
                      {lvl4Placements.includes('水') && (
                        <g transform="translate(110, 105)">
                          <ellipse rx="22" ry="5" fill="#1d3557" opacity="0.6" />
                          {lvl4FireSlider >= 40 && (
                            <circle cx="-12" cy="-2" r="1.5" fill="#4ea8de" className="animate-ping" />
                          )}
                          <text y="1.5" fontSize="6" fill="#4ea8de" textAnchor="middle" fontWeight="bold">沸水</text>
                        </g>
                      )}

                      {/* Handle rising steam waves */}
                      {lvl4FireSlider >= 40 && lvl4Placements.includes('水') && (
                        <g opacity="0.6">
                          <path d="M 100,80 Q 95,70 100,60" fill="none" stroke="#e0f2fe" strokeWidth="1.5" strokeLinecap="round" className="animate-pulse" />
                          <path d="M 110,82 Q 115,72 110,62" fill="none" stroke="#e0f2fe" strokeWidth="1.5" strokeLinecap="round" className="animate-pulse" style={{ animationDelay: '0.2s' }} />
                          <path d="M 120,80 Q 115,70 120,60" fill="none" stroke="#e0f2fe" strokeWidth="1.5" strokeLinecap="round" className="animate-pulse" style={{ animationDelay: '0.4s' }} />
                        </g>
                      )}

                      {/* Handles */}
                      <circle cx="64" cy="65" r="5" fill="none" stroke="#c9a96e" strokeWidth="2" />
                      <circle cx="156" cy="65" r="5" fill="none" stroke="#c9a96e" strokeWidth="2" />

                      {/* Dynamic Fire */}
                      {lvl4FireSlider > 0 && (
                        <g transform="translate(110, 125)">
                          <path
                            d={`M -20,0 C -15,-10 -8,-${lvl4FireSlider/4} 0,-${lvl4FireSlider/3} C 8,-${lvl4FireSlider/4} 15,-10 20,0 C 12,2 -12,2 -20,0 Z`}
                            fill="url(#fireGradientCompact)"
                            className="animate-pulse"
                          />
                        </g>
                      )}

                      <defs>
                        <radialGradient id="fireGradientCompact" cx="50%" cy="100%" r="90%">
                          <stop offset="0%" stopColor="#ffb703" />
                          <stop offset="40%" stopColor="#fb8500" />
                          <stop offset="100%" stopColor="#ff006e" stopOpacity="0" />
                        </radialGradient>
                      </defs>
                    </svg>

                    <div className="absolute right-0.5 top-2 text-[7.5px] font-mono text-stone-500 space-y-0.5 pb-1">
                      <div className={`pl-1 ${lvl4FireSlider >= 90 ? 'text-rose-500 font-bold' : ''}`}>90%+ 急火/金丹</div>
                      <div className={`pl-1 ${lvl4FireSlider >= 60 && lvl4FireSlider <= 85 ? 'text-amber-400 font-bold' : ''}`}>60-85% 中温/美酒</div>
                      <div className={`pl-1 ${lvl4FireSlider >= 40 ? 'text-yellow-300 font-bold' : ''}`}>40%+ 沸水/熟饭</div>
                    </div>
                  </div>

                  {/* Fire Slider control */}
                  <div className="space-y-0.5 px-1 bg-black/40 rounded-lg p-1.5 shrink-0">
                    <div className="flex justify-between items-center text-[8.5px]">
                      <span className="text-stone-400">⚡ 炉底火候控制 (滑条调温)：</span>
                      <strong className={`font-mono ${
                        lvl4FireSlider >= 90 ? 'text-red-500 animate-pulse' : lvl4FireSlider >= 60 && lvl4FireSlider <= 85 ? 'text-amber-400' : 'text-blue-400'
                      }`}>{lvl4FireSlider}% ({lvl4FireSlider >= 90 ? '急火' : lvl4FireSlider >= 60 && lvl4FireSlider <= 85 ? '中温' : '文火'})</strong>
                    </div>
                    <input
                      type="range"
                      min="10"
                      max="100"
                      value={lvl4FireSlider}
                      onChange={(e) => {
                        setLvl4FireSlider(parseInt(e.target.value));
                        playPulseSound(200 + parseInt(e.target.value) * 1.5);
                      }}
                      className="w-full accent-amber-500 focus:outline-none cursor-pointer h-1.5"
                    />
                  </div>
                </div>

              </div>

              {/* Action Button & Feedback inline in a combined vertical block */}
              <div className="space-y-2 mt-1">
                <button
                  onClick={() => {
                    const hasTaro = lvl4Placements.includes('生芋头');
                    const hasWater = lvl4Placements.includes('水');
                    const hasRice = lvl4Placements.includes('稻米');
                    const hasWheat = lvl4Placements.includes('黄麦');
                    const hasCinnabar = lvl4Placements.includes('朱砂粉');
                    const hasSulfur = lvl4Placements.includes('硫磺块');

                    const decoyInUse = lvl4Placements.find(n => ['土豆(明代)', '红薯(明代)', '树叶', '坚硬石头', '生铁块', '大豆', '荷叶'].includes(n));

                    if (decoyInUse) {
                      playPulseSound(180);
                      if (decoyInUse.includes('土豆')) {
                        setLvl4Feedback({ success: false, text: "✘ 时空法则冲突！土豆原产于南美洲，直至明朝万历年间才进入中国。西汉的刘贺不可能吃到它，请在配料架中剔除！" });
                      } else if (decoyInUse.includes('红薯')) {
                        setLvl4Feedback({ success: false, text: "✘ 时空法则冲突！甘薯（红薯）也是在明代晚期引自吕宋之物。大汉宫库中绝无此物，请剔除！" });
                      } else {
                        setLvl4Feedback({ success: false, text: `✘ 配方荒谬！「${decoyInUse}」投入青铜甑中受烈火熏烤，除了爆出异色烟雾根本无法产生蒸馏反应，请重配！` });
                      }
                      return;
                    }

                    if (selectedTarget === 'taro') {
                      if (hasTaro && hasWater && lvl4Placements.length === 2) {
                        if (lvl4FireSlider >= 40) {
                          playPulseSound(880);
                          setCookedTaro(true);
                          setLvl4Feedback({ success: true, text: "★ 熟芋头热蒸大成！随着底釜清水沸腾产生上升蒸汽，上层穿透格子格子眼里的芋头被熏得香熟粉糯，这是日常饮食中最质朴的生活气息。" });
                        } else {
                          playPulseSound(180);
                          setLvl4Feedback({ success: false, text: "✘ 火力不够！釜中的水未滚，高处的生芋头未熟，依旧生硬。请调大火候（拉至 40% 以上）！" });
                        }
                      } else {
                        playPulseSound(180);
                        setLvl4Feedback({ success: false, text: "✘ 配料不对！熟芋头需要经典的「生芋头」置于甑中，并以「水」盛在锅底产生蒸汽，不能加入干扰物。" });
                      }
                    } else if (selectedTarget === 'wine') {
                      if (hasRice && hasWheat && lvl4Placements.length === 2) {
                        if (lvl4FireSlider >= 60 && lvl4FireSlider <= 85) {
                          playPulseSound(880);
                          setCookedWine(true);
                          setLvl4Feedback({ success: true, text: "★ 精馏美酒大成！稻米与黄麦发酵中温（60%-85%），酒精气化遇冷冷凝集露。美酒蒸馏成功，香气芬芳，诉说惆怅。" });
                        } else if (lvl4FireSlider < 60) {
                          playPulseSound(180);
                          setLvl4Feedback({ success: false, text: "✘ 火力偏弱！低于 60% 酒精气化率低，蒸汽无法上升到顶盖析出露。请继续调大火候（60-85%之间）！" });
                        } else {
                          playPulseSound(180);
                          setLvl4Feedback({ success: false, text: "✘ 烈火酒焦！温度超标，酒精逸散殆尽且配料干烂，只剩烟焦糊味。美酒需将火候温控在 60-85% 中温温润区！" });
                        }
                      } else {
                        playPulseSound(180);
                        setLvl4Feedback({ success: false, text: "✘ 配方有误！大汉高端圣液需要「稻米」为主粮、「黄麦」作曲进行发酵气化。请清除非配方原材料。" });
                      }
                    } else if (selectedTarget === 'elixir') {
                      if (hasCinnabar && hasSulfur && lvl4Placements.length === 2) {
                        if (lvl4FireSlider >= 90) {
                          playPulseSound(880);
                          setCookedElixir(true);
                          setLvl4Feedback({ success: true, text: "★ 九转金丹凝聚成功！极烈之火（90%以上）狂烈烧灼，极红朱砂和硫磺高温气凝分解析出，炼得一粒朱砂外丹妙药，用于祛风疗湿。" });
                        } else {
                          playPulseSound(180);
                          setLvl4Feedback({ success: false, text: "✘ 炉温不足！道家药鼎需要雷霆狂火（90%以上急火），寻常低火无法溶解矿粉。请火速拉满火闸！" });
                        }
                      } else {
                        playPulseSound(180);
                        setLvl4Feedback({ success: false, text: "✘ 配药不对！炼长生去病之丹需要道家经典的药矿配比：「朱砂粉」配「硫磺块」急火催化，请重选！" });
                      }
                    }
                  }}
                  className="w-full py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 text-black font-extrabold text-[10px] uppercase tracking-widest rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-lg select-none"
                >
                  🔥 开启鼎器蒸煮 / 炉温炼化
                </button>

                {lvl4Feedback && (
                  <div id="lvl4-cooker-feedback" className={`p-2 rounded-lg border text-[9.5px] leading-relaxed transition-all duration-300 animate-fade-in ${
                    lvl4Feedback.success
                      ? 'border-emerald-500 bg-emerald-950/15 text-emerald-300'
                      : 'border-red-500/20 bg-red-950/10 text-red-300'
                  }`}>
                    {lvl4Feedback.text}
                  </div>
                )}
              </div>

              {cookedTaro && cookedWine && cookedElixir && (
                <div className="pt-3 border-t border-white/5 animate-fade-in text-center space-y-3">
                  <div className="p-2.5 bg-amber-500/5 border border-amber-500/10 rounded-xl max-w-2xl mx-auto space-y-1 text-left font-serif">
                    <span className="text-[9px] text-amber-400 font-sans tracking-widest font-bold uppercase block text-center">【时空解密通关点评】</span>
                    <p className="text-[10.5px] text-white leading-relaxed text-center">
                      “主粮热芋是温饱度日，精酿美酒是失意解忧，方仙外丹是抵抗风疾、在挣扎中寻求慰藉。这三种截然不同的生活横截面在海昏侯的这尊双套蒸煮器前完美汇聚，勾勒出刘贺矛盾、苍凉而真实的晚年生活世界。”
                    </p>
                  </div>

                  <button
                    onClick={() => {
                      setLvl4Step(4);
                      playPulseSound(580);
                    }}
                    className="px-6 py-2 bg-gradient-to-r from-[#c9a96e] to-[#b39255] text-black font-extrabold text-[10px] uppercase tracking-widest rounded-lg shadow-xl hover:bg-[#e8d5a3] cursor-pointer transition-all duration-300 transform hover:scale-105 inline-flex items-center gap-1 font-sans"
                  >
                    进行时空卷轴合并：获得物证线索 <ArrowRight className="w-3.4 h-3.4" />
                  </button>
                </div>
              )}
            </div>
          </div>
        )}


        {/* STEP 4: 時空管理者的疑问 */}
        {lvl4Step === 4 && (
          <div id="lvl4-step-4" className="bg-[#14120e] border border-[#c9a96e]/30 rounded-xl p-6 md:p-8 space-y-6 shadow-2xl relative animate-fade-in text-center font-serif">
            <div className="space-y-4 max-w-2xl mx-auto">
              <div className="w-14 h-14 rounded-full bg-[#1c1813] border-2 border-amber-500 flex items-center justify-center text-3xl mx-auto animate-pulse">
                👁️
              </div>
              
              <div className="space-y-2 text-left sm:text-center">
                <span className="text-[10px] text-amber-400/80 font-sans font-mono tracking-widest block uppercase font-bold text-center">【时空大档案之历史宿命对齐】</span>
                <p className="text-sm text-stone-200 tracking-wider leading-relaxed py-2 text-center font-serif">
                  “一盏如此精密的多层蒸釜器，证明海昏侯在豫章的日常也蕴含着极致丰富的质朴世界。然而在被王命重重监控与限制的晚景中，那腾起的滚滚蒸汽，是他想借大口烈酒消愁，还是寻求长生不老的最后一梦？”
                </p>
                <div className="p-3.5 bg-amber-500/5 text-[#ebd7b5]/80 border border-amber-500/10 rounded-lg text-xs leading-relaxed text-left">
                  日常之雅。方仙之诡。时空监管秘库已对太常寺乐志、少府考工少监等卷牍完成多维调阅。系统特此赋予密使<b>「汉史三问大权」</b>：可点击预设或手书盘询，辨清其归途本意。
                </div>
              </div>

              <div className="pt-2 font-sans">
                <button
                  onClick={() => {
                    setLvl4Step(5);
                    playPulseSound(580);
                  }}
                  className="px-6 py-2.5 bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-500 text-black font-extrabold text-xs tracking-wider rounded-lg shadow-lg flex items-center gap-1.5 mx-auto transition-transform hover:scale-105 cursor-pointer"
                >
                  开启历史密使三问探究 →
                </button>
              </div>
            </div>
          </div>
        )}

        {/* STEP 5: Dual Question/Chat Interface */}
        {lvl4Step === 5 && (
          <div id="lvl4-step-5" className="bg-[#14120e] border border-[#c9a96e]/30 rounded-xl p-4 sm:p-6 shadow-2xl relative animate-fade-in text-left">
            <div className="space-y-4 max-w-3xl mx-auto font-sans">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-white/5 pb-3 gap-2">
                <div>
                  <span className="text-[10px] text-[#c9a96e] uppercase tracking-widest font-mono font-bold block">密使专属多维大询论</span>
                  <h4 className="text-sm font-bold text-white tracking-wide font-serif">五号环节：常规用品及大汉礼仪三问质疑</h4>
                </div>
                <div className="text-[10px] font-mono text-[#c9a96e] bg-[#c9a96e]/10 px-2 py-0.5 rounded border border-[#c9a96e]/20 self-start font-sans font-bold">
                  已发问数: {lvl4QuestionsAsked.length}/3 · {3 - lvl4QuestionsAsked.length > 0 ? `还能提问 ${3 - lvl4QuestionsAsked.length} 次` : '预设提问已满'}
                </div>
              </div>

              <div className="w-full bg-[#0c0a08]/90 border border-[#c9a96e]/25 rounded-xl overflow-hidden shadow-xl flex flex-col h-[420px] font-sans">
                <div ref={lvl4ScrollContainerRef} className="flex-1 overflow-y-auto p-4 space-y-4 bg-black/60 no-scrollbar">
                  <div className="flex items-start gap-2.5 text-left animate-fade-in">
                    <span className="w-7 h-7 rounded-full bg-emerald-950 border border-emerald-800 flex items-center justify-center text-[10px] shrink-0 text-emerald-400 font-mono">👁️</span>
                    <div className="space-y-1 max-w-[85%] text-left">
                      <span className="text-[9px] text-[#c9a96e]/80 uppercase tracking-widest font-mono font-bold block">【时空破壁局 · 秘书档案吏】</span>
                      <div className="bg-emerald-950/20 border border-emerald-900/30 text-[#e2f0e5] p-3 rounded-r-xl rounded-bl-xl text-[11.5px] leading-relaxed font-serif">
                        “密使，青铜蒸煮器在层层测定中露出了极多的红外分子线索，证实它身上日常与金丹的双重纠缠。我已经将关于此器耗资财力、记载、日常用途等核心疑义整备在案。请点击下方选项提请破壁核准，或采用自定义追问来推敲其起居真意。”
                      </div>
                    </div>
                  </div>

                  {lvl4QuestionsAsked.map((idxKey) => {
                    const obj = lvl4QAs[idxKey];
                    return (
                      <div key={`preset-${idxKey}`} className="space-y-4 animate-fade-in">
                        <div className="flex items-start gap-2.5 justify-end">
                          <div className="space-y-1 max-w-[85%] text-right font-serif">
                            <span className="text-[9px] text-amber-500/80 uppercase tracking-widest font-mono font-bold block font-sans">【时空密使】</span>
                            <div className="bg-amber-950/20 border border-amber-500/20 text-[#ebd7b5] p-3 rounded-l-xl rounded-tr-xl text-[11.5px] leading-relaxed font-serif text-left animate-fade-in">
                              {obj.q}
                            </div>
                          </div>
                          <span className="w-7 h-7 rounded-full bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-[10px] shrink-0 font-bold text-amber-400 font-sans select-none">使</span>
                        </div>

                        <div className="flex items-start gap-2.5 text-left">
                          <span className="w-7 h-7 rounded-full bg-emerald-950 border border-emerald-800 flex items-center justify-center text-[10px] shrink-0 text-emerald-400 font-mono select-none">👁️</span>
                          <div className="space-y-1 max-w-[85%] font-serif">
                            <span className="text-[9px] text-emerald-400/80 uppercase tracking-widest font-mono font-bold block font-sans">【时空破壁局 · 档案核对】</span>
                            <div className="bg-[#121f16] border border-emerald-900/40 text-[#ebd7b5]/90 p-3 rounded-r-xl rounded-bl-xl text-[11.5px] leading-relaxed font-serif">
                              {obj.a}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {lvl4CustomAnswers.map((item, i) => (
                    <div key={`custom-${i}`} className="space-y-4 font-serif animate-fade-in">
                      <div className="flex items-start gap-2.5 justify-end">
                        <div className="space-y-1 max-w-[85%] text-right font-serif">
                          <span className="text-[9px] text-amber-500/80 uppercase tracking-widest font-mono font-bold block font-sans">【时空密使 · 自定义追问】</span>
                          <div className="bg-[#1a1208] border border-amber-500/20 text-[#ebd7b5] p-3 rounded-l-xl rounded-tr-xl text-[11.5px] leading-relaxed font-serif text-left">
                            {item.q}
                          </div>
                        </div>
                        <span className="w-7 h-7 rounded-full bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-[10px] shrink-0 text-amber-400 font-sans font-bold select-none">使</span>
                      </div>

                      <div className="flex items-start gap-2.5 text-left">
                        <span className="w-7 h-7 rounded-full bg-emerald-950 border border-emerald-800 flex items-center justify-center text-[10px] shrink-0 text-emerald-400 font-mono select-none">👁️</span>
                        <div className="space-y-1 max-w-[85%] font-serif">
                          <span className="text-[9px] text-emerald-400/80 uppercase tracking-widest font-mono font-bold block font-sans">【时空破壁局 · 自动辨析】</span>
                          <div className="bg-[#121f16] border border-emerald-900/40 text-[#ebd7b5]/90 p-3 rounded-r-xl rounded-bl-xl text-[11.5px] leading-relaxed font-serif animate-fade-in">
                            {item.a}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}

                  {lvl4AiTyping && (
                    <div className="flex items-start gap-2.5 text-left animate-fade-in">
                      <span className="w-7 h-7 rounded-full bg-emerald-950 border border-emerald-800 flex items-center justify-center text-[10px] shrink-0 text-emerald-400 font-mono animate-pulse">⏰</span>
                      <div className="space-y-1">
                        <span className="text-[9px] text-emerald-400/80 uppercase tracking-widest font-mono font-bold block">【正在研对起居档案...】</span>
                        <div className="bg-emerald-950/10 border border-dashed border-emerald-900/30 p-2.5 rounded-lg text-xs font-serif text-emerald-300">
                          正在回溯历史切片，请稍候...
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="border-t border-[#c9a96e]/20 bg-[#16120e] p-3 sm:p-4 space-y-3 shrink-0">
                  {lvl4QuestionsAsked.length < 3 ? (
                    <div className="space-y-1 text-left font-sans">
                      <span className="text-[9px] text-[#c9a96e]/80 tracking-widest uppercase font-mono font-bold block mb-1">📂 可选质疑课题 (点击可向档案吏提问):</span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {lvl4QAs.map((item, idx) => {
                          const alreadyAsked = lvl4QuestionsAsked.includes(idx);
                          if (alreadyAsked) return null;
                          return (
                            <button
                              key={idx}
                              onClick={() => {
                                setLvl4QuestionsAsked(prev => [...prev, idx]);
                                playPulseSound(500);
                                if (item.voice) playVoice(item.voice);
                              }}
                              className="text-left font-serif text-[11px] p-2 bg-black/40 border border-white/10 rounded-lg text-stone-200 hover:border-amber-400 hover:bg-[#201c16] hover:text-[#ebd7b5] cursor-pointer transition-all flex items-center gap-1.5 duration-250 font-sans"
                            >
                              <span className="text-[9px] font-sans font-extrabold bg-[#c9a96e]/20 text-amber-400 px-1 py-0.5 rounded shrink-0">问题 {idx+1}</span>
                              <span className="whitespace-normal break-words leading-tight">{item.q}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <div className="bg-amber-950/20 border border-dashed border-amber-900/30 p-2 rounded-lg text-center text-xs text-[#ebd7b5]/80 font-serif">
                      🔒 本关预设三问定格次数已满，历史古陈切面已完全锁封！您可以做自定义盘查，或点击下方按钮进阶证据裁夺。
                    </div>
                  )}

                  {lvl4QuestionsAsked.length < 3 && (
                    <div className="pt-1 border-t border-white/5 space-y-1 text-left font-sans">
                      <span className="text-[9.5px] font-mono text-stone-500 uppercase tracking-widest block">✍️ 自定义手书词句质询时空：</span>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={lvl4CustomQuery}
                          onChange={(e) => setLvl4CustomQuery(e.target.value)}
                          placeholder="例：怎么做的美酒？ / 炼丹有什么细节？..."
                          className="flex-grow bg-black/60 border border-[#c9a96e]/25 text-[#ebd7b5] placeholder-stone-600 rounded-lg px-3 py-2 text-xs outline-none focus:border-amber-400 font-serif"
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleLvl4AskCustomQuery();
                          }}
                        />
                        <button
                          disabled={lvl4AiTyping || !lvl4CustomQuery.trim()}
                          onClick={handleLvl4AskCustomQuery}
                          className="px-4 py-2 bg-amber-600 hover:bg-amber-500 text-black text-xs font-bold rounded-lg transition-colors cursor-pointer shrink-0"
                        >
                          {lvl4AiTyping ? '调卷中...' : '提交追问'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {(lvl4QuestionsAsked.length > 0 || lvl4CustomAnswers.length > 0) && (
                <div className="pt-2 text-center">
                  <button
                    onClick={() => {
                      setLvl4Step(6);
                      playPulseSound(580);
                    }}
                    className="px-8 py-3 bg-[#c9a96e] text-black font-extrabold text-xs uppercase tracking-widest rounded-lg shadow-xl hover:bg-[#e8d5a3] cursor-pointer transition-all duration-300 inline-flex items-center gap-1.5"
                  >
                    结案质询：锁定疑点，进行线索选择 <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* STEP 6: 线索选择 */}
        {lvl4Step === 6 && (
          <div id="lvl4-step-6" className="bg-[#14120e] border border-[#c9a96e]/30 rounded-xl p-6 md:p-8 space-y-6 shadow-2xl relative animate-fade-in font-serif">
            <div className="space-y-4">
              <div className="text-center space-y-1 font-sans">
                <span className="text-[10px] text-amber-400 font-mono tracking-widest uppercase block font-bold">第六环节：线索裁夺与搜藏</span>
                <h4 className="text-sm font-bold text-white tracking-wide font-serif">请从本次秘炼得出的证据中，选择 1 至 3 条存入封底：</h4>
                <p className="text-[10px] text-stone-500">这些搜集的证据会在最后的编撰结案书状中作为你的重要筹码</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-3xl mx-auto pt-2">
                {level.shards.map((item) => {
                  const isSelected = selectedShards.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        onToggleShard(3, item); // levelIndex is 3 (Level 4)
                        playPulseSound(isSelected ? 300 : 600);
                      }}
                      className={`p-4 border text-left rounded-xl transition-all relative cursor-pointer flex gap-3 items-start group ${
                        isSelected
                          ? 'border-amber-500 bg-[#251f15] text-[#ebd7b5] shadow-lg shadow-amber-500/5'
                          : 'border-white/5 bg-black/30 text-stone-400 hover:border-amber-500/30'
                      }`}
                    >
                      <div className="mt-1 shrink-0">
                        <div className={`w-4 h-4 rounded-full border flex items-center justify-center text-[9px] shrink-0 font-sans ${
                          isSelected ? 'border-amber-500 bg-amber-500 text-black font-extrabold' : 'border-stone-700'
                        }`}>
                          {isSelected ? "✓" : ""}
                        </div>
                      </div>
                      <div className="space-y-1">
                        <span className="text-[10px] font-sans tracking-widest uppercase block text-amber-400/80 font-bold">核心线索 #{item.id}</span>
                        <p className="text-xs leading-relaxed text-white/90">{item.text}</p>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="pt-4 text-center space-y-3 font-sans">
                <p className="text-[10px] text-stone-400">
                  当前已选定秘密证据：<strong className="text-amber-400">{level.shards.filter(s => selectedShards.includes(s.id)).length}</strong> / 3 件
                </p>
                
                {level.shards.filter(s => selectedShards.includes(s.id)).length >= 1 && level.shards.filter(s => selectedShards.includes(s.id)).length <= 3 ? (
                  <button
                    onClick={() => {
                      setLvl4Step(7);
                      playPulseSound(880);
                    }}
                    className="px-6 py-2.5 bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-500 text-black font-extrabold text-xs tracking-wider rounded-lg shadow-lg flex items-center gap-1.5 mx-auto transition-transform hover:scale-105 cursor-pointer"
                  >
                    归入秘密文书囊并取得大汉精铁拼图 <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <div className="text-[11px] text-[#ebd7b5]/50 italic text-center block font-serif">
                    请至少选定 1 条、且不多于 3 条关于「蒸馏炼丹与灶釜」的证物证据以封入历史密卷里
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* STEP 7: 获得密信拼图 */}
        {lvl4Step === 7 && (
          <div id="lvl4-step-7" className="bg-[#14120e] border border-[#c9a96e]/30 rounded-xl p-6 md:p-8 space-y-6 shadow-2xl relative overflow-hidden animate-fade-in text-center font-serif">
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full bg-[#c9a96e]/5 blur-3xl pointer-events-none" />

            <div className="max-w-md mx-auto space-y-6 relative z-10 font-serif">
              <span className="text-4xl block animate-bounce select-none">⚗️</span>
              
              <div className="space-y-1.5 text-center">
                <span className="text-[10px] text-amber-400 font-extrabold uppercase font-mono tracking-[0.2em] block font-sans">
                  —— 关卡挑战完成 ——
                </span>
                <h4 className="text-base font-bold text-white tracking-widest font-serif">
                  恭喜密使！荣获时空密物碎片 · 第四枚
                </h4>
              </div>

              {/* Shard visual */}
              <div className="group relative w-48 h-48 mx-auto rounded-xl border border-[#c9a96e]/40 bg-[#16120e] p-2 flex items-center justify-center shadow-2xl transition-transform duration-500 hover:rotate-3 font-sans">
                <div className="absolute inset-0 bg-gradient-to-br from-[#c9a96e]/10 to-transparent rounded-xl animate-pulse" />
                
                <div className="text-center space-y-2 select-none">
                  <span className="text-sm font-bold font-mono text-[#c9a96e] uppercase tracking-widest block">PIECE 04 / 09</span>
                  <div className="w-16 h-16 border-2 border-dashed border-[#c9a96e]/40 flex items-center justify-center rounded-lg mx-auto bg-black/40 rotate-45 transform group-hover:scale-110 transition-transform">
                    <span className="text-2xl -rotate-45 block">⚗️</span>
                  </div>
                  <span className="text-xs text-white/90 font-serif tracking-widest block pt-2">第四块：青铜蒸馏器</span>
                  <span className="text-[10px] text-emerald-400/90 font-sans block font-bold">【机密物像已封缄】</span>
                </div>
              </div>

              <div className="p-4 bg-[#1a1712] border border-amber-500/10 rounded-xl space-y-2 text-left text-xs leading-relaxed font-serif">
                <span className="text-[9px] text-amber-400 font-extrabold uppercase font-mono tracking-widest block font-sans">【破壁局秘书局印】</span>
                <p className="text-[#ebd7b5]/90 leading-relaxed text-xs">
                  “青铜斑驳，蒸汽氤氲。在美食、杯盏与长生丹药之间，这位废帝，正坐在南国湿热的厨房地枰上，于大口大口的烈火与水气升腾中，寻找那份不确定的解脱。”
                </p>
                <div className="text-emerald-400/90 leading-relaxed text-xs pt-2 border-t border-white/5 flex flex-col gap-1 font-sans">
                  <span className="font-bold flex items-center gap-1">🔊 伴游声音引语：</span>
                  <p className="text-[11px] leading-relaxed text-stone-300">
                    “密使，你已成功拼接第四块拼图——青铜蒸煮器。这里温热的水气还未散去，我们似乎可以看到一个落寞的身影正坐在地枰旁，静静地看着白雾升起。接下来，我们需要前往海昏侯最庞大的‘礼乐圣地’——钟磬乐悬展区。在那震耳欲聋、余音绕梁的乐器中，是否也掩盖着不为人知的叹息呢？”
                  </p>
                </div>
              </div>

              <div className="pt-2 font-sans">
                <button
                  onClick={onFinishLevel}
                  className="px-8 py-3 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-extrabold text-xs uppercase tracking-widest rounded-lg shadow-xl inline-flex items-center gap-1.5 cursor-pointer transition-all duration-300 hover:scale-105 active:scale-95"
                >
                  进阶第五关口：礼乐编钟之章 <ArrowRight className="w-4.5 h-4.5" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderCustomLevel5 = () => {
    return (
      <div className="w-full max-w-4xl mx-auto space-y-6 animate-fade-in relative font-sans">
        {/* Step Checkpoint Navbar HUD */}
        <div className="w-full bg-[#1c1813]/90 border border-[#c9a96e]/30 rounded-xl p-3 sm:p-4 text-center relative overflow-hidden shadow-xl">
          <div className="absolute top-0 right-0 p-1 bg-[#c9a96e]/10 border-l border-b border-[#c9a96e]/20 text-[9px] font-mono text-[#c9a96e] uppercase tracking-widest hidden sm:block">
            西汉礼乐纲纪 编钟古韵考
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 font-serif">
            <div className="text-left font-sans">
              <span className="text-[10px] text-[#c9a96e]/80 uppercase tracking-widest font-sans font-bold block animate-pulse">
                时空探索 · 第五关兴趣爱好
              </span>
              <h3 className="text-sm sm:text-base md:text-lg font-bold text-white tracking-wider flex items-center gap-2 font-serif">
                <span className="text-[#c9a96e]">🔔</span> 青铜编钟 — 超规格的礼乐大雅（二楼9号位）
              </h3>
            </div>
            {/* Step badges */}
            <div className="flex flex-wrap items-center gap-1 justify-center sm:justify-end font-sans">
              {[1, 2, 3, 4, 5, 6, 7].map((num) => {
                const stepLabels = ["导言", "实扫", "敲钟", "疑问", "三问", "思择", "残页"];
                const isCurrent = lvl5Step === num;
                const isPassed = lvl5Step > num;
                return (
                  <button
                    key={num}
                    onClick={() => {
                      if (num < lvl5Step) setLvl5Step(num);
                    }}
                    disabled={num > lvl5Step && !lvl5IsFinished}
                    className={`text-[10px] px-2 py-0.5 rounded transition-all flex items-center gap-1 ${
                      isCurrent
                        ? 'bg-amber-500 text-black font-extrabold shadow-md cursor-pointer'
                        : isPassed
                          ? 'bg-emerald-950/40 border border-emerald-900/60 text-emerald-400 font-medium hover:bg-emerald-950/60 cursor-pointer'
                          : 'bg-[#1c1813] border border-white/5 text-stone-500 opacity-50 cursor-not-allowed'
                    }`}
                  >
                    <span>{num}</span>
                    <span>{stepLabels[num - 1]}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* STEP 1: AI引导寻物 */}
        {lvl5Step === 1 && (
          <div id="lvl5-step-1" className="bg-[#14120e] border border-[#c9a96e]/30 rounded-xl p-6 md:p-8 space-y-6 shadow-2xl relative animate-fade-in text-left">
            <div className="max-w-2xl mx-auto space-y-6">
              <div className="flex items-center gap-3 border-b border-white/5 pb-3">
                <span className="text-2xl">🔔</span>
                <div className="font-sans">
                  <h4 className="text-white font-extrabold text-sm tracking-wide font-serif">第一环节：AI语音引导寻物</h4>
                  <p className="text-[10px] text-stone-400">寻找二楼乐器展厅里的礼乐核心之钟</p>
                </div>
              </div>

              {/* Character dialog bubble */}
              <div className="flex items-start gap-4 font-sans">
                <div className="w-12 h-12 rounded-full bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-2xl shrink-0">
                  👁️
                </div>
                <div className="space-y-2 flex-grow">
                  <span className="text-[10px] text-amber-400 font-extrabold uppercase tracking-wide block">【时空伴游 · 端木雅音】</span>
                  <div className="bg-amber-950/20 border border-amber-500/10 text-[#ebd7b5] p-4 rounded-xl text-xs sm:text-sm font-serif leading-relaxed relative">
                    <div className="absolute -top-2 left-6 w-0 h-0 border-x-4 border-x-transparent border-b-[8px] border-b-amber-950/25" />
                    “接下来，我们需要前往海昏侯最庞大的‘礼乐圣地’——钟磬乐悬展区（9号位）。在那震耳欲聋、余音绕梁的乐器中，是否也掩盖着不为人知的叹息呢？密使，去找寻那套恢宏排架上的青铜编钟吧。”
                  </div>

                  <div id="voice-control-l5" className="mt-2 flex items-center justify-between bg-amber-500/5 px-3 py-1.5 border border-amber-500/10 rounded-lg">
                    <div className="flex items-center gap-1.5">
                      <div className={`w-1.5 h-1.5 rounded-full ${currentlySpeakingText ? 'bg-emerald-500 animate-pulse' : 'bg-stone-600'}`} />
                      <span className="text-[10px] text-stone-400">
                        {currentlySpeakingText ? '🔊 AI讲解播音中...' : '🔇 语音播音暂停'}
                      </span>
                    </div>
                    <button
                      onClick={() => {
                        playPulseSound(450);
                        if (currentlySpeakingText) {
                          stopVoice();
                        } else {
                          playVoice(`接下来，我们需要前往海昏侯最庞大的“礼乐圣地”——钟磬乐悬展区（9号位）。在那震耳欲聋、余音绕梁的乐器中，是否也掩盖着不为人知的叹息呢？密使，去找寻那套恢宏排架上的青铜编钟吧。`);
                        }
                      }}
                      className="px-2 py-0.5 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 rounded text-[9.5px] text-amber-300 font-bold cursor-pointer transition-colors"
                    >
                      {currentlySpeakingText ? '停止' : '播放'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Clue Hint for Level 5 Step 1 */}
              <div className="p-4 bg-stone-900/60 border border-[#c9a96e]/15 rounded-xl space-y-3 font-sans text-left">
                <div className="flex justify-between items-center">
                  <div className="text-xs">
                    <span className="font-bold text-[#c9a96e] block font-serif">🏛️ 游玩场景：金色海昏 · 礼乐雁响</span>
                    <span className="text-[10px] text-stone-500 block">位置：2F 礼乐雁饷/钟磬乐悬展区（9号位）</span>
                  </div>
                  <button
                    onClick={() => {
                      setLvl5HintRequested(!lvl5HintRequested);
                      playPulseSound(500);
                    }}
                    className="px-2.5 py-1 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] rounded font-bold cursor-pointer transition-colors shrink-0"
                  >
                    {lvl5HintRequested ? '收起提示 ✕' : '💡 获取寻找线索提示'}
                  </button>
                </div>

                {lvl5HintRequested && (
                  <div id="lvl5-hint-box" className="p-3 bg-amber-500/5 border border-dashed border-amber-500/20 rounded-lg text-xs leading-relaxed text-[#ebd7b5] animate-fade-in font-serif">
                    <p className="font-bold text-amber-400">📍 乐架青铜编钟寻找线索小笺：</p>
                    <p>【物像特征】：前往乐器展厅里那套极其高大庄重的双层编钟青铜支架。请贴近中层或下层的铜钟，并将其侧面的五声标注、钟面上的‘枚’与‘钲’铭文对准取景框，开启悬钟礼乐等定级校核。</p>
                  </div>
                )}
              </div>

              {/* Artifact graphic */}
              <div className="aspect-[21/9] rounded-xl border border-white/5 bg-[#12100e] overflow-hidden relative flex items-center justify-center p-4">
                <div className="absolute inset-0 bg-gradient-to-br from-amber-500/5 to-transparent z-0" />
                <div className="relative z-10 text-center space-y-2 font-sans">
                  <span className="text-4xl animate-pulse block">🔔</span>
                  <span className="text-xs text-stone-300 font-serif">2F 金色海昏 · 礼乐雁飨展区（9号位）</span>
                </div>
              </div>

              <div className="text-center pt-2 font-sans">
                <button
                  onClick={() => {
                    setLvl5Step(2);
                    playPulseSound(580);
                  }}
                  className="px-8 py-3 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-extrabold text-xs uppercase tracking-widest rounded-lg shadow-xl cursor-pointer transition-all duration-300"
                >
                  我已找到，开启主相机拍照识别 →
                </button>
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: 拍照识别 */}
        {lvl5Step === 2 && (
          <div id="lvl5-step-2" className="bg-[#14120e] border border-[#c9a96e]/30 rounded-xl p-6 md:p-8 space-y-6 shadow-2xl relative animate-fade-in text-left font-serif">
            <div className="max-w-2xl mx-auto space-y-6">
              <div className="border-l-2 border-amber-500 pl-3">
                <span className="text-[10px] font-mono text-amber-400 block uppercase font-sans">【拍照并识别检验 · 热点A（展柜内文物）】</span>
                <span className="text-sm text-white font-extrabold block font-serif">
                  “密使，整套大小编钟横陈于架，承托着千载雅歌。请开启时空透镜，对展柜中的青铜编钟进行外观扫描测绘。”
                </span>
              </div>

              {!lvl5Scanned ? (
                <div className="space-y-5">
                  {/* Camera Viewfinder */}
                  <div className="w-56 h-56 mx-auto rounded-full border border-dashed border-amber-500/35 flex items-center justify-center relative bg-[#12100d]">
                    <div className="absolute inset-1 border border-[#c9a96e]/10 rounded-full animate-pulse" />
                    <div className="absolute inset-4 border border-dashed border-[#c9a96e]/20 rounded-full animate-spin-slow" />
                    <img src="/bronze_chime.png" alt="鎏金青铜编钟" className="w-3/4 h-3/4 object-contain animate-bounce drop-shadow-[0_0_15px_rgba(201,169,110,0.5)] z-10" />
                  </div>

                  {lvl5Scanning && (
                    <div className="space-y-1.5 font-mono text-[9px] text-amber-400 text-left bg-black p-3.5 border border-[#c9a96e]/20 rounded">
                      <div className="flex justify-between items-center text-amber-500 animate-pulse">
                        <span>&gt; 测绘目标：大汉海昏侯编钟 2F-9号位</span>
                        <span>[ 全息精扫中 ]</span>
                      </div>
                      <div className="flex justify-between text-emerald-400">
                        <span>&gt; 声频物理共鸣空心断代算法：</span>
                        <span>[正常承合]</span>
                      </div>
                      <div className="w-full bg-[#1c1813] h-1.5 rounded overflow-hidden mt-1 font-sans">
                        <div className="bg-amber-500 h-full transition-all duration-100" style={{ width: `${lvl5ScanProgress}%` }} />
                      </div>
                    </div>
                  )}

                  <button
                    disabled={lvl5Scanning}
                    onClick={runLvl5CameraScan}
                    className="px-6 py-2 bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-500 text-black font-extrabold text-xs tracking-wider rounded-lg block mx-auto shadow-md disabled:opacity-45 cursor-pointer font-sans"
                  >
                    {lvl5Scanning ? '🔍 全息镜面正在探测...' : '🎯 开启时空透镜 · 扫取此编钟'}
                  </button>
                </div>
              ) : (
                <div className="space-y-5 p-4 bg-[#0d0b09]/80 rounded-xl border border-white/5 animate-fade-in font-sans">
                  <div className="space-y-2">
                    <span className="text-xs text-amber-400 uppercase tracking-widest block font-bold">📜 AI 档案员精细讲解：</span>
                    <ul className="space-y-2.5 text-xs text-stone-300 leading-relaxed list-disc list-inside">
                      <li><strong className="text-white">青铜编钟</strong> — 中国古代最尊崇、最核心的礼乐重器；</li>
                      <li>一组编钟由多个大小不等的扁圆钟按音律高低依次排列，巍巍悬挂于古雅朱漆钟架之上；</li>
                      <li>用木槌敲击钟体发出不同音高的声音，回音声声、纯美清纯；</li>
                      <li>海昏侯墓共出土两套编钟，铸造精美极为完好。</li>
                    </ul>
                  </div>

                  <div className="pt-2">
                    <button
                      onClick={() => {
                        setLvl5Step(3);
                        playPulseSound(580);
                      }}
                      className="w-full py-2.5 bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-500 text-white font-extrabold text-xs uppercase tracking-widest rounded-lg shadow-md cursor-pointer text-center font-sans"
                    >
                      进入热点B：按古谱演奏古调《茉莉花》 🎹
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* STEP 3: 敲钟游戏 */}
        {lvl5Step === 3 && (
          <div id="lvl5-step-3" className="bg-[#14120e] border border-[#c9a96e]/30 rounded-xl p-4 sm:p-6 md:p-8 space-y-6 shadow-2xl relative animate-fade-in text-left">
            <div className="max-w-3xl mx-auto space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-white/5 pb-3.5 gap-3">
                <div className="font-sans">
                  <span className="text-[10px] text-amber-400/80 font-bold tracking-widest block uppercase">【互动解谜 · 敲钟奏乐 · 热点B】</span>
                  <h4 className="text-white font-extrabold text-sm tracking-wide font-serif">第三环节：奏鸣汉门雅曲《茉莉花》</h4>
                </div>
                {/* Difficulty selector */}
                <div className="flex gap-1.5 font-sans">
                  {(['easy', 'normal', 'hard'] as const).map((diff) => (
                    <button
                      key={diff}
                      onClick={() => {
                        setLvl5Difficulty(diff);
                        setLvl5CorrectCount(0);
                        setLvl5PlayHistory([]);
                        setLvl5Feedback(null);
                        playPulseSound(400);
                      }}
                      className={`text-[9px] px-2 py-1 rounded font-bold uppercase tracking-wider transition-all cursor-pointer ${
                        lvl5Difficulty === diff
                          ? 'bg-amber-500 text-black shadow-md'
                          : 'bg-[#1c1813] border border-white/5 text-stone-400 hover:text-white'
                      }`}
                    >
                      {diff === 'easy' ? '简单（带提示）' : diff === 'normal' ? '普通（仅谱面）' : '困难（节奏线）'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex justify-between items-center bg-black/30 p-2.5 rounded-lg border border-amber-500/10 font-sans">
                <span className="text-[10px] text-stone-400">若不知道茉莉花编钟的五声唱名敲击顺序，可获取时空线索：</span>
                <button
                  onClick={() => {
                    setLvl5GameHintRequested(!lvl5GameHintRequested);
                    playPulseSound(500);
                  }}
                  className="px-2.5 py-1 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] rounded font-bold cursor-pointer transition-colors shrink-0"
                >
                  {lvl5GameHintRequested ? '收起提示 ✕' : '💡 获取寻找线索提示'}
                </button>
              </div>

              {lvl5GameHintRequested && (
                <div id="lvl5-game-hint" className="p-3 bg-amber-500/5 border border-dashed border-amber-500/20 rounded-lg text-xs leading-relaxed text-[#ebd7b5] animate-fade-in font-serif space-y-1">
                  <p className="font-bold text-amber-400">🔍 《茉莉花》编钟律吕音阶线索小笺：</p>
                  <p>【茉莉花曲谱音律暗示】：茉莉花是一首经典的中国音谐古曲。其首段经典五声唱名序列为：<strong>角 (Jue) → 角 (Jue) → 徵 (Zhi) → 羽 (Yu) → 宫 (Gong) → 宫 (Gong) → 羽 (Yu) → 徵 (Zhi)</strong>。各钟鼓位置标有汉代十二律吕名称（宫/商/角/徵/羽等）。</p>
                  <p className="text-zinc-400">提示：如果您对音律感到棘手，可以选择上方栏的 <strong>“简单（带提示）”</strong> 模式！工作台上方会直接点亮黄色的发光探针，指引您哪个编钟是下一个正确位置，点击其即可合鸣通关！</p>
                </div>
              )}

              {/* Musical score board */}
              <div className="p-4 bg-black/75 rounded-2xl border border-[#c9a96e]/20 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-[10px] text-zinc-400 font-sans">
                    <Music className="w-3.5 h-3.5 text-[#c9a96e]" />
                    <span>古曲琴歌简谱面《茉莉花》 (4/4拍)</span>
                  </div>
                  <div className="text-[10px] font-mono text-amber-400 font-bold bg-amber-500/10 px-2.5 py-0.5 rounded-full">
                    谱律咬合进度: {lvl5CorrectCount} / 8
                  </div>
                </div>

                {/* Score Note displays */}
                <div className="flex items-center justify-center gap-2 sm:gap-3 py-1.5 overflow-x-auto no-scrollbar bg-zinc-950 p-2.5 rounded-xl border border-white/5">
                  {L5_TARGET_SEQUENCE.map((note, idx) => {
                    const isPassed = idx < lvl5CorrectCount;
                    const isCurrent = idx === lvl5CorrectCount;
                    const numberMap: Record<string, string> = { '宫': '1̇', '商': '2', '角': '3', '清角': '4', '徵': '5', '羽': '6', '变宫': '7' };
                    const numberShow = numberMap[note] || '?';

                    return (
                      <div
                        key={idx}
                        className={`flex flex-col items-center justify-center w-9 h-12 rounded-lg border transition-all shrink-0 ${
                          isPassed
                            ? 'bg-emerald-950/45 border-emerald-500/40 text-emerald-400'
                            : isCurrent && lvl5Difficulty === 'easy'
                              ? 'bg-amber-500/20 border-amber-500 text-amber-300 scale-105 animate-pulse shadow-md shadow-amber-500/10'
                              : 'bg-[#181512] border-stone-800 text-stone-500'
                        }`}
                      >
                        {/* Note Name Display with Conditional Difficulty Obfuscators */}
                        {lvl5Difficulty !== 'hard' ? (
                          <>
                            <span className="text-[11px] font-serif font-bold">{note}</span>
                            <span className="text-[9px] font-mono opacity-65">{numberShow}</span>
                          </>
                        ) : (
                          <>
                            <span className="text-xs font-bold font-mono">▬</span>
                            <span className="text-[7.5px] scale-90 text-zinc-600 block">●</span>
                          </>
                        )}
                        {isCurrent && lvl5Difficulty === 'easy' && (
                          <span className="text-[6px] font-sans font-extrabold text-amber-500 tracking-tighter uppercase shrink-0 pt-0.5 animate-pulse">
                            敲此
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>

                {lvl5Difficulty === 'easy' && (
                  <p className="text-[9.5px] text-stone-500 leading-relaxed text-center font-sans">
                    ✨ <b>简单提示：</b> 请在下方点击闪烁发光的青铜编钟，完成此段绝雅之旋律。
                  </p>
                )}
              </div>

              {/* Giant Interactive 7 Bells Layout */}
              <div className="space-y-4">
                <span className="text-[9px] text-[#c9a96e]/50 font-bold uppercase font-mono tracking-widest block text-center">
                  —— 大汉海昏侯专属编钟 · 7音古架 (点击演奏并判断礼律) ——
                </span>

                {/* Simulated Bell Rack Hanger Layout */}
                <div className="relative p-4 sm:p-6 bg-gradient-to-b from-[#241c14] to-[#14120e] rounded-3xl border border-[#c9a96e]/25 shadow-inner overflow-hidden">
                  {/* Ornate hanger horizontal mahogany beam */}
                  <div className="h-4 sm:h-5 bg-gradient-to-r from-[#20140c] via-[#4a2e1b] to-[#20140c] rounded-md border border-[#c9a96e]/30 shadow-md relative z-10 flex justify-between px-6 items-center">
                    <div className="w-2.5 h-2.5 bg-yellow-600 rounded-full border border-black" />
                    <div className="w-16 h-1 rounded bg-yellow-600/30" />
                    <div className="w-2.5 h-2.5 bg-yellow-600 rounded-full border border-black" />
                  </div>

                  {/* Bell hanger rings cords vertical grids */}
                  <div className="grid grid-cols-7 gap-1 sm:gap-2.5 pt-3 select-none relative z-10">
                    {l5Bells.map((bell) => {
                      const expectNote = L5_TARGET_SEQUENCE[lvl5CorrectCount];
                      const isTargetNext = expectNote === bell.note;
                      const isEasyGlow = isTargetNext && lvl5Difficulty === 'easy' && !lvl5IsFinished;

                      return (
                        <div key={bell.note} className="flex flex-col items-center space-y-1.5">
                          {/* Virtual suspension cords */}
                          <div className="w-0.5 h-6 bg-gradient-to-b from-[#4a2e1b] to-[#121212]" />

                          <div className="w-28 h-28 rounded-full border border-dashed border-amber-500/40 bg-zinc-950 flex items-center justify-center mx-auto overflow-hidden">
                             <img src="/gold_cake.png" alt="金饼" className="w-full h-full object-contain animate-bounce drop-shadow-[0_0_12px_rgba(255,200,0,0.5)]" />
                          </div>

                          {/* Traditional Chinese Bell shape button */}
                          <button
                            onClick={() => {
                              if (!lvl5IsFinished) handleLvl5BellClick(bell);
                            }}
                            className={`w-full aspect-[2/3] max-w-[58px] py-2 sm:py-3.5 rounded-t-2xl rounded-b-lg border-2 flex flex-col items-center justify-between cursor-pointer transition-all ${
                              isEasyGlow
                                ? 'border-amber-400 bg-[#3a2d18] text-amber-300 shadow-[0_0_15px_rgba(245,158,11,0.25)] relative scale-102 font-extrabold animate-pulse'
                                : 'border-[#ebd7b5]/30 bg-gradient-to-b from-stone-900 via-stone-900 to-[#1e1913] text-stone-400 hover:border-amber-400/40 hover:text-[#ebd7b5] active:scale-95'
                            }`}
                          >
                            <span className="text-[12px] sm:text-[14px] leading-none shrink-0 filter drop-shadow">🔔</span>
                            <div className="flex flex-col items-center leading-tight">
                              <span className="text-xs sm:text-sm font-serif font-bold text-center tracking-tight">{bell.note}</span>
                              <span className="text-[9px] font-mono opacity-50">{bell.num}</span>
                            </div>
                            <span className="text-[8px] font-mono opacity-40 scale-90">{bell.name}</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  {/* Hanger lower base elements */}
                  <div className="h-2.5 bg-[#20140c] rounded-b-md border border-[#c9a96e]/10 mt-5 relative z-10 shadow" />
                </div>
              </div>

              {/* Feedbacks on plays */}
              {lvl5Feedback && (
                <div id="lvl5-play-feedback" className={`p-3 rounded-lg border text-xs leading-relaxed transition-all duration-300 animate-fade-in font-sans ${
                  lvl5Feedback.success
                    ? 'border-emerald-500 bg-emerald-950/15 text-emerald-300'
                    : 'border-red-500/20 bg-red-950/10 text-red-300'
                }`}>
                  {lvl5Feedback.text}
                </div>
              )}

              {/* TRANSITION ON SUCCESS PUZZLED CLEAR */}
              {lvl5IsFinished && (
                <div className="pt-4 border-t border-white/5 animate-fade-in text-center space-y-4 font-serif">
                  <div className="p-4 bg-amber-500/5 border border-amber-500/15 rounded-xl max-w-2xl mx-auto space-y-2 text-left">
                    <span className="text-[10px] text-amber-400 font-sans tracking-widest font-extrabold uppercase block text-center">【时空爆点 · 汉律僭越奇音】</span>
                    <p className="text-xs text-white leading-relaxed font-semibold italic text-center">
                      “等等——你刚才敲出的那几个音……是诸侯国帝廷大调！这套编钟绝对不是普通列侯得配的二级器具，它是按诸侯王级别的五声音阶铸造出来的。列侯绝不应当拥有这种配置的编钟——这在汉律中，是僭越大罪！”
                    </p>
                    <div className="text-[10px] text-[#ebd7b5]/80 font-sans pt-2 border-t border-white/5 space-y-1 block">
                      <span className="font-bold text-[#c9a96e] uppercase tracking-wider block">🏺 热点C锁定：大汉礼乐乐悬图谱</span>
                      <p className="leading-relaxed text-[11px]">
                        • <b>天子</b>尊享：设宫悬（四周满设四堵），乐生八佾；<br />
                        • <b>诸侯王</b>用：设轩悬（置缺南面之三面），乐生六佾（刘贺墓实际出土此堵标准）；<br />
                        • <b>列侯</b>法定制：设判悬（仅设左右两堵），不得多摆，更不可擅奏宗庙雅音。
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      setLvl5Step(4);
                      playPulseSound(580);
                    }}
                    className="px-6 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-extrabold text-xs uppercase tracking-widest rounded-lg shadow-xl cursor-pointer transition-all duration-300 font-sans inline-flex items-center gap-1.5"
                  >
                    进行时空卷轴合并：获取物证线索 <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* STEP 4: 疑问 */}
        {lvl5Step === 4 && (
          <div id="lvl5-step-4" className="bg-[#14120e] border border-[#c9a96e]/30 rounded-xl p-6 md:p-8 space-y-6 shadow-2xl relative animate-fade-in text-center font-serif flex items-center justify-center">
            <div className="space-y-4 max-w-2xl mx-auto text-center">
              <div className="w-14 h-14 rounded-full bg-[#1c1813] border-2 border-amber-500 flex items-center justify-center text-3xl mx-auto animate-pulse select-none">
                👁️
              </div>
              
              <div className="space-y-2 text-left sm:text-center">
                <span className="text-[10px] text-amber-400/80 font-sans font-mono tracking-widest block uppercase font-bold text-center">【时空大档案之历史宿命对决】</span>
                <p className="text-sm text-stone-200 tracking-wider leading-relaxed py-2 text-center font-serif">
                  “一套按诸侯王级别铸造的编钟，堂而皇之地摆在海昏侯府中。这是刘贺的僭越之举，还是他从昌邑王时期继承的旧物？一个被严密监视的废帝，敢这样大张气鼓地挑战皇权吗？”
                </p>
                <div className="p-3.5 bg-amber-500/5 text-[#ebd7b5]/80 border border-amber-500/10 rounded-lg text-xs leading-relaxed text-left font-sans">
                  王侯之乐，废婿之哀。时空监管秘库已对太常寺乐志、少府考工少监等卷牍完成多维调阅。系统特此赋予密使<b>「汉律乐制三问大权」</b>：可点击预设课题进行盘考，辨清刘贺其乐其志是否逆行。
                </div>
              </div>

              <div className="pt-2 font-sans text-center">
                <button
                  onClick={() => {
                    setLvl5Step(5);
                    playPulseSound(580);
                  }}
                  className="px-6 py-2.5 bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-500 text-black font-extrabold text-xs tracking-wider rounded-lg shadow-lg flex items-center gap-1.5 mx-auto transition-transform hover:scale-105 cursor-pointer"
                >
                  开启历史密使三问探究 →
                </button>
              </div>
            </div>
          </div>
        )}

        {/* STEP 5: Dual Question/Chat Interface */}
        {lvl5Step === 5 && (
          <div id="lvl5-step-5" className="bg-[#14120e] border border-[#c9a96e]/30 rounded-xl p-4 sm:p-6 shadow-2xl relative animate-fade-in text-left">
            <div className="space-y-4 max-w-3xl mx-auto font-sans">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-white/5 pb-3 gap-2">
                <div>
                  <span className="text-[10px] text-[#c9a96e] uppercase tracking-widest font-mono font-bold block animate-pulse">密使专属多维大询论</span>
                  <h4 className="text-sm font-bold text-white tracking-wide font-serif">五号环节：礼乐编钟制度三问质疑</h4>
                </div>
                <div className="text-[10px] font-mono text-[#c9a96e] bg-[#c9a96e]/10 px-2 py-0.5 rounded border border-[#c9a96e]/20 self-start font-sans font-bold">
                  已发问数: {lvl5QuestionsAsked.length}/3 · {3 - lvl5QuestionsAsked.length > 0 ? `还能提问 ${3 - lvl5QuestionsAsked.length} 次` : '预设提问已满'}
                </div>
              </div>

              <div className="w-full bg-[#0c0a08]/90 border border-[#c9a96e]/25 rounded-xl overflow-hidden shadow-xl flex flex-col h-[420px] font-sans">
                <div ref={lvl5ScrollContainerRef} className="flex-1 overflow-y-auto p-4 space-y-4 bg-black/60 no-scrollbar">
                  <div className="flex items-start gap-2.5 text-left animate-fade-in">
                    <span className="w-7 h-7 rounded-full bg-[#1c1813] border border-[#ebd7b5]/30 flex items-center justify-center text-xs shrink-0 text-[#c9a96e] font-serif font-bold">👁️</span>
                    <div className="space-y-1 max-w-[85%] text-left font-serif">
                      <span className="text-[9px] text-[#c9a96e]/80 uppercase tracking-widest font-mono font-bold block font-sans">【时空破壁局 · 秘书档案吏】</span>
                      <div className="bg-[#1a1612] border border-[#c9a96e]/25 text-[#ebd7b5] p-3 rounded-r-xl rounded-bl-xl text-[11.5px] leading-relaxed font-serif">
                        “密使，你所奏响的宫廷旋律已被记录，这套编钟所蕴含的越轨等级令大汉律法剧烈震颤。我已经将关于此钟的汉朝法纪规定、来路真相以及宣帝的监听、刘贺的艺术表现等关键盘考题案整理在案。请选择质疑以寻获核心证据，也可以利用手书输入考查疑问。”
                      </div>
                    </div>
                  </div>

                  {lvl5QuestionsAsked.map((idxKey) => {
                    const obj = lvl5QAs[idxKey];
                    return (
                      <div key={`preset-${idxKey}`} className="space-y-4 animate-fade-in">
                        <div className="flex items-start gap-2.5 justify-end">
                          <div className="space-y-1 max-w-[85%] text-right font-serif">
                            <span className="text-[9px] text-amber-500/80 uppercase tracking-widest font-mono font-bold block font-sans">【时空密使】</span>
                            <div className="bg-amber-950/25 border border-amber-500/25 text-[#ebd7b5] p-3 rounded-l-xl rounded-tr-xl text-[11.5px] leading-relaxed font-serif text-left animate-fade-in">
                              {obj.q}
                            </div>
                          </div>
                          <span className="w-7 h-7 rounded-full bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-[10px] shrink-0 font-bold text-amber-400 font-sans select-none">使</span>
                        </div>

                        <div className="flex items-start gap-2.5 text-left">
                          <span className="w-7 h-7 rounded-full bg-[#1c1813] border border-[#ebd7b5]/30 flex items-center justify-center text-xs shrink-0 text-[#c9a96e] font-serif font-bold select-none">👁️</span>
                          <div className="space-y-1 max-w-[85%] font-serif">
                            <span className="text-[9px] text-emerald-400/80 uppercase tracking-widest font-mono font-bold block font-sans">【时空破壁局 · 档案核对】</span>
                            <div className="bg-[#121f16] border border-emerald-900/40 text-[#ebd7b5]/90 p-3 rounded-r-xl rounded-bl-xl text-[11.5px] leading-relaxed font-serif">
                              {obj.a}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {lvl5CustomAnswers.map((item, i) => (
                    <div key={`custom-${i}`} className="space-y-4 font-serif animate-fade-in">
                      <div className="flex items-start gap-2.5 justify-end">
                        <div className="space-y-1 max-w-[85%] text-right font-serif">
                          <span className="text-[9px] text-amber-500/80 uppercase tracking-widest font-mono font-bold block font-sans">【时空密使 · 自定义追问】</span>
                          <div className="bg-[#1a1208] border border-amber-500/20 text-[#ebd7b5] p-3 rounded-l-xl rounded-tr-xl text-[11.5px] leading-relaxed font-serif text-left">
                            {item.q}
                          </div>
                        </div>
                        <span className="w-7 h-7 rounded-full bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-[10px] shrink-0 text-amber-400 font-sans font-bold select-none">使</span>
                      </div>

                      <div className="flex items-start gap-2.5 text-left">
                        <span className="w-7 h-7 rounded-full bg-[#1c1813] border border-[#ebd7b5]/30 flex items-center justify-center text-xs shrink-0 text-[#c9a96e] font-serif font-bold select-none">👁️</span>
                        <div className="space-y-1 max-w-[85%] font-serif">
                          <span className="text-[9px] text-[#c9a96e]/80 uppercase tracking-widest font-mono font-bold block font-sans">【时空破壁局 · 自动辨析】</span>
                          <div className="bg-[#121f16] border border-emerald-900/40 text-[#ebd7b5]/90 p-3 rounded-r-xl rounded-bl-xl text-[11.5px] leading-relaxed font-serif animate-fade-in">
                            {item.a}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}

                  {lvl5AiTyping && (
                    <div className="flex items-start gap-2.5 text-left animate-fade-in">
                      <span className="w-7 h-7 rounded-full bg-emerald-950 border border-emerald-800 flex items-center justify-center text-[10px] shrink-0 text-emerald-400 font-mono animate-pulse">⏰</span>
                      <div className="space-y-1 bg-transparent">
                        <span className="text-[9px] text-emerald-400/80 uppercase tracking-widest font-mono font-bold block">【正在研对汉廷太常乐志卷牍...】</span>
                        <div className="bg-emerald-950/10 border border-dashed border-emerald-900/30 p-2.5 rounded-lg text-xs font-serif text-emerald-300 font-sans">
                          正在回溯大汉历史切片乐悬律纪，请稍候...
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="border-t border-[#c9a96e]/20 bg-[#16120e] p-3 sm:p-4 space-y-3 shrink-0">
                  {lvl5QuestionsAsked.length < 3 ? (
                    <div className="space-y-1 text-left font-sans">
                      <span className="text-[9px] text-[#c9a96e]/80 tracking-widest uppercase font-mono font-bold block mb-1">📂 可选质疑课题 (点击可向档案吏提问):</span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 font-sans">
                        {lvl5QAs.map((item, idx) => {
                          const alreadyAsked = lvl5QuestionsAsked.includes(idx);
                          if (alreadyAsked) return null;
                          return (
                            <button
                              key={idx}
                              onClick={() => {
                                setLvl5QuestionsAsked(prev => [...prev, idx]);
                                playPulseSound(500);
                                if (item.voice) playVoice(item.voice);
                              }}
                              className="text-left font-sans text-[11.5px] p-2 bg-black/40 border border-white/10 rounded-lg text-stone-200 hover:border-amber-400 hover:bg-[#201c16] hover:text-[#ebd7b5] cursor-pointer transition-all flex items-center gap-1.5 duration-250 font-sans"
                            >
                              <span className="text-[9px] font-sans font-extrabold bg-[#c9a96e]/25 text-amber-400 px-1 py-0.5 rounded shrink-0">问题 {idx+1}</span>
                              <span className="whitespace-normal break-words leading-tight">{item.q}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <div className="bg-[#1e140d] border border-dashed border-amber-900/50 p-2 text-center text-xs text-[#ebd7b5]/80 font-serif">
                      🔒 本关预设三问定格次数已满，历史古陈乐制卷册已完全锁封！您可以做自定义行书考查，或点击下方按钮进阶证据裁夺。
                    </div>
                  )}

                  {lvl5QuestionsAsked.length < 3 && (
                    <div className="pt-1 border-t border-white/5 space-y-1 text-left font-sans">
                      <span className="text-[9.5px] font-mono text-stone-500 uppercase tracking-widest block">✍️ 自定义手书词句质询时空（自动辨析）：</span>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={lvl5CustomQuery}
                          onChange={(e) => setLvl5CustomQuery(e.target.value)}
                          placeholder="例：汉朝对编钟规制有什么法律？ / 官员因何不弹劾他？..."
                          className="flex-grow bg-black/60 border border-[#c9a96e]/25 text-[#ebd7b5] placeholder-stone-600 rounded-lg px-3 py-2 text-xs outline-none focus:border-amber-400 font-sans"
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleLvl5AskCustomQuery();
                          }}
                        />
                        <button
                          disabled={lvl5AiTyping || !lvl5CustomQuery.trim()}
                          onClick={handleLvl5AskCustomQuery}
                          className="px-4 py-2 bg-amber-600 hover:bg-amber-500 text-black text-xs font-bold rounded-lg transition-colors cursor-pointer shrink-0 font-sans"
                        >
                          {lvl5AiTyping ? '证中...' : '提交追问'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Progress Button */}
              {(lvl5QuestionsAsked.length > 0 || lvl5CustomAnswers.length > 0) && (
                <div className="pt-2 text-center animate-fade-in">
                  <button
                    onClick={() => {
                      setLvl5Step(6);
                      playPulseSound(880);
                    }}
                    className="px-8 py-3 bg-[#c9a96e] hover:bg-[#e8d5a3] text-black font-extrabold text-xs uppercase tracking-widest rounded-lg shadow-xl cursor-pointer transition-all duration-300 font-sans"
                  >
                    前去进行物证合并收纳 →
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* STEP 6: 线索选择 */}
        {lvl5Step === 6 && (
          <div id="lvl5-step-6" className="bg-[#14120e] border border-[#c9a96e]/30 rounded-xl p-6 md:p-8 space-y-6 shadow-2xl relative animate-fade-in font-serif">
            <div className="space-y-4">
              <div className="text-center space-y-1 font-sans">
                <span className="text-[10px] text-amber-400 font-mono tracking-widest uppercase block font-bold">第六环节：线索裁夺与修文搜集</span>
                <h4 className="text-sm font-bold text-white tracking-wide font-serif">从本关出谱古律与铜钟违制中，选择 1 至 3 条存为永久密证：</h4>
                <p className="text-[10px] text-stone-500 font-sans">这些证据会彻底改变终极皇廷案卷论述偏倚走向，请密使慎重权衡</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-3xl mx-auto pt-2 font-sans">
                {level.shards.map((item) => {
                  const isSelected = selectedShards.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        onToggleShard(4, item); // levelIndex is 4 (Level 5)
                        playPulseSound(isSelected ? 300 : 600);
                      }}
                      className={`p-4 border text-left rounded-xl transition-all relative cursor-pointer flex gap-3 items-start group ${
                        isSelected
                          ? 'border-amber-500 bg-[#251f15] text-[#ebd7b5] shadow-lg shadow-amber-500/5 font-sans'
                          : 'border-white/5 bg-black/30 text-stone-400 hover:border-amber-500/30'
                      }`}
                    >
                      <div className="mt-1 shrink-0 font-sans">
                        <div className={`w-4 h-4 rounded-full border flex items-center justify-center text-[9px] shrink-0 font-sans ${
                          isSelected ? 'border-amber-500 bg-amber-500 text-black font-extrabold font-sans' : 'border-stone-700'
                        }`}>
                          {isSelected ? "✓" : ""}
                        </div>
                      </div>
                      <div className="space-y-1 font-sans">
                        <span className="text-[10px] font-sans tracking-widest uppercase block text-amber-400/80 font-bold font-sans">核心线索 #{item.id}</span>
                        <p className="text-xs leading-relaxed text-white/90 font-serif">{item.text}</p>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="pt-4 text-center space-y-3 font-sans animate-fade-in">
                <p className="text-[10px] text-stone-400">
                  当前已选定秘密证据：<strong className="text-amber-400">{level.shards.filter(s => selectedShards.includes(s.id)).length}</strong> / 3 件
                </p>
                
                {level.shards.filter(s => selectedShards.includes(s.id)).length >= 1 && level.shards.filter(s => selectedShards.includes(s.id)).length <= 3 ? (
                  <button
                    onClick={() => {
                      setLvl5Step(7);
                      playPulseSound(880);
                    }}
                    className="px-6 py-2.5 bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-500 text-black font-extrabold text-xs tracking-wider rounded-lg shadow-lg flex items-center gap-1.5 mx-auto transition-transform hover:scale-105 cursor-pointer font-sans"
                  >
                    归入皇家秘密书箧并铸合时空密件碎片 <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <div className="text-[11px] text-[#ebd7b5]/50 italic text-center block font-serif">
                    请至少选定 1 条、且不多于 3 条关于「礼乐铜钟与汉朝纲纪」的违制证据以收纳于皇家书箧中
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* STEP 7: 获得密信拼图 */}
        {lvl5Step === 7 && (
          <div id="lvl5-step-7" className="bg-[#14120e] border border-[#c9a96e]/30 rounded-xl p-6 md:p-8 space-y-6 shadow-2xl relative overflow-hidden animate-fade-in text-center font-serif">
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full bg-[#c9a96e]/5 blur-3xl pointer-events-none" />

            <div className="max-w-md mx-auto space-y-6 relative z-10 font-serif text-center">
              <span className="text-4xl block animate-bounce select-none">🔔</span>
              
              <div className="space-y-1.5 text-center font-sans">
                <span className="text-[10px] text-amber-400 font-extrabold uppercase font-mono tracking-[0.2em] block font-sans">
                  —— 关关挑战完成 ——
                </span>
                <h4 className="text-base font-bold text-white tracking-widest font-serif">
                  恭喜密使！荣获时空密物碎片 · 第五枚
                </h4>
              </div>

              {/* Shard visual */}
              <div className="group relative w-48 h-48 mx-auto rounded-xl border border-[#c9a96e]/40 bg-[#16120e] p-2 flex items-center justify-center shadow-2xl transition-transform duration-500 hover:rotate-3 font-sans">
                <div className="absolute inset-0 bg-gradient-to-br from-[#c9a96e]/10 to-transparent rounded-xl animate-pulse" />
                
                <div className="text-center space-y-2 select-none">
                  <span className="text-sm font-bold font-mono text-[#c9a96e] uppercase tracking-widest block">PIECE 05 / 09</span>
                  <div className="w-16 h-16 border-2 border-dashed border-[#c9a96e]/40 flex items-center justify-center rounded-lg mx-auto bg-black/40 rotate-45 transform group-hover:scale-110 transition-transform">
                    <span className="text-2xl -rotate-45 block">🔔</span>
                  </div>
                  <span className="text-xs text-white/90 font-serif tracking-widest block pt-2">第五块：青铜王钟</span>
                  <span className="text-[10px] text-emerald-400/90 font-sans block font-bold">【礼乐物像机密已封缄】</span>
                </div>
              </div>

              <div className="p-4 bg-[#1a1712] border border-amber-500/10 rounded-xl space-y-2 text-left text-xs leading-relaxed font-serif">
                <span className="text-[9px] text-amber-400 font-extrabold uppercase font-mono tracking-widest block font-sans">【主上承秘司御印】</span>
                <p className="text-[#ebd7b5]/90 leading-relaxed text-xs">
                  “乐音虽哑，古梦无迹。钟锤起落，王侯大乐。纵使身在穷山恶泽，这不设防的夜半钟响亦是刘贺对已逝去之尊位最后的哀叹。密信第五纸已完美存档。”
                </p>
                <div className="text-emerald-400/90 leading-relaxed text-xs pt-2 border-t border-white/5 flex flex-col gap-1 font-sans">
                  <span className="font-bold flex items-center gap-1 text-xs text-[#ebd7b5]">🔊 伴游声音引语：</span>
                  <p className="text-[11px] leading-relaxed text-stone-300">
                    <span className="inline-flex items-center gap-1"><img src="/time_manager.png" alt="AI" className="w-4 h-4 rounded-full" />时空管理者：</span>‘钟声已静，但谜题未解。不过我好像看到前面有什么亮闪闪的东西……金灿灿的一大片，去找找看？我们前往2楼1号展台——那三十斤甚至百斤黄金聚堆的“酎金大谜”吧。’
                  </p>
                </div>
              </div>

              <div className="pt-2 font-sans text-center">
                <button
                  onClick={onFinishLevel}
                  className="px-8 py-3 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-extrabold text-xs uppercase tracking-widest rounded-lg shadow-xl inline-flex items-center gap-1.5 cursor-pointer transition-all duration-300 hover:scale-105 active:scale-95"
                >
                  进阶第六关口：大汉黄金之章 <ArrowRight className="w-4.5 h-4.5" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderCustomLevel6 = () => {
    return (
      <div className="w-full max-w-4xl mx-auto space-y-6 animate-fade-in relative font-sans">
        {/* Step Checkpoint Navbar HUD */}
        <div className="w-full bg-[#1c1813]/90 border border-[#c9a96e]/30 rounded-xl p-3 sm:p-4 text-center relative overflow-hidden shadow-xl">
          <div className="absolute top-0 right-0 p-1 bg-[#c9a96e]/10 border-l border-b border-[#c9a96e]/20 text-[9px] font-mono text-[#c9a96e] uppercase tracking-widest hidden sm:block">
            大汉千足纯金 酎金大谜考
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 font-serif">
            <div className="text-left font-sans">
              <span className="text-[10px] text-[#c9a96e]/80 uppercase tracking-widest font-sans font-bold block animate-pulse">
                时空探索 · 第六关金饼
              </span>
              <h3 className="text-sm sm:text-base md:text-lg font-bold text-white tracking-wider flex items-center gap-2 font-serif">
                <span className="text-[#c9a96e]">🪙</span> 金饼 — 高潮：发现海昏侯的财富（二楼1号位）
              </h3>
            </div>
            {/* Step badges */}
            <div className="flex flex-wrap items-center gap-1 justify-center sm:justify-end font-sans">
              {[1, 2, 3, 4, 5, 6, 7].map((num) => {
                const stepLabels = ["导言", "实扫", "算账", "疑问", "三问", "思择", "残页"];
                const isCurrent = lvl6Step === num;
                const isPassed = lvl6Step > num;
                return (
                  <button
                    key={num}
                    onClick={() => {
                      if (num < lvl6Step) setLvl6Step(num);
                    }}
                    disabled={num > lvl6Step}
                    className={`text-[10px] px-2 py-0.5 rounded transition-all flex items-center gap-1 ${
                      isCurrent
                        ? 'bg-amber-500 text-black font-extrabold shadow-md cursor-pointer'
                        : isPassed
                          ? 'bg-emerald-950/40 border border-emerald-900/60 text-emerald-400 font-medium hover:bg-emerald-950/60 cursor-pointer'
                          : 'bg-[#1c1813] border border-white/5 text-stone-500 opacity-50 cursor-not-allowed'
                    }`}
                  >
                    <span>{num}</span>
                    <span>{stepLabels[num - 1]}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* STEP 1: AI引导寻物 */}
        {lvl6Step === 1 && (
          <div id="lvl6-step-1" className="bg-[#14120e] border border-[#c9a96e]/30 rounded-xl p-6 md:p-8 space-y-6 shadow-2xl relative animate-fade-in text-left">
            <div className="max-w-2xl mx-auto space-y-6">
              <div className="flex items-center gap-3 border-b border-white/5 pb-3">
                <span className="text-2xl">🪙</span>
                <div className="font-sans">
                  <h4 className="text-white font-extrabold text-sm tracking-wide font-serif">第一环节：AI语音引导寻物</h4>
                  <p className="text-[10px] text-stone-400">寻找二楼1号位“堆金聚币”黄金之谜展区</p>
                </div>
              </div>

              {/* Character dialog bubble */}
              <div className="flex items-start gap-4 font-sans">
                <div className="w-12 h-12 rounded-full bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-2xl shrink-0">
                  👁️
                </div>
                <div className="space-y-2 flex-grow">
                  <span className="text-[10px] text-amber-400 font-extrabold uppercase tracking-wide block font-sans">【时空伴游 · 端木雅音】</span>
                  <div className="bg-amber-950/20 border border-amber-500/10 text-[#ebd7b5] p-4 rounded-xl text-xs sm:text-sm font-serif leading-relaxed relative">
                    <div className="absolute -top-2 left-6 w-0 h-0 border-x-4 border-x-transparent border-b-[8px] border-b-amber-950/25" />
                    “钟声已静，但谜题未解。我看到前面是一片金灿灿的光芒，闪耀得令人睁不开眼。请密使移步前往2楼1号展台——黄金之谜展区。那一堆堆累千斤的‘酎金大谜’正深藏其中。走近这片财富，感受历史带来的最后震撼吧。”
                  </div>

                  <div id="voice-control-l6" className="mt-2 flex items-center justify-between bg-amber-500/5 px-3 py-1.5 border border-amber-500/10 rounded-lg">
                    <div className="flex items-center gap-1.5">
                      <div className={`w-1.5 h-1.5 rounded-full ${currentlySpeakingText ? 'bg-emerald-500 animate-pulse' : 'bg-stone-600'}`} />
                      <span className="text-[10px] text-stone-400">
                        {currentlySpeakingText ? '🔊 AI讲解播音中...' : '🔇 语音播音暂停'}
                      </span>
                    </div>
                    <button
                      onClick={() => {
                        playPulseSound(450);
                        if (currentlySpeakingText) {
                          stopVoice();
                        } else {
                          playVoice(`钟声已静，但谜题未解。我看到前面是一片金灿灿的光芒，闪耀得令人睁不开眼。请密使移步前往2楼1号展台——黄金之谜展区。那一堆堆累千斤的“酎金大谜”正深藏其中。走近这片财富，感受历史带来的最后震撼吧。`);
                        }
                      }}
                      className="px-2 py-0.5 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 rounded text-[9.5px] text-amber-300 font-bold cursor-pointer transition-colors"
                    >
                      {currentlySpeakingText ? '停止' : '播放'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Clue Hint for Level 6 Step 1 */}
              <div className="p-4 bg-stone-900/60 border border-[#c9a96e]/15 rounded-xl space-y-3 font-sans text-left">
                <div className="flex justify-between items-center">
                  <div className="text-xs">
                    <span className="font-bold text-[#c9a96e] block font-serif">🏛️ 游玩场景：金色海昏 · 堆金聚币</span>
                    <span className="text-[10px] text-stone-500 block">位置：2F 堆金聚币展区（1号位）</span>
                  </div>
                  <button
                    onClick={() => {
                      setLvl6HintRequested(!lvl6HintRequested);
                      playPulseSound(500);
                    }}
                    className="px-2.5 py-1 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] rounded font-bold cursor-pointer transition-colors shrink-0"
                  >
                    {lvl6HintRequested ? '收起提示 ✕' : '💡 获取寻找线索提示'}
                  </button>
                </div>

                {lvl6HintRequested && (
                  <div id="lvl6-hint-box" className="p-3 bg-amber-500/5 border border-dashed border-amber-500/20 rounded-lg text-xs leading-relaxed text-[#ebd7b5] animate-fade-in font-serif">
                    <p className="font-bold text-amber-400">📍 贺酎金金饼寻找线索小笺：</p>
                    <p>【物像特征】：移步前往2楼1号位“堆金聚币”黄金展区。在一堆堆极其震撼的球状或饼状金器的显眼展柜，将镜头对准刻有清丽墨迹“贺酎金”、“昌邑十一月”或代表宣帝年号“元康”字样的金饼边缘。</p>
                  </div>
                )}
              </div>

              {/* Artifact graphic */}
              <div className="aspect-[21/9] rounded-xl border border-white/5 bg-[#12100e] overflow-hidden relative flex items-center justify-center p-4">
                <div className="absolute inset-0 bg-gradient-to-br from-amber-500/10 to-transparent z-0" />
                <div className="relative z-10 text-center space-y-2 font-sans animate-pulse">
                  <span className="text-4xl block select-none">🪙</span>
                  <span className="text-xs text-stone-300 font-serif block">2F 金色海昏 · 堆金聚币展区（1号位）</span>
                </div>
              </div>

              <div className="text-center pt-2 font-sans">
                <button
                  onClick={() => {
                    setLvl6Step(2);
                    playPulseSound(580);
                  }}
                  className="px-8 py-3 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-extrabold text-xs uppercase tracking-widest rounded-lg shadow-xl cursor-pointer transition-all duration-300 hover:scale-102"
                >
                  我已走近展区被金光震撼，准备拍照讲解 →
                </button>
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: 拍照识别和放大镜讲解 */}
        {lvl6Step === 2 && (
          <div id="lvl6-step-2" className="bg-[#14120e] border border-[#c9a96e]/30 rounded-xl p-6 md:p-8 space-y-6 shadow-2xl relative animate-fade-in text-left">
            <div className="max-w-3xl mx-auto space-y-6">
              <div className="flex items-center gap-3 border-b border-white/5 pb-3 justify-between font-sans">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">📸</span>
                  <div className="font-sans">
                    <h4 className="text-white font-extrabold text-sm tracking-wide font-serif">第二环节：实物拍摄解密与墨书倍视放大镜</h4>
                    <p className="text-[10px] text-stone-400">热点A：对准金饼自拍或扫物识别背景 | 热点B：启用放大镜勘查年代墨书</p>
                  </div>
                </div>
                {lvl6Scanned && (
                  <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950/40 border border-emerald-800/60 px-2 py-0.5 rounded-full font-bold">✓ 扫描成功</span>
                )}
              </div>

              {!lvl6Scanned ? (
                <div className="space-y-4">
                  <p className="text-xs text-stone-300 font-serif leading-relaxed text-center">
                    请举起手机摄像头对准展柜中的金金闪耀的马蹄、金饼组合进行AR解密扫描。
                  </p>
                  
                  {/* Camera view mimics */}
                  <div className="aspect-[16/9] max-w-xl mx-auto rounded-xl border border-dashed border-amber-500/40 bg-black/60 relative flex flex-col items-center justify-center p-6 text-center shadow-inner overflow-hidden font-sans">
                    {lvl6Scanning ? (
                      <div className="space-y-4 w-64 z-10 font-sans">
                        <div className="flex items-center justify-between text-[11px] text-amber-400 font-mono font-bold">
                          <span>🔍 正在扫描西汉金饼微粒结构...</span>
                          <span>{lvl6ScanProgress}%</span>
                        </div>
                        <div className="w-full bg-zinc-900 rounded-full h-1.5 overflow-hidden">
                          <div className="bg-amber-500 h-full transition-all duration-100" style={{ width: `${lvl6ScanProgress}%` }} />
                        </div>
                        <span className="text-[9px] text-stone-500 animate-pulse block">激光共焦、微克拉度量、红外墨谱析入</span>
                      </div>
                    ) : (
                      <div className="space-y-4 z-10">
                        <div className="w-16 h-16 rounded-full border border-dashed border-zinc-700 bg-zinc-950 flex items-center justify-center text-3xl mx-auto">
                          📷
                        </div>
                        <button
                          onClick={runLvl6CameraScan}
                          className="px-6 py-2 bg-amber-500 hover:bg-amber-400 text-black font-extrabold text-xs uppercase tracking-wider rounded-lg shadow-md cursor-pointer transition-transform hover:scale-105"
                        >
                          开始AR拍照识金（热点A）
                        </button>
                        <p className="text-[10px] text-stone-500 font-sans">本功能不要求真实体感，模拟拍照亦可完美呈现两汉行业标准</p>
                      </div>
                    )}
                    {/* Scanner aesthetic overlays */}
                    <div className="absolute top-2 left-2 w-4 h-4 border-t-2 border-l-2 border-amber-500/40" />
                    <div className="absolute top-2 right-2 w-4 h-4 border-t-2 border-r-2 border-amber-500/40" />
                    <div className="absolute bottom-2 left-2 w-4 h-4 border-b-2 border-l-2 border-amber-500/40" />
                    <div className="absolute bottom-2 right-2 w-4 h-4 border-b-2 border-r-2 border-amber-500/40" />
                    {lvl6Scanning && (
                      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-amber-500/10 to-transparent animate-scanner pointer-events-none" />
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-6 animate-fade-in font-sans">
                  {/* Explanation card after scan */}
                  <div className="p-4 sm:p-5 bg-[#1b1712] border border-[#c9a96e]/20 rounded-xl space-y-3 font-serif">
                    <span className="text-[10px] text-amber-400 font-mono tracking-widest uppercase block font-bold font-sans">【西汉高纯度金饼 · 规格考案】</span>
                    <p className="text-xs sm:text-sm text-[#ebd7b5] leading-relaxed">
                      <strong>汉代金饼：</strong>西汉时期的最经典、最高纯黄金形式。每块足重约240至250克（重恰合大汉一斤），成分金含量经近代扫描确证高达
                      <span className="text-amber-400 font-bold font-sans font-extrabold ml-1 mr-1"> 99.3% </span>，数量在已发掘汉代列侯墓中排名
                      <span className="text-emerald-400 font-bold font-sans font-extrabold ml-1"> 第一 </span>！
                    </p>
                    <p className="text-xs sm:text-sm text-stone-400 leading-relaxed font-sans">
                      <strong>什么是酎金制？</strong>汉朝有法令：诸侯王和列侯每年大祭宗庙祖先时，必须根据封地人口比例向天子进贡纯金金饼。黄金品质或重量发生一丝一毫不足或瑕疵，都将被作为“削地降爵”的权力制衡手段，即所谓的“酎金失侯”。
                    </p>
                  </div>

                  {/* Hotspot B: Magnifying Glass list */}
                  <div className="space-y-3 font-sans">
                    <div className="text-center font-sans">
                      <span className="text-[10px] text-amber-400 font-mono tracking-widest uppercase block font-bold">【热点B】墨书考证 🔎 点击下列金饼以倍镜查看文字</span>
                      <p className="text-[10px] text-stone-500">这些墨书，记录了刘贺在命运交关之年的真实状态</p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 font-serif">
                      {initialGoldCakesList.map((cake, index) => (
                        <button
                          key={cake.id}
                          onClick={() => {
                            setLvl6SelectedGoldCake(index);
                            playPulseSound(700 + index * 50);
                          }}
                          className={`p-3.5 border rounded-xl text-left transition-all cursor-pointer relative group flex gap-2.5 items-center ${
                            lvl6SelectedGoldCake === index
                              ? 'border-amber-500 bg-[#241e15]'
                              : 'border-white/5 bg-black/40 hover:border-amber-500/20'
                          }`}
                        >
                          <div className="w-9 h-9 rounded-full bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-sm shrink-0">
                            🪙
                          </div>
                          <div className="flex-grow min-w-0 font-sans">
                            <h5 className="text-[11px] font-bold text-white tracking-wide truncate">{cake.name}</h5>
                            <span className="text-[10px] text-stone-400 block">{cake.yearText}</span>
                          </div>
                          <span className="text-xs shrink-0 select-none opacity-60 group-hover:opacity-100">🔎 放大</span>
                        </button>
                      ))}
                    </div>

                    {/* Magnifier glass view */}
                    {lvl6SelectedGoldCake !== null && (
                      <div className="p-5 bg-black/80 rounded-2xl border border-amber-500/30 relative overflow-hidden animate-fade-in font-serif flex flex-col md:flex-row gap-5 items-center mt-3">
                        <div className="w-36 h-36 rounded-full border-4 border-amber-500 bg-[#16120e] relative flex items-center justify-center shadow-lg shrink-0 overflow-hidden group">
                          <span className="text-5xl select-none animate-pulse">🪙</span>
                          <span className="absolute bottom-2 text-[9px] font-mono text-amber-400 font-extrabold uppercase bg-black/60 px-1.5 py-0.5 rounded">
                            {initialGoldCakesList[lvl6SelectedGoldCake].id.toUpperCase()}
                          </span>
                        </div>

                        <div className="space-y-2 flex-grow">
                          <div className="flex items-center gap-2 font-sans justify-between">
                            <span className="text-[10px] text-amber-400 font-bold uppercase tracking-wider block">
                              倍视放大镜所见小像 — {initialGoldCakesList[lvl6SelectedGoldCake].name}
                            </span>
                            <button 
                              onClick={() => setLvl6SelectedGoldCake(null)}
                              className="text-[10px] text-stone-400 hover:text-white font-bold bg-white/5 px-2 py-0.5 rounded cursor-pointer"
                            >
                              ✕ 关闭镜头
                            </button>
                          </div>
                          <div className="space-y-1">
                            <div className="text-xs text-stone-300 font-sans">
                              【断代纪年】 <strong className="text-white">{initialGoldCakesList[lvl6SelectedGoldCake].yearText}</strong>
                            </div>
                            <div className="bg-[#1a1713] p-3 rounded-lg border border-[#c9a96e]/10">
                              <span className="text-[9px] text-amber-500 block font-bold font-sans">【字迹磨损墨书考释】</span>
                              <p className="text-xs text-[#ebd7b5] italic font-serif leading-relaxed font-extrabold">
                                “{initialGoldCakesList[lvl6SelectedGoldCake].desc}”
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="pt-4 text-center">
                    <button
                      onClick={() => {
                        setLvl6Step(3);
                        playPulseSound(600);
                      }}
                      className="px-8 py-3 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-extrabold text-xs uppercase tracking-widest rounded-lg shadow-xl cursor-pointer transition-all duration-300 hover:scale-105 animate-pulse"
                    >
                      点击进入第三环节：算账解密叠算（热点C） →
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* STEP 3: 互动解密 —— 算账游戏 */}
        {lvl6Step === 3 && (
          <div id="lvl6-step-3" className="bg-[#14120e] border border-[#c9a96e]/30 rounded-xl p-6 md:p-8 space-y-6 shadow-2xl relative animate-fade-in text-left font-serif">
            <div className="max-w-3xl mx-auto space-y-6">
              <div className="flex items-center gap-3 border-b border-white/5 pb-3">
                <span className="text-2xl">📊</span>
                <div className="font-sans">
                  <h4 className="text-white font-extrabold text-sm tracking-wide font-serif">第三环节：金饼算账屏解密拼合（热点C）</h4>
                  <p className="text-[10px] text-stone-400">
                    当前游戏子阶段：
                    <span className="text-amber-400 font-extrabold ml-1">
                      {lvl6GameStage === 'sort' ? '1. 年份排列' : lvl6GameStage === 'classify' ? '2. 剥离归档' : '3. 斛平对算（对比计算）'}
                    </span>
                  </p>
                </div>
              </div>

              <div className="flex justify-between items-center bg-black/30 p-2.5 rounded-lg border border-amber-500/10 font-sans">
                <span className="text-[10px] text-stone-400">若在年份排序、新旧资产划分或最终斤两差计算有困难，可获取线索提示：</span>
                <button
                  onClick={() => {
                    setLvl6GameHintRequested(!lvl6GameHintRequested);
                    playPulseSound(500);
                  }}
                  className="px-2.5 py-1 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] rounded font-bold cursor-pointer transition-colors shrink-0"
                >
                  {lvl6GameHintRequested ? '收起提示 ✕' : '💡 获取寻找线索提示'}
                </button>
              </div>

              {lvl6GameHintRequested && (
                <div id="lvl6-game-hint" className="p-3 bg-amber-500/5 border border-dashed border-amber-500/20 rounded-lg text-xs leading-relaxed text-[#ebd7b5] animate-fade-in font-serif space-y-1">
                  <p className="font-bold text-amber-400">🔍 财务公顷与斤两差破译小笺：</p>
                  <p><strong>1. 最古至新排列</strong>：公元前的数字负倒数计算，数字越大时间越早。正序依次为：前64年（元康二年） → 前63年（元康三年） → 前60年（神爵二年） → 前56年（五凤二年） → 前51年（甘露三年）；</p>
                  <p><strong>2. 降封划分归档</strong>：刘贺在公元前63年被封昌邑时拥有的积蓄属于昌邑资产。但在他元康四年（公元前62年）降封豫章海昏侯后的收入则属于海昏侯新置。因此，前64（元康二年）与前63（元康三年）属于【被贬海昏前（昌邑旧财）】，其余属于【降封海昏后（豫章新囤）】；</p>
                  <p><strong>3. 大司农对账</strong>：刘贺随葬有多达 385 斤金饼。根据西汉朝廷律法规定，海昏侯十年的合法封地及禄食黄金总收入上限应当是 200 斤。所以其实际金饼总共超额了：385 - 200 = <strong>185 斤</strong>！在最后关卡的计算输入框中填入 <strong>185</strong> 即可完美解密金饼拼图！</p>
                </div>
              )}

              {/* GAME STAGE: SORT */}
              {lvl6GameStage === 'sort' && (
                <div className="space-y-5 animate-fade-in">
                  <div className="text-center space-y-1 font-sans">
                    <span className="text-[10px] text-[#c9a96e] font-extrabold uppercase tracking-widest block font-sans">阶段1：墨书年份时间线复原</span>
                    <h5 className="text-white text-xs font-bold font-serif">请将打乱的 5 块金饼按墨书承降年份从【最古老】至【最新】排入底盒：</h5>
                    <p className="text-[10px] text-stone-500 font-sans">（提示：公元前的年代数越大，代表的时间越久远。例如：前64年比前63年更古老）</p>
                  </div>

                  {/* Disordered Pile */}
                  <div className="p-4 bg-black/40 border border-white/5 rounded-xl space-y-3">
                    <span className="text-[9px] text-[#ebd7b5]/50 uppercase tracking-widest block font-sans font-bold text-center">未放入盘盒的金饼卡：</span>
                    <div className="flex flex-wrap gap-2 justify-center font-sans">
                      {initialGoldCakesList
                        .filter(item => !lvl6SortedList.some(sorted => sorted.id === item.id))
                        .map(item => (
                          <button
                            key={item.id}
                            onClick={() => {
                              setLvl6SortedList([...lvl6SortedList, item]);
                              playPulseSound(500);
                            }}
                            className="px-3 py-2 bg-gradient-to-b from-[#1f1911] to-black border border-amber-500/20 rounded-lg text-xs font-bold text-[#ebd7b5] hover:border-amber-400 cursor-pointer text-center font-sans"
                          >
                            🪙 {item.name} <br />
                            <span className="text-[9px] text-stone-400 font-normal">{item.yearText}</span>
                          </button>
                        ))
                      }
                      {initialGoldCakesList.filter(item => !lvl6SortedList.some(sorted => sorted.id === item.id)).length === 0 && (
                        <span className="text-xs text-stone-500 italic block py-2">所有卡片已全部移置下方排序盒中</span>
                      )}
                    </div>
                  </div>

                  {/* Tray Sorted Box */}
                  <div className="p-4 bg-zinc-950 border border-amber-500/20 rounded-xl space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-[9px] text-amber-400 uppercase tracking-widest block font-sans font-bold">下方已归纳盘（从古至今）：</span>
                      {lvl6SortedList.length > 0 && (
                        <button
                          onClick={() => {
                            setLvl6SortedList([]);
                            playPulseSound(300);
                          }}
                          className="text-[9px] text-zinc-400 hover:text-amber-400 font-sans cursor-pointer flex items-center gap-1 bg-white/5 px-2 py-0.5 rounded"
                        >
                          ✕ 清空盒子
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-2 justify-center min-h-[4rem] border border-dashed border-zinc-800 rounded-lg p-2.5 overflow-x-auto font-sans">
                      {lvl6SortedList.map((item, idx) => (
                        <div key={item.id} className="flex items-center gap-1.5 bg-amber-500/10 border border-amber-500/40 rounded-lg p-2 shrink-0 animate-fade-in relative">
                          <button
                            onClick={() => {
                              setLvl6SortedList(lvl6SortedList.filter(s => s.id !== item.id));
                              playPulseSound(400);
                            }}
                            className="absolute -top-1 right-0 text-[8px] bg-red-950/80 hover:bg-red-900 border border-red-500/30 text-red-400 w-3.5 h-3.5 rounded-full flex items-center justify-center cursor-pointer shadow-md font-sans"
                          >
                            ✕
                          </button>
                          <span className="text-[10px] text-amber-500 font-bold font-mono">#{idx+1}</span>
                          <div className="text-left font-sans">
                            <span className="text-[10px] font-bold text-white block">{item.name}</span>
                            <span className="text-[9px] text-stone-400 block">{item.yearText}</span>
                          </div>
                        </div>
                      ))}
                      {lvl6SortedList.length === 0 && (
                        <span className="text-xs text-[#ebd7b5]/55 italic block text-center font-serif">请点击上方的卡片，由【古老至新近（即公元前年份数值由大至小）】顺序逐个入盘盒...</span>
                      )}
                    </div>
                  </div>

                  {/* Verification Area */}
                  {lvl6SortedList.length === 5 && (
                    <div className="pt-2 text-center font-sans">
                      <button
                        onClick={() => {
                          const correctOrder = ['cake-2', 'cake-4', 'cake-5', 'cake-1', 'cake-3'];
                          const currentOrderKeys = lvl6SortedList.map(s => s.id);
                          const isCorrect = JSON.stringify(correctOrder) === JSON.stringify(currentOrderKeys);
                          if (isCorrect) {
                            setLvl6GameStage('classify');
                            setLvl6CalculatorFeedback(null);
                            playPulseSound(880);
                          } else {
                            playPulseSound(250);
                            setLvl6CalculatorFeedback('❌ 年份排布发生偏差！请记住：公元前的年代数（如 64、63 年）按降序由早至晚排序，数值最大的年代反而最古老。请检查排在第一位的应当是元康二年（前64年），其次是元康三年（前63年），然后是神爵二年（前60年）、五凤二年（前56年）、甘露三年（前51年）。');
                          }
                        }}
                        className="px-6 py-2.5 bg-amber-500 hover:bg-amber-400 text-black font-extrabold text-xs uppercase tracking-wider rounded-lg shadow-md cursor-pointer transition-transform hover:scale-105"
                      >
                        校验进贡年份排序
                      </button>
                    </div>
                  )}

                  {lvl6CalculatorFeedback && (
                    <div className="p-3 bg-red-950/20 border border-red-500/30 rounded-lg text-xs leading-relaxed text-[#ebd7b5] text-center animate-shake font-sans">
                      {lvl6CalculatorFeedback}
                    </div>
                  )}
                </div>
              )}

              {/* GAME STAGE: CLASSIFY */}
              {lvl6GameStage === 'classify' && (
                <div className="space-y-5 animate-fade-in">
                  <div className="text-center space-y-1 font-sans animate-fade-in">
                    <span className="text-[10px] text-emerald-400 font-extrabold uppercase tracking-widest block">✓ 排序完成！时间线编年已锁定：</span>
                    <div className="inline-flex flex-wrap gap-1 items-center justify-center text-[10px] text-stone-400 font-mono py-1 rounded bg-[#17130f] px-3 border border-amber-500/10">
                      <span>前64年(元康二)</span> <ArrowRight className="w-2.5 h-2.5" />
                      <span>前63年(元康三)</span> <ArrowRight className="w-2.5 h-2.5" />
                      <span>前60年(神爵二)</span> <ArrowRight className="w-2.5 h-2.5" />
                      <span>前56年(五凤二)</span> <ArrowRight className="w-2.5 h-2.5" />
                      <span>前51年(甘露三)</span>
                    </div>
                    <div className="pt-2 font-serif">
                      <h5 className="text-sm font-bold text-[#ebd7b5]">阶段2：被剥夺宗庙祭祀权（元康三年九月）前后分项归档：</h5>
                      <p className="text-[10px] text-stone-500 font-sans max-w-xl mx-auto col-span-2">请将这5块金饼归入相符的历史容器中（注意：元康三年九月刘贺失掉持金入谒祭天大祀资格）</p>
                    </div>
                  </div>

                  {/* Classification columns */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* CONTAINER A */}
                    <div className="p-4 bg-zinc-950/80 border border-amber-500/10 rounded-xl space-y-3 min-h-[12rem] flex flex-col justify-between">
                      <div className="space-y-2">
                        <span className="text-[10px] text-emerald-400 uppercase tracking-widest block font-sans font-extrabold text-center">容器 A · 祭祖正常期（元康三年前）</span>
                        <p className="text-[9px] text-stone-400 text-center font-sans">刘贺保留王侯规格，按职责正常上呈酎金</p>
                        
                        <div className="space-y-1.5 pt-1.5 font-sans">
                          {lvl6ClassifiedBefore.map(id => {
                            const found = initialGoldCakesList.find(b => b.id === id);
                            return (
                              <div key={id} className="flex justify-between items-center bg-emerald-950/20 border border-emerald-500/20 p-2 rounded-lg animate-fade-in text-[10px] text-[#ebd7b5]">
                                <span>🪙 {found?.name}</span>
                                <button
                                  onClick={() => {
                                    setLvl6ClassifiedBefore(lvl6ClassifiedBefore.filter(it => it !== id));
                                    playPulseSound(300);
                                  }}
                                  className="text-[9px] text-red-400 bg-red-950/40 px-1.5 py-0.5 rounded cursor-pointer font-sans"
                                >
                                  移出A
                                </button>
                              </div>
                            );
                          })}
                          {lvl6ClassifiedBefore.length === 0 && (
                            <span className="text-[10px] text-stone-600 block text-center py-2 italic font-sans animate-pulse">容器为空...</span>
                          )}
                        </div>
                      </div>

                      {/* Drop buttons */}
                      <div className="flex flex-wrap gap-1 justify-center pt-2 border-t border-white/5 font-sans">
                        {initialGoldCakesList
                          .filter(item => !lvl6ClassifiedBefore.includes(item.id) && !lvl6ClassifiedAfter.includes(item.id))
                          .map(item => (
                            <button
                              key={item.id}
                              onClick={() => {
                                setLvl6ClassifiedBefore([...lvl6ClassifiedBefore, item.id]);
                                playPulseSound(450);
                              }}
                              className="text-[9px] bg-[#1d1912] border border-amber-500/20 hover:border-amber-400 text-[#ebd7b5] px-2 py-1 rounded cursor-pointer"
                            >
                              📥 投入 A ({item.yearText.split(' ')[0]})
                            </button>
                          ))
                        }
                      </div>
                    </div>

                    {/* CONTAINER B */}
                    <div className="p-4 bg-zinc-950/80 border border-amber-500/10 rounded-xl space-y-3 min-h-[12rem] flex flex-col justify-between">
                      <div className="space-y-2">
                        <span className="text-[10px] text-amber-400 uppercase tracking-widest block font-sans font-extrabold text-center">容器 B · 剥夺祭祖囤留期（限制以后）</span>
                        <p className="text-[9px] text-stone-400 text-center font-sans">被削祭祖和持金资格后仍提炉存炼却被迫滞存底库</p>

                        <div className="space-y-1.5 pt-1.5 font-sans">
                          {lvl6ClassifiedAfter.map(id => {
                            const found = initialGoldCakesList.find(b => b.id === id);
                            return (
                              <div key={id} className="flex justify-between items-center bg-amber-950/20 border border-amber-500/20 p-2 rounded-lg animate-fade-in text-[10px] text-[#ebd7b5]">
                                <span>🪙 {found?.name}</span>
                                <button
                                  onClick={() => {
                                    setLvl6ClassifiedAfter(lvl6ClassifiedAfter.filter(it => it !== id));
                                    playPulseSound(300);
                                  }}
                                  className="text-[9px] text-red-400 bg-red-950/40 px-1.5 py-0.5 rounded cursor-pointer font-sans"
                                >
                                  移出B
                                </button>
                              </div>
                            );
                          })}
                          {lvl6ClassifiedAfter.length === 0 && (
                            <span className="text-[10px] text-stone-600 block text-center py-2 italic font-sans animate-pulse">容器为空...</span>
                          )}
                        </div>
                      </div>

                      {/* Drop buttons */}
                      <div className="flex flex-wrap gap-1 justify-center pt-2 border-t border-white/5 font-sans">
                        {initialGoldCakesList
                          .filter(item => !lvl6ClassifiedBefore.includes(item.id) && !lvl6ClassifiedAfter.includes(item.id))
                          .map(item => (
                            <button
                              key={item.id}
                              onClick={() => {
                                setLvl6ClassifiedAfter([...lvl6ClassifiedAfter, item.id]);
                                playPulseSound(450);
                              }}
                              className="text-[9px] bg-[#1d1912] border border-amber-500/20 hover:border-amber-400 text-[#ebd7b5] px-2 py-1 rounded cursor-pointer"
                            >
                              📥 投入 B ({item.yearText.split(' ')[0]})
                            </button>
                          ))
                        }
                      </div>
                    </div>
                  </div>

                  {/* Reset and verify buttons */}
                  {lvl6ClassifiedBefore.length + lvl6ClassifiedAfter.length === 5 && (
                    <div className="pt-2 text-center space-y-2 font-sans">
                      <button
                        onClick={() => {
                          const correctBefore = ['cake-2', 'cake-4'];
                          const correctAfter = ['cake-5', 'cake-1', 'cake-3'];

                          const isBeforeOk = correctBefore.every(id => lvl6ClassifiedBefore.includes(id)) && lvl6ClassifiedBefore.length === correctBefore.length;
                          const isAfterOk = correctAfter.every(id => lvl6ClassifiedAfter.includes(id)) && lvl6ClassifiedAfter.length === correctAfter.length;

                          if (isBeforeOk && isAfterOk) {
                            setLvl6GameStage('compare');
                            setLvl6CalculatorFeedback(null);
                            playPulseSound(900);
                          } else {
                            playPulseSound(250);
                            setLvl6CalculatorFeedback('❌ 分类错误！提示：元康二年和元康三年皆处于“剥夺祭宗庙祠金”的法限之前，应作为正常解送期归入具有合法性的容器A。而神爵二年、五凤二年、甘露三年等三块金饼，皆是在刘贺遭遇了贬去海昏、丧失了向皇帝面承奉祭天大礼之后在底府无处上缴所存、属于容器B（囤留滞积期）。');
                          }
                        }}
                        className="px-6 py-2.5 bg-gradient-to-r from-amber-600 to-amber-700 text-black font-extrabold text-xs uppercase tracking-wider rounded-lg shadow-lg cursor-pointer transition-transform hover:scale-105 inline-flex items-center gap-1 font-sans"
                      >
                        验证分期结果 <CheckCircle className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}

                  {lvl6CalculatorFeedback && (
                    <div className="p-3 bg-red-950/20 border border-red-500/30 rounded-lg text-xs leading-relaxed text-[#ebd7b5] text-center animate-shake font-sans animate-fade-in">
                      {lvl6CalculatorFeedback}
                    </div>
                  )}
                </div>
              )}

              {/* GAME STAGE: COMPARE */}
              {lvl6GameStage === 'compare' && (
                <div className="space-y-5 animate-fade-in font-sans">
                  <div className="text-center space-y-1 font-sans">
                    <span className="text-[10px] text-emerald-400 font-extrabold uppercase tracking-widest block">✓ 分类正确！金饼历史断代契合无间。</span>
                    <h5 className="text-sm font-bold text-white font-serif">阶段3：对账核销与累计平衡比对</h5>
                    <p className="text-[11px] text-stone-400 max-w-xl mx-auto leading-relaxed">
                      刘贺在遭受贬黜幽禁的 <strong className="text-amber-400">10年</strong> 里（前59年至前49年），按照正常的封邑食户换算，如果能入朝大祀，应届应缴酎金总数理论上约为 <strong className="text-amber-400">10块/年</strong>。
                    </p>
                  </div>

                  <div className="p-5 bg-[#171410] border border-[#c9a96e]/20 rounded-xl space-y-4 font-sans">
                    <span className="text-[10px] text-amber-400 font-mono tracking-widest uppercase block font-bold">对账计算：请输入数据进行校验对账：</span>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Q1 Input */}
                      <div className="space-y-1.5 font-sans">
                        <label className="text-[11px] text-stone-300 block">
                          ① <strong>理论应累积额</strong>：这10年幽禁中，他理论上应当按律上缴的总量（10块/年 乘 10年）是多少？
                        </label>
                        <div className="flex gap-2 font-sans">
                          <input
                            type="text"
                            placeholder="请输入计算结果"
                            value={lvl6InputRequired}
                            onChange={(e) => setLvl6InputRequired(e.target.value)}
                            disabled={lvl6ComparisonSolved}
                            className="bg-black/80 border border-[#c9a96e]/30 rounded px-3 py-1.5 text-xs text-white placeholder-stone-600 focus:outline-none focus:border-amber-500 font-mono flex-grow"
                          />
                          <span className="text-xs text-stone-400 self-center">块</span>
                        </div>
                      </div>

                      {/* Q2 Input */}
                      <div className="space-y-1.5 font-sans">
                        <label className="text-[11px] text-stone-300 block">
                          ② <strong>废侯后实际囤留额</strong>：而在此期间（大封禁期间）未准上缴、实际遗留在其底藏中的纯金金饼是多少块？
                        </label>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            placeholder="请输入计算结果"
                            value={lvl6InputActual}
                            onChange={(e) => setLvl6InputActual(e.target.value)}
                            disabled={lvl6ComparisonSolved}
                            className="bg-black/80 border border-[#c9a96e]/30 rounded px-3 py-1.5 text-xs text-white placeholder-stone-600 focus:outline-none focus:border-amber-500 font-mono flex-grow"
                          />
                          <span className="text-xs text-stone-400 self-center">块</span>
                        </div>
                      </div>
                    </div>

                    {!lvl6ComparisonSolved ? (
                      <div className="pt-2 text-center font-sans">
                        <button
                          onClick={() => {
                            const reqNum = parseInt(lvl6InputRequired.trim(), 10);
                            const actNum = parseInt(lvl6InputActual.trim(), 10);
                            if (reqNum === 100 && actNum === 265) {
                              setLvl6ComparisonSolved(true);
                              setLvl6CalculatorFeedback(null);
                              playPulseSound(960);
                            } else {
                              playPulseSound(250);
                              setLvl6CalculatorFeedback('❌ 数目错漏！提示：请根据题干计算理论累积额（年数×每年应缴量）；对于实际囤留额，请从出土总数（385块）中扣除早期已扣留的120块来推算。');
                            }
                          }}
                          className="px-6 py-2 bg-[#ebd7b5] text-black font-extrabold text-xs tracking-wider rounded-lg hover:bg-white cursor-pointer transition-all uppercase"
                        >
                          核准账盘对账
                        </button>
                      </div>
                    ) : (
                      <div className="mt-4 p-4 border border-emerald-500/30 bg-emerald-950/15 rounded-lg space-y-3 animate-fade-in text-xs leading-relaxed font-serif">
                        <div className="flex items-center gap-1.5 text-emerald-400 font-bold font-sans">
                          <span>🎉 轧账轧平！大汉秘密大对账单：</span>
                        </div>
                        
                        {/* Table block */}
                        <div className="border border-white/5 bg-zinc-950 overflow-hidden rounded-lg font-sans">
                          <table className="w-full text-left text-[11px] border-collapse">
                            <thead>
                              <tr className="bg-[#1c1813] text-stone-400 border-b border-white/5 font-sans">
                                <th className="p-2 border-r border-white/5">大账分类时期</th>
                                <th className="p-2 border-r border-white/5">理论应缴(块)</th>
                                <th className="p-2 border-r border-white/5">刘贺实际持库(块)</th>
                                <th className="p-2">差距结论与权力危机</th>
                              </tr>
                            </thead>
                            <tbody className="text-[#ebd7b5]/90">
                              <tr className="border-b border-white/5 even:bg-white/5">
                                <td className="p-2 border-r border-white/5">削夺奉祖特权前 (早期正常期)</td>
                                <td className="p-2 border-r border-white/5">约 10 块</td>
                                <td className="p-2 border-r border-white/5">120 块</td>
                                <td className="p-2 text-stone-400">超出国家规定法定数量额度近 <strong className="text-amber-400">12倍</strong>！</td>
                              </tr>
                              <tr className="even:bg-[#1a1511]/45">
                                <td className="p-2 border-r border-white/5">政治大封禁后 (10年流放海昏期)</td>
                                <td className="p-2 border-r border-white/5">暂免/免税 100 块</td>
                                <td className="p-2 border-r border-white/5">265 块</td>
                                <td className="p-2 text-emerald-400 font-sans"><strong>被禁上贡！</strong>财富总额远胜列侯极限，来源值得极度关注</td>
                              </tr>
                            </tbody>
                          </table>
                        </div>

                        <p className="text-xs text-[#ebd7b5]/95 leading-relaxed pt-2 font-serif">
                          <strong>计算结果解析：</strong>汉宣帝一笔削去了刘贺参与上坛进金奉典的权力，所以刘贺即便把每一枚金饼打磨到 99.3% 的国标最高成色，也根本无路可以运至长安。
                        </p>
                        
                        <div className="pt-2 text-center font-sans">
                          <button
                            onClick={() => {
                              setLvl6Step(4);
                              playPulseSound(580);
                            }}
                            className="px-6 py-2.5 bg-amber-500 hover:bg-amber-400 text-black font-extrabold text-xs uppercase tracking-wider rounded-lg shadow-lg flex items-center gap-1.5 mx-auto cursor-pointer transition-transform hover:scale-105"
                          >
                            探查时空管理者的第四疑问 <ArrowRight className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    )}

                    {lvl6CalculatorFeedback && (
                      <div className="p-3 bg-red-950/20 border border-red-500/30 rounded-lg text-xs leading-relaxed text-[#ebd7b5] text-center animate-shake font-sans">
                        {lvl6CalculatorFeedback}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* STEP 4: 疑问环节 */}
        {lvl6Step === 4 && (
          <div id="lvl6-step-4" className="bg-[#14120e] border border-[#c9a96e]/30 rounded-xl p-6 md:p-8 space-y-6 shadow-2xl relative animate-fade-in text-left">
            <div className="max-w-2xl mx-auto space-y-6 font-sans">
              <div className="flex items-center gap-3 border-b border-white/5 pb-3">
                <span className="text-2xl">❓</span>
                <div className="font-sans font-bold">
                  <h4 className="text-white font-extrabold text-sm tracking-wide font-serif">第四环节：主探究的核心疑问</h4>
                  <p className="text-[10px] text-stone-400">究竟是反判军饷还是无奈守财？这是一道横跨历史厚墙的学林辩难</p>
                </div>
              </div>

              {/* Paradox card */}
              <div className="p-5 bg-gradient-to-b from-[#251f15] to-[#120f0a] border border-[#c9a96e]/40 rounded-xl space-y-4 font-serif relative overflow-hidden shadow-xl">
                <div className="absolute top-0 right-0 w-32 h-32 bg-[#c9a96e]/5 rounded-full blur-2xl pointer-events-none" />
                <span className="text-4xl block text-amber-400 select-none text-center">⚖️</span>
                <h5 className="text-sm font-bold text-white tracking-widest text-center font-serif">大汉海昏黄金巨储的双向对局：</h5>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs leading-relaxed pt-2 font-serif text-[#ebd7b5]/90">
                  <div className="space-y-1.5 bg-black/40 border-l-2 border-red-500 p-3 rounded-r-lg">
                    <span className="text-[10px] text-red-400 font-sans tracking-wide block font-extrabold font-sans">—— 政治图谋反叛论 ——</span>
                    <p className="font-serif">
                      385 块金饼，重达 115 公斤（现值超一亿元人民币）。一个遭遇废黜、遭到严密监控的列侯，却拼尽府库去熔炉、提炼如此大批量、高纯度的千足金饼。这等反常的财富囤聚，在长安守将御史眼里，只能是图谋招募楚湘死士，伺机作乱复辟的复叛底仓和反汉饷金！
                    </p>
                  </div>

                  <div className="space-y-1.5 bg-black/40 border-l-2 border-emerald-500 p-3 rounded-r-lg font-sans">
                    <span className="text-[10px] text-emerald-400 font-sans tracking-wide block font-extrabold">—— 骨肉无奈哀曲论 ——</span>
                    <p className="font-serif">
                      刘贺作为汉武帝嫡孙、两任昌邑国遗产继承者。他熔黄金提炼至堪入未央天坛的 99.3% 极致，多次在豫章上书宣帝“请求亲自持金归长安宗庙陪祀而恢复族籍”。宣帝一笔拒绝，导致这堆精炼极其卑微、极害怕犯法的贡金卡于大门之外。无法进奉，无法购买商民——它们最后变成泥土里沉默，寂灭的一箱箱赤痛。
                    </p>
                  </div>
                </div>
              </div>

              <div className="text-center pt-2 font-sans">
                <button
                  onClick={() => {
                    setLvl6Step(5);
                    playPulseSound(600);
                  }}
                  className="px-8 py-3 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-extrabold text-xs uppercase tracking-widest rounded-lg shadow-xl cursor-pointer transition-all duration-300 hover:scale-105"
                >
                  向时空伴游展开案件全卷三问大探究 →
                </button>
              </div>
            </div>
          </div>
        )}

        {/* STEP 5: 三问环节 */}
        {lvl6Step === 5 && (
          <div id="lvl6-step-5" className="bg-[#14120e] border border-[#c9a96e]/30 rounded-xl p-6 md:p-8 space-y-6 shadow-2xl relative animate-fade-in text-left">
            <div className="max-w-2xl mx-auto space-y-6">
              <div className="flex items-center gap-3 border-b border-white/5 pb-3 justify-between font-sans">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">💬</span>
                  <div className="font-sans">
                    <h4 className="text-white font-extrabold text-sm tracking-wide font-serif">第五环节：三问质询质问</h4>
                    <p className="text-[10px] text-stone-400">请选择学者最核心的疑虑展开追问，或用白话直接向AI提出疑惑：</p>
                  </div>
                </div>
                <span className="text-[10px] text-amber-400 font-mono font-bold">
                  已咨询: {lvl6QuestionsAsked.length + lvl6CustomAnswers.length} 次
                </span>
              </div>

              {/* Chat Log container */}
              <div className="space-y-4 max-h-[22rem] overflow-y-auto p-4 bg-black/60 rounded-xl border border-white/5 font-sans scrollbar-thin">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-sm shrink-0 animate-pulse">
                    👁️
                  </div>
                  <div className="space-y-1">
                    <span className="text-[9px] text-[#c9a96e] uppercase tracking-wider block font-bold">【时空伴游 · 端木雅音】</span>
                    <div className="bg-amber-950/20 text-[#ebd7b5] p-3 rounded-lg text-xs leading-relaxed max-w-lg border border-amber-500/10 font-serif">
                      “密使阁下，看到这堆累世的黄金，时空律脉也察觉到极为繁复的两难纠结。您可以向我咨询关于大汉税法、刘氏继承权以及汉宣帝的监听意图等大账疑问。”
                    </div>
                  </div>
                </div>

                {lvl6QuestionsAsked.map((idx) => {
                  const qa = lvl6QAs[idx];
                  return (
                    <div key={idx} className="space-y-3 animate-fade-in font-sans">
                      {/* User */}
                      <div className="flex items-start gap-3 justify-end font-sans">
                        <div className="space-y-1 text-right max-w-lg font-sans">
                          <span className="text-[9px] text-stone-400 block">【大汉密使 (您)】</span>
                          <div className="bg-zinc-900 border border-white/5 text-stone-300 p-3 rounded-lg text-xs leading-relaxed text-left">
                            {qa.q}
                          </div>
                        </div>
                        <div className="w-8 h-8 rounded-full bg-stone-800 flex items-center justify-center text-xs shrink-0 select-none">
                          👤
                        </div>
                      </div>

                      {/* Assistant */}
                      <div className="flex items-start gap-3">
                        <div className="w-8 h-8 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-sm shrink-0">
                          👁️
                        </div>
                        <div className="space-y-1">
                          <span className="text-[9px] text-emerald-400 uppercase tracking-widest block font-bold">【时空伴游 · 端木雅音】</span>
                          <div className="bg-emerald-950/20 border border-emerald-500/20 text-[#ebd7b5] p-3 rounded-lg text-xs leading-relaxed max-w-lg font-serif">
                            {qa.a}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}

                {lvl6CustomAnswers.map((item, idx) => (
                  <div key={idx} className="space-y-3 animate-fade-in font-sans">
                    {/* User */}
                    <div className="flex items-start gap-3 justify-end">
                      <div className="space-y-1 text-right max-w-lg block">
                        <span className="text-[9px] text-stone-400 block">【大汉密使 (您)】</span>
                        <div className="bg-zinc-900 border border-white/5 text-stone-300 p-3 rounded-lg text-xs leading-relaxed text-left">
                          {item.q}
                        </div>
                      </div>
                      <div className="w-8 h-8 rounded-full bg-stone-800 flex items-center justify-center text-xs shrink-0">
                        👤
                      </div>
                    </div>

                    {/* Assistant */}
                    <div className="flex items-start gap-3 animate-fade-in">
                      <div className="w-8 h-8 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-sm shrink-0">
                        👁️
                      </div>
                      <div className="space-y-1">
                        <span className="text-[9px] text-emerald-400 uppercase tracking-widest block font-bold">【时空伴游 · 端木雅音】</span>
                        <div className="bg-emerald-950/20 border border-emerald-500/20 text-[#ebd7b5] p-3 rounded-lg text-xs leading-relaxed max-w-lg font-serif">
                          {item.a}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}

                {lvl6AiTyping && (
                  <div className="flex items-start gap-3 animate-pulse font-sans">
                    <div className="w-8 h-8 rounded-full bg-[#c9a96e]/10 border border-[#c9a96e]/20 flex items-center justify-center text-sm shrink-0 animate-spin">
                      ⏳
                    </div>
                    <div className="space-y-1 font-sans">
                      <span className="text-[9px] text-stone-500 block font-bold uppercase">端木雅音正在分析金饼档案微颗粒成分线索...</span>
                      <div className="bg-[#1c1813] text-stone-500 px-3 py-1.5 rounded-lg text-xs">
                        正在剖算三百八十五块金饼的墨书年份细节...
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Choosing Questions Selection Block */}
              <div className="space-y-3 pt-2">
                <span className="text-[10px] text-zinc-400 uppercase tracking-widest block font-sans font-bold text-center">您可以选择询问下列学术疑云：</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 font-sans">
                  {lvl6QAs.map((qa, index) => {
                    const isAsked = lvl6QuestionsAsked.includes(index);
                    return (
                      <button
                        key={index}
                        disabled={isAsked || lvl6AiTyping}
                        onClick={() => {
                          setLvl6QuestionsAsked([...lvl6QuestionsAsked, index]);
                          playPulseSound(620);
                          if (qa.voice) playVoice(qa.voice);
                        }}
                        className={`p-2.5 text-left text-xs border rounded-lg transition-all flex gap-3 items-center cursor-pointer ${
                          isAsked
                            ? 'bg-zinc-950 border-zinc-950 text-stone-500 line-through cursor-not-allowed'
                            : 'bg-black/40 border-white/5 text-stone-300 hover:border-amber-500/30'
                        }`}
                      >
                        <span className="w-4 h-4 rounded bg-[#1c1813] border border-white/5 flex items-center justify-center font-mono text-[9px] text-[#c9a96e] shrink-0 font-bold font-sans">
                          {index + 1}
                        </span>
                        <span className="truncate">{qa.q}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Custom query input */}
                <div className="flex gap-2 pt-2 items-center font-sans">
                  <input
                    type="text"
                    placeholder="或用你自己的话直接质询端木雅音关于黄金的见解..."
                    value={lvl6CustomQuery}
                    onChange={(e) => setLvl6CustomQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleLvl6AskCustomQuery();
                    }}
                    disabled={lvl6AiTyping}
                    className="flex-grow bg-black/70 border border-[#c9a96e]/20 rounded-lg px-3.5 py-2 text-xs focus:outline-none focus:border-amber-500 placeholder-stone-600 font-sans"
                  />
                  <button
                    onClick={handleLvl6AskCustomQuery}
                    disabled={lvl6AiTyping || !lvl6CustomQuery.trim()}
                    className="px-4 py-2 bg-gradient-to-r from-amber-600 to-amber-700 text-black font-extrabold text-xs uppercase tracking-wider rounded-lg shadow cursor-pointer hover:from-amber-500 transition-all font-sans flex items-center gap-1 shrink-0 disabled:opacity-40 disabled:cursor-not-allowed font-sans"
                  >
                    质询助祭
                  </button>
                </div>
              </div>

              {/* Progress to next part */}
              {(lvl6QuestionsAsked.length >= 1 || lvl6CustomAnswers.length >= 1) && (
                <div className="pt-4 text-center font-sans animate-fade-in">
                  <button
                    onClick={() => {
                      setLvl6Step(6);
                      playPulseSound(720);
                    }}
                    className="px-8 py-3 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-extrabold text-xs uppercase tracking-widest rounded-lg shadow-xl cursor-pointer transition-all duration-300 hover:scale-105"
                  >
                    探析完成，前往第六环节：收纳时空证据线索 →
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* STEP 6: 线索选择 */}
        {lvl6Step === 6 && (
          <div id="lvl6-step-6" className="bg-[#14120e] border border-[#c9a96e]/30 rounded-xl p-6 md:p-8 space-y-6 shadow-2xl relative animate-fade-in font-serif text-left animate-fade-in">
            <div className="space-y-4">
              <div className="text-center space-y-1 font-sans">
                <span className="text-[10px] text-amber-400 font-mono tracking-widest uppercase block font-bold">第六环节：密证裁夺与证据永久封缄</span>
                <h4 className="text-sm font-bold text-white tracking-wide font-serif text-center">从大汉黄金高纯囤积中，选择 1 至 3 条存入密存盒：</h4>
                <p className="text-[10px] text-stone-500 font-sans text-center">这些证据是汉家官监的核心佐证，将极大地拨乱终极卷案走向，请慎重权夺</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-3xl mx-auto pt-2 font-sans">
                {level.shards.map((item) => {
                  const isSelected = selectedShards.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        onToggleShard(5, item); // levelIndex is 5 (Level 6)
                        playPulseSound(isSelected ? 300 : 600);
                      }}
                      className={`p-4 border text-left rounded-xl transition-all relative cursor-pointer flex gap-3 items-start group ${
                        isSelected
                          ? 'border-amber-500 bg-[#251f15] text-[#ebd7b5] shadow-lg shadow-amber-500/5'
                          : 'border-white/5 bg-black/30 text-stone-400 hover:border-amber-500/30'
                      }`}
                    >
                      <div className="mt-1 shrink-0">
                        <div className={`w-4 h-4 rounded-full border flex items-center justify-center text-[9px] shrink-0 font-sans ${
                          isSelected ? 'border-amber-500 bg-amber-500 text-black font-extrabold' : 'border-stone-700'
                        }`}>
                          {isSelected ? "✓" : ""}
                        </div>
                      </div>
                      <div className="space-y-1 font-sans">
                        <span className="text-[10px] tracking-widest uppercase block text-amber-400/80 font-bold font-sans">核心线索 #{item.id}</span>
                        <p className="text-xs leading-relaxed text-white/90 font-serif">{item.text}</p>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="pt-4 text-center space-y-3 font-sans animate-fade-in">
                <p className="text-[10px] text-stone-400 text-center">
                  当前已选定秘密证据：<strong className="text-amber-400">{level.shards.filter(s => selectedShards.includes(s.id)).length}</strong> / 3 件
                </p>
                
                {level.shards.filter(s => selectedShards.includes(s.id)).length >= 1 && level.shards.filter(s => selectedShards.includes(s.id)).length <= 3 ? (
                  <button
                    onClick={() => {
                      setLvl6Step(7);
                      playPulseSound(880);
                    }}
                    className="px-6 py-2.5 bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-500 text-black font-extrabold text-xs tracking-wider rounded-lg shadow-lg flex items-center gap-1.5 mx-auto transition-transform hover:scale-105 cursor-pointer font-sans"
                  >
                    归入皇家秘密书箧并铸合时空密件碎片 <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <div className="text-[11px] text-[#ebd7b5]/50 italic text-center block font-serif text-center">
                    请至少选定 1 条、且不多于 3 条关于「海昏纯金与大汉财律」的违制证据以收纳于皇家书箧中
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* STEP 7: 获得密信拼图 */}
        {lvl6Step === 7 && (
          <div id="lvl6-step-7" className="bg-[#14120e] border border-[#c9a96e]/30 rounded-xl p-6 md:p-8 space-y-6 shadow-2xl relative overflow-hidden animate-fade-in text-center font-serif">
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full bg-[#c9a96e]/5 blur-3xl pointer-events-none" />

            <div className="max-w-md mx-auto space-y-6 relative z-10 text-center font-serif">
              <span className="text-4xl block animate-bounce select-none">🪙</span>
              
              <div className="space-y-1.5 text-center font-sans">
                <span className="text-[10px] text-amber-400 font-extrabold uppercase font-mono tracking-[0.2em] block">
                  —— 关关挑战完成 ——
                </span>
                <h4 className="text-base font-bold text-white tracking-widest font-serif">
                  恭喜密使！荣获时空密物碎片 · 第六枚
                </h4>
              </div>

              {/* Shard visual */}
              <div className="group relative w-48 h-48 mx-auto rounded-xl border border-[#c9a96e]/40 bg-[#16120e] p-2 flex items-center justify-center shadow-2xl transition-transform duration-500 hover:rotate-3 font-sans">
                <div className="absolute inset-0 bg-gradient-to-br from-[#c9a96e]/10 to-transparent rounded-xl animate-pulse" />
                
                <div className="text-center space-y-2 select-none">
                  <span className="text-sm font-bold font-mono text-[#c9a96e] uppercase tracking-widest block">PIECE 06 / 09</span>
                  <div className="w-16 h-16 border-2 border-dashed border-[#c9a96e]/40 flex items-center justify-center rounded-lg mx-auto bg-black/40 rotate-45 transform group-hover:scale-110 transition-transform bg-amber-500/10">
                    <span className="text-2xl -rotate-45 block">🪙</span>
                  </div>
                  <span className="text-xs text-white/90 font-serif tracking-widest block pt-2">第六块：大汉金饼</span>
                  <span className="text-[10px] text-emerald-400/90 font-sans block font-bold font-sans">【西汉万两纯金档案已封缄】</span>
                </div>
              </div>

              <div className="p-4 bg-[#1a1712] border border-amber-500/10 rounded-xl space-y-2 text-left text-xs leading-relaxed font-serif">
                <span className="text-[9px] text-amber-400 font-extrabold uppercase font-mono tracking-widest block font-sans">【主上承秘司御印】</span>
                <p className="text-[#ebd7b5]/90 leading-relaxed text-xs">
                  “至金至纯，难越朝门。那一万大钱、千两黄金，在刘贺无声地触碰中，不仅没有引得豫章的铁骑反叛，反而随一具被废退之骨化为了海昏红土里的沉金长叹。第六封密信已完美存档。”
                </p>
                <div className="text-emerald-400/90 leading-relaxed text-xs pt-2 border-t border-white/5 flex flex-col gap-1 font-sans">
                  <span className="font-bold flex items-center gap-1 text-xs text-[#ebd7b5]">🔊 伴游声音引语：</span>
                  <p className="text-[11px] leading-relaxed text-stone-300 font-serif">
                    <span className="inline-flex items-center gap-1"><img src="/time_manager.png" alt="AI" className="w-4 h-4 rounded-full" />时空管理者：</span>‘金饼看完了，但黄金展区似乎还有别的东西——金光闪闪的不止圆饼，好像还有一些奇特形状的马蹄金，让我们移步前往2楼2号展台去勘查荣耀大武帝赐金吧！’
                  </p>
                </div>
              </div>

              <div className="pt-2 font-sans text-center animate-pulse">
                <button
                  onClick={onFinishLevel}
                  className="px-8 py-3 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-extrabold text-xs uppercase tracking-widest rounded-lg shadow-xl inline-flex items-center gap-1.5 cursor-pointer transition-all duration-300 hover:scale-105 active:scale-95"
                >
                  进阶第七关口：白麟之金，荣耀光华！ <ArrowRight className="w-4.5 h-4.5" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  // Auto scroll to top upon step change for excellent UX
  useEffect(() => {
    const mainContainer = document.querySelector('main');
    if (mainContainer) {
      setTimeout(() => {
        mainContainer.scrollTo({
          top: 0,
          behavior: 'smooth'
        });
      }, 50);
    }
    setShowHintBox(false);
    setScanProgress(0);
  }, [subStep, levelIndex, lvl1Step, lvl2Step, lvl3Step, lvl4Step, lvl5Step]);

  // Smoothly scroll down to reveal newly unlocked stages or dialogs for incredible guided progression
  useEffect(() => {
    const mainContainer = document.querySelector('main');
    if (mainContainer) {
      setTimeout(() => {
        mainContainer.scrollTo({
          top: mainContainer.scrollHeight,
          behavior: 'smooth'
        });
      }, 200); // 200ms delay ensures DOM element insertion/transition has completed
    }
  }, [
    lvl1TimelineCorrect,
    lvl2PuzzleCorrect,
    lvl3PuzzleCorrect,
    lvl1Scanned1, lvl1Scanned2,
    lvl2Scanned1, lvl2Scanned2, lvl2Scanned3,
    lvl3Scanned1,
    lvl4Step,
    lvl5Step,
    lvl5CorrectCount,
    lvl5IsFinished,
    lvl5Feedback,
    lvl1QuestionsAsked.length,
    lvl2QuestionsAsked.length,
    lvl3QuestionsAsked.length,
    lvl4QuestionsAsked.length,
    lvl5QuestionsAsked.length,
    lvl1CustomAnswers.length,
    lvl2CustomAnswers.length,
    lvl3CustomAnswers.length,
    lvl4CustomAnswers.length,
    lvl5CustomAnswers.length,
    selectedShards.length
  ]);

  // Synergize and stop camera on levelIndex or subStep change
  useEffect(() => {
    return () => {
      if (cameraStream) {
        cameraStream.getTracks().forEach(track => track.stop());
      }
    };
  }, [cameraStream, levelIndex, subStep]);

  // Synced synth tones for radar pulses
  const playPulseSound = (freq: number) => {
    try {
      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContext) return;
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.25);
    } catch (e) {}
  };

  // Open User Camera Feed
  const startArCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 400 }, height: { ideal: 400 } }
      });
      setCameraStream(stream);
      setHasCamera(true);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play().catch(() => {});
      }
    } catch (err) {
      console.warn("Real device camera unavailable or blocked, rendering archaeological fallback matrix view.", err);
      setHasCamera(false);
    }
  };

  const stopArCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop());
      setCameraStream(null);
    }
    setHasCamera(false);
  };

  // Canvas drawing loop for AR scanner visualization
  useEffect(() => {
    if (!isScanning) {
      stopArCamera();
      return;
    }

    startArCamera();

    let animId: number;
    const canvas = canvasRef.current;
    
    // Matrix fallback digital items (ancient seal glyph characters running down)
    const codes = ["印", "贺", "昌", "鼎", "金", "儒", "简", "使", "未央", "海昏", "皇", "玺", "契"];
    const particles = Array.from({ length: 30 }).map(() => ({
      x: Math.random() * 400,
      y: Math.random() * 400,
      speed: Math.random() * 1.5 + 0.8,
      char: codes[Math.floor(Math.random() * codes.length)]
    }));

    const renderLoop = () => {
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const w = canvas.width = 400;
      const h = canvas.height = 400;
      const cx = w / 2;
      const cy = h / 2;
      const radius = 115;

      ctx.clearRect(0, 0, w, h);

      // 1. Draw web camera viewport or starry digital laser landscape fallback
      const video = videoRef.current;
      if (hasCamera && video && video.readyState >= 2) {
        ctx.save();
        ctx.drawImage(video, 0, 0, w, h);
        ctx.restore();

        // High gloss ancient amber gold tint filter overlay
        ctx.fillStyle = 'rgba(20, 17, 13, 0.45)';
        ctx.fillRect(0, 0, w, h);
      } else {
        // Starry laser holographic radar grid fallback if no web camera exists
        ctx.fillStyle = '#0b0907';
        ctx.fillRect(0, 0, w, h);

        // Radar coordinate cells grid
        ctx.strokeStyle = 'rgba(201, 169, 110, 0.12)';
        ctx.lineWidth = 1;
        for (let i = 0; i < w; i += 32) {
          ctx.beginPath();
          ctx.moveTo(i, 0); ctx.lineTo(i, h);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(0, i); ctx.lineTo(w, i);
          ctx.stroke();
        }

        // Draw animated dust particles descending (representing historical atoms)
        ctx.fillStyle = 'rgba(201, 169, 110, 0.28)';
        ctx.font = '10px "KaiTi", "STKaiti", serif';
        particles.forEach(p => {
          p.y += p.speed;
          if (p.y > h) p.y = 0;
          ctx.fillText(p.char, p.x, p.y);
        });
      }

      // Draw level icon in the center (representing target structure projection)
      ctx.fillStyle = 'rgba(20, 18, 14, 0.6)';
      ctx.beginPath();
      ctx.arc(cx, cy, 55, 0, Math.PI * 2);
      ctx.fill();

      // Removed emoji drawing since we overlay HTML image element over canvas

      // 2. Rotating holographic compass rings
      const time = Date.now() * 0.002;

      // Outer imperial measurement ring
      ctx.strokeStyle = 'rgba(201, 169, 110, 0.6)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.stroke();

      // Rotating dashed energy orbit
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.4)';
      ctx.lineWidth = 1;
      ctx.setLineDash([5, 8]);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(time * 0.25);
      ctx.beginPath();
      ctx.arc(0, 0, radius + 15, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      ctx.setLineDash([]); // clear dash

      // Inner tech coordinates ring
      ctx.strokeStyle = 'rgba(6, 182, 212, 0.4)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, radius - 25, 0, Math.PI * 2);
      ctx.stroke();

      // 3. Radial sweep neon laser
      const angle = (scanProgress * 3.6 * Math.PI) / 180;
      ctx.strokeStyle = '#c9a96e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius);
      ctx.stroke();

      // Draw target lock border brackets corner
      ctx.strokeStyle = '#e8d5a3';
      ctx.lineWidth = 2.5;
      const bsz = 14;
      // top-left
      ctx.beginPath();
      ctx.moveTo(cx - radius + bsz, cy - radius);
      ctx.lineTo(cx - radius, cy - radius);
      ctx.lineTo(cx - radius, cy - radius + bsz);
      ctx.stroke();
      // top-right
      ctx.beginPath();
      ctx.moveTo(cx + radius - bsz, cy - radius);
      ctx.lineTo(cx + radius, cy - radius);
      ctx.lineTo(cx + radius, cy - radius + bsz);
      ctx.stroke();
      // bottom-left
      ctx.beginPath();
      ctx.moveTo(cx - radius + bsz, cy + radius);
      ctx.lineTo(cx - radius, cy + radius);
      ctx.lineTo(cx - radius, cy + radius - bsz);
      ctx.stroke();
      // bottom-right
      ctx.beginPath();
      ctx.moveTo(cx + radius - bsz, cy + radius);
      ctx.lineTo(cx + radius, cy + radius);
      ctx.lineTo(cx + radius, cy + radius - bsz);
      ctx.stroke();

      // Calibration coordinates
      ctx.fillStyle = '#e8d5a3';
      ctx.font = 'bold 9px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`北纬: ${(28.682 + Math.sin(time * 0.5) * 0.002).toFixed(4)}°`, cx - radius + 5, cy + radius - 16);
      ctx.fillText(`东经: ${(115.891 + Math.cos(time * 0.5) * 0.002).toFixed(4)}°`, cx - radius + 5, cy + radius - 5);

      ctx.textAlign = 'right';
      ctx.fillText(`时空偏移: -2088年`, cx + radius - 5, cy + radius - 16);
      ctx.fillText(`精扫频率: ${(91.5 + Math.sin(time) * 0.2).toFixed(2)}兆赫`, cx + radius - 5, cy + radius - 5);

      // Mapping percentage dial
      ctx.textAlign = 'center';
      if (scanProgress < 100) {
        ctx.fillStyle = '#f59e0b';
        ctx.font = 'bold 11px monospace';
        ctx.fillText(`[ 解码大汉秘印物象中: ${scanProgress}% ]`, cx, cy - radius - 20);
      } else {
        ctx.fillStyle = '#10b981';
        ctx.font = 'bold 12px monospace';
        ctx.fillText('[ 极密物像解锁锚定完毕 ]', cx, cy - radius - 20);
      }

      animId = requestAnimationFrame(renderLoop);
    };

    renderLoop();

    return () => {
      cancelAnimationFrame(animId);
      stopArCamera();
    };
  }, [isScanning, hasCamera, scanProgress]);

  // Handle high-precision simulated AR scan
  const handleStartScan = () => {
    setIsScanning(true);
    setScanProgress(0);
    playPulseSound(580);
    
    let current = 0;
    const interval = tribeInterval();
    
    function tribeInterval() {
      return setInterval(() => {
        current += Math.floor(Math.random() * 8) + 6;
        if (current >= 100) {
          current = 100;
          clearInterval(interval);
          playPulseSound(880); // Success lock bell
          setTimeout(() => {
            setIsScanning(false);
            setScanCompleted(true);
            setSubStep('info');
          }, 600);
        } else {
          playPulseSound(400 + current * 3.5); // Frequency sweeping up
        }
        setScanProgress(current);
      }, 130);
    }
  };

  const handleNextSubStep = () => {
    if (subStep === 'info') setSubStep('puzzle');
    else if (subStep === 'puzzle') setSubStep('shards');
    else if (subStep === 'shards') setSubStep('chat');
    else if (subStep === 'chat') {
      onFinishLevel();
    }
  };

  const handlePrevSubStep = () => {
    if (subStep === 'info') setSubStep('discover');
    else if (subStep === 'puzzle') setSubStep('info');
    else if (subStep === 'shards') setSubStep('puzzle');
    else if (subStep === 'chat') setSubStep('shards');
  };

  useEffect(() => {
    if (levelIndex !== 6 || lvl7Step !== 3 || lvl7MinerSolved) return;

    const interval = setInterval(() => {
      if (lvl7HookStatus === 'swinging') {
        setLvl7HookAngle(prev => {
          let next = prev + lvl7SwingDir * 3;
          if (next >= 60) {
            next = 60;
            setLvl7SwingDir(-1);
          } else if (next <= -60) {
            next = -60;
            setLvl7SwingDir(1);
          }
          return next;
        });
      } else if (lvl7HookStatus === 'extending') {
        setLvl7HookLength(prev => {
          const next = prev + 8;
          // compute claw tip
          const rad = (lvl7HookAngle * Math.PI) / 180;
          const tipX = 200 + Math.sin(rad) * next;
          const tipY = 20 + Math.cos(rad) * next;

          // Check collisions with items that haven't been grabbed
          let hitAnything = false;
          for (let i = 0; i < lvl7Targets.length; i++) {
            const target = lvl7Targets[i];
            if (target.grabbed) continue;

            const dist = Math.sqrt((tipX - target.x) ** 2 + (tipY - target.y) ** 2);
            if (dist < target.radius) {
              hitAnything = true;
              if (i === lvl7GrabOrderedCount) {
                // correct grab!
                setLvl7HookStatus('grabbing');
                setLvl7GrabbingIndex(i);
                setLvl7MinerFeedback(`✓ 成功抓取「${target.name}」！正在火速拉回！`);
                playPulseSound(580);
              } else if (i > 2) {
                // grabbed an obstacle!
                setLvl7HookStatus('grabbing');
                setLvl7GrabbingIndex(i);
                setLvl7MinerFeedback(`⚠️ 抓到了又重又费力的【${target.name}】！`);
                playPulseSound(180);
              } else {
                // wrong order!
                setLvl7HookStatus('retracting');
                let errText = '';
                if (i === 1) {
                  errText = `❌ 等级未合！中层「麟趾金」赏赐规格次于最上层，必须先抓取最上层的「马蹄金」（皇帝最高特赏物）！`;
                } else if (i === 2) {
                  errText = `❌ 等级未合！下层「普通金饼」仅为普通资具，必须按‘上→中→下’（马蹄金→麟趾金→普通金饼）次序依次抓取！`;
                }
                setLvl7MinerFeedback(errText);
                playPulseSound(180);
              }
              break;
            }
          }

          // if reached edge of 400x320 area
          if (!hitAnything && (tipX < 0 || tipX > 400 || tipY > 320 || next > 310)) {
            setLvl7HookStatus('retracting');
          }

          return next;
        });
      } else if (lvl7HookStatus === 'grabbing') {
        setLvl7HookLength(prev => {
          const currentGrabbing = lvl7GrabbingIndex;
          let speed = 6;
          if (currentGrabbing !== null && currentGrabbing > 2) {
            speed = lvl7Targets[currentGrabbing].type === 'heavy_rock' ? 1.5 : 3.5;
          }
          const next = prev - speed; // Slower retrieval with weight
          if (next <= 0) {
            if (currentGrabbing !== null) {
              setLvl7Targets(prevTargets => {
                const updated = [...prevTargets];
                updated[currentGrabbing].grabbed = true;
                return updated;
              });
              
              if (currentGrabbing < 3) {
                const nextCount = lvl7GrabOrderedCount + 1;
                setLvl7GrabOrderedCount(nextCount);
                playPulseSound(880);

                if (nextCount === 3) {
                  setLvl7MinerSolved(true);
                  setLvl7MinerFeedback("👑 天马至金，三层悉数归位！全部抓取任务通关！");
                } else if (nextCount === 1) {
                  setLvl7MinerFeedback("✓ 马蹄金拉回！接下来请对准并抓取中层【麟趾金】。");
                } else if (nextCount === 2) {
                  setLvl7MinerFeedback("✓ 麟趾金拉回到位！最后请抓取下层的【普通金饼】。");
                }
              } else {
                setLvl7MinerFeedback(`丢弃了无用的【${lvl7Targets[currentGrabbing].name}】。继续抓取！`);
                playPulseSound(200);
              }
            }
            setLvl7GrabbingIndex(null);
            setLvl7HookStatus('swinging');
            return 0;
          }

          // Put grabbed item at hook tip positions so it moves dynamically
          if (lvl7GrabbingIndex !== null) {
            const rad = (lvl7HookAngle * Math.PI) / 180;
            const tipX = 200 + Math.sin(rad) * next;
            const tipY = 20 + Math.cos(rad) * next;
            setLvl7Targets(prev => {
              const updated = [...prev];
              updated[lvl7GrabbingIndex].currentX = tipX;
              updated[lvl7GrabbingIndex].currentY = tipY;
              return updated;
            });
          }

          return next;
        });
      } else if (lvl7HookStatus === 'retracting') {
        setLvl7HookLength(prev => {
          const next = prev - 10;
          if (next <= 0) {
            setLvl7HookStatus('swinging');
            return 0;
          }
          return next;
        });
      }
    }, 35);

    return () => clearInterval(interval);
  }, [levelIndex, lvl7Step, lvl7HookStatus, lvl7HookAngle, lvl7SwingDir, lvl7Targets, lvl7GrabOrderedCount, lvl7GrabbingIndex, lvl7MinerSolved]);

  const renderCustomLevel7 = () => {
    return (
      <div className="w-full max-w-4xl mx-auto space-y-6 animate-fade-in relative font-sans">
        {/* Step Checkpoint Navbar HUD */}
        <div className="w-full bg-[#1c1813]/90 border border-[#c9a96e]/30 rounded-xl p-3 sm:p-4 text-center relative overflow-hidden shadow-xl">
          <div className="absolute top-0 right-0 p-1 bg-[#c9a96e]/10 border-l border-b border-[#c9a96e]/20 text-[9px] font-mono text-[#c9a96e] uppercase tracking-widest hidden sm:block">
            大汉武帝 皇帝天马之赐
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 font-serif">
            <div className="text-left font-sans">
              <span className="text-[10px] text-[#c9a96e]/80 uppercase tracking-widest font-sans font-bold block animate-pulse">
                时空探索 · 第七关马蹄金/麟趾金
              </span>
              <h3 className="text-sm sm:text-base md:text-lg font-bold text-white tracking-wider flex items-center gap-2 font-serif">
                <span className="text-[#c9a96e]">🐴</span> 政治地位 — 褭蹏金（马蹄金）· 麟趾金（二楼2号位）
              </h3>
            </div>
            {/* Step badges */}
            <div className="flex flex-wrap items-center gap-1 justify-center sm:justify-end font-sans">
              {[1, 2, 3, 4, 5, 6, 7].map((num) => {
                const stepLabels = ["导言", "实扫", "探金", "理问", "五问", "存证", "漆画"];
                const isCurrent = lvl7Step === num;
                const isPassed = lvl7Step > num;
                return (
                  <button
                    key={num}
                    onClick={() => {
                      if (num < lvl7Step) setLvl7Step(num);
                    }}
                    disabled={num > lvl7Step}
                    className={`text-[10px] px-2 py-0.5 rounded transition-all flex items-center gap-1 ${
                      isCurrent
                        ? 'bg-amber-500 text-black font-extrabold shadow-md cursor-pointer'
                        : isPassed
                          ? 'bg-emerald-950/40 border border-emerald-900/60 text-emerald-400 font-medium hover:bg-emerald-950/60 cursor-pointer'
                          : 'bg-[#1c1813] border border-white/5 text-stone-500 opacity-50 cursor-not-allowed'
                    }`}
                  >
                    <span>{num}</span>
                    <span>{stepLabels[num - 1]}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* STEP 1: AI引导寻物 */}
        {lvl7Step === 1 && (
          <div id="lvl7-step-1" className="bg-[#14120e] border border-[#c9a96e]/30 rounded-xl p-6 md:p-8 space-y-6 shadow-2xl relative animate-fade-in text-left font-serif">
            <div className="max-w-2xl mx-auto space-y-6">
              <div className="flex items-center gap-3 border-b border-white/5 pb-3">
                <span className="text-2xl">🐴</span>
                <div className="font-sans">
                  <h4 className="text-white font-extrabold text-sm tracking-wide font-serif font-bold">第一环节：AI语音引导寻物</h4>
                  <p className="text-[10px] text-stone-400">移步二楼2号位“金色海昏——堆金聚币展区”</p>
                </div>
              </div>

              {/* Character dialog bubble */}
              <div className="flex items-start gap-4 font-sans">
                <div className="w-12 h-12 rounded-full bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-2xl shrink-0">
                  👁️
                </div>
                <div className="space-y-2 flex-grow">
                  <span className="text-[10px] text-amber-400 font-extrabold uppercase tracking-wide block animate-pulse font-sans">【时空伴游 · 端木雅音】</span>
                  <div className="bg-amber-950/20 border border-amber-500/10 text-[#ebd7b5] p-4 rounded-xl text-xs sm:text-sm font-serif leading-relaxed relative">
                    <div className="absolute -top-2 left-6 w-0 h-0 border-x-4 border-x-transparent border-b-[8px] border-b-amber-950/25" />
                    “金圆如饼记录着酎金制度的夺回。而在这些真金堆中，还有更令未央大殿感到心头猛颤的圣物——带有麒麟与天马神瑞的御制马蹄金和麟趾金。请密使移步前往2楼金色海昏展区2号展位黄金展柜。在这片金色光辉前，倾听那神异金币背后的政治绝响。”
                  </div>

                  <div id="voice-control-l7" className="mt-2 flex items-center justify-between bg-amber-500/5 px-3 py-1.5 border border-amber-500/10 rounded-lg">
                    <div className="flex items-center gap-1.5">
                      <div className={`w-1.5 h-1.5 rounded-full ${currentlySpeakingText ? 'bg-emerald-500 animate-pulse' : 'bg-stone-600'}`} />
                      <span className="text-[10px] text-stone-400 font-sans">
                        {currentlySpeakingText ? '🔊 AI讲解播音中...' : '🔇 语音播音暂停'}
                      </span>
                    </div>
                    <button
                      onClick={() => {
                        playPulseSound(450);
                        if (currentlySpeakingText) {
                          stopVoice();
                        } else {
                          playVoice(`金圆如饼记录着酎金制度的夺回。而在这些真金堆中，还有更令未央大殿感到心头猛颤的圣物——带有麒麟与天马神瑞的御制马蹄金和麟趾金。请密使移步前往2楼金色海昏展区2号展位黄金展柜。在这片金色光辉前，倾听那神异金币背后的政治绝响。`);
                        }
                      }}
                      className="px-2 py-0.5 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 rounded text-[9.5px] text-amber-300 font-bold cursor-pointer transition-colors font-sans"
                    >
                      {currentlySpeakingText ? '停止' : '播放'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Clue Hint for Level 7 Step 1 */}
              <div className="p-4 bg-stone-900/60 border border-[#c9a96e]/15 rounded-xl space-y-3 font-sans text-left">
                <div className="flex justify-between items-center">
                  <div className="text-xs">
                    <span className="font-bold text-[#c9a96e] block font-serif">🏛️ 游玩场景：金色海昏 · 马蹄天马</span>
                    <span className="text-[10px] text-stone-500 block">位置：2F 金色海昏展区2号展位黄金展柜</span>
                  </div>
                  <button
                    onClick={() => {
                      setLvl7HintRequested(!lvl7HintRequested);
                      playPulseSound(500);
                    }}
                    className="px-2.5 py-1 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] rounded font-bold cursor-pointer transition-colors shrink-0 font-sans"
                  >
                    {lvl7HintRequested ? '收起提示 ✕' : '💡 获取寻找线索提示'}
                  </button>
                </div>

                {lvl7HintRequested && (
                  <div id="lvl7-hint-box" className="p-3 bg-amber-500/5 border border-dashed border-amber-500/20 rounded-lg text-xs leading-relaxed text-[#ebd7b5] animate-fade-in font-serif">
                    <p className="font-bold text-amber-400">📍 马蹄金与麟趾金寻找线索小笺：</p>
                    <p>【物像特征】：在2楼金色海昏展区2号位黄金展柜中，陈列着奇特马蹄形状 and 麒麟脚趾形状的精美金器。请对其金身下部的“马衔神兽”与底部压印的“上”、『天馬』、『麟』等尊荣刻字进行细节拍照核实，启动酎金绝响断代判定。</p>
                  </div>
                )}
              </div>

              {/* Artifact graphic */}
              <div className="aspect-[21/9] rounded-xl border border-white/5 bg-[#12100e] overflow-hidden relative flex items-center justify-center p-4">
                <div className="absolute inset-0 bg-gradient-to-br from-amber-500/10 to-transparent z-0" />
                <div className="relative z-10 text-center space-y-2 font-sans animate-pulse">
                  <span className="text-4xl block select-none">🐴</span>
                  <span className="text-xs text-stone-300 font-serif block font-semibold">2F 金色海昏 · 堆金聚币展区（2号位）黄金展区</span>
                </div>
              </div>

              <div className="text-center pt-2 font-sans">
                <button
                  onClick={() => {
                    setLvl7Step(2);
                    playPulseSound(580);
                  }}
                  className="px-8 py-3 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-extrabold text-xs uppercase tracking-widest rounded-lg shadow-xl cursor-pointer transition-all duration-300 hover:scale-102"
                >
                  我已到达展柜（2号位），准备拍照讲解 →
                </button>
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: 拍照讲解 */}
        {lvl7Step === 2 && (
          <div id="lvl7-step-2" className="bg-[#14120e] border border-[#c9a96e]/30 rounded-xl p-6 md:p-8 space-y-6 shadow-2xl relative animate-fade-in text-left">
            <div className="max-w-3xl mx-auto space-y-6">
              <div className="flex items-center gap-3 border-b border-white/5 pb-3 justify-between font-sans">
                <div className="flex items-center gap-3">
                  <img src="/gold_hoof.png" alt="麟趾金" className="w-10 h-10 object-contain drop-shadow-[0_0_8px_rgba(255,200,0,0.5)]" />
                  <div className="font-sans">
                    <h4 className="text-white font-extrabold text-sm tracking-wide font-serif">第二环节：实物扫描与汉武帝恩赐讲解</h4>
                    <p className="text-[10px] text-stone-400">热点A：拍照对准展柜中的马蹄金/麟趾金进行时空鉴定</p>
                  </div>
                </div>
              </div>

              {/* Photo snap AR viewport */}
              <div className="relative aspect-[16/10] bg-black rounded-xl border border-white/10 overflow-hidden flex flex-col items-center justify-center">
                {lvl7Scanned ? (
                  <div className="absolute inset-0 flex flex-col justify-between p-4 z-20 overflow-y-auto no-scrollbar">
                    <div className="p-3 bg-black/85 rounded-lg border border-[#c9a96e]/20 max-w-2xl mx-auto space-y-2 mt-2 animate-fade-in">
                      <span className="text-[10px] text-amber-400 font-extrabold uppercase tracking-widest font-sans block font-bold">📡 汉家少府皇家秘典 · 录入档案</span>
                      <h5 className="text-xs sm:text-sm font-bold text-white font-serif">褭蹏金（马蹄金）与麟趾金套件 (海昏出王级大藏)</h5>
                      <div className="text-[11px] text-[#ebd7b5] leading-relaxed space-y-2 font-serif">
                        <p>• <strong>褭蹏金（马蹄金）</strong>：马蹄形黄金铸块，汉武帝太始二年（前95年）为纪念获得大宛天马而铸造，属昭荣御赐之首。</p>
                        <p>• <strong>麟趾金</strong>：麒麟趾形黄金铸块，与马蹄金同期铸造，用于赏赐诸侯王和重臣。</p>
                        <p>• <strong>荣誉纪念</strong>：这两种金器不是流通货币，而是汉武帝特制的“纪念金币”——实际上是一种荣誉象征。</p>
                        <p>• <strong>数量冠汉墓之最</strong>：海昏侯墓出土马蹄金48块、麟趾金25块，数量之多为已发现汉代墓葬之最。</p>
                        <p className="text-amber-300">💡 关键信息：马蹄金和麟趾金是汉武帝赏赐给诸侯王的——这意味着它们最初是赏赐给刘贺的父亲昌邑哀王刘髆，而后传给刘贺的。</p>
                      </div>
                    </div>

                    <div className="text-center py-2 shrink-0">
                      <button
                        onClick={() => {
                          setLvl7Step(3);
                          playPulseSound(580);
                        }}
                        className="px-6 py-2 bg-emerald-600 hover:bg-emerald-500 font-semibold text-xs tracking-wider text-black rounded-lg shadow-md cursor-pointer inline-flex items-center gap-1 font-sans font-bold"
                      >
                        开始互动解谜 —— 释放钩爪抓取金币 <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ) : null}

                {!lvl7Scanned ? (
                  <div className="space-y-4 text-center z-10 p-6">
                    <div className="flex gap-4 justify-center items-end mb-2">
                      <img src="/gold_cake.png" alt="金饼" className="w-16 h-16 object-contain drop-shadow-[0_0_12px_rgba(255,200,0,0.6)] animate-bounce" style={{animationDelay:'0ms'}} />
                      <img src="/gold_hoof.png" alt="麟趾金" className="w-14 h-14 object-contain drop-shadow-[0_0_12px_rgba(255,200,0,0.6)] animate-bounce" style={{animationDelay:'200ms'}} />
                      <img src="/gold_shoe.png" alt="马蹄金" className="w-16 h-16 object-contain drop-shadow-[0_0_12px_rgba(255,200,0,0.6)] animate-bounce" style={{animationDelay:'400ms'}} />
                    </div>
                    <p className="text-xs text-stone-400 font-mono">
                      {lvl7Scanning ? "正在全息穿透摄影，测绘马蹄麒麟纹金..." : "对准2号展示黄金，启动全息时间对偶测绘"}
                    </p>
                    
                    {lvl7Scanning ? (
                      <div className="w-64 mx-auto space-y-2 font-sans">
                        <div className="flex justify-between text-[10px] text-amber-400 font-bold">
                          <span>全息断代摄影中...</span>
                          <span>{lvl7ScanProgress}%</span>
                        </div>
                        <div className="w-full bg-stone-900 rounded-full h-1.5 overflow-hidden">
                          <div className="bg-amber-500 h-full transition-all duration-100" style={{ width: `${lvl7ScanProgress}%` }} />
                        </div>
                      </div>
                    ) : (
                      <button
                        onClick={runLvl7CameraScan}
                        className="px-6 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 text-black font-extrabold text-xs uppercase tracking-widest rounded-lg flex items-center gap-1.5 mx-auto transition-transform hover:scale-105 cursor-pointer font-sans"
                      >
                        ⚡ 触碰快门快摄
                      </button>
                    )}
                  </div>
                ) : null}

                {/* Classic camera viewfinder borders */}
                <div className="absolute top-4 left-4 w-6 h-6 border-l-2 border-t-2 border-amber-500/40 pointer-events-none" />
                <div className="absolute top-4 right-4 w-6 h-6 border-r-2 border-t-2 border-amber-500/40 pointer-events-none" />
                <div className="absolute bottom-4 left-4 w-6 h-6 border-l-2 border-b-2 border-amber-500/40 pointer-events-none" />
                <div className="absolute bottom-4 right-4 w-6 h-6 border-r-2 border-b-2 border-amber-500/40 pointer-events-none" />
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: 黄金矿工小游戏 */}
        {lvl7Step === 3 && (
          <div id="lvl7-step-3" className="bg-[#14120e] border border-[#c9a96e]/30 rounded-xl p-6 md:p-8 space-y-6 shadow-2xl relative animate-fade-in text-left font-serif">
            <div className="max-w-3xl mx-auto space-y-6">
              <div className="flex items-center gap-3 border-b border-white/5 pb-3 justify-between">
                <div className="flex items-center gap-2.5 font-sans">
                  <span className="text-2xl select-none">🎮</span>
                  <div>
                    <h4 className="text-white font-extrabold text-sm tracking-wide font-serif font-bold">第三环节：金器矿工 & 规制定级推演</h4>
                    <p className="text-[10px] text-stone-400">热点B：按‘上层马蹄金 → 中层麟趾金 → 下层普通金饼’规制尊卑，依次发射钩爪抓取</p>
                  </div>
                </div>
              </div>

              <div className="flex justify-between items-center bg-black/30 p-2.5 rounded-lg border border-amber-500/10 font-sans">
                <span className="text-[10px] text-stone-400">若在发射钩钩、黄金矿工拉取或规则尊卑顺序遇到困难，可获取汉代黄金线索：</span>
                <button
                  onClick={() => {
                    setLvl7GameHintRequested(!lvl7GameHintRequested);
                    playPulseSound(500);
                  }}
                  className="px-2.5 py-1 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] rounded font-bold cursor-pointer transition-colors shrink-0"
                >
                  {lvl7GameHintRequested ? '收起提示 ✕' : '💡 获取寻找线索提示'}
                </button>
              </div>

              {lvl7GameHintRequested && (
                <div id="lvl7-game-hint" className="p-3 bg-amber-500/5 border border-dashed border-amber-500/20 rounded-lg text-xs leading-relaxed text-[#ebd7b5] animate-fade-in font-serif space-y-1 font-sans">
                  <p className="font-bold text-amber-400">🔍 帝王赐贡与黄金矿工抓取小笺：</p>
                  <p><strong>1. 三层定尊卑</strong>：马蹄金（天马之吉）代表极高帝王封赏，置于【最上层】；麟趾金（瑞兽麒麟）代表宗室祥瑞，置于【中层】；普通金饼（汉朝纳租酎金）数量最多最为质朴，置于【最下层】；</p>
                  <p><strong>2. 矿工操作要领</strong>：按下方的【发射钩爪（或空格键/直接点击下方摇杆）】按钮，钩爪线会按一定角度（-65度到65度）来回摆动。当钩头指向 <strong>最上层 (马蹄金)</strong> 时发射，抓起它。再等待其摆至 <strong>中层 (麟趾金)</strong> 方向时再次发射。最后是 <strong>最下层 (中央金饼)</strong>。必须严格按照上中下尊卑定级进行抓取，不可错乱规制！</p>
                </div>
              )}

              {/* Game board */}
              <div className="w-full max-w-[420px] mx-auto space-y-4">
                <div className="bg-[#1a1510] border border-amber-500/20 p-3 rounded-lg text-[11px] leading-relaxed text-stone-300 font-sans">
                  <strong>⭐ 游戏规则</strong>：屏幕出现三层金器：上层（马蹄金）、中层（麟趾金）、下层（普通金饼）。玩家操控钩爪，按<strong>“上→中→下”</strong>的顺序依次抓取三层的金器。每层抓取成功计数，全部抓完通关。
                  <div className="mt-1 text-amber-400/95 font-semibold">
                    💡 设计意图：通过上下分层抓取，理解三种金器的等级差异——马蹄金（帝王赏赐最高荣誉）在最上层，麟趾金次之，普通金饼在最下层。
                  </div>
                </div>

                <div className="relative w-full h-[340px] bg-gradient-to-b from-[#18130e] to-[#0c0906] border border-[#c9a96e]/30 rounded-xl overflow-hidden shadow-2xl">
                  {/* Rope Pivot (Goose Mouth) at 200px (50%) and 20px */}
                  <div className="absolute top-[8px] left-[180px] w-10 h-10 border border-amber-500/10 rounded-full bg-amber-950/40 flex items-center justify-center text-lg shadow-inner z-10 select-none">
                    🦢
                  </div>

                  {/* SVG for Drawing Cable Line */}
                  <svg className="absolute inset-0 w-full h-full pointer-events-none z-10">
                    <line
                      x1={200}
                      y1={20}
                      x2={200 + Math.sin((lvl7HookAngle * Math.PI) / 180) * lvl7HookLength}
                      y2={20 + Math.cos((lvl7HookAngle * Math.PI) / 180) * lvl7HookLength}
                      stroke="#c9a96e"
                      strokeWidth={2}
                      strokeDasharray={lvl7HookStatus === 'grabbing' ? 'none' : '4,2'}
                    />
                  </svg>

                  {/* swinging claw icon representation */}
                  {(() => {
                    const rad = (lvl7HookAngle * Math.PI) / 180;
                    const tipX = 200 + Math.sin(rad) * lvl7HookLength;
                    const tipY = 20 + Math.cos(rad) * lvl7HookLength;
                    return (
                      <div
                        className="absolute w-12 h-12 flex items-center justify-center text-amber-500 bg-gradient-to-br from-amber-900/90 to-amber-950/90 rounded-full border-2 border-amber-500/60 font-bold text-3xl select-none shadow-[0_0_15px_rgba(217,119,6,0.5)] z-20"
                        style={{
                          left: `${tipX}px`,
                          top: `${tipY}px`,
                          marginLeft: '-24px',
                          marginTop: '-24px',
                          transform: `rotate(${-lvl7HookAngle}deg)`
                        }}
                      >
                        {lvl7HookStatus === 'grabbing' ? '✊' : '🪝'}
                      </div>
                    );
                  })()}

                  {/* Targets rendering */}
                  {lvl7Targets.map((target, idx) => {
                    const displayX = target.grabbed ? -50 : target.currentX;
                    const displayY = target.grabbed ? -50 : target.currentY;

                    let emoji = '🟡';
                    if (target.type === 'horse') emoji = '🐴';
                    else if (target.type === 'unicorn') emoji = '🦄';
                    else if (target.type === 'rock' || target.type === 'heavy_rock') emoji = '🪨';
                    else if (target.type === 'small_gold') emoji = '🪙';

                    const isNextTarget = idx === lvl7GrabOrderedCount && idx < 3;

                    return (
                      <div
                        key={target.id}
                        className={`absolute rounded-full border flex flex-col items-center justify-center transition-all duration-75 shadow-lg select-none ${idx > 2 ? 'opacity-90 saturate-50 z-10' : 'z-10'}`}
                        style={{
                          left: `${displayX}px`,
                          top: `${displayY}px`,
                          marginLeft: `-${target.radius}px`,
                          marginTop: `-${target.radius}px`,
                          width: `${target.radius * 2}px`,
                          height: `${target.radius * 2}px`,
                          borderColor: target.grabbed
                            ? 'transparent'
                            : isNextTarget
                              ? 'rgba(245, 158, 11, 0.6)'
                              : 'rgba(255, 255, 255, 0.08)',
                          backgroundColor: target.grabbed
                            ? 'transparent'
                            : isNextTarget
                              ? 'rgba(245, 158, 11, 0.15)'
                              : 'rgba(0, 0, 0, 0.4)'
                        }}
                      >
                        {!target.grabbed && (
                          <div className="text-center relative">
                            {isNextTarget && (
                              <span className="absolute -top-4 left-1/2 -translate-x-1/2 text-[8px] bg-amber-500 text-black px-1 rounded font-bold font-sans uppercase animate-pulse shrink-0">NEXT</span>
                            )}
                            <span className="block" style={{ fontSize: `${target.radius * 1.2}px` }}>{emoji}</span>
                          </div>
                        )}
                      </div>
                    );
                  })}

                  {/* Completed summary overlay */}
                  {lvl7MinerSolved && (
                    <div className="absolute inset-0 bg-black/95 p-6 flex flex-col items-center justify-center text-center space-y-4 animate-fade-in z-30 font-sans">
                      <span className="text-4xl select-none animate-bounce">👑</span>
                      <h5 className="text-amber-400 font-bold text-sm tracking-widest font-serif block">天马之金 · 规治大赏悉数归一</h5>
                      <div className="text-xs text-stone-300 leading-relaxed max-w-sm font-serif space-y-2">
                        <span className="text-emerald-400 font-bold font-sans block mb-1">【全部抓取成功，游戏通关！】</span>
                        <p className="text-stone-300">
                          “这些马蹄金和麟趾金不是刘贺自己铸造的——它们来自汉武帝的赏赐。这说明刘贺保留的不是赃物，而是家族传承的荣誉信物。他对这些金器的珍视，或许表明他对自己的臣子身份是认同的——毕竟这些是来自皇帝的赏赐，是臣子忠心的证明。”
                        </p>
                      </div>
                      <button
                        onClick={() => {
                          setLvl7Step(4);
                          playPulseSound(880);
                        }}
                        className="px-6 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 text-black font-extrabold text-xs uppercase tracking-wider rounded-lg shadow-lg cursor-pointer"
                      >
                        进入下一环节：听时空管理者的疑问 →
                      </button>
                    </div>
                  )}
                </div>

                {/* Game action trigger keys */}
                {!lvl7MinerSolved && (
                  <div className="flex gap-2 items-center">
                    <button
                      onClick={() => {
                        if (lvl7HookStatus === 'swinging') {
                          setLvl7HookStatus('extending');
                          setLvl7HookLength(0);
                          playPulseSound(440);
                        }
                      }}
                      disabled={lvl7HookStatus !== 'swinging'}
                      className={`flex-grow py-3 text-sm font-extrabold tracking-widest rounded-xl shadow-md transition-all font-sans cursor-pointer ${
                        lvl7HookStatus === 'swinging'
                          ? 'bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 text-black animate-pulse'
                          : 'bg-stone-900 border border-white/5 text-stone-600 cursor-not-allowed'
                      }`}
                    >
                      {lvl7HookStatus === 'extending'
                        ? '🚀 钩爪正在深击中...'
                        : lvl7HookStatus === 'grabbing'
                          ? '✊ 抓住金物！火速拉回...'
                          : lvl7HookStatus === 'retracting'
                            ? '↩ 绳索正在回扣中...'
                            : '⚡ 发射钩爪 (释放！)'}
                    </button>
                    
                    {/* Cheat key */}
                    <button
                      onClick={() => {
                        setLvl7Targets(prev => prev.map(t => ({ ...t, grabbed: true })));
                        setLvl7GrabOrderedCount(3);
                        setLvl7MinerSolved(true);
                        playPulseSound(880);
                      }}
                      className="px-3 py-3 bg-stone-900 border border-white/10 hover:border-amber-500/40 text-stone-400 hover:text-stone-200 text-[10px] rounded-xl font-sans shrink-0"
                    >
                      秒通过关
                    </button>
                  </div>
                )}

                {/* Guides HUD feed */}
                {lvl7MinerFeedback && (
                  <div className={`p-2.5 rounded-lg text-[11px] font-medium font-sans text-center ${
                    lvl7MinerFeedback.startsWith('❌') 
                      ? 'bg-red-500/10 border border-red-500/20 text-red-400 animate-pulse' 
                      : 'bg-amber-500/10 border border-amber-500/10 text-amber-300'
                  }`}>
                    {lvl7MinerFeedback}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* STEP 4: 时空管理者的疑问 */}
        {lvl7Step === 4 && (
          <div id="lvl7-step-4" className="bg-[#14120e] border border-[#c9a96e]/30 rounded-xl p-6 md:p-8 space-y-6 shadow-2xl relative animate-fade-in text-left">
            <div className="max-w-2xl mx-auto space-y-6 animate-fade-in font-serif">
              <div className="flex items-center gap-3 border-b border-white/5 pb-3">
                <span className="text-2xl select-none">⏳</span>
                <div className="font-sans">
                  <h4 className="text-white font-extrabold text-sm tracking-wide font-serif">第四环节：时空管理者的质疑</h4>
                  <p className="text-[10px] text-stone-400">关于海昏侯身份和政治立场的思辨疑惑</p>
                </div>
              </div>

              {/* Character reflection panel */}
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-2xl shrink-0 select-none">
                  🕰️
                </div>
                <div className="space-y-3 flex-grow font-sans">
                  <span className="text-[10px] text-emerald-400 font-extrabold uppercase tracking-wide flex items-center justify-center gap-1.5">【<img src="/time_manager.png" alt="AI" className="w-4 h-4 rounded-full inline" />时空管理者之言】</span>
                  <div className="bg-emerald-950/10 border border-emerald-500/15 text-stone-100 p-5 rounded-xl space-y-3 font-serif relative">
                    <div className="absolute -top-2 left-6 w-0 h-0 border-x-4 border-x-transparent border-b-[8px] border-b-emerald-950/25" />
                    <p className="text-xs sm:text-sm leading-relaxed italic text-emerald-400 font-bold">
                      “马蹄金是汉武帝的赏赐，是荣誉的象征。刘贺精心保留这些祖传的金器——是在怀念家族昔日的荣耀，还是在提醒自己不要忘记‘皇帝梦’？他对身份的自我认知，到底是臣子还是……曾经的天子？”
                    </p>
                    <p className="text-xs leading-relaxed text-stone-400 font-sans">
                      💡 屏幕提示：玩家可就本关疑点向时空管理者提出最多三个问题。
                    </p>
                  </div>
                </div>
              </div>

              {/* Tips for action */}
              <div className="p-4 bg-[#1a1612] border border-amber-500/10 rounded-xl flex items-center gap-3 font-sans">
                <HelpCircle className="w-8 h-8 text-amber-500 shrink-0" />
                <div className="text-left font-sans">
                  <h6 className="text-[11px] font-extrabold text-amber-400 uppercase tracking-wider block">【启动疑问答辩库】</h6>
                  <p className="text-[10px] text-stone-300 leading-relaxed">
                    密使，时空伴游已为你集采了最核心的政治法统追问包，请就谜团提出质询。
                  </p>
                </div>
              </div>

              <div className="text-center pt-2 font-sans font-sans">
                <button
                  onClick={() => {
                    setLvl7Step(5);
                    playPulseSound(580);
                  }}
                  className="px-8 py-3 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-extrabold text-xs uppercase tracking-widest rounded-lg shadow-xl inline-flex items-center gap-1.5 cursor-pointer transition-transform hover:scale-102"
                >
                  向时空伴游申请提问质询录 <ArrowRight className="w-4.5 h-4.5" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* STEP 5: 玩家提问 */}
        {lvl7Step === 5 && (
          <div id="lvl7-step-5" className="bg-[#14120e] border border-[#c9a96e]/30 rounded-xl p-6 md:p-8 space-y-6 shadow-2xl relative animate-fade-in text-left font-serif">
            <div className="max-w-3xl mx-auto space-y-6 font-sans">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/5 pb-3">
                <div className="flex items-center gap-2.5">
                  <span className="text-2xl select-none">🏮</span>
                  <div>
                    <h4 className="text-white font-extrabold text-sm tracking-wide font-serif font-bold">第五环节：皇家文献考辨与双向质询</h4>
                    <p className="text-[10px] text-stone-400">请选择或键入核心疑惑向 AI 时空伴游展开质询（至多三问）</p>
                  </div>
                </div>
                <div className="text-[11px] bg-amber-500/10 border border-amber-500/20 text-amber-400 px-3 py-1 rounded-full font-mono font-bold uppercase shrink-0 text-center">
                  已质询: {lvl7QuestionsAsked.length + lvl7CustomAnswers.length} / 3 次
                </div>
              </div>

              {/* Chat messages board */}
              <div className="space-y-4 max-h-[360px] overflow-y-auto pr-2 no-scrollbar border border-white/5 bg-black/40 p-4 rounded-xl shadow-inner font-serif">
                {lvl7QuestionsAsked.length === 0 && lvl7CustomAnswers.length === 0 && (
                  <div className="text-center py-8 text-[#ebd7b5]/30 text-xs italic block text-center font-serif">
                    等待密使选择质询命题，或在下方撰案呈递...
                  </div>
                )}

                {/* Display preset questions resolved */}
                {lvl7QuestionsAsked.map((idx) => {
                  const qa = lvl7QAs[idx];
                  return (
                    <div key={idx} className="space-y-2 animate-fade-in">
                      {/* User question */}
                      <div className="flex justify-end pr-2">
                        <div className="bg-[#ebd7b5]/10 border border-white/10 rounded-xl p-3 max-w-xl text-xs text-[#ebd7b5] text-right">
                          <span className="text-[9px] text-amber-400 font-bold block mb-1 uppercase font-sans">问 — 密使质询</span>
                          {qa.q}
                        </div>
                      </div>
                      {/* AI answer */}
                      <div className="flex items-start gap-3 pl-2">
                        <div className="w-8 h-8 rounded-full bg-emerald-950 border border-emerald-500/30 text-xs flex items-center justify-center font-bold font-sans text-emerald-400 shrink-0 select-none">
                          🕰️
                        </div>
                        <div className="bg-emerald-950/20 border border-emerald-500/10 rounded-xl p-3 max-w-xl text-[#ebd7b5] text-xs text-left leading-relaxed leading-relaxed font-serif">
                          <span className="text-[9px] text-emerald-400 font-extrabold block mb-1 font-sans uppercase">答 — 时空管理者</span>
                          {qa.a}
                        </div>
                      </div>
                    </div>
                  );
                })}

                {/* Display custom answers */}
                {lvl7CustomAnswers.map((item, idx) => (
                  <div key={idx} className="space-y-2 animate-fade-in">
                    {/* User question */}
                    <div className="flex justify-end pr-2">
                      <div className="bg-[#ebd7b5]/10 border border-white/10 rounded-xl p-3 max-w-xl text-xs text-[#ebd7b5] text-right font-sans">
                        <span className="text-[9px] text-amber-400 font-bold block mb-1 uppercase">问 — 自主提问</span>
                        {item.q}
                      </div>
                    </div>
                    {/* AI answer */}
                    <div className="flex items-start gap-3 pl-2">
                      <div className="w-8 h-8 rounded-full bg-emerald-950 border border-emerald-500/30 text-xs flex items-center justify-center font-bold font-sans text-emerald-400 shrink-0 select-none">
                        🕰️
                      </div>
                      <div className="bg-emerald-950/20 border border-emerald-500/10 rounded-xl p-3 max-w-xl text-stone-200 text-xs text-left leading-relaxed font-serif">
                        <span className="text-[9px] text-emerald-400 font-extrabold block mb-1 font-sans uppercase">答 — 时空伴游</span>
                        {item.a}
                      </div>
                    </div>
                  </div>
                ))}

                {lvl7AiTyping && (
                  <div className="flex items-start gap-3 pl-2 animate-pulse font-sans">
                    <div className="w-8 h-8 rounded-full bg-emerald-950 border border-emerald-500/30 text-xs flex items-center justify-center font-bold text-emerald-400 shrink-0 select-none">
                      ⏳
                    </div>
                    <div className="text-emerald-400 text-xs italic">
                      正在溯源出土帛册及汉家封国礼乐案卷，请稍候...
                    </div>
                  </div>
                )}
              </div>

              {/* Questions database buttons */}
              <div className="space-y-3 font-sans">
                <span className="text-[10px] text-[#c9a96e] font-extrabold uppercase tracking-widest block font-bold">请选择对西汉黄金大典命题的咨询：</span>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {lvl7QAs.map((qa, index) => {
                    const isAsked = lvl7QuestionsAsked.includes(index);
                    const disabled = isAsked || lvl7AiTyping || (lvl7QuestionsAsked.length + lvl7CustomAnswers.length >= 3);
                    return (
                      <button
                        key={index}
                        disabled={disabled}
                        onClick={() => {
                          setLvl7QuestionsAsked([...lvl7QuestionsAsked, index]);
                          playPulseSound(620);
                          if (qa.voice) playVoice(qa.voice);
                        }}
                        className={`p-3 text-left border rounded-xl flex items-start gap-2 text-xs transition-transform hover:scale-[1.01] ${
                          isAsked
                            ? 'border-emerald-600/30 bg-[#121c10] text-emerald-400 opacity-60 cursor-not-allowed'
                            : (lvl7QuestionsAsked.length + lvl7CustomAnswers.length >= 3)
                              ? 'border-white/5 bg-black/20 text-stone-600 opacity-50 cursor-not-allowed'
                              : 'border-white/10 bg-[#16120e] text-stone-300 hover:border-amber-500/30 cursor-pointer'
                        }`}
                      >
                        <span className="mt-0.5 select-none">💬</span>
                        <div className="font-serif leading-relaxed font-semibold">
                          {qa.q}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Free-form custom query */}
              <div className="space-y-3 font-sans border-t border-white/5 pt-4">
                <span className="text-[10px] text-[#c9a96e] font-extrabold uppercase tracking-widest block font-bold">或撰写您的独立密之审题质询：</span>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={lvl7CustomQuery}
                    onChange={(e) => setLvl7CustomQuery(e.target.value)}
                    placeholder="例：汉武帝赏赐昌邑王是出于亲情还是权谋？..."
                    disabled={lvl7AiTyping || (lvl7QuestionsAsked.length + lvl7CustomAnswers.length >= 3)}
                    className="flex-grow p-2.5 rounded-lg border border-white/10 bg-black/50 text-white text-xs font-sans placeholder-stone-600 focus:outline-none focus:border-amber-500"
                  />
                  <button
                    onClick={handleLvl7AskCustomQuery}
                    disabled={lvl7AiTyping || !lvl7CustomQuery.trim() || (lvl7QuestionsAsked.length + lvl7CustomAnswers.length >= 3)}
                    className={`px-4 text-xs font-extrabold tracking-widest rounded-lg flex items-center justify-center font-sans ${
                      lvl7AiTyping || !lvl7CustomQuery.trim() || (lvl7QuestionsAsked.length + lvl7CustomAnswers.length >= 3)
                        ? 'bg-stone-800 text-stone-500 cursor-not-allowed'
                        : 'bg-gradient-to-r from-amber-500 to-amber-600 text-black hover:from-amber-400 cursor-pointer'
                    }`}
                  >
                    递案研剖
                  </button>
                </div>
              </div>

              {/* Advancement section */}
              {(lvl7QuestionsAsked.length >= 1 || lvl7CustomAnswers.length >= 1) && (
                <div className="pt-4 text-center space-y-2 border-t border-white/5 pt-4 max-w-sm mx-auto">
                  <p className="text-[10px] text-stone-400 leading-relaxed font-sans">
                    已收集到大汉封国礼章及赏赐证据。请对核心密证线索进行分析抉择：
                  </p>
                  <button
                    onClick={() => {
                      setLvl7Step(6);
                      playPulseSound(720);
                    }}
                    className="w-full py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 text-black font-extrabold text-xs uppercase tracking-widest rounded-lg shadow-md hover:scale-103 cursor-pointer"
                  >
                    进入第六环节：线索选择 →
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* STEP 6: 线索选择 */}
        {lvl7Step === 6 && (
          <div id="lvl7-step-6" className="bg-[#14120e] border border-[#c9a96e]/30 rounded-xl p-6 md:p-8 space-y-6 shadow-2xl relative animate-fade-in font-serif text-left animate-fade-in">
            <div className="space-y-4">
              <div className="text-center space-y-1 font-sans">
                <span className="text-[10px] text-amber-400 font-mono tracking-widest uppercase block font-bold">第六环节：物证裁夺与永久折存</span>
                <h4 className="text-sm font-bold text-white tracking-wide font-serif text-center">从天马至金的帝恩秘事中，选择 1 至 3 条存入秘存箧：</h4>
                <p className="text-[10px] text-stone-500 font-sans text-center">这些密存证据是极其重要的大汉法统见证，将极大地拨动终极卷案走向</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-3xl mx-auto pt-2 font-sans">
                {level.shards.map((item) => {
                  const isSelected = selectedShards.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        onToggleShard(6, item); // levelIndex is 6 (Level 7)
                        playPulseSound(isSelected ? 300 : 600);
                      }}
                      className={`p-4 border text-left rounded-xl transition-all relative cursor-pointer flex gap-3 items-start group ${
                        isSelected
                          ? 'border-amber-500 bg-[#251f15] text-[#ebd7b5] shadow-lg shadow-amber-500/5'
                          : 'border-white/5 bg-black/30 text-stone-400 hover:border-amber-500/30'
                      }`}
                    >
                      <div className="mt-1 shrink-0">
                        <div className={`w-4 h-4 rounded-full border flex items-center justify-center text-[9px] shrink-0 font-sans ${
                          isSelected ? 'border-amber-500 bg-amber-500 text-black font-extrabold' : 'border-stone-700'
                        }`}>
                          {isSelected ? "✓" : ""}
                        </div>
                      </div>
                      <div className="space-y-1 font-sans">
                        <span className="text-[10px] tracking-widest uppercase block text-amber-400/80 font-bold font-sans">核心线索 #{item.id}</span>
                        <p className="text-xs leading-relaxed text-white/90 font-serif">{item.text}</p>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="pt-4 text-center space-y-3 font-sans animate-fade-in">
                <p className="text-[10px] text-stone-400 text-center">
                  当前已选定秘密证据：<strong className="text-amber-400">{level.shards.filter(s => selectedShards.includes(s.id)).length}</strong> / 3 件
                </p>
                
                {level.shards.filter(s => selectedShards.includes(s.id)).length >= 1 && level.shards.filter(s => selectedShards.includes(s.id)).length <= 3 ? (
                  <button
                    onClick={() => {
                      setLvl7Step(7);
                      playPulseSound(880);
                    }}
                    className="px-6 py-2.5 bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-500 text-black font-extrabold text-xs tracking-wider rounded-lg shadow-lg flex items-center gap-1.5 mx-auto transition-transform hover:scale-105 cursor-pointer font-sans"
                  >
                    归入皇家秘密书箧并铸合时空密件碎片 <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <div className="text-[11px] text-[#ebd7b5]/50 italic text-center block font-serif text-center">
                    请至少选定 1 条、且不多于 3 条关于「神瑞金玺与其归附信仰」的线索以收纳于皇家书箧中
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* STEP 7: 获得密信拼图 & 孔子漆画屏风图像拼图 */}
        {lvl7Step === 7 && (
          <div id="lvl7-step-7" className="bg-[#14120e] border border-[#c9a96e]/30 rounded-xl p-6 md:p-8 space-y-6 shadow-2xl relative overflow-hidden animate-fade-in text-center font-serif">
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full bg-[#c9a96e]/5 blur-3xl pointer-events-none" />

            <div className="max-w-2xl mx-auto space-y-6 relative z-10 text-center font-serif">
              <img src="/gold_shoe.png" alt="马蹄金" className="w-16 h-16 object-contain mx-auto animate-bounce drop-shadow-[0_0_15px_rgba(255,200,0,0.6)] select-none" />
              
              <div className="space-y-1.5 text-center font-sans">
                <span className="text-[10px] text-amber-400 font-extrabold uppercase font-mono tracking-[0.2em] block animate-pulse">
                  —— 关关挑战完成 · 获得第七块碎片 ——
                </span>
                <h4 className="text-base font-bold text-white tracking-widest font-serif">
                  恭喜密使！荣获时空密物碎片 · 第七枚 (褭蹏金)
                </h4>
              </div>

              {/* Shard visual */}
              <div className="group relative w-48 h-48 mx-auto rounded-xl border border-[#c9a96e]/40 bg-[#16120e] p-2 flex items-center justify-center shadow-2xl transition-transform duration-500 hover:rotate-3 font-sans">
                <div className="absolute inset-0 bg-gradient-to-br from-[#c9a96e]/10 to-transparent rounded-xl animate-pulse" />
                
                <div className="text-center space-y-2 select-none">
                  <span className="text-sm font-bold font-mono text-[#c9a96e] uppercase tracking-widest block">PIECE 07 / 09</span>
                  <div className="w-16 h-16 border-2 border-dashed border-[#c9a96e]/40 flex items-center justify-center rounded-lg mx-auto bg-black/40 rotate-45 transform group-hover:scale-110 transition-transform bg-amber-500/10">
                    <img src="/gold_shoe.png" alt="马蹄金" className="w-10 h-10 object-contain" />
                  </div>
                  <span className="text-xs text-white/90 font-serif tracking-widest block pt-2">第七块：褭蹏金与神瑞</span>
                  <span className="text-[10px] text-emerald-400/90 font-sans block font-bold font-sans">【大汉皇族血脉特赏印玺封缄】</span>
                </div>
              </div>

              <div className="p-4 bg-[#1a1712] border border-amber-500/10 rounded-xl space-y-2 text-left text-xs leading-relaxed font-serif">
                <span className="text-[9px] text-amber-400 font-extrabold uppercase font-mono tracking-widest block font-sans font-bold">【时空断代秘史考录】</span>
                <p className="text-[#ebd7b5]/90 leading-relaxed text-xs">
                  “这些祖传的金器诉说着刘贺家族的荣耀与失落。昔日汉武帝在未央宫的深切期望，历经哀王刘髆与海昏刘贺，仍然以金铸的神奇马蹄与麒麟趾而牢牢凝聚。它们是刘贺血脉里无法割舍、也拒绝遗弃的帝皇法统之血。”
                </p>
              </div>

              {/* JIGSAW PUZZLE SECTION: 【额外环节——图像拼图】 */}
              <div className="border border-[#c9a96e]/30 bg-[#110d0a]/60 p-5 rounded-xl space-y-4 text-center mt-6">
                <div className="space-y-1.5 font-sans">
                  <div className="flex items-center justify-center gap-2 mb-1">
                    <img src="/confucius_mirror.png" alt="孔子像漆衣镜" className="w-10 h-10 object-contain drop-shadow-[0_0_8px_rgba(201,169,110,0.5)]" />
                    <span className="text-[10px] text-amber-500 font-extrabold tracking-widest uppercase font-bold">【追加额外解密：孔子圣贤像残图复原】</span>
                  </div>
                  <h5 className="text-xs sm:text-sm font-serif font-bold text-stone-200 text-center">
                    拼合完整残缺图像以获得下一关线索
                  </h5>
                  <p className="text-[10px] text-stone-400 max-w-sm mx-auto leading-relaxed text-center">
                    下方九宫格源于海昏孔子书柜衣镜。点击任意两块拼图块即可对调对换其位置，复刻圣贤容貌！
                  </p>
                </div>

                {/* 3x3 Swap Jigsaw Grid */}
                <div className="grid grid-cols-3 gap-2.5 max-w-[340px] mx-auto p-3 bg-black/60 rounded-xl border border-white/5 relative">
                  {lvl7PuzzleTiles.map((val, idx) => {
                    const characters = ["孔", "子", "圣", "贤", "漆", "画", "屏", "风", "图"];
                    const isCorrect = val === idx;
                    const isSelected = lvl7SelectedTileIdx === idx;

                    return (
                      <div
                        key={idx}
                        onClick={() => {
                          if (lvl7PuzzleSolved) return;
                          
                          if (lvl7SelectedTileIdx === null) {
                            setLvl7SelectedTileIdx(idx);
                            playPulseSound(300);
                          } else {
                            if (lvl7SelectedTileIdx === idx) {
                              setLvl7SelectedTileIdx(null);
                            } else {
                              const newList = [...lvl7PuzzleTiles];
                              const temp = newList[lvl7SelectedTileIdx];
                              newList[lvl7SelectedTileIdx] = newList[idx];
                              newList[idx] = temp;
                              setLvl7PuzzleTiles(newList);
                              setLvl7SelectedTileIdx(null);
                              playPulseSound(500);

                              const isSolved = newList.every((v, i) => v === i);
                              if (isSolved) {
                                setLvl7PuzzleSolved(true);
                                playPulseSound(880);
                              }
                            }
                          }
                        }}
                        className={`relative rounded-lg p-2.5 flex flex-col items-center justify-center cursor-pointer select-none transition-all duration-300 transform h-[84px] border ${
                          lvl7PuzzleSolved
                            ? 'border-emerald-500 bg-gradient-to-br from-[#121c10] to-[#14120e] cursor-default'
                            : isSelected
                              ? 'border-amber-400 bg-amber-500/10 scale-95 shadow-lg shadow-amber-500/5'
                              : isCorrect
                                ? 'border-emerald-600/40 bg-gradient-to-br from-[#121c10] to-stone-900/40'
                                : 'border-[#c9a96e]/20 bg-stone-950/40 hover:border-amber-500/30'
                        }`}
                      >
                        {/* Elegant background lines mirroring classical lacquerware design */}
                        <div className="absolute inset-1 rounded opacity-[0.04] border border-amber-500 pointer-events-none" />

                        {/* Order confirmation indicator */}
                        {isCorrect && !lvl7PuzzleSolved && (
                          <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-emerald-500/40 border border-emerald-500 flex items-center justify-center rounded-full text-[6.5px] text-white font-sans font-bold">✓</span>
                        )}

                        {/* Title text */}
                        <span className={`text-base font-serif font-extrabold ${isCorrect ? 'text-amber-400' : 'text-[#ebd7b5]/80'}`}>
                          {characters[val]}
                        </span>

                        {/* Sub description */}
                        <span className="text-[7.5px] font-mono text-stone-500 tracking-[0.1em] uppercase block select-none mt-1">
                          TILE {val + 1}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* Auto solve & Status overlay */}
                <div className="space-y-3 pt-2 font-sans">
                  {lvl7PuzzleSolved ? (
                    <div className="p-3 bg-[#132c18]/20 border border-emerald-900/40 rounded-lg text-xs leading-relaxed text-emerald-400 font-medium font-serif text-center">
                      🎉 拼图完美合拢！两百年来首幅失落的孔子圣贤彩绘衣镜图像已完整复原！
                    </div>
                  ) : (
                    <button
                      onClick={() => {
                        setLvl7PuzzleTiles([0, 1, 2, 3, 4, 5, 6, 7, 8]);
                        setLvl7PuzzleSolved(true);
                        playPulseSound(880);
                      }}
                      className="text-[9.5px] px-3 py-1 border border-white/15 hover:border-[#c9a96e]/30 text-stone-400 hover:text-[#ebd7b5] rounded-full transition-colors cursor-pointer"
                    >
                      💡 一键全图拼合
                    </button>
                  )}
                </div>
              </div>

              {/* Final guide trigger */}
              {lvl7PuzzleSolved && (
                <div className="p-4 bg-[#1a1c12] border border-emerald-500/10 rounded-xl space-y-3 text-left leading-relaxed animate-fade-in font-serif">
                  <div className="text-emerald-400/90 leading-relaxed text-xs">
                    <span className="font-bold flex items-center gap-1.5 text-xs text-[#ebd7b5] mb-1 font-sans"><img src="/time_manager.png" alt="AI" className="w-4 h-4 rounded-full" />时空管理者语：</span>
                    “这些祖传的金器诉说着刘贺家族的荣耀与失落。现在拼好的图像指向一间书房——走吧，去看看海昏侯的精神世界。”
                  </div>

                  <div className="pt-2 font-sans text-center">
                    <button
                      onClick={onFinishLevel}
                      className="px-8 py-3 bg-gradient-to-r from-[#1c3c22] to-[#25522e] border border-emerald-500/30 hover:border-emerald-400 text-emerald-300 font-extrabold text-xs uppercase tracking-widest rounded-lg shadow-xl inline-flex items-center gap-1.5 cursor-pointer transition-all duration-300 hover:scale-105 active:scale-95 animate-pulse"
                    >
                      进入第八关：探索孔子屏风之密 ➔
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    );
  };

  if (levelIndex === 0) {
    return renderCustomLevel1();
  }

  if (levelIndex === 1) {
    return renderCustomLevel2();
  }

  if (levelIndex === 2) {
    return renderCustomLevel3();
  }

  if (levelIndex === 3) {
    return renderCustomLevel4();
  }

  if (levelIndex === 4) {
    return renderCustomLevel5();
  }

  if (levelIndex === 5) {
    return renderCustomLevel6();
  }

  if (levelIndex === 6) {
    return renderCustomLevel7();
  }

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6">
      {/* 1. HUD Level Bar indicators on mobile */}
      <div className="w-full bg-[#14120e] border border-[#c9a96e]/20 rounded-lg p-2.5 sm:p-4 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 shadow-lg">
        <div className="flex items-center gap-2.5">
          <span className="w-7 h-7 sm:w-9 sm:h-9 shrink-0 rounded-full bg-[#ebd7b5]/10 border border-[#c9a96e]/40 text-[#c9a96e] flex items-center justify-center text-xs sm:text-sm font-bold font-serif">
            0{level.num}
          </span>
          <div className="text-left min-w-0">
            <h2 className="text-xs sm:text-sm font-bold text-white tracking-wider sm:tracking-widest uppercase truncate">
              {level.title} · {level.artifact}
            </h2>
            <div className="flex items-center gap-1 text-[9px] sm:text-[10px] text-[#e8d5a3]/50">
              <MapPin className="w-2.5 h-2.5 text-[#c9a96e] shrink-0" />
              <span className="truncate">{level.location}</span>
            </div>
          </div>
        </div>

        {/* Modular Step Map flow indicator with horizontal scroll for small screens */}
        <div className="flex gap-1 items-center overflow-x-auto no-scrollbar max-w-full pb-0.5 md:pb-0">
          {[
            { id: 'discover', label: '1. 检索寻物', mobLabel: '1. 寻物' },
            { id: 'info', label: '2. 阅典解密', mobLabel: '2. 阅典' },
            { id: 'puzzle', label: '3. 物证拼图', mobLabel: '3. 拼图' },
            { id: 'shards', label: '4. 留证入信', mobLabel: '4. 选证' },
            { id: 'chat', label: '5. 伴游定案', mobLabel: '5. 伴游' }
          ].map((st, i) => {
            const isActive = subStep === st.id;
            const isFinished = 
              (subStep === 'info' && i < 1) ||
              (subStep === 'puzzle' && i < 2) ||
              (subStep === 'shards' && i < 3) ||
              (subStep === 'chat' && i < 4);

            return (
              <div key={st.id} className="flex items-center gap-0.5 sm:gap-1 shrink-0 last:mr-0">
                <button
                  onClick={() => {
                    // Level screen state tracking allows click-back only to already unlocked subSteps for superior navigation flow
                    const order = ['discover', 'info', 'puzzle', 'shards', 'chat'];
                    const activeIdx = order.indexOf(subStep);
                    const targetIdx = order.indexOf(st.id);
                    if (targetIdx < activeIdx || isFinished) {
                      setSubStep(st.id as any);
                    }
                  }}
                  className={`text-[9.5px] sm:text-[10px] px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full border transition-all cursor-pointer ${
                    isActive 
                      ? 'border-[#c9a96e] bg-[#c9a96e]/25 text-[#ebd7b5] font-bold' 
                      : isFinished
                        ? 'border-emerald-500/20 bg-emerald-950/10 text-emerald-400'
                        : 'border-white/5 bg-transparent text-white/30 hover:text-white/55'
                  }`}
                >
                  <span className="hidden sm:inline">{st.label}</span>
                  <span className="inline sm:hidden">{st.mobLabel}</span>
                </button>
                {i < 4 && <span className="text-white/10 text-[8px] sm:text-[10px] px-0.5">→</span>}
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. MAIN ACTIVE SEQUENCE BLOCKS */}

      {/* STEP 1: discover (high-precision ar time-lens research) */}
      {subStep === 'discover' && (
        <div id="substep-panel-discover" className="w-full bg-[#14120e] border border-[#c9a96e]/30 rounded-xl p-6 md:p-8 shadow-2xl relative overflow-hidden animate-fade-in text-center">
          
          {/* Subtle grid pattern background mapping */}
          <div className="absolute inset-0 opacity-[0.03] bg-[linear-gradient(rgba(201,169,110,0.15)_1px,transparent_1px),linear-gradient(90deg,rgba(201,169,110,0.15)_1px,transparent_1px)] bg-[size:16px_16px] pointer-events-none" />

          {/* Hidden HTML5 video element for gathering browser camera signals */}
          <video ref={videoRef} playsInline muted className="hidden" />

          <div className="max-w-xl mx-auto space-y-6 my-2 relative z-10">
            <div className="space-y-1">
              <span className="text-[#c9a96e] text-xs font-semibold tracking-[0.25em] uppercase block">
                时空对偶仪 · 全息文物测绘
              </span>
              <p className="text-[10px] text-[#e8d5a3]/40 uppercase tracking-widest">
                High-Precision Time-Lens Mapping Grid
              </p>
            </div>

            {/* Simulated premium Sci-Fi Time-Lens radar scope with concentric elements and sweeps */}
            <div className="relative w-64 h-64 mx-auto flex items-center justify-center">
              
              {isScanning ? (
                <div className="relative w-56 h-56 flex items-center justify-center rounded-full border border-[#c9a96e]/45 bg-black shadow-inner overflow-hidden z-20">
                  <canvas 
                    ref={canvasRef} 
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                  {/* Floating target artifact overlay instead of canvas emoji */}
                  <div className="absolute z-30 animate-pulse pointer-events-none filter drop-shadow-[0_0_15px_rgba(255,200,0,0.4)]">
                      {level.num === 1 ? <img src="/liu_he_seal.png" alt="刘贺玉印" className="w-16 h-16 object-contain" /> :
                       level.num === 2 ? <img src="/changyi_zhong.png" alt="青铜锺" className="w-16 h-16 object-contain" /> :
                       level.num === 3 ? <img src="/goose_fish_lamp.png" alt="雁鱼灯" className="w-16 h-16 object-contain" /> :
                       level.num === 4 ? <img src="/bronze_steamer.png" alt="青铜甗" className="w-16 h-16 object-contain" /> :
                       level.num === 5 ? <img src="/bronze_chime.png" alt="编钟" className="w-16 h-16 object-contain" /> :
                       level.num === 6 ? <img src="/daliu_seal.png" alt="大刘记印" className="w-16 h-16 object-contain" /> :
                       level.num === 7 ? <img src="/gold_hoof.png" alt="金器" className="w-16 h-16 object-contain" /> :
                       level.num === 8 ? <img src="/confucius_mirror.png" alt="孔子漆衣镜" className="w-16 h-16 object-contain" /> :
                       level.num === 9 ? <img src="/qilun_bamboo.png" alt="齐论竹简" className="w-16 h-16 object-contain" /> :
                       <span className="text-5xl">{level.icon}</span>}
                  </div>
                </div>
              ) : (
                /* Tactile ancient bronze mirror standby widget */
                <div className="relative w-56 h-56 rounded-full border border-[#c9a96e]/30 flex items-center justify-center overflow-hidden bg-black/40 animate-fade-in">
                  {/* Ornate spinning decorative halo circles */}
                  <div className="absolute inset-0 border border-double border-[#c9a96e]/10 rounded-full" />
                  <div className="absolute inset-2 border border-dashed border-[#c9a96e]/20 rounded-full animate-spin-slow" />
                  <div className="absolute inset-8 border border-white/5 rounded-full" />
                  
                  {/* Shading ambient backdrop */}
                  <div className="absolute inset-10 bg-gradient-to-b from-[#c9a96e]/5 via-transparent to-transparent animate-pulse rounded-full" />
                  
                  {/* Standby centered artifact symbol icon */}
                  <div className="relative z-10 flex flex-col items-center justify-center">
                    <span className="text-6xl hover:scale-110 transition-transform duration-300 pointer-events-none mb-1 filter drop-shadow-[0_4px_6px_rgba(0,0,0,0.5)] animate-bounce" style={{ animationDuration: '3s' }}>
                      {level.num === 1 ? <img src="/liu_he_seal.png" alt="刘贺玉印" className="w-20 h-20 object-contain drop-shadow-md" /> :
                       level.num === 2 ? <img src="/changyi_zhong.png" alt="青铜锺" className="w-20 h-20 object-contain drop-shadow-md" /> :
                       level.num === 3 ? <img src="/goose_fish_lamp.png" alt="雁鱼灯" className="w-20 h-20 object-contain drop-shadow-md" /> :
                       level.num === 4 ? <img src="/bronze_steamer.png" alt="青铜甗" className="w-20 h-20 object-contain drop-shadow-md" /> :
                       level.num === 5 ? <img src="/bronze_chime.png" alt="编钟" className="w-20 h-20 object-contain drop-shadow-md" /> :
                       level.num === 6 ? <img src="/daliu_seal.png" alt="大刘记印" className="w-20 h-20 object-contain drop-shadow-md" /> :
                       level.num === 7 ? <img src="/gold_hoof.png" alt="金器" className="w-20 h-20 object-contain drop-shadow-md" /> :
                       level.num === 8 ? <img src="/confucius_mirror.png" alt="孔子漆衣镜" className="w-20 h-20 object-contain drop-shadow-md" /> :
                       level.num === 9 ? <img src="/qilun_bamboo.png" alt="齐论竹简" className="w-20 h-20 object-contain drop-shadow-md" /> :
                       level.icon}
                    </span>
                    <span className="text-[9px] font-mono tracking-widest text-[#c9a96e]/40 uppercase">
                      STANDBY RETICLE
                    </span>
                  </div>

                  {/* Standby lateral coordinates labels */}
                  <div className="absolute left-3 top-1/2 -translate-y-1/2 text-left font-mono text-[7px] text-[#e8d5a3]/30 uppercase space-y-0.5">
                    <div>E-LAT: 28.6N</div>
                    <div>STATUS: READY</div>
                  </div>
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 text-right font-mono text-[7px] text-[#e8d5a3]/30 uppercase space-y-0.5">
                    <div>W-LON: 115.8E</div>
                    <div>SIG: 100% OK</div>
                  </div>
                </div>
              )}
            </div>

            {/* Display progress telemetry */}
            {isScanning && (
              <div className="w-full max-w-xs mx-auto space-y-1.5 p-3 bg-[#0d0c0a]/90 border border-[#c9a96e]/20 rounded font-mono text-[9px] text-[#ebd7b5] text-left shadow-2xl">
                <div className="flex justify-between text-amber-400">
                  <span>&gt; 正在校准大雁多极时空透镜…</span>
                  <span className="animate-pulse">[ 检索中 ]</span>
                </div>
                <div className="flex justify-between text-emerald-400">
                  <span>&gt; 获取设备摄像头硬件帧数据并叠加AR…</span>
                  <span>[{hasCamera ? '真实镜头' : '辅助雷达'}]</span>
                </div>
                <div className="w-full bg-zinc-950 h-1.5 rounded overflow-hidden mt-1 border border-white/5">
                  <div className="bg-gradient-to-r from-amber-500 to-emerald-400 h-full transition-all" style={{ width: `${scanProgress}%` }} />
                </div>
              </div>
            )}

            <div className="space-y-2">
              <span className="text-sm font-bold text-white block font-serif tracking-wider">{level.artifactFull}</span>
              <p className="text-xs text-[#ebd7b5]/70 max-w-sm mx-auto leading-relaxed font-sans">
                <span className="inline-flex items-center gap-1"><img src="/time_manager.png" alt="AI" className="w-4 h-4 rounded-full" />时空管理者：</span>‘密使，大汉御府记载的这一件重器就在眼下。请开启时空透镜，调取朝廷和少府内库官署的机密档案。’
              </p>
            </div>

            <button
              onClick={handleStartScan}
              disabled={isScanning}
              className="px-10 py-3.5 bg-gradient-to-r from-[#c9a96e] to-[#6b5b3a] hover:from-[#ebd7b5] text-black font-extrabold text-xs tracking-widest rounded-full transition-all shadow-xl hover:scale-105 active:scale-95 disabled:opacity-45 cursor-pointer block mx-auto uppercase"
            >
              {isScanning ? '🔍 全息镜面正在探测...' : '🎯 开启时空透镜 · 扫描此文物'}
            </button>
          </div>
        </div>
      )}

      {/* STEP 2: info (historical backgrounds & opposing views) */}
      {subStep === 'info' && (
        <div id="substep-panel-info" className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-fade-in text-left">
          {/* Main detailed text summary card */}
          <div className="md:col-span-2 p-5 bg-[#14120e] border border-[#c9a96e]/25 rounded-xl space-y-4">
            <div className="flex items-center gap-1 border-b border-[#c9a96e]/10 pb-3">
              <BookOpen className="w-4 h-4 text-[#c9a96e]" />
              <span className="text-xs font-bold text-[#c9a96e] tracking-widest uppercase">物证史典阅览：</span>
            </div>

            <div className="p-3.5 bg-black/40 border border-white/5 rounded-lg text-xs font-semibold leading-relaxed text-[#f0e9d8]/90 italic">
              {level.intro}
            </div>

            <div className="space-y-2 text-xs leading-relaxed text-[#ebd7b5]">
              <span className="font-bold border-b border-amber-500/20 pb-1 text-[#e8d5a3] block uppercase tracking-wider">▣ 起源原委：</span>
              <p className="whitespace-pre-line leading-7 text-[#f0e9d8]/90">
                {level.story}
              </p>
            </div>

            <div className="flex gap-2 pt-4">
              <button
                onClick={handlePrevSubStep}
                className="px-4 py-2 border border-white/10 hover:border-[#c9a96e] text-xs font-bold rounded-lg text-white/70 transition-all flex items-center gap-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> 重新找寻
              </button>

              <button
                onClick={handleNextSubStep}
                className="flex-grow py-2 bg-[#c9a96e] text-black text-xs font-bold rounded-lg transition-all text-center tracking-widest hover:bg-[#e8d5a3]"
              >
                开启密使考证 →
              </button>
            </div>
          </div>

          {/* Right column: Parallel comparison records */}
          <div className="p-5 bg-gradient-to-b from-[#1c1813] to-[#14120e] border border-[#6b5b3a]/30 rounded-xl space-y-4">
            <span className="text-[10px] text-[#e8d5a3]/40 tracking-wider uppercase block border-b border-white/5 pb-2">大汉双侧史论冲突对勘：</span>
            
            {level.storyA && (
              <div className="p-3 bg-red-950/10 border-l border-red-500 rounded text-[11px] leading-relaxed text-[#e8d5a3]/85">
                <span className="text-red-400 font-bold font-serif uppercase tracking-widest block mb-1">📜 汉书指控：</span>
                {level.storyA}
              </div>
            )}

            {level.storyB && (
              <div className="p-3 bg-emerald-950/10 border-l border-emerald-500 rounded text-[11px] leading-relaxed text-[#e8d5a3]/85">
                <span className="text-emerald-400 font-bold font-serif uppercase tracking-widest block mb-1">🏺 地下证言：</span>
                {level.storyB}
              </div>
            )}
          </div>
        </div>
      )}

      {/* STEP 3: Mini puzzle */}
      {subStep === 'puzzle' && (
        <div id="substep-panel-puzzle" className="space-y-4">
          <MiniGame 
            level={level} 
            onComplete={handleNextSubStep} 
          />
          <div className="flex justify-between px-2">
            <button 
              onClick={handlePrevSubStep}
              className="text-white/40 hover:text-white text-xs flex items-center gap-1"
            >
              <ArrowLeft className="w-4 h-3" /> 重阅典籍
            </button>
            {level.puzzleHint && (
              <button 
                onClick={() => setShowHintBox(!showHintBox)}
                className="text-[#c9a96e] hover:underline text-xs flex items-center gap-1"
              >
                💡 获取寻物线索提示
              </button>
            )}
          </div>
          {showHintBox && level.puzzleHint && (
            <div className="p-4 bg-[#1a1610] text-[#ebd7b5]/85 border border-[#c9a96e]/20 rounded-lg text-xs leading-relaxed animate-fade-in">
              <strong>密府辅政官札记：</strong> {level.puzzleHint}
            </div>
          )}
        </div>
      )}

      {/* STEP 4: Shards Selectors */}
      {subStep === 'shards' && (
        <div id="substep-panel-shards" className="w-full">
          <ShardSelector 
            shards={level.shards} 
            selectedIds={selectedShards} 
            minKeep={level.minKeep} 
            maxKeep={level.maxKeep} 
            onToggleShard={(shard) => onToggleShard(levelIndex, shard)} 
            onConfirm={handleNextSubStep} 
            puzzleHint={level.puzzleHint} 
          />
        </div>
      )}

      {/* STEP 5: AI Companionship Q&As */}
      {subStep === 'chat' && (
        <div id="substep-panel-chat" className="w-full">
          <AiCompanion 
            level={level} 
            levelIndex={levelIndex} 
            onFinishCompanion={handleNextSubStep} 
            chatHistory={chatHistory} 
            onAddChatMessage={onAddChatMessage} 
          />
        </div>
      )}
    </div>
  );
}
