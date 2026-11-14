import React, { useState, useRef, useEffect } from 'react';
import { Camera, Shield, Compass, BookOpen, Clock, RefreshCw, Layers, Sparkles, Send, Award } from 'lucide-react';
import HanAiLogo from './HanAiLogo';

interface PrologueProps {
  onStartGame: (selfieUrl: string | null) => void;
}

export default function Prologue({ onStartGame }: PrologueProps) {
  // Opening steps matching the interactive flow
  const [step, setStep] = useState<'lobby_enter' | 'turbulence' | 'ai_boot' | 'identity_confirm' | 'role_intro' | 'selfie_mirror' | 'rule_tutorial'>('lobby_enter');
  
  // Custom states
  const [turbulenceTimer, setTurbulenceTimer] = useState(8.0);
  const [bootProgress, setBootProgress] = useState(0);
  const [bootLogs, setBootLogs] = useState<string[]>([]);
  const [typedText, setTypedText] = useState('');
  const [selfie, setSelfie] = useState<string | null>(null);
  const [styledSelfie, setStyledSelfie] = useState<string | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [styleStatus, setStyleStatus] = useState<'idle' | 'styling' | 'completed'>('idle');
  const [customStyle, setCustomStyle] = useState<'wubing' | 'civil' | 'cosmic'>('civil');
  const [gender, setGender] = useState<'male' | 'female'>('male');
  const [isPlayingVoice, setIsPlayingVoice] = useState(true);
  const [stylingError, setStylingError] = useState<string | null>(null);
  
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const vortexCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Auto start camera when entering selfie_mirror
  

  // Exquisite Text-to-Speech (TTS) vocal player conforming to 【时空管理者语音+文字】
  useEffect(() => {
    return () => {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [step]);

  const playVoice = (text: string) => {
    if (!isPlayingVoice) return;
    try {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();

        // Android TTS engine often fails silently if text is too long or queued too fast.
        // Solution: Chunk the text and play SEQUENTIALLY
        const cleanedText = text.trim();
        const chunks = cleanedText.match(/[^。！？；!?;\n]+[。！？；!?;\n]?/g) || [cleanedText];
        const validChunks = chunks.map(c => c.trim()).filter(c => c.length > 0);

        if (validChunks.length === 0) return;

        const voices = window.speechSynthesis.getVoices();
        const zhVoice = voices.find(v => v.lang === 'zh-CN' || v.lang.includes('zh'));

        let currentChunkIndex = 0;

        const playNextChunk = () => {
          if (currentChunkIndex >= validChunks.length) return;

          const chunk = validChunks[currentChunkIndex];
          const utterance = new SpeechSynthesisUtterance(chunk);
          utterance.lang = 'zh-CN';
          utterance.rate = 0.95;
          utterance.pitch = 0.9;

          if (zhVoice) {
            utterance.voice = zhVoice;
          }

          utterance.onend = () => {
            currentChunkIndex++;
            playNextChunk();
          };

          utterance.onerror = () => {
            currentChunkIndex++;
            playNextChunk();
          };

          (window as any).__utterancePrologue = utterance; // GC protection
          window.speechSynthesis.speak(utterance);
        };

        playNextChunk();
      }
    } catch (e) {
      console.warn("Speech synthesis error", e);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const dataUrl = event.target?.result as string;
        if (dataUrl) {
          setSelfie(dataUrl);
          applyHanStyling(dataUrl, customStyle, gender);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  // Time-space scroll descriptions
  const scrollText = [
    { title: "【一、历史前因】", desc: "西汉元康三年（公元前63年），经历过王、帝、民、侯四重身份剧变的刘贺，被汉宣帝一纸诏书贬斥到了偏远潮湿的豫章郡海昏县。名义上是“骨肉之亲”的恩赏，实则是无情的政治流放——汉宣帝下令剥夺了刘贺祭祀祖先与入朝觐见的资格，并暗中密令地方官员对其进行严密的政治监视。" },
    { title: "【二、时空异变预览】", desc: "两千年后，你作为普通游客在海昏侯国遗址博物馆观展。踏入展馆的那一刻你突然遭遇异常磁场，一阵强烈的眩晕过后，大汉王印微颤，两千年的历史尘埃即将在这场旅程中向你完全揭开……" }
  ];

  // System Upgrade Terminal simulated outputs
  const SYSTEM_LOGS_TEMPLATES = [
    "[ 信息 ] 检测到海昏侯国物理遗迹量子阶跃微振幅...",
    "[ 警告 ] 游客导览网络系统遭遇时空重力井畸变...",
    "[ 译解 ] 正在链接西汉少府/太常内卷极密文献库...",
    "[ 强注 ] 强制绕过普通游览鉴定状态... [ 时空覆写成功 ]",
    "[ 注入 ] 初始化核心人格: [ 时空管理者 · 已上线 ]...",
    "[ 引导 ] 长安密案监察使权柄体系构建中... [ 运行中 ]",
    "[ 引导 ] 时空镜成像还原网格校对... [ 一百%已就绪 ]",
    "[ 防壁 ] 启动本境密使全像容貌遮罩保护..."
  ];

  // Sound Synth Fallback for bell chime/glitch sweep
  const playPulseSynth = (freq = 220, type: OscillatorType = 'sine', duration = 0.3) => {
    try {
      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContext) return;
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      
      // Pitch sweep
      if (type === 'sawtooth') {
        osc.frequency.exponentialRampToValueAtTime(100, ctx.currentTime + duration);
      } else {
        osc.frequency.exponentialRampToValueAtTime(freq * 1.5, ctx.currentTime + duration);
      }
      
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + duration);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch (e) {
      // Ignored if banned in iframe
    }
  };

  // Cancel active speech when transitioning steps or unmounting
  useEffect(() => {
    const cancelSpeech = () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        if (window.speechSynthesis.speaking) {
          window.speechSynthesis.cancel();
        }
      }
    };

    return () => {
      cancelSpeech();
    };
  }, [step]);

  // Auto scroll main layout to top on step transitions
  useEffect(() => {
    const mainContainer = document.querySelector('main');
    if (mainContainer) {
      mainContainer.scrollTop = 0;
    }
  }, [step]);

  // Synchronized vocal guides automatically spoken as step/status transitions
  useEffect(() => {
    if (step === 'welcome') {
      playVoice('欢迎来到海昏侯博物馆。这里出土了上万件稀世珍宝，却也隐藏着千古谜团。作为时空管理局选中的人，你是否准备好连接跨越两千年的大汉波段？');
    } else if (step === 'vortex') {
      playVoice('公元前59年，巨星陨落。海昏侯刘贺，这位经历了王、帝、平民、侯四重身份大起大落的传奇人物，在绝望与不甘中写下了最后的密信。这封信伴随着他丰富的随葬品，沉睡地下两千年。今天，时空管理局侦测到了异常的信号波动……');
    } else if (step === 'identity_confirm') {
      playVoice('身份核实完毕。正在为您生成大汉专属通行密钥，请稍候。');
    } else if (step === 'rule_tutorial') {
      playVoice('密使，请牢记时空行动法则：第一，保持敏锐观察，在文物中发现蛛丝马迹；第二，大胆质疑现有结论，寻找隐秘的暗门；第三，收集所有思维碎片，拼凑历史本来面貌。准备好设备，你即将进入海昏侯主棺内室。');
    } else if (step === 'role_intro') {
      playVoice('奉天承运，皇帝诏曰：海昏侯刘贺，近期广积钱财、居心叵测。特遣密使潜入海昏，搜罗其谋逆实证，速报天听！密使，正式执行任务前，需建立时空连接，拍一张自拍，系统将为您生成大汉专属密使画像。');
    } else if (step === 'selfie_mirror') {
      if (styleStatus === 'completed') {
        playVoice("很好。从现在起，这幅画像就是你的身份凭证。在这个时空里，你是一位从长安来的密使——你的画像已经记录在时空档案中。任务结束后，别忘了把这张画像带走——毕竟，能穿越到西汉还留下照片的人可不多。");
      } else if (styleStatus === 'idle') {
        playVoice("下方提醒：自拍照用于生成玩家与博物馆合照的AI形象。密使，在正式执行任务之前，还有一件事需要你完成。你的面容需要与这个时代建立连接——时空管理局的系统可以通过一张自拍，将你的形象投射为西汉时期的密使画像。");
      }
    }
  }, [step, styleStatus, isPlayingVoice]);

  // Launch Space-time Turbulence Vortex Canvas with Premium Synth Time-travel Soundtrack
  useEffect(() => {
    if (step !== 'turbulence') return;
    
    // Play an entry retro-synth effect
    playPulseSynth(90, 'sawtooth', 1.8);
    
    const canv = vortexCanvasRef.current;
    if (!canv) return;
    const ctx = canv.getContext('2d');
    if (!ctx) return;

    let width = (canv.width = window.innerWidth);
    let height = (canv.height = window.innerHeight);

    // Timeline statistics
    const warpStartTime = Date.now();
    const durationMs = 8000; // 8 seconds epic travel

    // 1. Procedural Epic Time-spaces Synth Soundtrack (Interstellar Organ transitioning to Chinese Bianzhong & Guzheng)
    let audioCtx: AudioContext | null = null;
    const organOscs: OscillatorNode[] = [];
    const organGains: GainNode[] = [];
    let organFilter: BiquadFilterNode | null = null;
    let subDrone: OscillatorNode | null = null;
    let subGain: GainNode | null = null;
    let chimeTimeoutId: any = null;
    let zhengTimeoutId: any = null;
    let synthIntervalId: any = null;

    try {
      const AudioCtxClass = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtxClass) {
        audioCtx = new AudioCtxClass();
        const now = audioCtx.currentTime;

        // Create a portal master gain connected to destination for gentle overall crossfading/muting
        const portalMasterGain = audioCtx.createGain();
        portalMasterGain.gain.setValueAtTime(0.7, now);
        portalMasterGain.connect(audioCtx.destination);

        // ==========================================
        // LAYER A: Hans Zimmer Interstellar Cathedral Organ (Dominated first 40%)
        // ==========================================
        // Deep, sacred drone: G2 (98Hz), D3 (146.8Hz), G3 (196Hz), C4 (261.63Hz), D4 (293.66Hz)
        const organFreqs = [98.0, 146.8, 196.0, 261.63, 293.66];
        organFilter = audioCtx.createBiquadFilter();
        organFilter.type = 'lowpass';
        organFilter.frequency.setValueAtTime(100, now);
        organFilter.Q.setValueAtTime(6, now);
        
        organFreqs.forEach((freq) => {
          if (!audioCtx) return;
          const oscStream = audioCtx.createOscillator();
          const oscGain = audioCtx.createGain();
          
          oscStream.type = freq > 200 ? 'triangle' : 'sawtooth';
          oscStream.frequency.setValueAtTime(freq, now);
          
          // Connect to filter and gain structure
          oscStream.connect(oscGain);
          oscGain.connect(organFilter!);
          
          oscGain.gain.setValueAtTime(0.06, now);
          oscStream.start();
          organOscs.push(oscStream);
          organGains.push(oscGain);
        });
        
        // Deep sub-bass cosmic chest rumble (49.0Hz, G1)
        subDrone = audioCtx.createOscillator();
        subGain = audioCtx.createGain();
        subDrone.type = 'sine';
        subDrone.frequency.setValueAtTime(49.0, now);
        subGain.gain.setValueAtTime(0.25, now);
        subDrone.connect(subGain);
        subDrone.start();
        
        // Master Organ Gain block
        const organMasterGain = audioCtx.createGain();
        organMasterGain.gain.setValueAtTime(1.0, now);
        organFilter.connect(organMasterGain);
        
        // Connect to our master crossfader node instead of directly to destination
        organMasterGain.connect(portalMasterGain);
        subGain.connect(portalMasterGain);

        // ==========================================
        // LAYER B: Authentic Chinese Guzheng (古筝 - Plucked Zither, No Flute)
        // ==========================================
        const triggerGuzhengPluck = (freq: number, volumeFactor = 1.0) => {
          if (!audioCtx || audioCtx.state === 'closed') return;
          const nowTime = audioCtx.currentTime;
          
          const osc1 = audioCtx.createOscillator();
          const osc2 = audioCtx.createOscillator();
          const pluckGain = audioCtx.createGain();
          const formatFilter = audioCtx.createBiquadFilter();

          // Authentic zither wave combination (bright sawtooth & resonance triangle)
          osc1.type = 'sawtooth';
          osc2.type = 'triangle';

          // String touch pitch-glide tension release
          osc1.frequency.setValueAtTime(freq * 1.018, nowTime);
          osc1.frequency.exponentialRampToValueAtTime(freq, nowTime + 0.12);

          osc2.frequency.setValueAtTime(freq * 0.982, nowTime);
          osc2.frequency.exponentialRampToValueAtTime(freq, nowTime + 0.12);

          // Wood resonance lowpass damping (sweeping down as high frequencies decay faster)
          formatFilter.type = 'lowpass';
          formatFilter.frequency.setValueAtTime(3500, nowTime);
          formatFilter.frequency.exponentialRampToValueAtTime(320, nowTime + 1.5);

          // Fast-attack slow-decay zither pluck amplitude envelope
          const targetVol = 0.22 * volumeFactor;
          pluckGain.gain.setValueAtTime(0.001, nowTime);
          pluckGain.gain.exponentialRampToValueAtTime(targetVol, nowTime + 0.006); // Instant string pluck strike
          pluckGain.gain.exponentialRampToValueAtTime(targetVol * 0.38, nowTime + 0.20); // Resonating string core
          pluckGain.gain.exponentialRampToValueAtTime(0.001, nowTime + 1.8); // Natural sustain decay

          osc1.connect(formatFilter);
          osc2.connect(formatFilter);
          formatFilter.connect(pluckGain);
          
          // Connect to the master crossfader node instead of directly to destination
          pluckGain.connect(portalMasterGain);

          osc1.start(nowTime);
          osc2.start(nowTime);
          osc1.stop(nowTime + 1.95);
          osc2.stop(nowTime + 1.95);
        };

        // Elegant Pentatonic Guzheng cascading rolls (C-major / A-minor pentatonic scale)
        const zhengPentatonicScale = [293.66, 329.63, 392.00, 440.00, 523.25, 587.33, 659.25, 783.99, 880.00, 1046.50, 1174.66, 1318.51];
        let zhengIndex = 0;

        const triggerGuzhengSequence = () => {
          if (!audioCtx || audioCtx.state === 'closed') return;
          const currentProgress = Math.min(1.0, (Date.now() - warpStartTime) / durationMs);
          
          // Stop triggering new plucks at the end (after 74%) so the sound decays peacefully before transition
          if (currentProgress > 0.74) {
            return;
          }

          if (currentProgress > 0.38) { // Emerge right before the 40% mark to trigger gorgeous entry
            const freq = zhengPentatonicScale[zhengIndex % zhengPentatonicScale.length];
            const volFactor = Math.min(1.0, (currentProgress - 0.35) * 2.2);
            triggerGuzhengPluck(freq, volFactor);
            
            zhengIndex = (zhengIndex + 1) % zhengPentatonicScale.length;
            // Shuffling intervals to emulate expressive human finger sweeps / rolling chords (历音)
            const nextInterval = 180 + Math.random() * 260; // 180ms - 440ms
            zhengTimeoutId = setTimeout(triggerGuzhengSequence, nextInterval);
          } else {
            zhengTimeoutId = setTimeout(triggerGuzhengSequence, 100);
          }
        };

        triggerGuzhengSequence();

        // ==========================================
        // LAYER C: Bronze Chime Bells (Imperial Bianzhong)
        // ==========================================
        const bellPentatonicScale = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 587.33, 659.25, 783.99, 880.00];
        let bellIndex = 0;

        const strikeBianZhong = (freq: number) => {
          if (!audioCtx || audioCtx.state === 'closed') return;
          
          const currentProgress = Math.min(1.0, (Date.now() - warpStartTime) / durationMs);
          const masterBellVol = 0.16 * currentProgress; // volume climbs as we travel backwards in history
          
          // Bell resonance harmonics (1x, 2.0x, 2.68x, 3.1x, 4.2x) that create authentic physical inharmonicity
          const bellPartials = [1.0, 2.0, 2.68, 3.12, 4.25];
          
          bellPartials.forEach((part, index) => {
            if (!audioCtx) return;
            const partialOsc = audioCtx.createOscillator();
            const partialGain = audioCtx.createGain();
            
            partialOsc.type = index === 0 ? 'triangle' : 'sine';
            partialOsc.frequency.setValueAtTime(freq * part, audioCtx.currentTime);
            
            // Higher partials decay significantly faster
            const partialDecay = index === 0 ? 3.2 : (2.4 / part);
            partialGain.gain.setValueAtTime(masterBellVol * (1.1 / part), audioCtx.currentTime);
            partialGain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + partialDecay);
            
            partialOsc.connect(partialGain);
            
            // Connect to our master crossfader node instead of directly to destination
            partialGain.connect(portalMasterGain);
            
            partialOsc.start();
            partialOsc.stop(audioCtx.currentTime + partialDecay + 0.15);
          });
        };

        const triggerChimeSequence = () => {
          if (!audioCtx || audioCtx.state === 'closed') return;
          const currentProgress = Math.min(1.0, (Date.now() - warpStartTime) / durationMs);
          
          // Stop triggering new bells at the end (after 74%) to clean up the sound field
          if (currentProgress > 0.74) {
            return;
          }

          if (currentProgress > 0.40) { // Begins precisely around 40%
            const freq = bellPentatonicScale[bellIndex % bellPentatonicScale.length];
            strikeBianZhong(freq);
            
            bellIndex = (bellIndex + 3) % bellPentatonicScale.length + Math.floor(Math.random() * 2);
            // Dynamic acceleration of standard metal ring
            const nextChime = Math.max(300, 750 - (currentProgress * 350));
            chimeTimeoutId = setTimeout(triggerChimeSequence, nextChime);
          } else {
            chimeTimeoutId = setTimeout(triggerChimeSequence, 100);
          }
        };

        triggerChimeSequence();

        // ==========================================
        // DYNAMIC AUDIO CONTROL SYSTEM (CROSSFADER)
        // ==========================================
        synthIntervalId = setInterval(() => {
          if (!audioCtx || audioCtx.state === 'closed') return;
          const p = Math.min(1.0, (Date.now() - warpStartTime) / durationMs);
          const nowTime = audioCtx.currentTime;

          // Organ filter sweep
          if (organFilter) {
            organFilter.frequency.setValueAtTime(100 + (p * 550), nowTime);
          }

          // Organ volume fades to 0 as we enter ancient Era (after 40% duration)
          let organFader = 1.0;
          if (p > 0.40) {
            organFader = Math.max(0.0, 1.0 - (p - 0.40) / 0.45); // fades out by 85% progress
          }
          
          organGains.forEach((g) => {
            g.gain.setValueAtTime(0.06 * organFader, nowTime);
          });
          if (subGain) {
            subGain.gain.setValueAtTime(0.25 * organFader, nowTime);
          }

          // Master fade-out at the very end of the 8 seconds (from 74% to 90% of the session)
          // Ensure we are fully silent in the final portion
          let masterFader = 1.0;
          if (p > 0.74) {
            masterFader = Math.max(0.0, 1.0 - (p - 0.74) / 0.16); // smooth curve to 0 by 90% progress
          }
          portalMasterGain.gain.setValueAtTime(0.7 * masterFader, nowTime);
        }, 50);
      }
    } catch (apiError) {
      console.warn("Spacetime audio synth initialization bypassed due to user consent/sandboxing.", apiError);
    }

    // Characters representing ancient records, seal scripts and temporal coordinates
    const characters = ["印", "贺", "昌", "鼎", "金", "儒", "简", "使", "未央", "海昏", "皇", "玺", "契", "王", "汉", "钟", "筑", "简", "书", "博"];
    
    // Construct 3D perspective square portals moving towards viewer (The Tesseract Corridor)
    const framesCount = 14;
    const squares: { z: number; speed: number; rotOffset: number }[] = [];
    for (let i = 0; i < framesCount; i++) {
      squares.push({
        z: (i / framesCount) * 900 + 40,
        speed: 12.5,
        rotOffset: i * 0.12
      });
    }

    // Characters pinned along the 4 interior corridor walls (top, right, bottom, left)
    const wallsChar: { wallIndex: number; relPos: number; z: number; speed: number; char: string; color: string }[] = [];
    for (let i = 0; i < 48; i++) {
      wallsChar.push({
        wallIndex: i % 4, // 0: Top, 1: Right, 2: Bottom, 3: Left
        relPos: Math.random() * 2 - 1,
        z: Math.random() * 850 + 50,
        speed: Math.random() * 9 + 11,
        char: characters[Math.floor(Math.random() * characters.length)],
        color: i % 2 === 0 ? 'rgba(201, 169, 110, 0.9)' : 'rgba(6, 182, 212, 0.85)'
      });
    }

    // High-speed spatial speeddust vector sparks flying from deep middle center
    const sparksArray: { x: number; y: number; z: number; speed: number; len: number; angle: number; color: string }[] = [];
    for (let i = 0; i < 50; i++) {
      sparksArray.push({
        x: Math.random() * width - width / 2,
        y: Math.random() * height - height / 2,
        z: Math.random() * 800 + 50,
        speed: Math.random() * 15 + 22,
        len: Math.random() * 25 + 10,
        angle: Math.random() * Math.PI * 2,
        color: i % 2 === 0 ? 'rgba(251, 191, 36, 0.45)' : 'rgba(34, 211, 238, 0.45)' // glowing gold/cyan streams
      });
    }

    let animationFrameId: number;
    const renderVortex = () => {
      // Elegant spatial trail depth buffer clears for gorgeous stardust clarity and motion blur control
      ctx.fillStyle = 'rgba(5, 6, 11, 0.28)'; 
      ctx.fillRect(0, 0, width, height);

      const cx = width / 2;
      const cy = height / 2;
      const timeSec = Date.now() * 0.001;

      // Calculate smooth high-precision warp stats
      const elapsed = Date.now() - warpStartTime;
      const progressFraction = Math.min(1.0, elapsed / durationMs);
      const smoothWarpPercent = Math.min(100, Math.floor(progressFraction * 100));
      const countdownSecLeft = Math.max(0.0, (durationMs - elapsed) / 1000);

      // Forcefully update state variables dynamically with smooth descending ticks
      setTurbulenceTimer(parseFloat(countdownSecLeft.toFixed(1)));

      // Draw perspective structural rays to anchor the box tunnel edges
      ctx.strokeStyle = 'rgba(201, 169, 110, 0.12)';
      ctx.lineWidth = 1.5;
      const fov = 350;

      // Draw elegant cinematic deep vignette shadows (light and shadow play with stardust clarity)
      ctx.save();
      const radialVignette = ctx.createRadialGradient(cx, cy, 40, cx, cy, Math.max(width, height) * 0.75);
      radialVignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
      radialVignette.addColorStop(0.45, 'rgba(5, 6, 11, 0.03)');
      radialVignette.addColorStop(0.8, 'rgba(4, 5, 8, 0.45)'); // softer cinematic shadow edges for crisp transparency
      radialVignette.addColorStop(1.0, 'rgba(3, 3, 5, 0.75)'); // soft dark border
      ctx.fillStyle = radialVignette;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();

      // Corners of theoretical viewport box at extreme depth
      const maxZScaleFar = fov / 900;
      const maxZScaleNear = fov / 40;
      const sizeFar = 380 * maxZScaleFar;
      const sizeNear = 380 * maxZScaleNear;

      // Draw the four main structural guide beams along the corridor corners
      const cornerDirs = [
        [-1, -1], [1, -1], [1, 1], [-1, 1]
      ];
      ctx.strokeStyle = 'rgba(201, 169, 110, 0.14)';
      ctx.lineWidth = 1.2;
      cornerDirs.forEach(([dx, dy]) => {
        ctx.beginPath();
        ctx.moveTo(cx + dx * sizeFar * 0.1, cy + dy * sizeFar * 0.1);
        ctx.lineTo(cx + dx * sizeNear * 2.2, cy + dy * sizeNear * 2.2);
        ctx.stroke();
      });

      // Draw brilliant celestial exit / backlit portal at the absolute core of the tunnel (Z = 900 depth)
      ctx.save();
      const exitSize = 25 + Math.sin(timeSec * 2.5) * 5;
      const radialGlow = ctx.createRadialGradient(cx, cy, 3, cx, cy, exitSize * 4.0);
      radialGlow.addColorStop(0, '#ffffff'); // pure solar white core
      radialGlow.addColorStop(0.22, 'rgba(254, 243, 199, 0.95)'); // shiny gold aura
      radialGlow.addColorStop(0.55, 'rgba(34, 211, 238, 0.50)'); // energetic cyan-blue light band
      radialGlow.addColorStop(1.0, 'rgba(5, 6, 11, 0)');
      ctx.fillStyle = radialGlow;
      ctx.beginPath();
      ctx.arc(cx, cy, exitSize * 4.0, 0, Math.PI * 2);
      ctx.fill();
      
      // Fine rectangular portal structure matching the reference's far end exit
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.50)';
      ctx.lineWidth = 1.0;
      ctx.strokeRect(cx - exitSize, cy - exitSize, exitSize * 2, exitSize * 2);
      ctx.restore();

      // Unified rotating twist equation for tesseract portals and wall characters
      const getTunnelRotation = (z: number, time: number) => {
        // Continuous elegant cosmic rotation (clockwise rotation over time)
        const spin = time * 0.35;
        // High-fidelity helical spiral twist down the tunnel corridor based on depth
        const spiral = (z / 900) * 1.85;
        // Beautiful oscillating warp twist to bring back the wave-like rotating transformation
        const wobble = Math.sin(time * 0.5 + (z / 180)) * 0.22;
        return spin + spiral + wobble;
      };

      // 1. Draw nested 3D square portals (Interstellar Tesseract Corridor frames)
      // Sort segments by depth z descending so they render back-to-front (Painter's Algorithm)
      const sortedSquares = [...squares].sort((a, b) => b.z - a.z);

      sortedSquares.forEach((sq) => {
        sq.z -= sq.speed * (1.1 + progressFraction * 0.4); // Accelerates slightly to increase tension
        if (sq.z <= 20) {
          sq.z = 900; // Reset back to deep background
        }

        const zNear = sq.z;
        // Far depth of this segment forms a hollow, thin 3D crystal cylinder section
        const zFar = sq.z + 45;

        const scaleNear = fov / zNear;
        const scaleFar = fov / zFar;

        const boxNear = 340 * scaleNear;
        const boxFar = 340 * scaleFar;

        const pOpacity = Math.min(1.0, Math.max(0.0, (1 - sq.z / 900) * (sq.z < 100 ? sq.z / 100 : 1)));

        // Dynamic coordinate rotating twist (gives spectacular continuous rotating spiral depth flex)
        const rotation = getTunnelRotation(sq.z, timeSec);

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(rotation);

        // Define corner vertices at near and far planes
        const nTL = { x: -boxNear, y: -boxNear };
        const nTR = { x: boxNear, y: -boxNear };
        const nBR = { x: boxNear, y: boxNear };
        const nBL = { x: -boxNear, y: boxNear };

        const fTL = { x: -boxFar, y: -boxFar };
        const fTR = { x: boxFar, y: -boxFar };
        const fBR = { x: boxFar, y: boxFar };
        const fBL = { x: -boxFar, y: boxFar };

        const themeId = Math.floor(sq.rotOffset * 43) % 3; // 0: Ancient Bronze, 1: Chrome Silver, 2: Cyber Slate

        const drawSegmentFace = (
          p1: { x: number; y: number },
          p2: { x: number; y: number },
          p3: { x: number; y: number },
          p4: { x: number; y: number },
          faceType: 'top' | 'right' | 'bottom' | 'left'
        ) => {
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.lineTo(p3.x, p3.y);
          ctx.lineTo(p4.x, p4.y);
          ctx.closePath();

          // Smooth gradient simulating crystal transparent glass & sweeping specular light-bands
          let grad: CanvasGradient;
          if (faceType === 'top' || faceType === 'bottom') {
            grad = ctx.createLinearGradient(0, p1.y, 0, p3.y);
          } else {
            grad = ctx.createLinearGradient(p1.x, 0, p3.x, 0);
          }

          if (themeId === 0) {
            // Antique Imperial Bronze: highly refractive crystal glass with elegant gold light bands
            grad.addColorStop(0, `rgba(28, 17, 8, ${pOpacity * 0.01})`);
            grad.addColorStop(0.12, `rgba(224, 153, 36, ${pOpacity * 0.12})`); // light golden rim
            grad.addColorStop(0.32, `rgba(255, 255, 255, ${pOpacity * 0.45})`); // ultra-brilliant white-gold specular light band
            grad.addColorStop(0.40, `rgba(115, 65, 15, ${pOpacity * 0.02})`); // clear glass gap
            grad.addColorStop(0.68, `rgba(251, 191, 36, ${pOpacity * 0.35})`); // second sharp golden slice of light
            grad.addColorStop(0.85, `rgba(244, 63, 94, ${pOpacity * 0.01})`); 
            grad.addColorStop(1.0, `rgba(18, 10, 5, ${pOpacity * 0.01})`);
          } else if (themeId === 1) {
            // High-fidelity Quicksilver / Chrome Glass
            grad.addColorStop(0, `rgba(10, 15, 25, ${pOpacity * 0.01})`);
            grad.addColorStop(0.18, `rgba(241, 245, 249, ${pOpacity * 0.45})`); // radiant white-silver reflection band
            grad.addColorStop(0.32, `rgba(30, 41, 59, ${pOpacity * 0.02})`); // clear space gap
            grad.addColorStop(0.55, `rgba(255, 255, 255, ${pOpacity * 0.55})`); // blinding specular white mercury band
            grad.addColorStop(0.72, `rgba(51, 65, 85, ${pOpacity * 0.01})`);
            grad.addColorStop(0.85, `rgba(203, 213, 225, ${pOpacity * 0.22})`); // soft tertiary sheen
            grad.addColorStop(1.0, `rgba(15, 23, 42, ${pOpacity * 0.01})`);
          } else {
            // Stardust Indigo / Ethereal Vector Cyan Glass
            grad.addColorStop(0, `rgba(6, 10, 18, ${pOpacity * 0.01})`);
            grad.addColorStop(0.15, `rgba(6, 182, 212, ${pOpacity * 0.35})`); // glowing laser cyan highlight band
            grad.addColorStop(0.30, `rgba(15, 23, 42, ${pOpacity * 0.02})`);
            grad.addColorStop(0.52, `rgba(255, 255, 255, ${pOpacity * 0.50})`); // intense starlight white beam
            grad.addColorStop(0.70, `rgba(99, 102, 241, ${pOpacity * 0.28})`); // secondary royal violet flare
            grad.addColorStop(0.88, `rgba(8, 14, 28, ${pOpacity * 0.01})`);
            grad.addColorStop(1.0, `rgba(4, 6, 10, ${pOpacity * 0.01})`);
          }

          ctx.fillStyle = grad;
          ctx.fill();

          // Semi-transparent fine wireframe on each glass segment panel to represent tesseract facets
          ctx.strokeStyle = themeId === 0 
            ? `rgba(201, 169, 110, ${pOpacity * 0.15})` 
            : themeId === 1 
            ? `rgba(255, 255, 255, ${pOpacity * 0.12})`
            : `rgba(6, 182, 212, ${pOpacity * 0.14})`;
          ctx.lineWidth = Math.max(0.5, scaleNear * 0.75);
          ctx.stroke();
        };

        // Render the 4 3D transparent glass faces mapping the walls of this segment
        drawSegmentFace(fTL, fTR, nTR, nTL, 'top');
        drawSegmentFace(fTR, fBR, nBR, nTR, 'right');
        drawSegmentFace(fBR, fBL, nBL, nBR, 'bottom');
        drawSegmentFace(fBL, fTL, nTL, nBL, 'left');

        // Draw glowing neon laser joint lines at the corners of the corridor with screen composite mode
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        ctx.strokeStyle = themeId === 1 
          ? `rgba(6, 182, 212, ${pOpacity * 0.45})` 
          : themeId === 0
          ? `rgba(245, 158, 11, ${pOpacity * 0.45})`
          : `rgba(139, 92, 246, ${pOpacity * 0.45})`; // violet laser joints
        ctx.lineWidth = Math.max(0.6, scaleNear * 1.4);
        ctx.shadowColor = themeId === 1 ? '#06b6d4' : themeId === 0 ? '#f59e0b' : '#8b5cf6';
        ctx.shadowBlur = Math.max(1.0, scaleNear * 6);

        ctx.beginPath();
        ctx.moveTo(fTL.x, fTL.y); ctx.lineTo(nTL.x, nTL.y);
        ctx.moveTo(fTR.x, fTR.y); ctx.lineTo(nTR.x, nTR.y);
        ctx.moveTo(fBR.x, fBR.y); ctx.lineTo(nBR.x, nBR.y);
        ctx.moveTo(fBL.x, fBL.y); ctx.lineTo(nBL.x, nBL.y);
        ctx.stroke();
        ctx.restore();

        // Inner frame division border
        ctx.strokeStyle = `rgba(255, 255, 255, ${pOpacity * 0.08})`;
        ctx.lineWidth = Math.max(0.5, scaleNear * 0.6);
        ctx.strokeRect(-boxNear, -boxNear, boxNear * 2, boxNear * 2);

        // Additional independent rotating nested box effect (respecting original themed colors)
        ctx.save();
        // Counter-rotating or fast-forward rotating box inside the current box segment!
        ctx.rotate(timeSec * 0.95 - sq.rotOffset * 1.5);
        ctx.strokeStyle = themeId === 0 
          ? `rgba(201, 169, 110, ${pOpacity * 0.28})` 
          : themeId === 1 
          ? `rgba(255, 255, 255, ${pOpacity * 0.25})` 
          : `rgba(6, 182, 212, ${pOpacity * 0.26})`; 
        ctx.lineWidth = Math.max(0.55, scaleNear * 0.88);
        const innerBoxSize = boxNear * 0.72; // nested concentric box size
        ctx.strokeRect(-innerBoxSize, -innerBoxSize, innerBoxSize * 2, innerBoxSize * 2);
        ctx.restore();

        ctx.restore();
      });

      // Draw high-fidelity vertical and horizontal specular sheen bands overlaying the corridor walls
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const shimmerTime = timeSec * 0.42;
      const sheenX = (Math.sin(shimmerTime) * 0.5 + 0.5) * width;
      const sheenY = (Math.cos(shimmerTime) * 0.5 + 0.5) * height;

      // Vertical reflective sweep
      const vSweep = ctx.createLinearGradient(sheenX - 160, 0, sheenX + 160, 0);
      vSweep.addColorStop(0, 'rgba(255, 255, 255, 0)');
      vSweep.addColorStop(0.46, 'rgba(201, 169, 110, 0.05)');
      vSweep.addColorStop(0.5, 'rgba(255, 254, 248, 0.16)'); // bright white-gold reflection beam
      vSweep.addColorStop(0.54, 'rgba(34, 211, 238, 0.06)'); // cyan secondary flare
      vSweep.addColorStop(1.0, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = vSweep;
      ctx.fillRect(0, 0, width, height);

      // Horizontal reflective sweep
      const hSweep = ctx.createLinearGradient(0, sheenY - 160, 0, sheenY + 160);
      hSweep.addColorStop(0, 'rgba(255, 255, 255, 0)');
      hSweep.addColorStop(0.48, 'rgba(107, 91, 186, 0.04)'); // royal indigo flare
      hSweep.addColorStop(0.5, 'rgba(255, 255, 255, 0.12)'); // pristine white highlight beam
      hSweep.addColorStop(0.52, 'rgba(232, 213, 163, 0.04)');
      hSweep.addColorStop(1.0, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = hSweep;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();

      // 2. Render high-speed space travel vector flares flying out from the center (glowing trails with white cores)
      sparksArray.forEach(sp => {
        sp.z -= sp.speed;
        if (sp.z <= 10) {
          sp.z = 800;
          sp.x = Math.random() * width - cx;
          sp.y = Math.random() * height - cy;
        }

        const scale = fov / sp.z;
        const px = cx + sp.x * scale;
        const py = cy + sp.y * scale;
        const speedLen = sp.len * (1.1 + (1.0 - sp.z / 800) * 3); // stretch proportionally to proximity

        const pOpacity = Math.min(1.0, Math.max(0.0, (1 - sp.z / 800) * (sp.z < 100 ? sp.z / 100 : 1)));

        // Create high-fidelity glowing line gradient trail
        const sparkGrad = ctx.createLinearGradient(px, py, px + (sp.x / 20) * scale * speedLen, py + (sp.y / 20) * scale * speedLen);
        sparkGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
        sparkGrad.addColorStop(0.35, sp.color.replace('0.45)', `${pOpacity * 0.85}`));
        sparkGrad.addColorStop(0.7, '#ffffff'); // shiny hot core of the meteor/star trail
        sparkGrad.addColorStop(1.0, 'rgba(255, 255, 255, 0)');

        ctx.strokeStyle = sparkGrad;
        ctx.lineWidth = Math.max(0.85, scale * 1.8);
        ctx.beginPath();
        ctx.moveTo(px, py);
        
        const dx = (sp.x / 20) * scale;
        const dy = (sp.y / 20) * scale;
        ctx.lineTo(px + dx * speedLen, py + dy * speedLen);
        ctx.stroke();
      });

      // 3. Render traditional characters traveling along the top, bottom, left, and right walls of our square tube
      wallsChar.forEach((wc) => {
        wc.z -= wc.speed;
        if (wc.z <= 20) {
          wc.z = 900;
        }

        const scale = fov / wc.z;
        const boxSize = 340 * scale; // tunnel boundary matched with box size
        const pOpacity = Math.min(1.0, Math.max(0.0, (1 - wc.z / 900) * (wc.z < 150 ? wc.z / 150 : 1)));

        // Determine 3D (X, Y) layout based on which wall it belongs to
        let rx = 0;
        let ry = 0;
        const wallOffset = wc.relPos * boxSize;

        if (wc.wallIndex === 0) {
          // Top wall
          rx = wallOffset;
          ry = -boxSize;
        } else if (wc.wallIndex === 1) {
          // Right wall
          rx = boxSize;
          ry = wallOffset;
        } else if (wc.wallIndex === 2) {
          // Bottom wall
          rx = wallOffset;
          ry = boxSize;
        } else {
          // Left wall
          rx = -boxSize;
          ry = wallOffset;
        }

        const fontSize = Math.max(9, Math.min(28, scale * 15));
        const charRot = getTunnelRotation(wc.z, timeSec);

        ctx.save();
        ctx.font = `${fontSize}px "Courier New", "KaiTi", "STKaiti", serif`;
        ctx.fillStyle = wc.color.replace(')', `, ${pOpacity})`).replace('0.9)', ` ${pOpacity * 0.9})`).replace('0.85)', ` ${pOpacity * 0.85})`);
        
        // Tilt text slightly towards matching perspective wall planes for extreme visual polish
        let textAngle = 0;
        if (wc.wallIndex === 0 || wc.wallIndex === 2) textAngle = 0;
        else textAngle = Math.PI / 2;
        
        // Translate to the center, rotate by the exact tunnel spiral rotation at this depth, 
        // then translate relative to the rotated coordinate system so words anchor perfectly to the walls!
        ctx.translate(cx, cy);
        ctx.rotate(charRot);
        ctx.translate(rx, ry);
        ctx.rotate(textAngle);
        ctx.fillText(wc.char, 0, 0);
        ctx.restore();
      });

      // 4. White-gold portal central exit core light ray
      ctx.save();
      const portalGrad = ctx.createRadialGradient(cx, cy, 2, cx, cy, 140 * (fov / 900) + 15);
      portalGrad.addColorStop(0, '#ffffff');
      portalGrad.addColorStop(0.2, '#fef3c7'); // amber white glow
      portalGrad.addColorStop(0.6, 'rgba(217, 119, 6, 0.22)'); // golden energy dust
      portalGrad.addColorStop(1.0, 'rgba(6, 5, 5, 0)');
      
      ctx.fillStyle = portalGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, 150, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 5. Draw Central Floating Cosmic Envoy weightless robes shadow in the middle of tesseract
      ctx.save();
      const floatY = cy + Math.sin(timeSec * 2.8) * 8;
      const agentScale = 0.58 + Math.sin(timeSec * 0.4) * 0.04; // slow floating perspective drift
      ctx.translate(cx, floatY);
      ctx.scale(agentScale, agentScale);
      
      // Gorgeous golden glowing outline shadow
      ctx.shadowColor = '#f59e0b';
      ctx.shadowBlur = 24;

      // Draw flowing classical Han Dynasty imperial robe silhouette
      ctx.fillStyle = 'rgba(10, 8, 7, 0.96)';
      ctx.strokeStyle = '#c9a96e';
      ctx.lineWidth = 1.5;
      
      ctx.beginPath();
      // Head with traditional guan crown
      ctx.arc(0, -60, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      
      // Small hair ribbon/crown protrusion
      ctx.beginPath();
      ctx.moveTo(-3, -71);
      ctx.lineTo(0, -82);
      ctx.lineTo(3, -71);
      ctx.closePath();
      ctx.fillStyle = '#b91c1c'; // Imperial cinnabar ribbon
      ctx.fill();
      ctx.stroke();

      // Body robes structure
      ctx.fillStyle = 'rgba(12, 10, 8, 0.96)';
      ctx.beginPath();
      ctx.moveTo(-8, -49);
      ctx.bezierCurveTo(-22, -38, -32, -32, -45, -34); // Left sleeve top
      ctx.bezierCurveTo(-55, -35, -75, -20, -78, -5); // Extended left arm sleeve (weightless drift)
      ctx.bezierCurveTo(-70, 5, -50, 10, -32, -10); // Sleeve flap contour
      
      // Bodice & bottom pooling robe hem
      ctx.lineTo(-24, 45); 
      ctx.bezierCurveTo(-30, 75, -25, 80, 0, 82); // Weightless bottom hem center
      ctx.bezierCurveTo(25, 80, 30, 75, 24, 45);
      
      // Right sleeve top and right extended arm
      ctx.lineTo(32, -10);
      ctx.bezierCurveTo(50, 10, 70, 5, 78, -5); 
      ctx.bezierCurveTo(75, -20, 55, -35, 45, -34);
      ctx.bezierCurveTo(32, -32, 22, -38, 8, -49);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Draw central Han chest seal stamp pattern on the secret agent's uniform
      ctx.fillStyle = '#b91c1c'; // stamp platform
      ctx.fillRect(-10, -22, 20, 20);
      ctx.strokeStyle = '#ebd7b5';
      ctx.lineWidth = 1;
      ctx.strokeRect(-9, -21, 18, 18);
      
      // Minimalist golden "密使" seal script inscription
      ctx.fillStyle = 'rgba(235, 215, 181, 0.95)';
      ctx.font = 'bold 6.5px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('密', 0, -14);
      ctx.fillText('使', 0, -6);

      ctx.restore();

      // 6. Draw HUD Center Indicator in Wormhole center
      ctx.fillStyle = 'rgba(10, 8, 6, 0.72)';
      ctx.beginPath();
      ctx.arc(cx, cy, 80, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(201, 169, 110, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, 80, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#ebd7b5';
      ctx.font = 'bold 9px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`YEAR COGNITIVE`, cx, cy - 22);
      
      // Counting down year BC
      const countdownYear = 2026 - Math.floor(progressFraction * 4114);
      ctx.fillStyle = '#f59e0b';
      ctx.font = 'bold 15px "Courier New", monospace';
      ctx.fillText(countdownYear > 0 ? `${countdownYear} AD` : `${Math.abs(countdownYear)} BC`, cx, cy);

      ctx.fillStyle = 'rgba(6, 182, 212, 1.0)';
      ctx.font = 'bold 8px monospace';
      ctx.fillText(`WARP: ${smoothWarpPercent}%`, cx, cy + 22);

      // Glitch flash lines occasionally
      if (Math.random() > 0.96) {
        ctx.fillStyle = 'rgba(201, 169, 110, 0.18)';
        ctx.fillRect(0, Math.random() * height, width, Math.random() * 6);
      }

      animationFrameId = requestAnimationFrame(renderVortex);
    };

    renderVortex();

    // Resize listener
    const handleResize = () => {
      if (!canv) return;
      width = canv.width = window.innerWidth;
      height = canv.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    // Countdown logic triggers next phase at 8000ms
    const timer = setTimeout(() => {
      setStep('ai_boot');
      triggerAiBootProcess();
    }, 8000);

    return () => {
      cancelAnimationFrame(animationFrameId);
      clearTimeout(timer);
      window.removeEventListener('resize', handleResize);
      
      // Clean up synth audio elements
      try {
        if (chimeTimeoutId) clearTimeout(chimeTimeoutId);
        if (zhengTimeoutId) clearTimeout(zhengTimeoutId);
        if (synthIntervalId) clearInterval(synthIntervalId);
        
        organOscs.forEach((o) => {
          try { o.stop(); } catch(e) {}
        });
        if (subDrone) {
          try { subDrone.stop(); } catch(e) {}
        }
        
        if (audioCtx && audioCtx.state !== 'closed') {
          audioCtx.close();
        }
      } catch (audioStopErr) {
        console.warn("Synth cleanup completed with silent handle.", audioStopErr);
      }
    };
  }, [step]);

  // AI boot process timeline
  const triggerAiBootProcess = () => {
    let p = 0;
    const progressInterval = setInterval(() => {
      p += Math.floor(Math.random() * 5) + 3;
      if (p >= 100) {
        p = 100;
        clearInterval(progressInterval);
        setTimeout(() => {
          setStep('role_intro');
        }, 1200);
      }
      setBootProgress(p);

      // Append logs dynamically
      const logIdx = Math.floor((p / 100) * SYSTEM_LOGS_TEMPLATES.length);
      const activeLogs = SYSTEM_LOGS_TEMPLATES.slice(0, Math.min(SYSTEM_LOGS_TEMPLATES.length, logIdx + 1));
      setBootLogs(activeLogs);
    }, 120);
  };

  const startVortexStep = () => {
    setStep('turbulence');
    setTurbulenceTimer(8.0);
  };

  const handleNextStep = () => {
    if (step === 'role_intro') {
      setStep('selfie_mirror');
    }
  };

  // Turn on WebCam to execute raw capturing
  const startCamera = async () => {
    setIsCapturing(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
    } catch (err) {
      console.warn("Camera failed to start:", err);
      setIsCapturing(false);
      alert("无法调用系统摄像头，请确认设备是否支持，或使用「从相册上传」功能。注意：浏览器对非 https/localhost 网址限制摄像头权限。");
    }
  };

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        canvas.width = 300;
        canvas.height = 300;
        
        // Prevent camera distortion by cropping the center 1:1 square of the video feed
        const videoWidth = video.videoWidth || 300;
        const videoHeight = video.videoHeight || 300;
        const minDim = Math.min(videoWidth, videoHeight);
        const sx = (videoWidth - minDim) / 2;
        const sy = (videoHeight - minDim) / 2;

        ctx.save();
        ctx.translate(canvas.width, 0);
        ctx.scale(-1, 1); // Mirror
        ctx.drawImage(
          video,
          sx, sy, minDim, minDim, // Source 1:1 box
          0, 0, canvas.width, canvas.height // Destination 1:1 box
        );
        ctx.restore();
        
        const dataUrl = canvas.toDataURL('image/jpeg');
        setSelfie(dataUrl);
        
        // Stop audio & video streams
        const stream = video.srcObject as MediaStream;
        if (stream) {
          stream.getTracks().forEach(track => track.stop());
        }
        setIsCapturing(false);
        
        // AUTOMATICALLY start AI generation as required by Markdown
        applyHanStyling(dataUrl);
      }
    }
  };
const generateMockSelfie = (fallbackSrc?: string) => {
    const canvas = document.createElement('canvas');
    canvas.width = 300;
    canvas.height = 300;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      // Golden Parchment paper background style
      const grad = ctx.createRadialGradient(150, 150, 20, 150, 150, 180);
      grad.addColorStop(0, '#ebd7b5');
      grad.addColorStop(1, '#ab8e60');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 300, 300);
      
      // Draw classical ink circle frame
      ctx.strokeStyle = '#631d1d';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(150, 150, 115, 0, Math.PI * 2);
      ctx.stroke();

      // Horizontal lines in ink wash styling
      ctx.strokeStyle = 'rgba(99,29,29,0.12)';
      ctx.lineWidth = 1.5;
      for (let y = 35; y < 270; y += 14) {
        ctx.beginPath();
        ctx.moveTo(35, y);
        ctx.lineTo(265, y);
        ctx.stroke();
      }

      // Draw massive seal "密" character using elegant layout
      ctx.fillStyle = '#631d1d';
      ctx.font = 'bold 80px "Courier New", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('密', 150, 130);

      // Label sash/banner
      ctx.fillStyle = '#c9a96e';
      ctx.fillRect(80, 190, 140, 5);
      
      ctx.font = 'bold 12px monospace';
      ctx.fillStyle = '#111';
      ctx.fillText('长安御降密使印鉴', 150, 220);

      const dataUrl = canvas.toDataURL('image/jpeg');
      setSelfie(dataUrl);
      applyHanStyling(dataUrl);
    }
  };

  const applyHanStyling = async (srcUrl: string) => {
    setStyleStatus('styling');
    setStylingError(null);
    playPulseSynth(330, 'triangle', 0.4);
    
    try {
      const response = await fetch('/api/ai/avatar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: srcUrl })
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || 'Avatar API response failed');
      }

      const data = await response.json();
      if (data.image) {
        // Overlay sharp classical subtitle and museum watermark on AI output
        const canvas = document.createElement('canvas');
        canvas.width = 512;
        canvas.height = 512;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const aiImg = new Image();
          aiImg.onload = () => {

            ctx.drawImage(aiImg, 0, 0, 512, 512);

            // Translucent black ribbon for subtitle
            ctx.fillStyle = 'rgba(12, 10, 8, 0.78)';
            ctx.fillRect(40, 440, 432, 42);
            ctx.strokeStyle = 'rgba(201, 169, 110, 0.45)';
            ctx.lineWidth = 1.5;
            ctx.strokeRect(40, 440, 432, 42);

            // Subtitle text: 大汉密使 · 元康三年 · 豫章海昏
            ctx.fillStyle = '#ebd7b5';
            ctx.font = 'bold 16px "STKaiti", "KaiTi", "BiauKai", serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('大汉密使 · 元康三年 · 豫章海昏', 256, 461);

            // Cinnabar red stamp
            ctx.fillStyle = 'rgba(163, 29, 29, 0.9)';
            ctx.fillRect(48, 446, 30, 30);
            ctx.strokeStyle = '#ebd7b5';
            ctx.lineWidth = 1;
            ctx.strokeRect(50, 448, 26, 26);
            ctx.font = 'bold 9px monospace';
            ctx.fillStyle = '#ebd7b5';
            ctx.fillText('密使', 63, 461);

            // Museum watermark and visit timestamp in corner
            ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
            ctx.font = '10px monospace';
            ctx.textAlign = 'right';
            const dateStr = `海昏侯国遗址博物馆 · ${new Date().toLocaleDateString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' })}  [ 参观留念 ]`;
            ctx.fillText(dateStr, 490, 502);

            const finalUrl = canvas.toDataURL('image/jpeg', 0.9);
            setStyledSelfie(finalUrl);
            setStyleStatus('completed');
          };
          aiImg.onerror = () => {
            console.error('Failed to load generated AI image. Falling back to simulation.');
            setStyledSelfie(srcUrl); // Fallback to raw image
            setStyleStatus('completed');
            setStylingError('AI生成的画像无法渲染，已退回本地合成。');
          };
          aiImg.src = data.image;
        } else {
          setStyledSelfie(data.image);
          setStyleStatus('completed');
        }
        return;
      }
    } catch (apiError: any) {
      console.log("[Info] AI avatar generation gracefully falling back to offline canvas rendering: " + (apiError?.message || apiError));
      setStylingError(null); // Keep it null so no ugly error messages pop up on screen
    }

    // High quality canvas simulation fallback
    setTimeout(() => {
      const canvas = document.createElement('canvas');
      canvas.width = 360;
      canvas.height = 360;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        // 1. Draw base canvas background
        ctx.fillStyle = '#0f0c08';
        ctx.fillRect(0, 0, 360, 360);

        // Draw parchment base texture
        const extGrad = ctx.createRadialGradient(180, 180, 50, 180, 180, 240);
        extGrad.addColorStop(0, '#1c1510');
        extGrad.addColorStop(1, '#090706');
        ctx.fillStyle = extGrad;
        ctx.fillRect(0, 0, 360, 360);

        // Draw majestic Han Dynasty Museum Palace Gate/Pillars & bronze flying horse statue
        ctx.strokeStyle = 'rgba(201, 169, 110, 0.15)';
        ctx.lineWidth = 1.5;
        
        ctx.beginPath();
        ctx.moveTo(30, 80);
        ctx.quadraticCurveTo(180, 50, 330, 80);
        ctx.lineTo(330, 95);
        ctx.quadraticCurveTo(180, 75, 30, 95);
        ctx.closePath();
        ctx.fillStyle = 'rgba(201, 169, 110, 0.05)';
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = 'rgba(99, 29, 29, 0.18)';
        ctx.fillRect(35, 95, 16, 220);
        ctx.fillRect(309, 95, 16, 220);

        ctx.strokeStyle = 'rgba(201, 169, 110, 0.3)';
        ctx.strokeRect(35, 95, 16, 220);
        ctx.strokeRect(309, 95, 16, 220);

        // Undisturbed prominent bronze horse statue "天禄" in left background (not blocked by user)
        ctx.strokeStyle = 'rgba(16, 185, 129, 0.22)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(55, 190);
        ctx.quadraticCurveTo(75, 160, 95, 195);
        ctx.lineTo(95, 230);
        ctx.quadraticCurveTo(75, 245, 55, 220);
        ctx.closePath();
        ctx.fillStyle = 'rgba(16, 185, 129, 0.07)';
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = 'rgba(16, 185, 129, 0.15)';
        ctx.font = 'bold 8px monospace';
        ctx.fillText('天禄青铜宝马', 76, 180);

        ctx.fillStyle = 'rgba(201, 169, 110, 0.08)';
        ctx.font = 'bold 12px "STKaiti", "KaiTi", serif';
        ctx.textAlign = 'center';
        ctx.fillText('大汉海昏侯时空间屏', 180, 115);

        // Highlight custom themed texts
        ctx.fillStyle = 'rgba(201, 169, 110, 0.14)';
        ctx.font = '9.5px serif';
        ctx.fillText('【 儒 臣 雅 制 · 礼 乐 治 邦 】', 180, 311);

        const userImg = new Image();
        userImg.onload = () => {
          const uW = userImg.width || 300;
          const uH = userImg.height || 300;
          const uMin = Math.min(uW, uH);
          const uSx = (uW - uMin) / 2;
          const uSy = (uH - uMin) / 2;

          ctx.save();
          const frameSize = 176;
          const frameX = (360 - frameSize) / 2 + 10; // offset slightly right to make sure bronze horse on left is not blocked!
          const frameY = (360 - frameSize) / 2 - 10;

          ctx.strokeStyle = '#c9a96e';
          ctx.lineWidth = 2.5;
          ctx.strokeRect(frameX, frameY, frameSize, frameSize);
          
          ctx.shadowColor = 'rgba(0,0,0,0.6)';
          ctx.shadowBlur = 8;
          ctx.fillStyle = '#0a0908';
          ctx.fillRect(frameX + 2, frameY + 2, frameSize - 4, frameSize - 4);
          ctx.restore();

          // Render face
          ctx.drawImage(
            userImg,
            uSx, uSy, uMin, uMin,
            frameX + 3, frameY + 3, frameSize - 6, frameSize - 6
          );

          // Apply gorgeous watercolor filtering overlays onto the face
          ctx.save();
          ctx.beginPath();
          ctx.rect(frameX + 3, frameY + 3, frameSize - 6, frameSize - 6);
          ctx.clip();
          
          ctx.globalCompositeOperation = 'color';
          ctx.fillStyle = 'rgba(202, 138, 4, 0.62)'; // gold/amber
          ctx.fillRect(frameX, frameY, frameSize, frameSize);

          ctx.globalCompositeOperation = 'multiply';
          ctx.fillStyle = 'rgba(244, 235, 212, 0.38)';
          ctx.fillRect(frameX, frameY, frameSize, frameSize);
          ctx.restore();

          // 3. Draw Classical Attires Overlays beautifully
          // Male gets Jinxian Guan (进贤冠) crown, Female gets swinging golden BuYao (步摇) details
          ctx.save();
          if (currentGender === 'female') {
            // Shiny gold BuYao structure at top-left of the hair frame
            ctx.strokeStyle = '#eab308';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(frameX + 35, frameY + 20);
            ctx.quadraticCurveTo(frameX + 15, frameY + 10, frameX + 8, frameY + 30);
            ctx.stroke();

            // Dangling beads strings (3 rows dangling)
            ctx.fillStyle = '#dc2626'; // coral red beads
            ctx.strokeStyle = '#fca5a5';
            ctx.lineWidth = 1;
            ctx.setLineDash([2, 2]);
            ctx.beginPath();
            ctx.moveTo(frameX + 8, frameY + 30);
            ctx.lineTo(frameX + 8, frameY + 54);
            ctx.stroke();
            ctx.setLineDash([]);
            
            ctx.beginPath();
            ctx.arc(frameX + 8, frameY + 55, 3.5, 0, Math.PI*2);
            ctx.arc(frameX + 14, frameY + 48, 2.5, 0, Math.PI*2);
            ctx.fill();

            // Robes details: curved crossed collar (交领曲裾深衣)
            ctx.fillStyle = style === 'wubing' ? '#991b1b' : style === 'civil' ? '#7c2d12' : '#312e81';
            ctx.beginPath();
            ctx.moveTo(frameX + 25, frameY + frameSize - 3);
            ctx.lineTo(frameX + 88, frameY + frameSize - 35);
            ctx.lineTo(frameX + 151, frameY + frameSize - 3);
            ctx.closePath();
            ctx.fill();

            // Gold embroider borders
            ctx.strokeStyle = '#fbbf24';
            ctx.lineWidth = 3.5;
            ctx.beginPath();
            ctx.moveTo(frameX + 25, frameY + frameSize - 3);
            ctx.lineTo(frameX + 88, frameY + frameSize - 35);
            ctx.stroke();
          } else {
            // Draw Jinxian Guan (进贤冠) sitting on top
            ctx.fillStyle = '#1c1917';
            ctx.beginPath();
            ctx.moveTo(frameX + 50, frameY + 4);
            ctx.lineTo(frameX + 126, frameY + 4);
            ctx.lineTo(frameX + 116, frameY + 26);
            ctx.lineTo(frameX + 60, frameY + 26);
            ctx.closePath();
            ctx.fill();

            // Amber lining
            ctx.strokeStyle = '#d97706';
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.moveTo(frameX + 60, frameY + 24);
            ctx.lineTo(frameX + 116, frameY + 24);
            ctx.stroke();
            
            // Jade gem
            ctx.fillStyle = '#10b981';
            ctx.fillRect(frameX + 84, frameY + 10, 8, 8);

            // Robes details: straight crossed collar (交领直裾深衣)
            ctx.fillStyle = style === 'wubing' ? '#7f1d1d' : style === 'civil' ? '#451a03' : '#1e1b4b';
            ctx.beginPath();
            ctx.moveTo(frameX + 18, frameY + frameSize - 3);
            ctx.lineTo(frameX + 88, frameY + frameSize - 40);
            ctx.lineTo(frameX + 158, frameY + frameSize - 3);
            ctx.closePath();
            ctx.fill();

            // Embroidered sash board
            ctx.strokeStyle = '#c9a96e';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(frameX + 18, frameY + frameSize - 3);
            ctx.lineTo(frameX + 88, frameY + frameSize - 40);
            ctx.stroke();
          }
          ctx.restore();

          // Cinnabar stamp decal on the lower corner
          const sealSize = 44;
          const sealX = 270;
          const sealY = 244;
          
          ctx.fillStyle = '#991b1b';
          ctx.fillRect(sealX, sealY, sealSize, sealSize);
          
          ctx.strokeStyle = '#ebd7b5';
          ctx.lineWidth = 1.2;
          ctx.strokeRect(sealX + 2, sealY + 2, sealSize - 4, sealSize - 4);
          
          ctx.font = 'bold 9.5px "Courier New", serif';
          ctx.fillStyle = '#ebd7b5';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('大汉', sealX + sealSize / 2, sealY + 14);
          ctx.fillText('御印', sealX + sealSize / 2, sealY + 31);

          // IMAGE SUBTITLE REQUISITE (隶书题款: "大汉密使 · 元康三年 · 豫章海昏")
          ctx.fillStyle = 'rgba(15, 12, 10, 0.9)';
          ctx.fillRect(40, 318, 280, 26);
          ctx.strokeStyle = 'rgba(201, 169, 110, 0.38)';
          ctx.lineWidth = 1.2;
          ctx.strokeRect(40, 318, 280, 26);

          ctx.fillStyle = '#ebd7b5';
          ctx.font = 'bold 10px "STKaiti", "KaiTi", monospace';
          ctx.textAlign = 'center';
          ctx.fillText('大汉密使 · 元康三年 · 豫章海昏', 180, 334);

          // Outer vintage frame lines
          ctx.strokeStyle = 'rgba(201,169,110,0.45)';
          ctx.lineWidth = 1.2;
          ctx.strokeRect(10, 10, 340, 340);
          ctx.strokeStyle = 'rgba(201,169,110,0.18)';
          ctx.lineWidth = 0.5;
          ctx.strokeRect(13, 13, 334, 334);

          const fusedImgUrl = canvas.toDataURL('image/jpeg');
          setStyledSelfie(fusedImgUrl);
          setStyleStatus('completed');
        };
        userImg.src = srcUrl;
      }
    }, 1200);
  };

  const handleStyleChange = (style: 'wubing' | 'civil' | 'cosmic') => {
    setCustomStyle(style);
    if (selfie) {
      applyHanStyling(selfie, style);
    }
  };

  return (
    <div id="prologue-stage" className="relative min-h-full w-full flex flex-col items-center justify-start p-2 sm:p-4 bg-[#0a0a09] text-left font-sans select-none">
      
      {/* Universal backdrops */}
      <div className="absolute inset-0 bg-radial-[circle_at_center,rgba(28,22,17,0.38)_0%,rgba(10,10,9,1)_95%] z-0 pointer-events-none" />
      
      {/* Audio Control Toggle */}
      <div className="absolute top-4 right-4 z-50">
        <button
          onClick={() => {
            if (isPlayingVoice && 'speechSynthesis' in window) {
              window.speechSynthesis.cancel();
            }
            setIsPlayingVoice(!isPlayingVoice);
          }}
          className="p-2 bg-black/60 border border-[#c9a96e]/30 rounded-full hover:bg-black/80 transition-all text-[#c9a96e]"
          title={isPlayingVoice ? "关闭语音播报" : "开启语音播报"}
        >
          {isPlayingVoice ? "🔊" : "🔇"}
        </button>
      </div>
      
      {/* Elegant Han corner patterns */}
      <div className="absolute top-4 left-4 w-12 h-12 border-t-2 border-l-2 border-[#6b5b3a]/30 pointer-events-none" />
      <div className="absolute top-4 right-4 w-12 h-12 border-t-2 border-r-2 border-[#6b5b3a]/30 pointer-events-none" />
      <div className="absolute bottom-4 left-4 w-12 h-12 border-b-2 border-l-2 border-[#6b5b3a]/30 pointer-events-none" />
      <div className="absolute bottom-4 right-4 w-12 h-12 border-b-2 border-r-2 border-[#6b5b3a]/30 pointer-events-none" />

      {/* STATE 1: Lobby invitation / ticket gate */}
      {step === 'lobby_enter' && (
        <div className="w-full max-w-md md:max-w-xl bg-[#14120e] border-2 border-double border-[#c9a96e]/35 rounded-xl p-4 sm:p-6 shadow-2xl relative z-10 animate-fade-in text-center font-sans">
          <div className="absolute right-4 top-2 text-[9px] font-mono text-[#c9a96e]/40 tracking-wider">
            VER: V3.0 COGNITIVE
          </div>

          <div className="w-10 h-10 bg-radial-[circle,rgba(201,169,110,0.25),transparent] border border-[#c9a96e]/60 rounded-full flex items-center justify-center text-2xl text-[#c9a96e] mx-auto mb-2 animate-pulse">
            🔑
          </div>

          <h1 className="text-base sm:text-lg md:text-xl font-extrabold text-[#c9a96e] tracking-[0.08em] uppercase mb-1 font-serif">
            海昏侯博物馆AI沉浸式解谜游戏
          </h1>
          <p className="text-red-500/95 text-[11px] sm:text-xs font-bold tracking-[0.1em] mb-3 sm:mb-4">
            ——穿越西汉·密使探案——
          </p>

          <div className="space-y-2 mb-4 text-left">
            {scrollText.map((sc, index) => (
              <div 
                key={index} 
                className="p-2 sm:p-3 border-l-2 border-amber-500/30 bg-black/40 rounded-r text-left transition-all hover:bg-black/60 hover:translate-x-1"
              >
                <div className="text-[10px] sm:text-xs font-bold text-[#c9a96e] mb-0.5 tracking-wider font-sans">{sc.title}</div>
                <p className="text-[#f0e9d8]/85 text-[9.5px] sm:text-[11.5px] leading-relaxed font-sans">{sc.desc}</p>
              </div>
            ))}
          </div>

          <div className="mt-4 flex flex-col items-center justify-center gap-2">
            <span className="text-[9px] text-[#e8d5a3]/50 text-center max-w-xs leading-normal">
              提示：此行卷宗将实时更新您的大汉人格5维星盘，请依照自悟理性推断。
            </span>
            <button
              onClick={startVortexStep}
              className="px-6 py-2.5 bg-gradient-to-r from-[#c9a96e] to-[#6b5b3a] hover:from-[#e8d5a3] hover:to-[#c9a96e] text-black font-extrabold text-[11px] tracking-widest rounded-full transition-all shadow-xl hover:scale-105 active:scale-95 flex items-center gap-1.5"
            >
              <Compass className="w-3.5 h-3.5 animate-spin-slow" /> 开启时空异常通道
            </button>
          </div>
        </div>
      )}

      {/* STATE 2: Space-time Turbulence Vortex */}
      {step === 'turbulence' && (
        <div className="fixed inset-0 w-full h-full z-50 bg-[#060505] flex flex-col items-center justify-center transition-all animate-shake p-3">
          <canvas ref={vortexCanvasRef} className="absolute inset-0 w-full h-full object-cover z-0" />
          
          <div className="relative z-10 text-center space-y-2.5 max-w-[340px] sm:max-w-lg p-5 bg-black/85 border border-[#c9a96e]/30 backdrop-blur-md rounded-xl">
            <span className="text-3xl block animate-ping">🌀</span>
            <h3 className="text-xs sm:text-sm font-bold text-red-500 font-serif tracking-[0.2em] uppercase animate-pulse">
              二、 时空异变 · 历史重组中
            </h3>
            <p className="text-[10px] sm:text-[11px] text-[#ebd7b5] leading-relaxed font-sans text-left space-y-2 bg-black/40 p-3 rounded-lg border border-[#ebd7b5]/10">
              <span className="flex gap-2 items-start"><span className="text-red-500">⚠️</span><span><strong>时空异变：</strong>遭遇强时空乱流</span></span>
              <span className="flex gap-2 items-start"><span className="text-amber-500">⏱️</span><span><strong>坐标重组：</strong>西汉元康三年</span></span>
              <span className="flex gap-2 items-start"><span className="text-emerald-500">📍</span><span><strong>当前定位：</strong>豫章郡 · 海昏侯国</span></span>
            </p>
            <div className="text-xs sm:text-sm font-mono text-[#c9a96e] font-extrabold animate-pulse pt-1">
              时空缝隙合并中：{typeof turbulenceTimer === 'number' ? turbulenceTimer.toFixed(1) : turbulenceTimer} 秒
            </div>
            <div className="w-full bg-white/5 h-1 rounded-full overflow-hidden">
              <div 
                className="bg-gradient-to-r from-red-500 via-[#c9a96e] to-yellow-400 h-full transition-all"
                style={{ width: `${((8.0 - turbulenceTimer) / 8.0) * 100}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* STATE 3: AI Terminal System Upgrade Boot */}
      {step === 'ai_boot' && (
        <div className="w-full max-w-[340px] sm:max-w-md bg-black/95 border border-[#c9a96e]/35 rounded-xl p-4 shadow-2xl relative z-10 animate-scale-up font-mono">
          <div className="flex items-center gap-2 border-b border-[#c9a96e]/15 pb-2.5 mb-2.5">
            <HanAiLogo size={32} />
            <div>
              <div className="text-[10px] sm:text-xs font-bold text-[#c9a96e] tracking-wider uppercase">时空管理者（AI系统）</div>
              <div className="text-[7.5px] sm:text-[8px] text-[#e8d5a3]/40 tracking-wider">Chronology Witnessing Interface V4</div>
            </div>
          </div>

          <div className="h-[140px] sm:h-[180px] bg-[#0c0a08] border border-[#c9a96e]/10 rounded-lg p-2.5 text-[9.5px] sm:text-[10.5px] leading-5 text-emerald-400 font-mono space-y-0.5 overflow-y-auto custom-scrollbar">
            {bootLogs.map((log, idx) => (
              <div key={idx} className="animate-fade-in font-mono">
                {log}
              </div>
            ))}
            <div className="flex items-center gap-1 text-[#ebd7b5] mt-2 animate-pulse font-mono">
              <span>&gt; 正在重塑大内密使权限：</span>
              <span className="font-bold">{bootProgress}%</span>
            </div>
            <div className="w-full bg-white/5 h-1 rounded-full overflow-hidden mt-0.5">
              <div className="bg-[#c9a96e] h-full" style={{ width: `${bootProgress}%` }} />
            </div>
          </div>

          <p className="text-[8.5px] sm:text-[9.5px] text-yellow-500/60 mt-3 leading-relaxed italic text-center">
            * 警告：时空极不稳固。您说出的每一句话、挑选的每一件证据都将改写《大汉折疏简》底案。
          </p>
        </div>
      )}

      {/* STATE 4: Identity Confirmation (密使身份确认) */}
      {step === 'identity_confirm' && (
        <div className="w-full max-w-[340px] sm:max-w-md bg-black/90 border border-[#c9a96e]/35 rounded-xl p-6 shadow-2xl relative z-10 animate-fade-in font-sans flex flex-col items-center text-center">
          
          <div className="text-4xl mb-4 animate-bounce">
            <span className="text-[#c9a96e] drop-shadow-[0_0_15px_rgba(201,169,110,0.8)] text-6xl block">🪪</span>
          </div>
          
          <h3 className="text-lg font-bold text-red-500 font-serif tracking-[0.2em] mb-4">
            大汉密使令牌
          </h3>
          
          <div className="text-[12px] sm:text-[13px] text-[#ebd7b5] leading-relaxed mb-6 font-serif text-left w-full space-y-3 bg-[#1a1510] p-4 rounded border border-[#c9a96e]/20">
             <div className="flex items-center gap-2"><span className="text-lg">🛡️</span><span><strong>你的身份：</strong>从长安秘密派遣的<span className="text-red-400 font-bold ml-1">密使</span></span></div>
             <div className="flex items-center gap-2"><span className="text-lg">👁️</span><span><strong>行动准则：</strong>暗中观察，切勿暴露</span></div>
             <div className="flex items-center gap-2"><span className="text-lg">🎯</span><span><strong>核心任务：</strong>搜集证据，带回真相</span></div>
          </div>
          
          <button
            onClick={() => {
               setStep('role_intro');
            }}
            className="px-6 py-2.5 bg-gradient-to-r from-[#c9a96e] to-[#6b5b3a] hover:from-[#e8d5a3] text-black font-extrabold tracking-widest text-[11px] rounded-full transition-all shadow-lg hover:scale-105"
          >
            接取密使身份，查阅皇帝密旨 →
          </button>
        </div>
      )}

      {/* STATE 5: Bamboo Scroll of Imperial Decree */}
      {step === 'role_intro' && (
        <div className="w-full max-w-[340px] sm:max-w-2xl bg-[#14120e] border border-[#c9a96e]/30 rounded-xl p-4 sm:p-6 shadow-2xl relative z-10 animate-fade-in font-serif flex flex-col items-center">
            
            {/* Unfolding Bamboo Scroll representing Imperial Decree */}
            <div className="relative border-4 border-double border-[#631d1d]/40 p-5 bg-gradient-to-r from-[#201811] via-[#1c140c] to-[#201811] rounded-lg overflow-hidden w-full max-w-lg mb-6 shadow-2xl transform hover:scale-[1.01] transition-transform">
              
              <div className="absolute right-4 top-4 text-[#631d1d]/10 font-extrabold text-[64px] tracking-tighter leading-none select-none">
                密御
              </div>

              {/* Vertical bamboo spacing lines */}
              <div className="absolute inset-0 flex justify-between px-3 z-0 opacity-15 pointer-events-none">
                {Array.from({ length: 12 }).map((_, i) => (
                  <div key={i} className="w-[1.5px] h-full bg-[#c9a96e]" />
                ))}
              </div>

              <div className="relative z-10 w-full space-y-3">
                <div className="flex items-center justify-center gap-2 mb-2">
                  <span className="text-xl">📜</span>
                  <h4 className="text-sm sm:text-base font-extrabold text-[#c9a96e] tracking-[0.25em] uppercase font-serif">
                    大汉未央宫 · 宣帝特敕密诏
                  </h4>
                </div>

                <div className="text-left text-[12px] sm:text-[13px] leading-relaxed text-[#ebd7b5] font-serif tracking-wide pl-3 border-l-2 border-[#c9a96e]/40 py-2 my-2 relative bg-black/20 space-y-2">
                   <div className="flex gap-2"><span>👤</span><span><strong>被告：</strong>海昏侯 刘贺</span></div>
                   <div className="flex gap-2"><span>📜</span><span><strong>前情：</strong>昔为皇嗣，行悖礼而废黜</span></div>
                   <div className="flex gap-2"><span>⚠️</span><span><strong>罪疑：</strong>广积钱财、私藏礼器、蓄养宾客</span></div>
                   <div className="flex gap-2"><span>🎯</span><span><strong>皇命：</strong>暗中察访，搜罗实证，速报天听！</span></div>
                </div>

                <div className="text-center text-[10px] text-[#e8d5a3]/50 tracking-widest font-sans mt-2">
                  元康三年秋 · 尚书台钤印发
                </div>
              </div>
            </div>

             <div className="flex items-start gap-3 w-full max-w-lg mb-6 animate-fade-in">
                <div className="shrink-0 mt-1 drop-shadow-[0_0_15px_rgba(201,169,110,0.4)]">
                   <HanAiLogo size={52} />
                </div>
                <div className="bg-[#241e16]/80 p-4 sm:p-5 rounded-2xl rounded-tl-sm border border-[#c9a96e]/30 shadow-inner flex-grow relative">
                   <div className="absolute -left-[9px] top-4 w-0 h-0 border-y-8 border-y-transparent border-r-[8px] border-r-[#c9a96e]/30"></div>
                   <div className="absolute -left-[7px] top-[17px] w-0 h-0 border-y-7 border-y-transparent border-r-[7px] border-r-[#241e16]/80"></div>
                   <div className="mb-2 border-b border-[#c9a96e]/20 pb-1.5">
                      <span className="font-bold text-[13px] tracking-wider text-[#c9a96e]">时空管理者（AI系统）</span>
                   </div>
                   <div className="text-[12px] text-[#ebd7b5]/90 font-sans leading-relaxed text-justify mt-2 space-y-2">
                      <p>密使，正式执行任务前，需<strong className="text-amber-400">建立时空连接</strong>。</p>
                      <div className="bg-black/30 p-2 rounded border border-[#c9a96e]/10">
                        <div className="flex gap-1.5 items-center"><span>📷</span><span>拍一张自拍</span></div>
                        <div className="flex gap-1.5 items-center"><span>✨</span><span>系统将为您生成大汉专属密使画像</span></div>
                        <div className="flex gap-1.5 items-center"><span>🪪</span><span>作为本次穿越的唯一通行证和纪念照</span></div>
                      </div>
                   </div>
                </div>
             </div>

            <button
              onClick={() => {
                setStep('selfie_mirror');
              }}
              className="px-8 py-3 bg-gradient-to-r from-[#c9a96e] to-[#6b5b3a] hover:from-[#e8d5a3] text-black font-extrabold tracking-widest text-[12px] rounded-full transition-all hover:scale-105 shadow-[0_0_20px_rgba(201,169,110,0.3)] animate-pulse-slow"
            >
              开启时空取景仪，建立身份画像 →
            </button>
        </div>
      )}

      {/* STATE 5: speculum Circular Specular Selfie Frame with cloud details */}
      {step === 'selfie_mirror' && (
        <div className="w-full h-full min-h-[90vh] bg-[#0c0a08] relative z-10 animate-fade-in font-sans flex flex-col items-center overflow-hidden border-y border-[#ebd7b5]/10 shadow-[0_0_50px_rgba(0,0,0,0.8)_inset]">
          {/* Background image 图一底图.png mapped to /bg_selfie.png */}
          <div className="absolute inset-0 z-0 pointer-events-none">
            <img src="/bg_selfie.png" alt="background" className="w-full h-full object-cover opacity-90" />
            <div className="absolute inset-0 bg-[#0c0a08]/30" />
            <div className="absolute inset-0 bg-gradient-to-b from-[#0c0a08]/80 via-transparent to-[#0c0a08]" />
          </div>
          
          <div className="relative z-10 w-full max-w-[360px] sm:max-w-[420px] flex flex-col items-center pt-6 pb-12 px-3 h-full overflow-y-auto custom-scrollbar">
            {/* Top Warning text */}
            <div className="w-full bg-[#1b1712]/85 border border-[#c9a96e]/40 rounded-2xl p-4 mt-6 mb-8 shadow-[0_4px_15px_rgba(0,0,0,0.6)] flex items-center pr-16 relative">
              <p className="text-[12px] text-[#ebd7b5] leading-relaxed font-sans break-words whitespace-pre-wrap w-full m-0 tracking-wide">
                <span className="text-amber-500 mr-2 text-[14px]">💡</span>
                下方提醒：自拍照用于生成玩家与博物馆合照的AI形象。玩家在集齐9个拼图后可以获得完整的AI数码合拍，亦可选择线下精工制作实体照片留念。
              </p>
            </div>

            {/* Title */}
            <div className="text-center mb-6">
              <span className="text-xs sm:text-sm text-[#ebd7b5] font-serif tracking-widest flex items-center justify-center gap-1.5 font-bold">
                <span className="text-amber-500">✨</span> 汉式铜镜取景仪
              </span>
            </div>

            {/* Bronze Mirror Frame */}
            <div className="relative w-[210px] h-[210px] sm:w-[260px] sm:h-[260px] rounded-full p-2 bg-gradient-to-br from-[#c9a96e]/60 via-[#4a3b2c] to-[#0a0705] border-[3px] border-[#ebd7b5]/20 shadow-[0_0_50px_rgba(201,169,110,0.15)] flex items-center justify-center mb-5">
              
              {/* Outer glowing border */}
              <div className="absolute inset-[3px] rounded-full border border-[#ebd7b5]/10 animate-pulse pointer-events-none" />
              
              {/* Dashed ring */}
              <div className="absolute inset-[8px] rounded-full border-[1.5px] border-dashed border-[#ebd7b5]/30 pointer-events-none z-10" />
              
              {/* Solid inner ring */}
              <div className="absolute inset-[14px] rounded-full border border-[#ebd7b5]/15 pointer-events-none z-10" />

              {/* Central Camera Area */}
              <div className="relative w-full h-full rounded-full overflow-hidden bg-[#050403] flex items-center justify-center">
                  {isCapturing ? (
                    <video 
                      ref={videoRef} 
                      className="w-full h-full object-cover scale-x-[-1]" 
                      autoPlay 
                      playsInline 
                    />
                  ) : selfie ? (
                    <img id="mirror-selfie-captured" src={selfie} className="w-full h-full object-cover" alt="Portrait source" />
                  ) : (
                    <div className="text-[#ebd7b5]/50 text-center space-y-2 relative z-0">
                      <Camera className="w-9 h-9 mx-auto text-[#ebd7b5]/40" />
                      <span className="text-[10px] block font-serif tracking-widest text-[#ebd7b5]/40">
                        铜镜虚位待君
                      </span>
                    </div>
                  )}
              </div>
              <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-[#ebd7b5]/5 to-transparent rounded-full pointer-events-none" />
            </div>

            {/* Viewfinder prompt text */}
            <p className="text-[11.5px] text-amber-500/90 font-serif leading-none tracking-wider text-center mb-8 px-4">
              “ 请面对镜头，保持面部清晰——这将是你的密使身份凭证 ”
            </p>

            {/* Action Buttons */}
            <div className="flex flex-col w-full items-center justify-center gap-3 mb-8 px-2">
              {!isCapturing && styleStatus === 'idle' && !styledSelfie && (
                 <div className="flex w-full gap-2">
                   <input 
                     type="file"
                     ref={fileInputRef}
                     className="hidden"
                     accept="image/*"
                     onChange={handleFileUpload}
                   />
                   <button
                     onClick={() => fileInputRef.current?.click()}
                     className="w-full py-3 bg-gradient-to-r from-[#ebd7b5] to-[#c9a96e] text-black font-extrabold text-[12px] sm:text-[13px] rounded-full shadow-[0_0_15px_rgba(201,169,110,0.5)] transition-all hover:scale-105 flex items-center justify-center gap-1.5"
                   >
                     <span className="text-sm">📷</span> 上传图片
                   </button>
                 </div>
              )}
              
              {isCapturing && (
                <button
                  onClick={capturePhoto}
                  className="w-full py-3.5 bg-gradient-to-r from-red-600 to-red-800 text-white font-extrabold text-[14px] rounded-full shadow-[0_0_20px_rgba(220,38,38,0.6)] transition-all hover:scale-[1.02] border border-red-400/40 animate-pulse-slow flex items-center justify-center gap-2"
                >
                  📸 确认拍摄并生成时空画像
                </button>
              )}
              
              {styledSelfie && styleStatus === 'completed' && (
                 <button
                   onClick={() => {
                     setStyledSelfie(null);
                     setSelfie(null);
                     setStyleStatus('idle');
                   }}
                   className="w-full py-2.5 bg-black/40 border border-[#ebd7b5]/20 text-[#ebd7b5]/80 font-bold text-[11px] rounded-full transition-all hover:bg-black/60 flex items-center justify-center gap-1.5"
                 >
                   ⟲ 重新拍摄/上传
                 </button>
              )}
            </div>

            <div className="w-full flex flex-col items-center mb-6">
              <span className="text-[10.5px] text-[#ebd7b5]/80 font-serif tracking-widest mb-2.5 flex items-center gap-2">
                📷 待执古镜法相
              </span>
              
              <div className={`relative w-full p-3 flex flex-col items-center justify-center min-h-[160px] rounded-md ${styledSelfie ? '' : 'border border-[#ebd7b5]/15 bg-black/40 backdrop-blur-sm'}`}>
                {/* Corner Brackets - only show when no selfie */}
                {!styledSelfie && (
                  <>
                    <div className="absolute top-2 left-2 w-4 h-4 border-t border-l border-[#ebd7b5]/40" />
                    <div className="absolute top-2 right-2 w-4 h-4 border-t border-r border-[#ebd7b5]/40" />
                    <div className="absolute bottom-2 left-2 w-4 h-4 border-b border-l border-[#ebd7b5]/40" />
                    <div className="absolute bottom-2 right-2 w-4 h-4 border-b border-r border-[#ebd7b5]/40" />
                  </>
                )}
                
                {styleStatus === 'styling' ? (
                  <div className="flex flex-col items-center justify-center gap-3 w-full py-8">
                    <RefreshCw className="w-5 h-5 animate-spin text-amber-500" />
                    <span className="text-[11px] text-[#ebd7b5] font-serif tracking-wider">时空画像生成中……</span>
                  </div>
                ) : styledSelfie ? (
                  <img src={styledSelfie} className="w-full max-w-[320px] h-auto object-contain animate-fade-in drop-shadow-2xl" style={{ mixBlendMode: 'multiply' }} alt="AI Generated Avatar Fused" />
                ) : (
                  <div className="text-center py-5">
                    <div className="text-[11px] text-[#5b7a9e] font-bold tracking-wider mb-2 flex items-center justify-center gap-1 font-serif">
                      <span className="text-[13px] mr-0.5">🛡️</span> [ 长安密使法相区 ]
                    </div>
                    <p className="text-[10px] text-[#ebd7b5]/50 leading-relaxed font-sans text-justify px-3 max-w-[240px]">
                      在左侧捕风捉影自拍后，系统将会把人物现代配饰（如眼镜、手表等）退化，并在此精修大汉密卷档案。
                    </p>
                  </div>
                )}
              </div>
            </div>
            
            {stylingError && (
              <div className="mb-4 p-2.5 bg-yellow-950/30 border border-yellow-800/30 rounded text-left animate-fade-in w-full">
                <div className="flex gap-2 items-start text-[10px] text-[#ebd7b5]">
                  <span className="text-yellow-500 shrink-0 text-sm">⚠️</span>
                  <div className="space-y-1">
                    <p className="font-semibold text-yellow-400 font-serif">
                      时空自画凭信合成提示
                    </p>
                    <p className="leading-relaxed text-[#ebd7b5]/75">
                      系统正在切换高级密匙。已为您渲染专属古典相纸。此不影响任何任务关隘破解，您可随时按「确认密印」耀武启程！
                    </p>
                  </div>
                </div>
              </div>
            )}

            <canvas ref={canvasRef} className="hidden" />

            {/* Bottom Navigation Navigation */}
            <div className="w-full flex justify-between items-center mt-auto pt-6 border-t border-[#ebd7b5]/10">
              <button
                onClick={() => setStep('role_intro')}
                className="text-[11px] text-[#ebd7b5]/60 hover:text-[#ebd7b5] transition-all cursor-pointer font-serif flex items-center gap-1"
              >
                ← 返回重读皇帝圣谕
              </button>

              <button
                onClick={() => setStep('rule_tutorial')}
                disabled={!styledSelfie && !selfie}
                className="px-4 py-2.5 bg-[#3a2e21] border border-[#ebd7b5]/20 hover:bg-[#4a3b2c] text-[#ebd7b5] font-bold text-[10.5px] sm:text-[11.5px] tracking-wider rounded transition-all disabled:opacity-30 disabled:cursor-not-allowed flex items-center gap-1 cursor-pointer font-sans shadow-lg"
              >
                确认密印，探究解密规则 →
              </button>
            </div>
          </div>
        </div>
      )}
      {/* STATE 6: Clean visual tutorial graph of the 7-step loop */}
      {step === 'rule_tutorial' && (
        <div className="w-full max-w-[340px] sm:max-w-2xl bg-[#14120e] border-2 border-double border-[#c9a96e]/40 rounded-xl p-3 sm:p-5 shadow-2xl relative z-10 animate-scale-up">
          <div className="text-center space-y-0.5 mb-3.5">
            <span className="text-[9px] text-[#c9a96e] font-extrabold uppercase tracking-widest block">
              密使探宝规则图志
            </span>
            <h3 className="text-xs sm:text-sm font-bold text-white tracking-wider font-serif">
              七步环流法则简章
            </h3>
            <p className="text-[9px] sm:text-[10px] text-[#e8d5a3]/50">
              请牢记以下法则，它是您通关海昏侯国密府并返航现代社会的唯一信条：
            </p>
          </div>

          {/* Interactive workflow map */}
          <div className="grid grid-cols-2 md:grid-cols-7 gap-1 sm:gap-1.5 relative border border-[#c9a96e]/10 p-1.5 sm:p-4 bg-black/40 rounded-xl mb-4">
            {[
              { num: '一', name: '探索寻物', icon: '🔍', desc: '根据AI提示在雷达对准文物' },
              { num: '二', name: '照片识史', icon: '📷', desc: '拍摄大印调取长安史考密料' },
              { num: '三', name: '考证解密', icon: '🧩', desc: '解决交互获取逆谋痕迹' },
              { num: '四', name: '伴游疑云', icon: '❓', desc: '剖析汉律并抛出忠奸审视' },
              { num: '五', name: '密使三问', icon: '💬', desc: '最多提问3次挖掘地表秘事' },
              { num: '六', name: '筛选藏证', icon: '📜', desc: '精选三项证词锁入密信' },
              { num: '七', name: '收集证据', icon: '💎', desc: '九关落成终审皇帝呈报奏疏' }
            ].map((tut, tIdx) => (
              <div 
                key={tIdx} 
                className={`p-1.5 border border-[#c9a96e]/15 bg-[#171512] rounded flex flex-col justify-between text-center relative min-h-[90px] sm:min-h-[110px] ${
                  tIdx === 6 ? 'col-span-2 md:col-span-1' : 'col-span-1'
                }`}
              >
                <div className="text-[8.5px] sm:text-[9.5px] text-[#c9a96e] font-serif font-bold">
                  {tut.num}
                </div>
                <div className="text-base my-0.5 sm:my-1">{tut.icon}</div>
                <div className="text-[9px] sm:text-[10px] font-bold text-[#e8d5a3] tracking-tight">{tut.name}</div>
                <div className="text-[8px] text-[#e8d5a3]/40 mt-0.5 scale-95 leading-tight font-sans line-clamp-2 md:line-clamp-none">
                  {tut.desc}
                </div>
                {tIdx < 6 && (
                  <div className="hidden md:block absolute right-[-6px] top-1/2 translate-y-[-50%] text-[8px] text-[#c9a96e]/30 z-20">
                    →
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="mt-3.5 text-center space-y-2.5">
            <p className="text-[9px] sm:text-[10px] text-amber-500 max-w-xs sm:max-w-md mx-auto leading-normal font-sans italic">
              <span className="inline-flex items-center gap-1"><img src="/time_manager.png" className="w-4 h-4 rounded-full" alt="AI" />时空管理者：</span>‘🔍 重点提示：九关国宝拼图将在此封尘合聚，大汉宣帝正静静注视着你。’
            </p>
            
            <button
              id="rules-confirm-button"
              onClick={() => onStartGame(styledSelfie || selfie)}
              className="w-full py-2.5 sm:py-3 bg-gradient-to-r from-[#c9a96e] to-[#6b5b3a] hover:from-[#e8d5a3] text-black font-extrabold text-[10.5px] tracking-[0.15em] uppercase rounded-lg shadow-xl hover:scale-[1.01]"
            >
              执符领命 · 暗渡海昏侯府 →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
