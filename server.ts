import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

// Level info context for the AI "时空管理者" to provide period-accurate responses
const LEVEL_CONTEXTS = [
  {
    num: 1,
    artifact: "「刘贺」螭纽玉印",
    title: "身份之谜",
    topic: "刘贺一生经历王、帝、民、侯四大身份剧变。这印章是用和田白玉阴刻篆书刻着‘刘贺’二字。螭纽一般是诸侯王级规格，但这却是白玉私印。历史细节还包含他继位27天被霍光罢黜，列了1127条荒诞行径。"
  },
  {
    num: 2,
    artifact: "“昌邑食官”青铜锺",
    title: "家庭背景",
    topic: "刘贺曾作为昌邑国哀王刘髆之子在昌邑王国过着显赫生活。出土的青铜锺、青铜鼎、青铜甗皆刻有“昌邑食官”字样，是他昌邑世家随葬大器。见证了刘贺王府一脉由富贵至废放的沉浮世系与大汉皇室权力根基博弈。"
  },
  {
    num: 3,
    artifact: "青铜雁鱼釭灯",
    title: "日常生活",
    topic: "釭灯设计十分先进，烟气顺着大雁中空的颈部吸入大雁腹内的清水溶解去味。刘贺在去长安继位时特地打包装箱携带，体现他优雅、富有环保生活品质的审美，绝不只是个粗野之徒。"
  },
  {
    num: 4,
    artifact: "青铜蒸馏器",
    title: "学术之争",
    topic: "该器分三大件，冷凝盖、甑腔、釜。学者们对它是酿造高度酒（蒸馏酒）还是用来道家炼丹求仙有巨大历史争议。出土残留物有芋头，说明也可能作普通生活蒸煮用。"
  },
  {
    num: 5,
    artifact: "青铜编钟",
    title: "僭越之音",
    topic: "海昏侯墓竟出土了一整套只有诸侯王或皇帝祭祀才能享用的‘三堵’轩悬编钟。按制列侯（如海昏侯）只能用‘判悬’（二堵两面）。他收藏这套能发出宫廷音律的乐器，到底是不忘过往还是心怀怨怼？"
  },
  {
    num: 6,
    artifact: "金饼（385枚）",
    title: "无法上缴的忠诚",
    topic: "墓中出土了多达385枚高纯度金饼。汉代有诸侯进献‘酎金’助祭祖先的传统。但汉宣帝封他为海昏侯时，却下诏剥夺了他参与宗庙祭祀的资格。这代表着这些金饼是他精心准备，却永远无法上纳的‘无奈的忠诚’。"
  },
  {
    num: 7,
    artifact: "褭蹏金/麟趾金（马蹄金）",
    title: "黄金博弈",
    topic: "这些金器刻有‘上’‘中’‘下’品质等第。它们是汉武帝太始二年因祥瑞御赐给诸侯王（刘贺父亲昌邑哀王刘髆）的。刘贺将其一生珍藏并随葬，是一份血脉相传的皇族荣誉，而非招兵买马的叛乱资金。"
  },
  {
    num: 8,
    artifact: "孔子圣贤漆画屏风与衣镜",
    title: "最大的冲突",
    topic: "这是中国迄今最早的孔子肖像实物。屏风和铜镜上绘有孔子颜回等诸贤，并题写着《论语》经典和《衣镜赋》。刘贺将孔子摆在卧室床旁对视了数十年。这直接打脸了史书称他‘不学无术、日夜纵乐’的指控。"
  },
  {
    num: 9,
    artifact: "《齐论》竹简",
    title: "终极证据",
    topic: "出土了失传1800多年的《齐论语》竹简，多出了《知道》与《问王》两篇。刘贺在潮湿的豫章郡，手捧《齐论语》竹简研读‘知人善任、为政以德’。他在反思他19岁时的天真失势，也或许已经放手归于书香学者。"
  }
];

const DASHSCOPE_API_KEY = process.env.DASHSCOPE_API_KEY;

function hasDashScopeKey() {
  return !!DASHSCOPE_API_KEY && 
         DASHSCOPE_API_KEY !== "MY_DASHSCOPE_API_KEY";
}

