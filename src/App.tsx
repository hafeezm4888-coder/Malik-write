import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  CheckCircle2,
  Download,
  Highlighter,
  ImagePlus,
  Lock,
  Maximize2,
  PenLine,
  RotateCcw,
  Search,
  Shuffle,
  SlidersHorizontal,
  Trash2,
  Type,
  X,
} from 'lucide-react';
import { LockScreen } from './components/LockScreen';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import {
  parseHighlightedText,
  QUOTE_CATEGORIES,
  stripHighlightMarkers,
  URDU_QUOTES,
  type QuoteCategory,
  type UrduQuote,
} from './data/quotes';
import {
  renderPostToCanvas,
  type AspectRatioOption,
  type CanvasFontOption,
} from './utils/canvasRenderer';

const STORAGE_USED_QUOTES_KEY = 'malik_writes_premium_used_quotes_v1';
const LEGACY_CUSTOM_LOGO_KEY = 'malik_writes_premium_custom_logo_v1';
const STORAGE_CUSTOM_LOGO_KEY = 'malik_writes_custom_logo_v2';
const SESSION_UNLOCK_KEY = 'malik_writes_private_access_unlocked_v1';

type StudioTab = 'library' | 'edit' | 'style';

function loadSessionUnlocked(): boolean {
  try {
    return sessionStorage.getItem(SESSION_UNLOCK_KEY) === 'true';
  } catch {
    return false;
  }
}

function loadUsedQuoteIds(): number[] {
  try {
    const raw = localStorage.getItem(STORAGE_USED_QUOTES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((item): item is number => typeof item === 'number');
    }
    return [];
  } catch {
    return [];
  }
}

function loadStoredCustomLogo(): string | null {
  try {
    // Clear older pre-emblem cached logo so the new Pen Nib emblem is the default
    localStorage.removeItem(LEGACY_CUSTOM_LOGO_KEY);
    return localStorage.getItem(STORAGE_CUSTOM_LOGO_KEY);
  } catch {
    return null;
  }
}

function HighlightedQuotePreview({ text }: { text: string }) {
  const segments = useMemo(() => parseHighlightedText(text), [text]);
  return (
    <>
      {segments.map((seg, idx) =>
        seg.isGold ? (
          <span key={idx} className="text-[#F5B041] font-medium">
            {seg.text}
          </span>
        ) : (
          <span key={idx}>{seg.text}</span>
        )
      )}
    </>
  );
}

