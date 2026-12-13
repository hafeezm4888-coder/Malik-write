import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Download,
  Highlighter,
  ImagePlus,
  Lock,
  RotateCcw,
  Search,
  Shuffle,
  Trash2,
  Type,
  X,
} from 'lucide-react';
import { LockScreen } from './components/LockScreen';
import {
  parseHighlightedText,
  QUOTE_CATEGORIES,
  stripHighlightMarkers,
  URDU_QUOTES,
  type QuoteCategory,
  type UrduQuote,
} from './data/quotes';
import {
  getCanvasDimensions,
  renderPostToCanvas,
  type AspectRatioOption,
  type CanvasFontOption,
} from './utils/canvasRenderer';

const STORAGE_USED_QUOTES_KEY = 'malik_writes_premium_used_quotes_v1';
const STORAGE_CUSTOM_LOGO_KEY = 'malik_writes_premium_custom_logo_v1';
const SESSION_UNLOCK_KEY = 'malik_writes_private_access_unlocked_v1';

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

  // Ensure Google Fonts (Urdu + Great Vibes + Playfair Display) are loaded before Canvas paint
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
    selectedQuoteId,
  ]);

  useEffect(() => {
    if (!downloadNotice) return;
    const timer = window.setTimeout(() => {
      setDownloadNotice(null);
    }, 3500);
    return () => window.clearTimeout(timer);
  }, [downloadNotice]);

  const { width: canvasW, height: canvasH } = getCanvasDimensions(aspectRatio);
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
    <div className="min-h-screen bg-[#0f172a] text-slate-100 flex flex-col">
      {/* Top Bar Contract: Brand wordmark — Clean Metadata — Primary Action */}
      <header className="border-b border-slate-800 bg-[#0f172a]/95 backdrop-blur-sm">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 sm:gap-8">
          <a
            href="#top"
            className="text-lg sm:text-xl font-bold tracking-normal text-[#FFD700] whitespace-nowrap shrink-0 font-urdu-sans"
          >
            ملک رائٹس - پریمیم پوسٹ میکر
          </a>

          <div className="hidden md:flex items-center gap-3 text-sm text-slate-400 whitespace-nowrap shrink-0">
            <span>اقوالِ زریں لائبریری</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular text-slate-300">
              {usedQuoteIds.length} / {URDU_QUOTES.length} استعمال شدہ
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleLockApp}
              className="inline-flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-amber-300 hover:text-amber-200 text-xs sm:text-sm font-medium px-3 py-2.5 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
            >
              <Lock className="w-3.5 h-3.5 shrink-0" />
              <span>لاک کریں</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadPost}
              className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white text-xs sm:text-sm font-medium px-3.5 sm:px-4 py-2.5 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>تصویر ڈاؤن لوڈ کریں</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Two-Column Responsive Studio */}
      <main id="top" className="flex-1 max-w-[1400px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
        {downloadNotice && (
          <div
            role="status"
            aria-live="polite"
            className="mb-6 flex items-center justify-between gap-4 px-4 py-3 rounded-xl bg-emerald-950/70 border border-emerald-700/60 text-emerald-200 text-sm"
          >
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{downloadNotice}</span>
            </div>
            <button
              type="button"
              onClick={() => setDownloadNotice(null)}
              aria-label="اطلاع بند کریں"
              className="p-1 rounded-md text-emerald-300 hover:text-white hover:bg-emerald-800/40 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* LEFT / TOP PANEL: Live High-Resolution HTML5 Canvas Preview */}
          <section
            aria-label="لائیو پوسٹ پری ویو"
            className="order-1 lg:order-2 lg:col-span-5 lg:sticky lg:top-6 bg-[#1e293b] border border-slate-700/70 rounded-2xl p-5 sm:p-6 flex flex-col gap-5 shadow-xl"
          >
            <div className="flex items-center justify-between gap-4">
              <div>
                <h1 className="text-base font-semibold text-white">لائیو پوسٹ پری ویو</h1>
                <div className="mt-1 flex items-center gap-2 text-xs text-slate-400">
                  <span>{aspectRatio === '9:16' ? 'TikTok / Reels' : 'Facebook / Instagram'}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular text-amber-300/90" dir="ltr">
                    {canvasW} × {canvasH} px
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleRandomQuote}
                className="inline-flex items-center gap-2 bg-slate-800 hover:bg-slate-700 border border-slate-600/70 text-amber-300 text-xs sm:text-sm font-medium px-3.5 py-2.5 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
              >
                <Shuffle className="w-4 h-4 shrink-0" />
                <span>اگلا قول / رینڈم تحریر</span>
              </button>
            </div>

            {/* Canvas Frame */}
            <div className="w-full rounded-xl bg-[#060913] border border-slate-700/60 p-3 sm:p-4 flex items-center justify-center">
              <canvas
                ref={canvasRef}
                className="w-full h-auto max-h-[60vh] lg:max-h-[64vh] object-contain rounded-lg shadow-2xl"
                style={{
                  aspectRatio: aspectRatio === '9:16' ? '9 / 16' : '1 / 1',
                }}
              />
            </div>

            {/* Quote Status & Export CTA */}
            <div className="flex flex-col gap-3">
              {activeQuoteObj && (
                <div className="flex items-center justify-between gap-3 text-xs text-slate-400 px-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono-tabular">#{activeQuoteObj.id}</span>
                    <span aria-hidden="true">·</span>
                    <span>{activeQuoteObj.category}</span>
                    <span aria-hidden="true">·</span>
                    {usedSet.has(activeQuoteObj.id) ? (
                      <span className="inline-flex items-center gap-1 text-emerald-400 font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>استعمال شدہ</span>
                      </span>
                    ) : (
                      <span className="text-slate-400">غیر استعمال شدہ</span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleToggleUsed(activeQuoteObj.id)}
                    className="text-slate-300 hover:text-amber-300 underline underline-offset-4 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {usedSet.has(activeQuoteObj.id)
                      ? 'غیر استعمال شدہ کریں'
                      : 'استعمال شدہ نشان زد کریں'}
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={handleDownloadPost}
                className="w-full min-h-[48px] inline-flex items-center justify-center gap-2.5 bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white text-base font-semibold px-6 py-3 rounded-xl transition-colors cursor-pointer shadow-lg shadow-emerald-950/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
              >
                <Download className="w-5 h-5 shrink-0" />
                <span>تصویر ڈاؤن لوڈ کریں (PNG)</span>
              </button>
            </div>
          </section>

          {/* RIGHT / BOTTOM PANEL: Controls & Quotes Library */}
          <div className="order-2 lg:order-1 lg:col-span-7 flex flex-col gap-6">
            {/* Panel 1: Quotes Library & Gold Highlighting Editor */}
            <section
              aria-label="اقوالِ زریں اور سنہری الفاظ ایڈیٹر"
              className="bg-[#1e293b] border border-slate-700/70 rounded-2xl p-5 sm:p-6 flex flex-col gap-5 shadow-xl"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-white">
                    اقوالِ زریں اور سچی باتیں
                  </h2>
                  <p className="text-xs text-slate-400 mt-1">
                    فہرست سے قول منتخب کریں یا خود لکھ کر خاص الفاظ کو سنہرا کریں۔
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-xs text-slate-300 font-mono-tabular">
                    {usedQuoteIds.length} / {URDU_QUOTES.length} استعمال شدہ
                  </span>
                  {usedQuoteIds.length > 0 && (
                    <button
                      type="button"
                      onClick={handleResetUsedHistory}
                      className="inline-flex items-center gap-1.5 text-xs text-slate-200 hover:text-white bg-slate-800 hover:bg-slate-700 border border-slate-700 px-3 py-2 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>ریکارڈ صاف کریں</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Category Filter Tabs */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div
                  role="tablist"
                  aria-label="اقوال کی اقسام"
                  className="flex flex-wrap items-center gap-1.5 p-1 bg-[#0f172a] border border-slate-700/80 rounded-xl"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeCategory === 'all'}
                    onClick={() => setActiveCategory('all')}
                    className={`px-3 py-1.5 text-xs sm:text-sm rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      activeCategory === 'all'
                        ? 'bg-[#FFD700] text-slate-950 font-semibold'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    سب ({URDU_QUOTES.length})
                  </button>
                  {QUOTE_CATEGORIES.map((category) => (
                    <button
                      key={category}
                      type="button"
                      role="tab"
                      aria-selected={activeCategory === category}
                      onClick={() => setActiveCategory(category)}
                      className={`px-3 py-1.5 text-xs sm:text-sm rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        activeCategory === category
                          ? 'bg-[#FFD700] text-slate-950 font-semibold'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {category}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setShowUnusedOnly((prev) => !prev)}
                  className={`px-3 py-2 text-xs rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    showUnusedOnly
                      ? 'bg-emerald-950/70 border-emerald-600/60 text-emerald-300'
                      : 'bg-[#0f172a] border-slate-700 text-slate-300 hover:text-white'
                  }`}
                >
                  صرف غیر استعمال شدہ
                </button>
              </div>

              {/* Search Input */}
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="اقوال تلاش کریں (لفظ، موضوع یا نمبر لکھیں)..."
                  aria-label="اقوال تلاش کریں"
                  className="w-full bg-[#0f172a] border border-slate-700 focus:border-[#FFD700] rounded-xl pr-10 pl-4 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none transition-colors"
                />
              </div>

              {/* Quotes Selector List */}
              <div className="border border-slate-700/80 rounded-xl bg-[#0f172a]/80 max-h-[245px] overflow-y-auto custom-scrollbar divide-y divide-slate-800">
                {filteredQuotes.length === 0 ? (
                  <div className="p-6 text-center flex flex-col items-center gap-3">
                    <p className="text-sm text-slate-400">
                      آپ کی تلاش کے مطابق کوئی قول نہیں ملا۔
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setActiveCategory('all');
                        setShowUnusedOnly(false);
                      }}
                      className="px-3.5 py-2 text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg transition-colors cursor-pointer"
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
                        className={`w-full text-right px-4 py-3.5 transition-colors flex flex-col gap-1.5 cursor-pointer ${
                          isSelected
                            ? 'bg-slate-800/95 text-white'
                            : 'hover:bg-slate-800/50 text-slate-200'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-3 text-xs text-slate-400">
                          <div className="flex items-center gap-2">
                            <span className="font-mono-tabular text-slate-400">
                              #{String(quote.id).padStart(2, '0')}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{quote.category}</span>
                            {isUsed && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="inline-flex items-center gap-1 text-emerald-400 font-medium">
                                  <Check className="w-3.5 h-3.5" />
                                  <span>استعمال شدہ</span>
                                </span>
                              </>
                            )}
                          </div>
                          {isSelected && (
                            <span className="text-[#FFD700] font-medium">منتخب شدہ</span>
                          )}
                        </div>
                        <p className="text-sm leading-7 text-slate-100 line-clamp-2">
                          <HighlightedQuotePreview text={quote.text} />
                        </p>
                      </button>
                    );
                  })
                )}
              </div>

              {/* Manual Quote Textarea + Smart Gold Word Highlight Helper */}
              <div className="flex flex-col gap-2.5 pt-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label
                    htmlFor="custom-quote-textarea"
                    className="text-sm font-medium text-slate-200"
                  >
                    تحریر میں ترمیم کریں یا نیا قول لکھیں
                  </label>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={handleHighlightSelection}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-300 hover:text-amber-200 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 px-2.5 py-1.5 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Highlighter className="w-3.5 h-3.5" />
                      <span>منتخب لفظ سنہرا کریں (*...*)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedQuoteId(null);
                        setQuoteText('');
                      }}
                      className="text-xs text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
                    >
                      تحریر صاف کریں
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
                  className="w-full bg-[#0f172a] border border-slate-700 focus:border-[#FFD700] rounded-xl px-4 py-3 text-base leading-8 text-white placeholder:text-slate-500 focus:outline-none transition-colors resize-y"
                />

                <p className="text-xs text-slate-400 leading-6">
                  رہنمائی: کسی بھی اہم لفظ کو سنہرے رنگ (Gold) میں دکھانے کے لیے اسے ستاروں کے درمیان لکھیں، مثلاً{' '}
                  <span className="text-[#F5B041] font-medium" dir="rtl">
                    *لفظ*
                  </span>{' '}
                  — باقی تمام الفاظ خودکار سفید رنگ میں نظر آئیں گے۔
                </p>
              </div>
            </section>

            {/* Panel 2: Platform Size & Typography */}
            <section
              aria-label="پوسٹ کا سائز اور فونٹ"
              className="bg-[#1e293b] border border-slate-700/70 rounded-2xl p-5 sm:p-6 flex flex-col gap-5 shadow-xl"
            >
              <h2 className="text-base font-semibold text-white">
                پلیٹ فارم سائز اور اردو فونٹ
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Aspect Ratio Dropdown */}
                <div className="flex flex-col gap-2">
                  <label
                    htmlFor="aspect-ratio-select"
                    className="text-xs font-medium text-slate-300"
                  >
                    پوسٹ کا سائز (Aspect Ratio)
                  </label>
                  <select
                    id="aspect-ratio-select"
                    value={aspectRatio}
                    onChange={(e) => setAspectRatio(e.target.value as AspectRatioOption)}
                    className="w-full min-h-[44px] bg-[#0f172a] border border-slate-700 focus:border-[#FFD700] rounded-xl px-3.5 py-2.5 text-sm text-slate-100 focus:outline-none cursor-pointer"
                  >
                    <option value="9:16">TikTok / Reels (1080×1920 - 9:16)</option>
                    <option value="1:1">Facebook / Instagram (1080×1080 - 1:1)</option>
                  </select>
                </div>

                {/* Urdu Font Selector */}
                <div className="flex flex-col gap-2">
                  <span className="text-xs font-medium text-slate-300 flex items-center gap-1.5">
                    <Type className="w-3.5 h-3.5 text-[#FFD700]" />
                    <span>اردو فونٹ اسٹائل</span>
                  </span>
                  <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#0f172a] border border-slate-700 rounded-xl min-h-[44px]">
                    <button
                      type="button"
                      onClick={() => setFontFamily('Noto Nastaliq Urdu')}
                      className={`py-1.5 px-3 text-xs sm:text-sm rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                        fontFamily === 'Noto Nastaliq Urdu'
                          ? 'bg-[#FFD700] text-slate-950 font-semibold'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      نستعلیق
                    </button>
                    <button
                      type="button"
                      onClick={() => setFontFamily('Noto Sans Urdu')}
                      className={`py-1.5 px-3 text-xs sm:text-sm rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                        fontFamily === 'Noto Sans Urdu'
                          ? 'bg-[#FFD700] text-slate-950 font-semibold'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      ماڈرن اردو
                    </button>
                  </div>
                </div>
              </div>

              {/* Font Size Slider */}
              <div className="flex flex-col gap-2.5 pt-2 border-t border-slate-700/60">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="font-size-slider" className="font-medium text-slate-300">
                    قول کی تحریر کا سائز (Quote Font Size)
                  </label>
                  <span className="font-mono-tabular text-[#FFD700]" dir="ltr">
                    {fontSize} px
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
            </section>

            {/* Panel 3: Top Brand Logo ("Malik") & Subtle Angled Watermark ("ملک رائٹس") */}
            <section
              aria-label="برانڈ لوگو اور واٹر مارک"
              className="bg-[#1e293b] border border-slate-700/70 rounded-2xl p-5 sm:p-6 flex flex-col gap-5 shadow-xl"
            >
              <h2 className="text-base font-semibold text-white">
                ٹاپ گولڈن لوگو (Malik) اور واٹر مارک (ملک رائٹس)
              </h2>

              {/* Top Brand Logo Upload + Built-in 3D Golden Malik Preview */}
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  {customLogoDataUrl ? (
                    <div className="w-16 h-12 rounded-xl bg-black border border-amber-500/40 p-1.5 flex items-center justify-center overflow-hidden shrink-0">
                      <img
                        src={customLogoDataUrl}
                        alt="اپ لوڈ شدہ گولڈن لوگو"
                        referrerPolicy="no-referrer"
                        className="max-w-full max-h-full object-contain"
                      />
                    </div>
                  ) : (
                    <div className="w-16 h-12 rounded-xl bg-black border border-amber-500/40 flex items-center justify-center shrink-0">
                      <span
                        className="font-malik-script text-2xl font-bold italic bg-gradient-to-b from-[#FCF6BA] via-[#BF953F] to-[#AA771C] bg-clip-text text-transparent px-1"
                        dir="ltr"
                      >
                        Malik
                      </span>
                    </div>
                  )}

                  <div>
                    <p className="text-sm font-medium text-white">
                      {customLogoDataUrl
                        ? 'کسٹم گولڈن لوگو فعال ہے'
                        : 'ڈیفالٹ 3D گولڈن "Malik" لوگو فعال ہے'}
                    </p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {customLogoDataUrl
                        ? 'آپ کا لوگو محفوظ ہے اور پوسٹ کے اوپری درمیان میں دکھائی دے گا۔'
                        : 'پوسٹ کے اوپری حصے (18%) پر سنہری 3D خطاطی میں خودکار لوگو'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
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
                    className="inline-flex items-center gap-2 bg-slate-800 hover:bg-slate-700 border border-slate-600/80 text-amber-300 text-xs sm:text-sm font-medium px-3.5 py-2.5 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <ImagePlus className="w-4 h-4" />
                    <span>کسٹم گولڈن لوگو اپ لوڈ کریں</span>
                  </button>

                  {customLogoDataUrl && (
                    <button
                      type="button"
                      onClick={handleRemoveCustomLogo}
                      aria-label="کسٹم لوگو ہٹائیں"
                      className="inline-flex items-center gap-1.5 bg-[#0f172a] hover:bg-red-950/70 border border-slate-700 hover:border-red-700/60 text-slate-300 hover:text-red-300 text-xs font-medium px-3 py-2.5 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>ہٹائیں</span>
                    </button>
                  )}
                </div>
              </div>

              {logoError && (
                <p role="alert" className="text-xs text-red-400">
                  {logoError}
                </p>
              )}

              {/* Logo Size Slider */}
              <div className="flex flex-col gap-2.5">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="logo-size-slider" className="font-medium text-slate-300">
                    ٹاپ لوگو کا سائز (Logo Size)
                  </label>
                  <span className="font-mono-tabular text-[#FFD700]" dir="ltr">
                    {logoSize} px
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

              {/* Subtle Angled (-15 deg) Background Watermark Controls */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-4 border-t border-slate-700/60">
                <div className="flex flex-col gap-2">
                  <label
                    htmlFor="watermark-text-input"
                    className="text-xs font-medium text-slate-300"
                  >
                    پسِ منظر واٹر مارک تحریر (-15° زاویہ)
                  </label>
                  <input
                    id="watermark-text-input"
                    type="text"
                    value={watermarkText}
                    onChange={(e) => setWatermarkText(e.target.value)}
                    placeholder="ملک رائٹس"
                    className="w-full min-h-[42px] bg-[#0f172a] border border-slate-700 focus:border-[#FFD700] rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none"
                  />
                </div>

                <div className="flex flex-col gap-2.5 justify-center">
                  <div className="flex items-center justify-between text-xs">
                    <label
                      htmlFor="watermark-opacity-slider"
                      className="font-medium text-slate-300"
                    >
                      واٹر مارک شفافیت (0% تا 15%)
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
              </div>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