// AI Portrait Style Migration Generation (时空画笔合成)
app.post("/api/ai/avatar", async (req, res) => {
  try {
    const { image } = req.body;
    
    if (!image) {
      return res.status(400).json({ error: "Missing image data" });
    }

    if (!hasDashScopeKey()) {
      return res.json({
        image: "https://via.placeholder.com/512x512/2a2015/ebd7b5?text=Simulated+Han+Avatar",
        simulated: true
      });
    }

    const fullDataUri = image.startsWith("data:") ? image : `data:image/jpeg;base64,${image}`;

    // Step 1: Use qwen-vl-plus to extract face profile from the selfie
    console.log("[Aliyun] Step 1: Extracting face profile and gender with qwen-vl-plus...");
    const qwenResponse = await fetch("https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${DASHSCOPE_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "qwen-vl-plus",
        messages: [
          {
            role: "user",
            content: [
              {
                type: "text",
                text: `System: You are an expert portrait analyzer. Analyze this selfie portrait and concisely describe the person in English. MUST include: 1. Exact gender. 2. Facial features (eye shape, nose, mouth). 3. Facial expression. 4. Posture and visible hand gestures. Do not describe background or modern accessories. Keep it extremely brief (max 60 words).`
              },
              {
                type: "image_url",
                image_url: {
                  url: fullDataUri
                }
              }
            ]
          }
        ]
      })
    });

    if (!qwenResponse.ok) {
      const errText = await qwenResponse.text();
      console.error("[Aliyun] qwen-vl-plus API error:", errText);
      throw new Error(`Aliyun Qwen-VL vision analysis failed: ${errText}`);
    }

    const qwenData = await qwenResponse.json();
    const faceProfile = qwenData.choices?.[0]?.message?.content || "An elegant person";
    console.log("[Aliyun] qwen-vl-plus response:", faceProfile);

    // 2. Synthesize with Wanx-v2.1 using STRICT design from code_artifact.tsx
    const prompt = `You are an expert character concept artist. Your task is to transform the real person described below into an ancient Chinese anime/illustration character within a specific scene.

Input Subject Description: ${faceProfile}

CRITICAL REQUIREMENTS:
1. Identity Preservation (Highest Priority): Carefully analyze the person's exact facial features (eye shape, nose, mouth), facial expression, and overall demeanor. The generated character MUST closely resemble the real person in the photo, NOT a generic anime template. Keep their unique likeness, smile, and spirit intact.
2. Pose & Details: Perfectly replicate their exact body posture. CRITICAL: ONLY include hand gestures if they exist in the original photo. DO NOT invent or add hands/gestures if they are not clearly visible. Remove modern items (glasses, watches, lanyards) but completely retain the person's core physical essence.
3. STRICT HAN DYNASTY CLOTHING (汉代服饰): Identify gender accurately. You MUST dress them in historically accurate Han Dynasty attire. Apply accurate Han Dynasty hairstyles.
4. Fixed Scene: The background MUST be a pure, solid white color (#FFFFFF). DO NOT generate any scene, no clouds, no floor, no shadows, no museum, no plaza. ONLY the character on a solid white background.
5. Output format: 1:1 aspect ratio. High-quality traditional Chinese brush painting / illustration style.`;

    console.log("[Aliyun] Step 2: Generating styled ancient illustration with wanx-v1 (Async)...");
    const wanxResponse = await fetch("https://dashscope.aliyuncs.com/api/v1/services/aigc/text2image/image-synthesis", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${DASHSCOPE_API_KEY}`,
        "Content-Type": "application/json",
        "X-DashScope-Async": "enable"
      },
      body: JSON.stringify({
        model: "wanx-v1",
        input: { prompt: prompt },
        parameters: {
          style: "<anime>", // Using anime style to match the requested illustration style in code_artifact
          size: "1024*1024",
          n: 1
        }
      })
    });

    if (!wanxResponse.ok) {
      const errText = await wanxResponse.text();
      throw new Error(`Aliyun Wanx generation submission failed: ${errText}`);
    }

    const wanxData = await wanxResponse.json();
    const taskId = wanxData.output?.task_id;
    if (!taskId) {
      throw new Error("No task_id returned from Aliyun DashScope Wanx.");
    }

    // Polling for the result
    let imgUrl = null;
    let attempts = 0;
    while (attempts < 20) { // Max 20 attempts * 2s = 40 seconds
      await new Promise(r => setTimeout(r, 2000));
      const statusRes = await fetch(`https://dashscope.aliyuncs.com/api/v1/tasks/${taskId}`, {
        method: "GET",
        headers: { "Authorization": `Bearer ${DASHSCOPE_API_KEY}` }
      });
      const statusData = await statusRes.json();
      const status = statusData.output?.task_status;
      
      console.log(`[Aliyun] Polling Wanx task ${taskId}... Status: ${status}`);
      if (status === "SUCCEEDED") {
        imgUrl = statusData.output?.results?.[0]?.url;
        break;
      } else if (status === "FAILED" || status === "UNKNOWN") {
        throw new Error(`Wanx generation failed: ${statusData.output?.message || 'Unknown error'}`);
      }
      attempts++;
    }

    if (!imgUrl) {
      throw new Error("No image URL returned from Aliyun DashScope Wanx after polling.");
    }
    console.log("[Aliyun] Successfully generated image URL:", imgUrl);

    // Download and convert generated image to native Base64 format to bypass client CORS restrictions
    console.log("[Aliyun] Step 3: Downloading image and converting to base64...");
    const downloadResponse = await fetch(imgUrl);
    if (!downloadResponse.ok) {
      throw new Error(`Failed to download result image from ${imgUrl}`);
    }
    const arrayBuffer = await downloadResponse.arrayBuffer();
    const encodedBase64 = Buffer.from(arrayBuffer).toString("base64");
    console.log("[Aliyun] Avatar synthesis pipeline completed perfectly!");

    return res.json({ image: `data:image/png;base64,${encodedBase64}` });
  } catch (error: any) {
    console.error("Aliyun Avatar Synthesis Error:", error);
    res.status(500).json({ error: error?.message || "Internal GenAI Server Error" });
  }
});

