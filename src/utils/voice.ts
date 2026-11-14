export const playVoiceGlobal = (text: string, isPlayingVoice: boolean = true) => {
  if (!isPlayingVoice) return;
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

  try {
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

    let currentChunkIndex = 0;

    const playNextChunk = () => {
      if (currentChunkIndex >= validChunks.length) return;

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

      // Protect utterance from aggressive Android garbage collection
      (window as any).__utteranceGlobal = utterance;

      window.speechSynthesis.speak(utterance);
    };

    playNextChunk();
  } catch (e) {
    console.warn("Speech synthesis error", e);
  }
};