export default function App() {
  // Access Lock State
  const [isUnlocked, setIsUnlocked] = useState<boolean>(loadSessionUnlocked);

  // Studio Tab State
  const [activeTab, setActiveTab] = useState<StudioTab>('library');

  // Quotes & Library State
  const [selectedQuoteId, setSelectedQuoteId] = useState<number | null>(URDU_QUOTES[0].id);
  const [quoteText, setQuoteText] = useState<string>(URDU_QUOTES[0].text);
  const [activeCategory, setActiveCategory] = useState<'all' | QuoteCategory>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showUnusedOnly, setShowUnusedOnly] = useState<boolean>(false);
  const [usedQuoteIds, setUsedQuoteIds] = useState<number[]>(loadUsedQuoteIds);

  // Canvas & Branding State
  const [aspectRatio, setAspectRatio] = useState<AspectRatioOption>('9:16');
  const [fontFamily, setFontFamily] = useState<CanvasFontOption>('Noto Nastaliq Urdu');
  const [fontSize, setFontSize] = useState<number>(52);
  const [logoSize, setLogoSize] = useState<number>(180);
  const [watermarkText, setWatermarkText] = useState<string>('ملک رائٹس');
  const [watermarkOpacity, setWatermarkOpacity] = useState<number>(6);
  const [showGoldFrame, setShowGoldFrame] = useState<boolean>(true);

  // Custom Logo State
  const [customLogoDataUrl, setCustomLogoDataUrl] = useState<string | null>(loadStoredCustomLogo);
  const [customLogoImg, setCustomLogoImg] = useState<HTMLImageElement | null>(null);
  const [logoError, setLogoError] = useState<string | null>(null);

  // Font & Feedback State
  const [fontRevision, setFontRevision] = useState<number>(0);
  const [downloadNotice, setDownloadNotice] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  // Persist used quote IDs
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_USED_QUOTES_KEY, JSON.stringify(usedQuoteIds));
    } catch {
      // Ignore storage quota issues
    }
  }, [usedQuoteIds]);

  // Load custom logo Data URL into HTMLImageElement
  useEffect(() => {
    if (!customLogoDataUrl) {
      setCustomLogoImg(null);
      return;
    }

    const img = new Image();
    img.onload = () => {
      setCustomLogoImg(img);
    };
    img.onerror = () => {
      setCustomLogoImg(null);
      setLogoError('لوگو لوڈ کرنے میں مسئلہ پیش آیا۔ براہ کرم درست تصویری فائل منتخب کریں۔');
    };
    img.src = customLogoDataUrl;
  }, [customLogoDataUrl]);

  // Ensure Google Fonts are loaded before Canvas paint
  useEffect(() => {
    let active = true;

    const triggerFontRepaint = () => {
      if (active) {
        setFontRevision((prev) => prev + 1);
      }
    };

    if (typeof document !== 'undefined' && 'fonts' in document) {
      Promise.all([
        document.fonts.load('700 52px "Noto Nastaliq Urdu"'),
        document.fonts.load('600 52px "Noto Sans Urdu"'),
        document.fonts.load('italic 700 180px "Great Vibes"'),
        document.fonts.load('italic 700 140px "Playfair Display"'),
        document.fonts.load('500 24px "JetBrains Mono"'),
        document.fonts.ready,
      ])
        .then(triggerFontRepaint)
        .catch(triggerFontRepaint);

      const handleLoadingDone = () => triggerFontRepaint();
      document.fonts.addEventListener('loadingdone', handleLoadingDone);

      return () => {
        active = false;
        document.fonts.removeEventListener('loadingdone', handleLoadingDone);
      };
    }

    return () => {
      active = false;
    };
  }, []);

  // Re-render HTML5 Canvas whenever settings, fonts, or unlock state update
  useEffect(() => {
    if (!isUnlocked) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    renderPostToCanvas(canvas, {
      quoteText,
      aspectRatio,
      watermarkText,
      watermarkOpacity,
      fontSize,
      fontFamily,
      logoSize,
      customLogoImage: customLogoImg,
      showGoldFrame,
    });
  }, [
    isUnlocked,
    quoteText,
    aspectRatio,
    watermarkText,
    watermarkOpacity,
    fontSize,
    fontFamily,
    logoSize,
    customLogoImg,
    showGoldFrame,
    fontRevision,
  ]);

  const usedSet = useMemo(() => new Set(usedQuoteIds), [usedQuoteIds]);

  const filteredQuotes = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return URDU_QUOTES.filter((quote) => {
      if (activeCategory !== 'all' && quote.category !== activeCategory) {
        return false;
      }
      if (showUnusedOnly && usedSet.has(quote.id)) {
        return false;
      }
      if (query) {
        const plain = stripHighlightMarkers(quote.text).toLowerCase();
        const matchesCat = quote.category.toLowerCase().includes(query);
        const matchesId = String(quote.id).includes(query);
        return plain.includes(query) || matchesCat || matchesId;
      }
      return true;
    });
  }, [activeCategory, searchQuery, showUnusedOnly, usedSet]);

  const handleSelectQuote = useCallback((quote: UrduQuote) => {
    setSelectedQuoteId(quote.id);
    setQuoteText(quote.text);
  }, []);

  const handleRandomQuote = useCallback(() => {
    const categoryPool =
      activeCategory === 'all'
        ? URDU_QUOTES
        : URDU_QUOTES.filter((q) => q.category === activeCategory);

    const unusedPool = categoryPool.filter(
      (q) => !usedSet.has(q.id) && q.id !== selectedQuoteId
    );
    const fallbackPool = categoryPool.filter((q) => q.id !== selectedQuoteId);
    const pool =
      unusedPool.length > 0
        ? unusedPool
        : fallbackPool.length > 0
          ? fallbackPool
          : categoryPool;

    if (pool.length === 0) return;
    const randomIndex = Math.floor(Math.random() * pool.length);
    const chosen = pool[randomIndex];
    setSelectedQuoteId(chosen.id);
    setQuoteText(chosen.text);
  }, [activeCategory, selectedQuoteId, usedSet]);

  const handleToggleAspectRatio = useCallback(() => {
    setAspectRatio((prev) => (prev === '9:16' ? '1:1' : '9:16'));
  }, []);

  const handleToggleFontFamily = useCallback(() => {
    setFontFamily((prev) =>
      prev === 'Noto Nastaliq Urdu' ? 'Noto Sans Urdu' : 'Noto Nastaliq Urdu'
    );
  }, []);

  const handleToggleUsed = useCallback((id: number) => {
    setUsedQuoteIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }, []);

  const handleResetUsedHistory = useCallback(() => {
    setUsedQuoteIds([]);
    setDownloadNotice('استعمال شدہ اقوال کا ریکارڈ صاف کر دیا گیا۔');
  }, []);

  // Wrap selected text in *...* to highlight in Gold
  const handleHighlightSelection = useCallback(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;

    if (start === end) {
      setDownloadNotice('پہلے ٹیکسٹ باکس میں کسی لفظ کو منتخب کریں، پھر سنہرا بٹن دبائیں۔');
      return;
    }

    const selected = quoteText.slice(start, end).trim();
    if (!selected) return;

    const before = quoteText.slice(0, start);
    const after = quoteText.slice(end);
    const nextText =
      selected.startsWith('*') && selected.endsWith('*') && selected.length > 2
        ? `${before}${selected.slice(1, -1)}${after}`
        : `${before}*${selected}*${after}`;

    setQuoteText(nextText);
    setSelectedQuoteId(null);

    requestAnimationFrame(() => {
      textarea.focus();
    });
  }, [quoteText]);

  const handleLogoUpload = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      setLogoError(null);
      const file = event.target.files?.[0];
      if (!file) return;

      if (!file.type.startsWith('image/')) {
        setLogoError('براہ کرم صرف PNG یا تصویری فائل منتخب کریں۔');
        return;
      }

      if (file.size > 4 * 1024 * 1024) {
        setLogoError('فائل کا سائز 4MB سے کم ہونا چاہیے۔');
        return;
      }

      const reader = new FileReader();
      reader.onload = () => {
        const result = typeof reader.result === 'string' ? reader.result : null;
        if (!result) return;
        try {
          localStorage.setItem(STORAGE_CUSTOM_LOGO_KEY, result);
        } catch {
          setLogoError('لوگو براؤزر میموری میں محفوظ نہیں ہو سکا، لیکن فی الحال استعمال ہو رہا ہے۔');
        }
        setCustomLogoDataUrl(result);
      };
      reader.readAsDataURL(file);
      event.target.value = '';
    },
    []
  );

  const handleRemoveCustomLogo = useCallback(() => {
    try {
      localStorage.removeItem(LEGACY_CUSTOM_LOGO_KEY);
      localStorage.removeItem(STORAGE_CUSTOM_LOGO_KEY);
    } catch {
      // Ignore
    }
    setCustomLogoDataUrl(null);
    setCustomLogoImg(null);
    setLogoError(null);
  }, []);

  const handleDownloadPost = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    renderPostToCanvas(canvas, {
      quoteText,
      aspectRatio,
      watermarkText,
      watermarkOpacity,
      fontSize,
      fontFamily,
      logoSize,
      customLogoImage: customLogoImg,
      showGoldFrame,
    });

    const dataUrl = canvas.toDataURL('image/png', 1.0);
    const link = document.createElement('a');
    const ratioSlug = aspectRatio === '9:16' ? 'tiktok-9x16' : 'facebook-1x1';
    const idSlug = selectedQuoteId ? `quote-${selectedQuoteId}` : 'custom';
    link.download = `malik-writes-${idSlug}-${ratioSlug}.png`;
    link.href = dataUrl;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    if (selectedQuoteId !== null) {
      setUsedQuoteIds((prev) =>
        prev.includes(selectedQuoteId) ? prev : [...prev, selectedQuoteId]
      );
      setDownloadNotice('پوسٹ ڈاؤن لوڈ ہو گئی اور قول استعمال شدہ فہرست میں محفوظ ہو گیا۔');
    } else {
      setDownloadNotice('پوسٹ کامیابی سے ڈاؤن لوڈ ہو گئی۔');
    }
  }, [
    quoteText,
    aspectRatio,
    watermarkText,
    watermarkOpacity,
    fontSize,
    fontFamily,
    logoSize,
    customLogoImg,
    showGoldFrame,
    selectedQuoteId,
  ]);

  useEffect(() => {
    if (!downloadNotice) return;
    const timer = window.setTimeout(() => {
      setDownloadNotice(null);
    }, 3200);
    return () => window.clearTimeout(timer);
  }, [downloadNotice]);

  const activeQuoteObj = useMemo(
    () => URDU_QUOTES.find((q) => q.id === selectedQuoteId) ?? null,
    [selectedQuoteId]
  );

  const handleUnlock = useCallback(() => {
    try {
      sessionStorage.setItem(SESSION_UNLOCK_KEY, 'true');
    } catch {
      // Ignore storage issues
    }
    setIsUnlocked(true);
  }, []);

  const handleLockApp = useCallback(() => {
    try {
      sessionStorage.removeItem(SESSION_UNLOCK_KEY);
    } catch {
      // Ignore storage issues
    }
    setIsUnlocked(false);
  }, []);

  if (!isUnlocked) {
    return <LockScreen onUnlock={handleUnlock} />;
  }

  return (
    <div className="h-[100dvh] w-full overflow-hidden bg-[#0f172a] text-slate-100 flex flex-col">
      {/* 1. Compact Header (Top Bar - 48px) */}
      <header className="h-12 shrink-0 border-b border-slate-800 bg-[#0f172a]/95">
        <div className="max-w-[1400px] h-full mx-auto px-3 sm:px-6 flex items-center justify-between gap-3">
          <span className="text-base sm:text-lg font-bold text-[#FFD700] whitespace-nowrap shrink-0 font-urdu-sans">
            ملک رائٹس
          </span>

          <div className="hidden md:flex items-center gap-2 text-xs text-slate-400 whitespace-nowrap shrink-0">
            <span>پریمیم پوسٹ میکر</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular text-slate-300">
              {usedQuoteIds.length} / {URDU_QUOTES.length} استعمال شدہ
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <PWAInstallButton />

            <button
              type="button"
              onClick={handleLockApp}
              aria-label="ایپ لاک کریں"
              className="h-8 inline-flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-amber-300 hover:text-amber-200 text-xs font-medium px-2.5 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
            >
              <Lock className="w-3.5 h-3.5 shrink-0" />
              <span>لاک</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadPost}
              className="h-8 inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white text-xs sm:text-sm font-medium px-3 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              <span>ڈاؤن لوڈ</span>
            </button>
          </div>
        </div>
      </header>

      <OfflineIndicator />

      {/* Non-intrusive floating toast notification so 100dvh layout never shifts */}
      {downloadNotice && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-14 left-1/2 -translate-x-1/2 z-50 max-w-[92vw] flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-950/95 border border-emerald-600/70 text-emerald-200 text-xs shadow-2xl backdrop-blur-sm"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span className="truncate">{downloadNotice}</span>
          <button
            type="button"
            onClick={() => setDownloadNotice(null)}
            aria-label="بند کریں"
            className="p-0.5 rounded text-emerald-300 hover:text-white cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main Studio Shell: Fixed within remaining dvh on both Mobile & Desktop */}
      <main className="flex-1 min-h-0 max-w-[1400px] w-full mx-auto px-2.5 sm:px-5 py-2 sm:py-3 flex flex-col lg:grid lg:grid-cols-12 gap-2 sm:gap-4 overflow-hidden">
        {/* 2. Fixed Top Canvas Preview (~45% height on mobile, full height side panel on desktop) */}
        <section
          aria-label="لائیو پوسٹ پری ویو"
          className="h-[46%] lg:h-full lg:col-span-5 lg:order-2 min-h-0 bg-[#1e293b]/80 border border-slate-700/70 rounded-2xl p-2 sm:p-3.5 flex flex-col items-center justify-between gap-2 overflow-hidden"
        >
          {/* Canvas Viewport */}
          <div className="flex-1 min-h-0 w-full rounded-xl bg-[#060913] border border-slate-800 p-1.5 sm:p-2.5 flex items-center justify-center overflow-hidden">
            <canvas
              ref={canvasRef}
              className="max-h-full max-w-full w-auto h-auto object-contain rounded-lg shadow-2xl"
            />
          </div>

          {/* Compact Quick-Action Pill Buttons directly underneath preview */}
          <div className="w-full shrink-0 grid grid-cols-3 gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={handleRandomQuote}
              className="min-h-[38px] sm:min-h-[42px] inline-flex items-center justify-center gap-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-600/70 text-[#FFD700] text-[11px] sm:text-xs font-medium px-2 rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Shuffle className="w-3.5 h-3.5 shrink-0" />
              <span>اگلا قول</span>
            </button>

            <button
              type="button"
              onClick={handleToggleAspectRatio}
              className="min-h-[38px] sm:min-h-[42px] inline-flex items-center justify-center gap-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-600/70 text-slate-100 text-[11px] sm:text-xs font-medium px-2 rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span className="font-mono-tabular">
                سائز: {aspectRatio}
              </span>
            </button>

            <button
              type="button"
              onClick={handleToggleFontFamily}
              className="min-h-[38px] sm:min-h-[42px] inline-flex items-center justify-center gap-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-600/70 text-slate-100 text-[11px] sm:text-xs font-medium px-2 rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Type className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span>
                فونٹ: {fontFamily === 'Noto Nastaliq Urdu' ? 'نستعلیق' : 'ماڈرن'}
              </span>
            </button>
          </div>
        </section>

        {/* 3. Compact Bottom Tabbed Control Panel (fills remaining ~45%+ height on mobile, full height on desktop) */}
        <section
          aria-label="پوسٹ کنٹرول پینل"
          className="flex-1 min-h-0 lg:h-full lg:col-span-7 lg:order-1 bg-[#1e293b] border border-slate-700/70 rounded-2xl flex flex-col overflow-hidden"
        >
          {/* 3-Tab Switcher Header */}
          <div
            role="tablist"
            aria-label="اسٹوڈیو ٹیبز"
            className="shrink-0 grid grid-cols-3 gap-1 p-1.5 bg-[#0f172a] border-b border-slate-700/80"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'library'}
              onClick={() => setActiveTab('library')}
              className={`min-h-[38px] sm:min-h-[42px] inline-flex items-center justify-center gap-1.5 px-2 rounded-xl text-xs sm:text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'library'
                  ? 'bg-[#FFD700] text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5 shrink-0" />
              <span>اقوال لائبریری</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'edit'}
              onClick={() => setActiveTab('edit')}
              className={`min-h-[38px] sm:min-h-[42px] inline-flex items-center justify-center gap-1.5 px-2 rounded-xl text-xs sm:text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'edit'
                  ? 'bg-[#FFD700] text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <PenLine className="w-3.5 h-3.5 shrink-0" />
              <span>تحریر ایڈٹ</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'style'}
              onClick={() => setActiveTab('style')}
              className={`min-h-[38px] sm:min-h-[42px] inline-flex items-center justify-center gap-1.5 px-2 rounded-xl text-xs sm:text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'style'
                  ? 'bg-[#FFD700] text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
              <span>لوگو اور سیٹنگز</span>
            </button>
          </div>

          {/* TAB 1: اقوال لائبریری (Quotes Library) */}
          {activeTab === 'library' && (
            <div role="tabpanel" className="flex-1 min-h-0 flex flex-col overflow-hidden">
              {/* Compact Category Pills + Search Bar */}
              <div className="shrink-0 p-2.5 sm:p-3.5 border-b border-slate-700/70 flex flex-col gap-2">
                {/* Category Pills */}
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                  <button
                    type="button"
                    onClick={() => setActiveCategory('all')}
                    className={`px-2.5 py-1 text-xs rounded-full border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      activeCategory === 'all'
                        ? 'bg-[#FFD700] border-[#FFD700] text-slate-950 font-semibold'
                        : 'bg-[#0f172a] border-slate-700 text-slate-300 hover:text-white'
                    }`}
                  >
                    سب ({URDU_QUOTES.length})
                  </button>
                  {QUOTE_CATEGORIES.map((category) => (
                    <button
                      key={category}
                      type="button"
                      onClick={() => setActiveCategory(category)}
                      className={`px-2.5 py-1 text-xs rounded-full border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        activeCategory === category
                          ? 'bg-[#FFD700] border-[#FFD700] text-slate-950 font-semibold'
                          : 'bg-[#0f172a] border-slate-700 text-slate-300 hover:text-white'
                      }`}
                    >
                      {category}
                    </button>
                  ))}
                </div>

                {/* Slim Search & Unused Toggle Row */}
                <div className="flex items-center gap-2">
                  <div className="relative flex-1 min-w-0">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="قول تلاش کریں (لفظ یا نمبر)..."
                      aria-label="اقوال تلاش کریں"
                      className="w-full h-9 bg-[#0f172a] border border-slate-700 focus:border-[#FFD700] rounded-lg pr-8 pl-3 text-xs sm:text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none transition-colors"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowUnusedOnly((prev) => !prev)}
                    className={`h-9 px-2.5 text-[11px] sm:text-xs rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      showUnusedOnly
                        ? 'bg-emerald-950/70 border-emerald-600/70 text-emerald-300 font-medium'
                        : 'bg-[#0f172a] border-slate-700 text-slate-300 hover:text-white'
                    }`}
                  >
                    غیر استعمال شدہ
                  </button>

                  {usedQuoteIds.length > 0 && (
                    <button
                      type="button"
                      onClick={handleResetUsedHistory}
                      title="استعمال شدہ ریکارڈ صاف کریں"
                      aria-label="استعمال شدہ ریکارڈ صاف کریں"
                      className="h-9 w-9 inline-flex items-center justify-center bg-[#0f172a] hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white rounded-lg transition-colors shrink-0 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Scrollable Quote List inside this box only */}
              <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar divide-y divide-slate-800/80 bg-[#0f172a]/60">
                {filteredQuotes.length === 0 ? (
                  <div className="h-full min-h-[120px] p-4 text-center flex flex-col items-center justify-center gap-2.5">
                    <p className="text-xs sm:text-sm text-slate-400">
                      آپ کی تلاش کے مطابق کوئی قول نہیں ملا۔
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setActiveCategory('all');
                        setShowUnusedOnly(false);
                      }}
                      className="px-3 py-1.5 text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg transition-colors cursor-pointer"
                    >
                      فلٹرز صاف کریں
                    </button>
                  </div>
                ) : (
                  filteredQuotes.map((quote) => {
                    const isSelected = selectedQuoteId === quote.id;
                    const isUsed = usedSet.has(quote.id);
                    return (
                      <button
                        key={quote.id}
                        type="button"
                        onClick={() => handleSelectQuote(quote)}
                        className={`w-full text-right px-3 sm:px-4 py-2.5 transition-colors flex flex-col gap-1 cursor-pointer ${
                          isSelected
                            ? 'bg-slate-800/95 text-white'
                            : 'hover:bg-slate-800/50 text-slate-200'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono-tabular text-slate-400">
                              #{String(quote.id).padStart(2, '0')}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{quote.category}</span>
                            {isUsed && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="inline-flex items-center gap-1 text-emerald-400 font-medium">
                                  <Check className="w-3 h-3" />
                                  <span>استعمال شدہ</span>
                                </span>
                              </>
                            )}
                          </div>
                          {isSelected && (
                            <span className="text-[#FFD700] font-medium">منتخب</span>
                          )}
                        </div>
                        <p className="text-xs sm:text-sm leading-6 text-slate-100 line-clamp-2">
                          <HighlightedQuotePreview text={quote.text} />
                        </p>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* TAB 2: تحریر ایڈٹ (Edit Text) */}
          {activeTab === 'edit' && (
            <div
              role="tabpanel"
              className="flex-1 min-h-0 p-3 sm:p-5 flex flex-col justify-between gap-2.5 overflow-hidden"
            >
              <div className="flex flex-col gap-2 flex-1 min-h-0">
                <div className="flex items-center justify-between gap-2 shrink-0">
                  <label
                    htmlFor="custom-quote-textarea"
                    className="text-xs sm:text-sm font-medium text-slate-200 truncate"
                  >
                    تحریر میں ترمیم کریں
                  </label>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={handleHighlightSelection}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#FFD700] hover:text-amber-200 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 px-2.5 py-1.5 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Highlighter className="w-3.5 h-3.5 shrink-0" />
                      <span>سنہرا کریں (*...*)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setSelectedQuoteId(null);
                        setQuoteText('');
                      }}
                      className="text-xs text-slate-400 hover:text-white px-2 py-1.5 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      صاف کریں
                    </button>
                  </div>
                </div>

                <textarea
                  ref={textareaRef}
                  id="custom-quote-textarea"
                  rows={3}
                  value={quoteText}
                  onChange={(e) => {
                    const nextVal = e.target.value;
                    setQuoteText(nextVal);
                    if (activeQuoteObj && activeQuoteObj.text !== nextVal) {
                      setSelectedQuoteId(null);
                    }
                  }}
                  placeholder="مثال: *زندگی* ہر کسی کو ایک جیسا *وقت* نہیں دیتی..."
                  className="w-full flex-1 min-h-[84px] max-h-[160px] bg-[#0f172a] border border-slate-700 focus:border-[#FFD700] rounded-xl px-3.5 py-2.5 text-sm sm:text-base leading-7 text-white placeholder:text-slate-500 focus:outline-none transition-colors resize-none"
                />
              </div>

              <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-700/60 text-[11px] sm:text-xs text-slate-400">
                <span>
                  اہم لفظ کو سنہرے رنگ میں دکھانے کے لیے{' '}
                  <span className="text-[#F5B041] font-medium">*لفظ*</span> لکھیں۔
                </span>

                {activeQuoteObj && (
                  <button
                    type="button"
                    onClick={() => handleToggleUsed(activeQuoteObj.id)}
                    className="text-slate-300 hover:text-[#FFD700] underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {usedSet.has(activeQuoteObj.id)
                      ? `#${activeQuoteObj.id} · غیر استعمال شدہ کریں`
                      : `#${activeQuoteObj.id} · استعمال شدہ نشان زد کریں`}
                  </button>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: لوگو اور سیٹنگز (Logo & Style) - Neat non-scrolling grid */}
          {activeTab === 'style' && (
            <div
              role="tabpanel"
              className="flex-1 min-h-0 p-2.5 sm:p-4 flex flex-col justify-between gap-2 sm:gap-2.5 overflow-hidden"
            >
              {/* Grid Row 1: Font Size & Logo Size */}
              <div className="grid grid-cols-2 gap-3 sm:gap-4 shrink-0">
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-[11px] sm:text-xs">
                    <label htmlFor="font-size-slider" className="font-medium text-slate-300">
                      تحریر کا سائز
                    </label>
                    <span className="font-mono-tabular text-[#FFD700]" dir="ltr">
                      {fontSize}px
                    </span>
                  </div>
                  <input
                    id="font-size-slider"
                    type="range"
                    min={38}
                    max={82}
                    step={2}
                    value={fontSize}
                    onChange={(e) => setFontSize(Number(e.target.value))}
                    className="studio-slider w-full"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-[11px] sm:text-xs">
                    <label htmlFor="logo-size-slider" className="font-medium text-slate-300">
                      لوگو کا سائز
                    </label>
                    <span className="font-mono-tabular text-[#FFD700]" dir="ltr">
                      {logoSize}px
                    </span>
                  </div>
                  <input
                    id="logo-size-slider"
                    type="range"
                    min={90}
                    max={260}
                    step={5}
                    value={logoSize}
                    onChange={(e) => setLogoSize(Number(e.target.value))}
                    className="studio-slider w-full"
                  />
                </div>
              </div>

              {/* Grid Row 2: Watermark Opacity & Watermark Text */}
              <div className="grid grid-cols-2 gap-3 sm:gap-4 shrink-0 pt-2 border-t border-slate-700/60">
                <div className="flex flex-col gap-1.5 justify-center">
                  <div className="flex items-center justify-between text-[11px] sm:text-xs">
                    <label
                      htmlFor="watermark-opacity-slider"
                      className="font-medium text-slate-300"
                    >
                      واٹر مارک شفافیت
                    </label>
                    <span className="font-mono-tabular text-[#FFD700]" dir="ltr">
                      {watermarkOpacity}%
                    </span>
                  </div>
                  <input
                    id="watermark-opacity-slider"
                    type="range"
                    min={0}
                    max={15}
                    step={1}
                    value={watermarkOpacity}
                    onChange={(e) => setWatermarkOpacity(Number(e.target.value))}
                    className="studio-slider w-full"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="watermark-text-input"
                    className="text-[11px] sm:text-xs font-medium text-slate-300"
                  >
                    واٹر مارک تحریر (-15°)
                  </label>
                  <input
                    id="watermark-text-input"
                    type="text"
                    value={watermarkText}
                    onChange={(e) => setWatermarkText(e.target.value)}
                    placeholder="ملک رائٹس"
                    className="w-full h-8 sm:h-9 bg-[#0f172a] border border-slate-700 focus:border-[#FFD700] rounded-lg px-2.5 text-xs sm:text-sm text-white focus:outline-none"
                  />
                </div>
              </div>

              {/* Row 3: Luxury Gold Double-Line Frame Toggle */}
              <div className="shrink-0 pt-2 border-t border-slate-700/60 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-slate-200 truncate">
                    لگژری ڈبل لائن فریم (Gold Frame)
                  </p>
                  <p className="text-[11px] text-slate-400 truncate">
                    پوسٹ کے گرد باریک دوہرا سنہری بارڈر
                  </p>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={showGoldFrame}
                  onClick={() => setShowGoldFrame((prev) => !prev)}
                  className={`h-8 sm:h-9 px-3.5 rounded-full border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-2 ${
                    showGoldFrame
                      ? 'bg-[#FFD700] border-[#FFD700] text-slate-950'
                      : 'bg-[#0f172a] border-slate-700 text-slate-300 hover:text-white'
                  }`}
                >
                  <span>سنہری بارڈر: {showGoldFrame ? 'آن' : 'آف'}</span>
                </button>
              </div>

              {/* Row 4: Custom Logo Upload & Default 3D Malik Preview */}
              <div className="shrink-0 pt-2 border-t border-slate-700/60 flex flex-col gap-1">
                <div className="flex items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {customLogoDataUrl ? (
                      <div className="w-12 h-9 rounded-lg bg-black border border-amber-500/40 p-1 flex items-center justify-center overflow-hidden shrink-0">
                        <img
                          src={customLogoDataUrl}
                          alt="اپ لوڈ شدہ گولڈن لوگو"
                          referrerPolicy="no-referrer"
                          className="max-w-full max-h-full object-contain"
                        />
                      </div>
                    ) : (
                      <div className="w-12 h-9 rounded-lg bg-black border border-amber-500/40 flex flex-col items-center justify-center shrink-0">
                        <svg
                          viewBox="0 0 24 24"
                          className="w-4 h-4 text-[#FCF6BA]"
                          fill="none"
                          aria-hidden="true"
                        >
                          <path
                            d="M12 21L7.5 11.5L9.5 4H14.5L16.5 11.5L12 21Z"
                            fill="url(#nibMiniGrad)"
                            stroke="#FCF6BA"
                            strokeWidth="0.9"
                          />
                          <circle cx="12" cy="11.5" r="1.4" fill="#000" />
                          <path d="M12 13V20.5" stroke="#000" strokeWidth="1" />
                          <defs>
                            <linearGradient id="nibMiniGrad" x1="7.5" y1="4" x2="16.5" y2="21" gradientUnits="userSpaceOnUse">
                              <stop offset="0" stopColor="#FCF6BA" />
                              <stop offset="0.5" stopColor="#BF953F" />
                              <stop offset="1" stopColor="#AA771C" />
                            </linearGradient>
                          </defs>
                        </svg>
                        <span
                          className="font-malik-script text-[11px] leading-none font-bold italic bg-gradient-to-b from-[#FCF6BA] via-[#BF953F] to-[#AA771C] bg-clip-text text-transparent -mt-0.5"
                          dir="ltr"
                        >
                          Malik
                        </span>
                      </div>
                    )}

                    <div className="min-w-0">
                      <p className="text-xs font-medium text-white truncate">
                        {customLogoDataUrl ? 'کسٹم لوگو فعال' : 'ڈیفالٹ گولڈن قلم اور Malik'}
                      </p>
                      <p className="text-[11px] text-slate-400 truncate">
                        {customLogoDataUrl
                          ? 'پوسٹ کے اوپری درمیان میں محفوظ'
                          : '3D قلم کی نوک اور WRITES ایمبلم'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/svg+xml"
                      onChange={handleLogoUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="h-9 inline-flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-600/80 text-amber-300 text-xs font-medium px-3 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <ImagePlus className="w-3.5 h-3.5 shrink-0" />
                      <span>لوگو اپ لوڈ</span>
                    </button>

                    {customLogoDataUrl && (
                      <button
                        type="button"
                        onClick={handleRemoveCustomLogo}
                        aria-label="کسٹم لوگو ہٹائیں"
                        className="h-9 w-9 inline-flex items-center justify-center bg-[#0f172a] hover:bg-red-950/70 border border-slate-700 hover:border-red-700/60 text-slate-300 hover:text-red-300 rounded-lg transition-colors shrink-0 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {logoError && (
                  <p role="alert" className="text-[11px] text-red-400">
                    {logoError}
                  </p>
                )}
              </div>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