// Q&A endpoint for Custom user questions directly answered by the AI Companion
app.post("/api/ai/chat", async (req, res) => {
  try {
    const { levelIndex, question, history } = req.body;
    
    if (typeof levelIndex !== "number" || !question) {
      return res.status(400).json({ error: "Missing levelIndex or question text" });
    }

    const context = LEVEL_CONTEXTS[levelIndex];
    if (!context) {
      return res.status(404).json({ error: "Invalid level index" });
    }

    if (!hasDashScopeKey()) {
      return res.json({
        text: `（[AI 模拟回复] 抱歉，当前系统未配置真实 DASHSCOPE_API_KEY，以下为备选回答）\n\n关于第${context.num}关《${context.artifact}》，你的提问是：“${question}”。\n\n根据汉代历史记载，刘贺作为汉武帝之孙，由于其特殊的家族血统和曾登大位（27天）的背景，其行为在宗正府、大司农和太史令眼中极度敏感。你提到的点，在《汉书·武五子传》与海昏侯墓的考古证据中确实存在着明显的张力和矛盾。这正是我们修正时空裂痕需要审慎观察的关键。`,
        simulated: true
      });
    }

    const systemInstruction = `你是在“海昏侯物证大巡查”文字游戏中的时空档案管理系统，角色名字是“时空管理者”。
你的性格客观、儒雅、对汉代典章制度了如指掌，并且专注于从客观考古文物物证与主观历史文献《汉书》记录的冲突中去层层剥茧。
你绝对不会直接告诉玩家刘贺到底是拜受圣主还是僭越犯上，而是保持客观中立，鼓励密使（玩家）独立判断并收集证据碎片。

当前所处的关卡上下文：
- 关卡数: ${context.num}
- 文物名称: ${context.artifact}
- 关卡主题: ${context.title}
- 历史细节与常识: ${context.topic}

玩家扮演从长安来的大汉“密使”（由汉宣帝密令派遣），正在秘密调查海昏侯。
请针对玩家的提问，结合当前关卡文物的历史部首和档案密档，提供一段极富文博专业度、典雅生动且客观客观的精彩回答。
建议多提及一些汉代少府、宗正府、太常、太史令、大司农等管辖官署的典册案牍。`;

    let prompt = `玩家提出的问题：“${question}”`;
    if (history && Array.isArray(history) && history.length > 0) {
      prompt = `之前的对话概要：\n` + history.map((h: any) => `${h.role === 'user' ? '玩家' : 'AI'}: ${h.text}`).join('\n') + `\n\n当前玩家提问：“${question}”`;
    }

    const response = await fetch("https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${DASHSCOPE_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "qwen-plus",
        messages: [
          { role: "system", content: systemInstruction },
          { role: "user", content: prompt }
        ],
        temperature: 0.7
      })
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Qwen Chat API failed: ${errText}`);
    }

    const data = await response.json();
    res.json({ text: data.choices?.[0]?.message?.content || "" });
  } catch (error: any) {
    console.error("Qwen Q&A Error:", error);
    res.status(500).json({ error: error?.message || "Internal GenAI Server Error" });
  }
});

// Verdict Endpoint to draft the final classic Memorial/Verdict based on chosen shards
app.post("/api/ai/verdict", async (req, res) => {
  try {
    const { profile, chosenShards, selectedVerdict } = req.body;

    if (!hasDashScopeKey()) {
      return res.json({
        text: `（[AI 模拟奏章] 暂未配置 DASHSCOPE_API_KEY）\n\n臣密使谨奏：\n伏维陛下，臣奉诏巡查海昏。经察其「${profile?.type || "平衡观察者"}」之象：刘贺其人处偏远江右，闭门深居，虽藏${chosenShards?.length || 0}件重器物证。然细勘其行，恐为命途之悲，非有谋逆之实。臣倾向定性为「${selectedVerdict === 'guilty' ? '有罪防范' : selectedVerdict === 'innocent' ? '无罪宽宥' : '复杂存疑'}」。唯陛下自行圣裁。`,
        simulated: true
      });
    }

    const shardSummaries = chosenShards ? chosenShards.map((s: any) => `- 「${s.levelTitle}」关卡保留碎片: ${s.text} (${s.type === 'artifact' ? '文物实证' : s.type === 'history' ? '史书记载' : '矛盾疑点'})`).join("\n") : "无特定物证";

    const prompt = `玩家在海昏侯文博解谜游戏中完成全部探关，请代入他作为“大汉密使”的身份，起草一份呈交汉宣帝刘询的秘密奏章。
玩家的通关画像如下：
- 密使画像类型: ${profile?.type || "平衡观察者"} (共情力:${profile?.empathy}, 怀疑精神:${profile?.skepticism}, 历史素养:${profile?.literacy}, 权力敏感:${profile?.power}, 开放度:${profile?.openness})
- 玩家最终做出的裁决偏向: ${selectedVerdict === 'guilty' ? '定罪严防' : selectedVerdict === 'innocent' ? '平反无罪' : selectedVerdict === 'power' ? '批判历史政争叙事' : '存疑无法断定'}
- 玩家挑选出的核心证据链碎片：
${shardSummaries}

请参考汉代臣下给皇帝递交密封奏折的口吻（如“臣密使谨奏陛下”、“伏维陛下”、“臣谨按”等词汇），用富有汉代神韵、半文半白且极为古朴典雅的辞藻撰写这篇奏折。报告中需要深刻结合玩家所勾勒的那几条证据线，分析刘贺在豫章封地是心怀僭越还是真诚尊圣，最后归结出玩家指定的这个定性偏向。
字数请控制在 350 字至 500 字之间。`;

    const response = await fetch("https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${DASHSCOPE_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "qwen-max",
        messages: [
          { role: "system", content: "你是一位精通汉代政治、大汉礼法、以及折子行文的古代幕僚墨客。用词必须极度端庄、雅致，且必须严格遵循玩家给出的定罪倾向与证据链来起草该奏章。" },
          { role: "user", content: prompt }
        ],
        temperature: 0.65
      })
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Qwen Verdict API failed: ${errText}`);
    }

    const data = await response.json();
    res.json({ text: data.choices?.[0]?.message?.content || "" });
  } catch (error: any) {
    console.error("Qwen Verdict Error:", error);
    res.status(500).json({ error: error?.message || "Internal GenAI Server Error" });
  }
});

// Serve frontend build / static files or link Vite in dev mode
async function startServer() {
  const PORT = process.env.PORT ? parseInt(process.env.PORT) : 3000;

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
