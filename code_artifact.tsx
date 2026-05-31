import React, { useState, useRef } from 'react';
import { Upload, ImageIcon, Wand2, Download, Loader2, AlertCircle, RefreshCw, Info, Camera, X } from 'lucide-react';

export default function App() {
  const [userImage, setUserImage] = useState(null);
  const [resultImage, setResultImage] = useState(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState(null);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const fileInputRef = useRef(null);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);

  // 固定的系统Prompt，严格对应用户的要求
  const SYSTEM_PROMPT = `
    You are an expert character concept artist. Your task is to transform the real person in the uploaded photo into an ancient Chinese anime/illustration character within a specific scene.
    CRITICAL REQUIREMENTS:
    1. Identity Preservation (Highest Priority): Carefully analyze the person's exact facial features (eye shape, nose, mouth), facial expression, and overall demeanor. The generated character MUST closely resemble the real person in the photo, NOT a generic anime template. Keep their unique likeness, smile, and spirit intact.
    2. Pose & Details: Perfectly replicate their exact body posture. CRITICAL: ONLY include hand gestures if they exist in the original photo. DO NOT invent or add hands/gestures if they are not clearly visible. Remove modern items (glasses, watches, lanyards) but completely retain the person's core physical essence.
    3. STRICT HAN DYNASTY CLOTHING (汉代服饰): Identify gender accurately. You MUST dress them in historically accurate Han Dynasty attire (Shenyi 深衣, Quju 曲裾 for women, Zhiju 直裾 for men, cross-collar tying to the right 交领右衽, wide sleeves). DO NOT use generic fantasy clothes, Tang dynasty, or Ming dynasty clothes. Apply accurate Han Dynasty hairstyles. Colors can be random but fit the Han aesthetic.
    4. Fixed Scene: The background MUST be a grand Han Dynasty museum plaza at sunset. The ground MUST be covered in piles of gold coins. There MUST be a central bronze statue of a historical figure (the character must NOT obscure this statue). Include ancient bronze chimes on the left.
    5. Output format: 1:1 aspect ratio. High-quality illustration style blending the character perfectly into the environment's lighting.
  `;

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('请上传有效的图片文件 (JPG, PNG等)');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      setUserImage(event.target.result);
      setResultImage(null); // 上传新图片时清除旧结果
      setError(null);
    };
    reader.onerror = () => {
      setError('读取图片失败，请重试');
    };
    reader.readAsDataURL(file);
  };

  const generateImage = async () => {
    if (!userImage) {
      setError('请先上传人物照片');
      return;
    }

    setIsGenerating(true);
    setError(null);

    const apiKey = ""; // 执行环境会在运行时提供
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image-preview:generateContent?key=${apiKey}`;
    
    // 提取 base64 数据部分 (去除 data:image/jpeg;base64, 前缀)
    const base64Data = userImage.split(',')[1];
    const mimeType = userImage.split(';')[0].split(':')[1];

    const payload = {
      contents: [
        {
          parts: [
            { text: SYSTEM_PROMPT },
            {
              inlineData: {
                mimeType: mimeType,
                data: base64Data
              }
            }
          ]
        }
      ],
      generationConfig: {
        responseModalities: ["TEXT", "IMAGE"]
      }
    };

    const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));
    const maxRetries = 5;
    const delays = [1000, 2000, 4000, 8000, 16000];

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        const response = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload)
        });

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        
        // 解析返回的图像数据
        const generatedBase64 = data.candidates?.[0]?.content?.parts?.find(p => p.inlineData)?.inlineData?.data;
        
        if (generatedBase64) {
          setResultImage(`data:image/jpeg;base64,${generatedBase64}`);
          setIsGenerating(false);
          return;
        } else {
          throw new Error('API 返回的数据中没有包含图像');
        }

      } catch (err) {
        if (attempt < maxRetries) {
          await sleep(delays[attempt]);
        } else {
          setError(`生成失败: ${err.message}。请检查网络或稍后重试。`);
          setIsGenerating(false);
        }
      }
    }
  };

  const handleDownload = () => {
    if (!resultImage) return;
    const link = document.createElement('a');
    link.href = resultImage;
    link.download = `hanfu_portrait_${new Date().getTime()}.jpg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const startCamera = async () => {
    setIsCameraOpen(true);
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      setError('无法访问摄像头，请确保浏览器已授予摄像头权限。');
      setIsCameraOpen(false);
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      videoRef.current.srcObject.getTracks().forEach(track => track.stop());
    }
    setIsCameraOpen(false);
  };

  const takePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      
      // 水平翻转，修正前置摄像头的镜像问题
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      
      const dataUrl = canvas.toDataURL('image/jpeg');
      setUserImage(dataUrl);
      setResultImage(null);
      stopCamera();
    }
  };

  return (
    <div className="min-h-screen bg-stone-900 text-stone-200 p-4 md:p-8 font-sans selection:bg-amber-700 selection:text-white">
      <div className="max-w-6xl mx-auto">
        
        {/* Header */}
        <header className="mb-10 text-center space-y-4">
          <div className="inline-flex items-center justify-center p-3 bg-amber-900/30 rounded-full border border-amber-700/50 mb-2">
            <Wand2 className="w-8 h-8 text-amber-500" />
          </div>
          <h1 className="text-4xl md:text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-amber-200 to-amber-600 tracking-wider">
            汉风穿越系统
          </h1>
          <p className="text-stone-400 text-lg max-w-2xl mx-auto">
            一键将人物照片融入海昏侯汉代广场。自动转换古装、去除现代配饰、保留人物神态，生成1:1精美动漫古风插画。
          </p>
        </header>

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Left Column: Settings & Input */}
          <div className="lg:col-span-5 space-y-6">
            
            {/* Fixed Background Info Card */}
            <div className="bg-stone-800/50 rounded-2xl border border-stone-700 p-6 backdrop-blur-sm">
              <div className="flex items-start gap-3 mb-4">
                <Info className="w-5 h-5 text-amber-500 mt-1 flex-shrink-0" />
                <div>
                  <h3 className="text-lg font-semibold text-stone-100">固定背景场景</h3>
                  <p className="text-sm text-stone-400 mt-1">系统已将背景锁定为“汉代广场、海昏侯雕像、满地金币与编钟”。您只需上传人物照片即可。</p>
                </div>
              </div>
            </div>

            {/* Upload Section */}
            <div className="bg-stone-800 rounded-2xl border border-stone-700 p-6 shadow-xl">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-semibold text-amber-500 flex items-center gap-2">
                  <ImageIcon className="w-5 h-5" />
                  提供人物照片
                </h3>
              </div>
              
              {/* 操作按钮组 */}
              <div className="flex gap-3 mb-4">
                <button 
                  onClick={() => fileInputRef.current?.click()} 
                  className="flex-1 flex items-center justify-center gap-2 bg-stone-700 hover:bg-stone-600 text-white py-3 rounded-xl transition-colors shadow-sm text-sm md:text-base font-medium"
                >
                  <Upload className="w-5 h-5" /> 相册上传
                </button>
                <button 
                  onClick={startCamera} 
                  className="flex-1 flex items-center justify-center gap-2 bg-stone-700 hover:bg-stone-600 text-white py-3 rounded-xl transition-colors shadow-sm text-sm md:text-base font-medium"
                >
                  <Camera className="w-5 h-5" /> 现场自拍
                </button>
              </div>
              
              {/* 图像预览区 */}
              <div 
                className={`relative group border-2 border-dashed rounded-xl overflow-hidden transition-all duration-300 flex flex-col items-center justify-center min-h-[300px]
                  ${userImage ? 'border-amber-600/50 bg-stone-900/50' : 'border-stone-600 bg-stone-800'}`}
              >
                <input 
                  type="file" 
                  ref={fileInputRef}
                  className="hidden" 
                  accept="image/jpeg, image/png, image/webp"
                  onChange={handleImageUpload}
                />
                
                {userImage ? (
                  <>
                    <img src={userImage} alt="User Upload" className="absolute inset-0 w-full h-full object-cover opacity-80" />
                    <div className="absolute top-2 right-2 flex gap-2">
                      <button 
                        onClick={() => setUserImage(null)} 
                        className="p-2 bg-black/60 rounded-lg text-white hover:bg-red-500 transition-colors backdrop-blur-sm shadow-lg"
                        title="移除照片"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="text-center p-6 opacity-60">
                    <ImageIcon className="w-12 h-12 text-stone-500 mx-auto mb-3" />
                    <p className="text-stone-300 font-medium">请点击上方按钮获取照片</p>
                    <p className="text-stone-500 text-sm mt-2">支持无遮挡的清晰半身/全身照</p>
                  </div>
                )}
              </div>

              <button
                onClick={generateImage}
                disabled={!userImage || isGenerating}
                className={`w-full mt-6 py-4 rounded-xl font-bold text-lg flex items-center justify-center gap-2 transition-all duration-300 shadow-lg
                  ${!userImage 
                    ? 'bg-stone-700 text-stone-500 cursor-not-allowed' 
                    : isGenerating 
                      ? 'bg-amber-700 text-amber-200 cursor-wait' 
                      : 'bg-gradient-to-r from-amber-600 to-red-700 hover:from-amber-500 hover:to-red-600 text-white hover:shadow-amber-900/50 hover:-translate-y-1'
                  }`}
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="w-6 h-6 animate-spin" />
                    时空穿越中...
                  </>
                ) : (
                  <>
                    <Wand2 className="w-6 h-6" />
                    一键穿越生成
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Right Column: Result */}
          <div className="lg:col-span-7">
            <div className="bg-stone-800 rounded-2xl border border-stone-700 p-6 shadow-xl h-full flex flex-col">
              <h3 className="text-xl font-semibold mb-4 text-amber-500 flex items-center gap-2">
                <ImageIcon className="w-5 h-5" />
                生成结果 (1:1 比例)
              </h3>

              {error && (
                <div className="mb-4 p-4 bg-red-900/30 border border-red-800 rounded-xl flex items-start gap-3 text-red-200">
                  <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                  <p className="text-sm">{error}</p>
                </div>
              )}

              <div className="flex-grow flex flex-col items-center justify-center bg-stone-900 rounded-xl border border-stone-700/50 overflow-hidden relative aspect-square w-full max-w-[600px] mx-auto">
                {isGenerating ? (
                  <div className="flex flex-col items-center justify-center space-y-6 animate-pulse">
                    <div className="w-20 h-20 relative">
                      <div className="absolute inset-0 rounded-full border-t-4 border-amber-500 animate-spin"></div>
                      <div className="absolute inset-2 rounded-full border-r-4 border-red-600 animate-spin-reverse"></div>
                    </div>
                    <p className="text-amber-500/80 font-medium tracking-widest text-lg">正在绘制古风画面...</p>
                    <p className="text-stone-500 text-sm max-w-xs text-center">AI 正在识别面部特征、替换汉服并融合背景，请稍候约10-20秒。</p>
                  </div>
                ) : resultImage ? (
                  <div className="relative w-full h-full group">
                    <img 
                      src={resultImage} 
                      alt="Generated Ancient Portrait" 
                      className="w-full h-full object-cover shadow-2xl"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-center pb-6">
                      <button
                        onClick={handleDownload}
                        className="bg-amber-600 hover:bg-amber-500 text-white px-6 py-3 rounded-full font-medium shadow-lg flex items-center gap-2 transform hover:scale-105 transition-all"
                      >
                        <Download className="w-5 h-5" />
                        保存图片
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="text-center p-8 text-stone-600">
                    <ImageIcon className="w-16 h-16 mx-auto mb-4 opacity-50" />
                    <p className="text-lg">等待生成...</p>
                    <p className="text-sm mt-2 opacity-70">点击左侧按钮开始转换</p>
                  </div>
                )}
              </div>
              
              {resultImage && !isGenerating && (
                 <div className="mt-6 flex justify-center lg:hidden">
                    <button
                        onClick={handleDownload}
                        className="bg-stone-700 hover:bg-stone-600 text-white px-6 py-3 rounded-xl font-medium shadow-lg flex items-center gap-2 transition-all w-full justify-center"
                      >
                        <Download className="w-5 h-5" />
                        保存生成的图片
                    </button>
                 </div>
              )}
            </div>
          </div>

        </div>
      </div>
      
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes spin-reverse {
          from { transform: rotate(360deg); }
          to { transform: rotate(0deg); }
        }
        .animate-spin-reverse {
          animation: spin-reverse 2s linear infinite;
        }
      `}} />

      {/* 沉浸式拍照全屏遮罩层 */}
      {isCameraOpen && (
        <div className="fixed inset-0 z-50 bg-black/95 flex flex-col items-center justify-center backdrop-blur-sm">
          <button 
            onClick={stopCamera} 
            className="absolute top-6 right-6 text-white bg-stone-800 hover:bg-stone-700 p-3 rounded-full transition-colors z-10"
          >
            <X className="w-6 h-6" />
          </button>
          
          <div className="relative w-full max-w-lg aspect-[3/4] md:aspect-square bg-stone-900 rounded-2xl overflow-hidden shadow-2xl mb-8">
             <video 
               ref={videoRef} 
               autoPlay 
               playsInline 
               className="w-full h-full object-cover transform scale-x-[-1]" 
             />
             {/* 拍照取景框UI */}
             <div className="absolute inset-0 border-2 border-dashed border-white/30 pointer-events-none rounded-2xl m-4"></div>
          </div>
          
          <canvas ref={canvasRef} className="hidden" />
          
          <button 
            onClick={takePhoto} 
            className="group relative flex items-center justify-center w-20 h-20 bg-amber-600 hover:bg-amber-500 text-white rounded-full shadow-[0_0_0_4px_rgba(217,119,6,0.3)] hover:shadow-[0_0_0_8px_rgba(217,119,6,0.3)] transition-all"
          >
             <Camera className="w-8 h-8 group-hover:scale-110 transition-transform" />
          </button>
          <p className="text-stone-300 mt-4 font-medium tracking-widest text-sm">点击拍照</p>
        </div>
      )}
    </div>
  );
}