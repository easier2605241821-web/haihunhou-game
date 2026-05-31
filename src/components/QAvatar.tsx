import React from 'react';

interface QAvatarProps {
  name: string;
  className?: string;
}

export const QAvatar: React.FC<QAvatarProps> = ({ name, className = "w-10 h-10" }) => {
  // Let's render custom vector Q-style avatars using responsive SVGs (viewBox 0 0 100 100)
  
  // Base face skin color: soft warm peach (#ffe1c4)
  // Cheeks: blushing rose gold (#ffa0b0)
  // Eye points: cute expressive big eyes with white catchlights
  
  switch (name) {
    case '汉武帝':
      // The Grand Emperor: Majestic golden crowned head, full ruler beard & royal dignity
      return (
        <svg className={className} viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
          {/* Background circular banner */}
          <circle cx="50" cy="50" r="48" fill="url(#grad-wudi-bg)" stroke="#d97706" strokeWidth="2" />
          
          {/* Back Hair */}
          <path d="M22 45 C15 65 15 80 25 90 C30 92 70 92 75 90 C85 80 85 65 78 45 Z" fill="#1e293b" />
          
          {/* Face */}
          <circle cx="50" cy="54" r="28" fill="#ffe1c4" />
          {/* Cheek Blush */}
          <circle cx="32" cy="62" r="5" fill="#ffa0b0" fillOpacity="0.5" />
          <circle cx="68" cy="62" r="5" fill="#ffa0b0" fillOpacity="0.5" />
          
          {/* Majestic Beard */}
          <path d="M28 58 C28 85 72 85 72 58 C65 76 35 76 28 58 Z" fill="#111827" />
          <path d="M42 58 C42 66 58 66 58 58 Z" fill="#111827" /> {/* Soul patch */}
          <path d="M40 56 Q50 62 60 56" stroke="#111827" strokeWidth="3" strokeLinecap="round" /> {/* Mustache */}
          
          {/* Eyes (Q-style, shiny) */}
          <circle cx="38" cy="50" r="4" fill="#0f172a" />
          <circle cx="36.5" cy="48.5" r="1.5" fill="#ffffff" />
          <circle cx="62" cy="50" r="4" fill="#0f172a" />
          <circle cx="60.5" cy="48.5" r="1.5" fill="#ffffff" />
          
          {/* Eyebrows */}
          <path d="M32 43 Q38 41 42 45" stroke="#111827" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M68 43 Q62 41 58 45" stroke="#111827" strokeWidth="2.5" strokeLinecap="round" />
          
          {/* Imperial Crown (Mian Guan) */}
          <path d="M30 24 H70 V29 H30 Z" fill="#1e1b4b" /> {/* Headband platform */}
          <rect x="24" y="14" width="52" height="6" rx="2" fill="#d97706" /> {/* Platter top */}
          
          {/* Tassels/Beads hanging */}
          <circle cx="27" cy="23" r="1.5" fill="#ef4444" />
          <circle cx="33" cy="23" r="1.5" fill="#eab308" />
          <circle cx="39" cy="23" r="1.5" fill="#10b981" />
          <circle cx="61" cy="23" r="1.5" fill="#10b981" />
          <circle cx="67" cy="23" r="1.5" fill="#eab308" />
          <circle cx="73" cy="23" r="1.5" fill="#ef4444" />
          
          {/* Crown Center Gem */}
          <polygon points="50,11 54,17 50,23 46,17" fill="#dc2626" />
          
          {/* Noble Crown Strap */}
          <path d="M32 29 L28 42 L35 44 Z" fill="#d97706" />
          <path d="M68 29 L72 42 L65 44 Z" fill="#d97706" />

          {/* Gradients */}
          <defs>
            <radialGradient id="grad-wudi-bg" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#451a03" />
              <stop offset="100%" stopColor="#1e0f02" />
            </radialGradient>
          </defs>
        </svg>
      );

    case '李夫人':
      // The Legendary Beautiful Consort: Classic double hair bun, floral pins, cherry lips & blush
      return (
        <svg className={className} viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
          {/* Background circular banner */}
          <circle cx="50" cy="50" r="48" fill="url(#grad-lifuren-bg)" stroke="#ec4899" strokeWidth="2" />
          
          {/* Large elegant Chinese hair buns (Shuang Huang) */}
          <circle cx="28" cy="26" r="14" fill="#1e293b" />
          <circle cx="72" cy="26" r="14" fill="#1e293b" />
          
          {/* Golden/Jade Flower Pins poking from buns */}
          <circle cx="20" cy="20" r="4" fill="#eab308" />
          <path d="M20 20 L30 28" stroke="#eab308" strokeWidth="2.5" />
          <circle cx="80" cy="20" r="4" fill="#eab308" />
          <path d="M80 20 L70 28" stroke="#eab308" strokeWidth="2.5" />
          
          {/* Dangling Jade Tassels */}
          <path d="M15 25 L15 38" stroke="#10b981" strokeWidth="1.5" strokeDasharray="2 2" />
          <circle cx="15" cy="39" r="2.5" fill="#10b981" />
          <path d="M85 25 L85 38" stroke="#10b981" strokeWidth="1.5" strokeDasharray="2 2" />
          <circle cx="85" cy="39" r="2.5" fill="#10b981" />

          {/* Hair Base */}
          <path d="M18 42 C14 55 18 78 30 84 C40 86 60 86 70 84 C82 78 86 55 82 42 Z" fill="#1e293b" />
          
          {/* Face */}
          <circle cx="50" cy="55" r="26" fill="#fff1e5" />
          
          {/* Soft Feminine Hair Bangs spanning face */}
          <path d="M24 45 C35 35 45 42 50 48 C55 42 65 35 76 45 C70 38 30 38 24 45 Z" fill="#1e293b" />
          
          {/* Rosy/Peach Glowing Cheeks */}
          <circle cx="34" cy="63" r="6" fill="#f43f5e" fillOpacity="0.6" />
          <circle cx="66" cy="63" r="6" fill="#f43f5e" fillOpacity="0.6" />
          
          {/* Beautiful Eyes with long lashes */}
          <path d="M31 52 Q37 46 41 53" stroke="#0f172a" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="36" cy="54" r="3.5" fill="#0f172a" />
          <circle cx="34.5" cy="52.5" r="1.3" fill="#ffffff" />
          
          <path d="M69 52 Q63 46 59 53" stroke="#0f172a" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="64" cy="54" r="3.5" fill="#0f172a" />
          <circle cx="62.5" cy="52.5" r="1.3" fill="#ffffff" />

          {/* Crimson Red Lipstick (Cute tiny mouth shape) */}
          <path d="M46 64 C48 66 52 66 54 64" stroke="#db2777" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M48 64 Q50 61 52 64" fill="#db2777" />
          
          {/* Traditional silk garment collars */}
          <path d="M32 78 L50 92 L68 78 Z" fill="#fca5a5" />
          <path d="M38 78 L50 90 L62 78 Z" fill="#fff5f5" />
          
          <defs>
            <radialGradient id="grad-lifuren-bg" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#4c0519" />
              <stop offset="100%" stopColor="#1c0008" />
            </radialGradient>
          </defs>
        </svg>
      );

    case '刘髆':
      // The Royal Shantung Prince (Father): Tall bronze lord cap, refined mustache, golden collar
      return (
        <svg className={className} viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
          {/* Background circular banner */}
          <circle cx="50" cy="50" r="48" fill="url(#grad-liubo-bg)" stroke="#b45309" strokeWidth="2" />
          
          {/* Hair */}
          <path d="M22 45 C15 65 15 80 25 88 C30 90 70 90 75 88 C85 80 85 65 78 45 Z" fill="#020617" />
          
          {/* Face */}
          <circle cx="50" cy="55" r="27" fill="#ffe1c4" />
          {/* Cheek Blush */}
          <circle cx="33" cy="63" r="4" fill="#ffa0b0" fillOpacity="0.4" />
          <circle cx="67" cy="63" r="4" fill="#ffa0b0" fillOpacity="0.4" />
          
          {/* Small elegant mustache */}
          <path d="M42 58 Q50 63 58 58" stroke="#1e293b" strokeWidth="2.5" strokeLinecap="round" />
          
          {/* Eyes: dignified but gentle */}
          <circle cx="38" cy="51" r="3.5" fill="#0f172a" />
          <circle cx="36.8" cy="49.5" r="1.2" fill="#ffffff" />
          <circle cx="62" cy="51" r="3.5" fill="#0f172a" />
          <circle cx="60.8" cy="49.5" r="1.2" fill="#ffffff" />
          
          {/* Royal Cap description of Marquis (Liang Guan) */}
          <path d="M35 24 Q50 12 65 24 Z" fill="#78350f" stroke="#d97706" strokeWidth="1.5" />
          <line x1="42" y1="18" x2="42" y2="24" stroke="#d97706" strokeWidth="1" />
          <line x1="50" y1="15" x2="50" y2="24" stroke="#d97706" strokeWidth="1" />
          <line x1="58" y1="18" x2="58" y2="24" stroke="#d97706" strokeWidth="1" />
          <rect x="32" y="24" width="36" height="5" rx="1.5" fill="#d97706" />
          
          {/* Cap String */}
          <path d="M34 29 L30 45 L40 45 Z" fill="#b45309" />
          <path d="M66 29 L70 45 L60 45 Z" fill="#b45309" />
          
          {/* Smile */}
          <path d="M47 64 Q50 67 53 64" stroke="#78350f" strokeWidth="2" strokeLinecap="round" />
          
          {/* Prince Robe */}
          <path d="M30 79 L50 93 L70 79 Z" fill="#451a03" />
          <path d="M36 79 L50 91 L64 79 Z" fill="#d97706" />

          <defs>
            <radialGradient id="grad-liubo-bg" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#3b0764" />
              <stop offset="100%" stopColor="#120024" />
            </radialGradient>
          </defs>
        </svg>
      );

    case '汉昭帝':
      // The Predecessor (died at 21): Youthful bright eyes, small jade band crown, serene expression
      return (
        <svg className={className} viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
          {/* Background circular banner */}
          <circle cx="50" cy="50" r="48" fill="url(#grad-zhaodi-bg)" stroke="#0284c7" strokeWidth="2" />
          
          {/* Hair */}
          <path d="M22 44 C15 64 15 78 25 86 C30 88 70 88 75 86 C85 78 85 64 78 44 Z" fill="#0f172a" />
          
          {/* Face */}
          <circle cx="50" cy="54" r="26" fill="#ffe1c4" />
          {/* Rosy Cheeks */}
          <circle cx="33" cy="62" r="5" fill="#f43f5e" fillOpacity="0.5" />
          <circle cx="67" cy="62" r="5" fill="#f43f5e" fillOpacity="0.5" />
          
          {/* Sparkling friendly large eyes, showing youth */}
          <circle cx="37" cy="50" r="4" fill="#0f172a" />
          <circle cx="35" cy="48" r="1.5" fill="#ffffff" />
          <circle cx="38" cy="52" r="1" fill="#ffffff" />
          
          <circle cx="63" cy="50" r="4" fill="#0f172a" />
          <circle cx="61" cy="48" r="1.5" fill="#ffffff" />
          <circle cx="64" cy="52" r="1" fill="#ffffff" />
          
          {/* Gentle clean-cut smile */}
          <path d="M46 62 Q50 66 54 62" stroke="#0f172a" strokeWidth="2.5" strokeLinecap="round" />
          
          {/* Small Golden Jade cap (Ping Jin Ze) */}
          <rect x="36" y="20" width="28" height="6" rx="1.5" fill="#0284c7" />
          <path d="M42 20 L40 10 H60 L58 20 Z" fill="#eab308" />
          {/* Jade gem in the center */}
          <rect x="47" y="12" width="6" height="6" fill="#10b981" />
          
          {/* Blue scholar/emperor robes */}
          <path d="M30 78 L50 92 L70 78 Z" fill="#0369a1" />
          <path d="M37 78 L50 90 L63 78 Z" fill="#bae6fd" />

          <defs>
            <radialGradient id="grad-zhaodi-bg" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#082f49" />
              <stop offset="100%" stopColor="#020817" />
            </radialGradient>
          </defs>
        </svg>
      );

    case '汉宣帝':
      // The Strategist (Xuan Di): Purple royal gown, eagle-sharp eyes, majestic confident smirk
      return (
        <svg className={className} viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
          {/* Background circular banner */}
          <circle cx="50" cy="50" r="48" fill="url(#grad-xuandi-bg)" stroke="#7c3aed" strokeWidth="2" />
          
          {/* Hair */}
          <path d="M22 45 C15 65 15 80 25 88 C30 90 70 90 75 88 C85 80 85 65 78 45 Z" fill="#1e1b4b" />
          
          {/* Face */}
          <circle cx="50" cy="55" r="27" fill="#ffe1c4" />
          {/* Confident Blush */}
          <circle cx="33" cy="63" r="4" fill="#ffa0b0" fillOpacity="0.4" />
          <circle cx="67" cy="63" r="4" fill="#ffa0b0" fillOpacity="0.4" />
          
          {/* Confident sharp smirking lips */}
          <path d="M45 64 Q52 66 55 61" stroke="#4c1d95" strokeWidth="2.5" strokeLinecap="round" />
          
          {/* Wise determined eyes */}
          <path d="M31 51 C34 47 40 47 43 51" stroke="#0f172a" strokeWidth="2.5" strokeLinecap="round" fill="none" />
          <circle cx="37" cy="53" r="3" fill="#0f172a" />
          <circle cx="36" cy="51.5" r="1.1" fill="#ffffff" />
          
          <path d="M69 51 C66 47 60 47 57 51" stroke="#0f172a" strokeWidth="2.5" strokeLinecap="round" fill="none" />
          <circle cx="63" cy="53" r="3" fill="#0f172a" />
          <circle cx="62" cy="51.5" r="1.1" fill="#ffffff" />
          
          {/* Regal Purple Imperial Crown with jade pins */}
          <path d="M32 23 H68 V28 H32 Z" fill="#4c1d95" />
          <rect x="26" y="13" width="48" height="5" rx="1.5" fill="#7c3aed" />
          <circle cx="50" cy="11" r="3" fill="#10b981" /> {/* Grand Jade bead on top */}
          <path d="M30 11 L70 28" stroke="#eab308" strokeWidth="2" /> {/* Hair sash pin across */}
          
          {/* Royal Purple Robes */}
          <path d="M30 79 L50 93 L70 79 Z" fill="#5b21b6" />
          <path d="M36 79 L50 91 L64 79 Z" fill="#c084fc" />

          <defs>
            <radialGradient id="grad-xuandi-bg" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#2e1065" />
              <stop offset="100%" stopColor="#0c041a" />
            </radialGradient>
          </defs>
        </svg>
      );

    case '刘贺':
    default:
      // The Main Protagonist - Our Cutest Marquis Liu He: Sparkling large inquisitive eyes, bright grin, adorable royal cap
      return (
        <svg className={className} viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
          {/* Background circular banner */}
          <circle cx="50" cy="50" r="48" fill="url(#grad-liuhe-bg)" stroke="#f59e0b" strokeWidth="2.5" />
          
          {/* Hair */}
          <path d="M22 45 C14 62 18 78 28 84 C38 87 62 87 72 84 C82 78 86 62 78 45 Z" fill="#1e293b" />
          
          {/* Face */}
          <circle cx="50" cy="54" r="275" fill="#ffe2ca" />
          <circle cx="50" cy="54" r="27" fill="#ffe2ca" />
          
          {/* Extremely cute blushing cheeks */}
          <circle cx="32" cy="62" r="6.5" fill="#f43f5e" fillOpacity="0.65" />
          <circle cx="68" cy="62" r="6.5" fill="#f43f5e" fillOpacity="0.65" />
          
          {/* Large shining inquisitive eyes (Chibi style) */}
          <circle cx="36" cy="49" r="5" fill="#0f172a" />
          <circle cx="34" cy="46.5" r="2" fill="#ffffff" />
          <circle cx="38" cy="51" r="1.2" fill="#ffffff" />
          
          <circle cx="64" cy="49" r="5" fill="#0f172a" />
          <circle cx="62" cy="46.5" r="2" fill="#ffffff" />
          <circle cx="66" cy="51" r="1.2" fill="#ffffff" />

          {/* Cute happy open-smiling mouth */}
          <path d="M44 60 Q50 68 56 60" fill="#991b1b" stroke="#7f1d1d" strokeWidth="1.5" />
          <path d="M47 62 Q50 65 53 62" fill="#fca5a5" /> {/* Tongue */}
          
          {/* Playful curved eyebrows */}
          <path d="M30 41 Q36 38 40 43" stroke="#1e293b" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M70 41 Q64 38 60 43" stroke="#1e293b" strokeWidth="2.5" strokeLinecap="round" />
          
          {/* Golden Ducal Crown of Changyi */}
          <path d="M34 22 L50 8 L66 22 Z" fill="#f59e0b" stroke="#d97706" strokeWidth="1.5" />
          <circle cx="50" cy="8" r="3.5" fill="#fff" stroke="#d97706" strokeWidth="1" /> {/* Pearl on top */}
          <rect x="30" y="22" width="40" height="6" rx="2" fill="#d97706" /> {/* Brim */}
          <circle cx="35" cy="25" r="1.5" fill="#10b981" /> {/* Left gemstone */}
          <circle cx="65" cy="25" r="1.5" fill="#ef4444" /> {/* Right gemstone */}
          
          {/* Golden/Crimson Marquis Robe */}
          <path d="M28 78 L50 93 L72 78 Z" fill="#991b1b" />
          <path d="M35 78 L50 91 L65 78 Z" fill="#fbbf24" />

          <defs>
            <radialGradient id="grad-liuhe-bg" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#451a03" />
              <stop offset="100%" stopColor="#1a0b02" />
            </radialGradient>
          </defs>
        </svg>
      );
  }
};
