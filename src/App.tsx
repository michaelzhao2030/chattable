import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Logo } from './components/Logo';
import { PhraseCard } from './components/PhraseCard';
import { PodcastSection } from './components/PodcastSection';
import { NotificationSettings } from './components/NotificationSettings';
import { PhraseEntry, PhrasePage } from './data/phrases';
import { fetchChannelData, YouTubePlaylist } from './services/youtube';
import { Calendar, History, Sparkles, ChevronRight, Home, BookOpen, Mic2, Settings, Info, RefreshCw } from 'lucide-react';
import { cn } from './lib/utils';
import Papa from 'papaparse';
import { Toaster, toast } from 'sonner';
import { db, handleFirestoreError, OperationType } from './firebase';

type View = 'home' | 'phrases' | 'podcast' | 'settings' | 'about';

const SHEET_CSV_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vQr9zzSq6LNiE2q0nBnQkErvBbAMX75ji105fwKq5WLazVlPT_ZsCnXX7HhZUlUmVQobiDJrzJMXQDA/pub?gid=1300251098&single=true&output=csv';

export default function App() {
  const [activeView, setActiveView] = useState<View>('home');
  const [learnedPhrases, setLearnedPhrases] = useState<string[]>([]);
  const [playedVideos, setPlayedVideos] = useState<string[]>([]);
  const [phrases, setPhrases] = useState<PhraseEntry[]>([]);
  const [ytPlaylists, setYtPlaylists] = useState<YouTubePlaylist[]>([]);
  const [ytLoading, setYtLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);

  // Load initial data from localStorage
  useEffect(() => {
    const savedLearned = localStorage.getItem('learned_phrases');
    if (savedLearned) setLearnedPhrases(JSON.parse(savedLearned));
    const savedPlayed = localStorage.getItem('played_videos');
    if (savedPlayed) setPlayedVideos(JSON.parse(savedPlayed));
  }, []);

  const fetchPhrasesFromSheet = async () => {
    setIsSyncing(true);
    const toastId = toast.loading("Syncing latest content...");
    try {
      console.log("Fetching CSV from:", SHEET_CSV_URL);
      const response = await fetch(SHEET_CSV_URL);
      if (!response.ok) {
        console.error("Fetch failed with status:", response.status);
        toast.error(`Failed to fetch sheet: ${response.status}. Make sure it's shared with "Anyone with the link can view" or published to the web.`, { id: toastId });
        setIsSyncing(false);
        return;
      }
      const csvText = await response.text();
      console.log("Raw CSV Text length:", csvText.length);
      
      if (csvText.includes('<!DOCTYPE html>') || csvText.includes('<html')) {
        console.error("Received HTML instead of CSV. This usually means the sheet is not public or the export URL is wrong.");
        toast.error("Received HTML instead of CSV. Please make sure the sheet is shared with 'Anyone with the link can view'.", { id: toastId });
        setIsSyncing(false);
        return;
      }
      
      Papa.parse(csvText, {
        header: true,
        skipEmptyLines: true,
        complete: (results) => {
          console.log("CSV Parsing Results:", results);
          if (results.data && results.data.length > 0) {
            console.log("First 5 rows of data:");
            console.table(results.data.slice(0, 5));
          }
          
          const parsedPhrases: PhraseEntry[] = results.data.map((row: any, index: number) => {
            // Find values regardless of case and whitespace
            const getVal = (keys: string[]) => {
              const key = Object.keys(row).find(k => {
                const normalizedK = k.toLowerCase().trim().replace(/[\s_]/g, '');
                return keys.some(target => {
                  const normalizedTarget = target.toLowerCase().trim().replace(/[\s_]/g, '');
                  return normalizedK === normalizedTarget || normalizedK.includes(normalizedTarget);
                });
              });
              return key ? row[key] : '';
            };

            const title = getVal(['title', 'phrase', 'name', 'expression']);
            const publishDateOnly = getVal(['publishdate', 'date', 'publish']);
            const publishTimeOnly = getVal(['publishtime', 'time']);
            
            let publishDate = publishDateOnly;
            if (publishDateOnly && publishTimeOnly) {
              publishDate = `${publishDateOnly} | ${publishTimeOnly}`;
            } else if (!publishDateOnly && publishTimeOnly) {
              publishDate = publishTimeOnly;
            }
            
            const category = getVal(['category', 'tag', 'type']) || 'General';
            
            // Dynamic pages based on user request
            const pages: PhrasePage[] = [];
            
            const getPageData = (keys: string[]) => {
              const key = Object.keys(row).find(k => {
                const normalizedK = k.toLowerCase().trim();
                return keys.some(target => normalizedK.includes(target.toLowerCase()));
              });
              if (key && row[key] && row[key].trim() !== '') {
                return { title: key, content: row[key].split('\n').filter((s: string) => s.trim() !== '') };
              }
              return null;
            };

            const example1 = getPageData(['example 1', 'examples', 'usage']);
            if (example1) pages.push(example1);

            const origin = getPageData(['origin', 'background']);
            if (origin) pages.push(origin);

            const context = getPageData(['usage context', 'context']);
            if (context) pages.push(context);

            const example2 = getPageData(['example 2']);
            if (example2) pages.push(example2);

            const notes = getPageData(['notes', 'meaning', 'description']);
            if (notes) pages.push(notes);

            return {
              id: getVal(['id']) || `phrase-${index}`,
              title,
              publishDate,
              category,
              pages,
              examples: example1 ? example1.content : [], // fallback
              notes: notes ? notes.content : [], // fallback
            };
          }).filter(p => p.title && p.title.trim() !== ''); // Only keep entries with a valid title
          
          console.log("Parsed Phrases:", parsedPhrases);
          
          if (parsedPhrases.length > 0) {
            setPhrases(parsedPhrases);
            localStorage.setItem('cached_phrases', JSON.stringify(parsedPhrases));
            localStorage.setItem('last_sync_time', Date.now().toString());
            
            // Calculate how many are actually published to give better feedback
            const now = Date.now();
            const publishedCount = parsedPhrases.filter(p => {
              if (!p.publishDate) return false;
              try {
                let pubTime: Date;
                if (p.publishDate.includes('|')) {
                  const [datePart, timePart] = p.publishDate.split('|').map(s => s.trim());
                  let isoDate = datePart;
                  if (datePart.includes('/')) {
                    const parts = datePart.split('/');
                    if (parts[0].length === 4) isoDate = `${parts[0]}-${parts[1].padStart(2, '0')}-${parts[2].padStart(2, '0')}`;
                    else isoDate = `${parts[2]}-${parts[0].padStart(2, '0')}-${parts[1].padStart(2, '0')}`;
                  }
                  pubTime = new Date(`${isoDate}T${timePart}:00-04:00`);
                } else {
                  pubTime = new Date(p.publishDate);
                }
                return !isNaN(pubTime.getTime()) && pubTime.getTime() <= now;
              } catch { return false; }
            }).length;

            toast.success(`Synced ${parsedPhrases.length} phrases (${publishedCount} currently published)`, { id: toastId });
          } else {
            const headers = Object.keys(results.data[0] || {}).join(', ');
            console.warn("No phrases found. Headers:", headers);
            toast.info(`No phrases found. Headers: ${headers}`, { id: toastId });
          }
          setIsSyncing(false);
        },
        error: (error) => {
          console.error("PapaParse Error:", error);
          toast.error("Error parsing CSV data.", { id: toastId });
          setIsSyncing(false);
        }
      });
    } catch (error) {
      console.error("Error fetching Google Sheet", error);
      toast.error("Failed to connect to the Google Sheet.", { id: toastId });
      setIsSyncing(false);
    }
  };

  useEffect(() => {
    // Load cached phrases for immediate display
    const cachedPhrases = localStorage.getItem('cached_phrases');
    if (cachedPhrases) {
      setPhrases(JSON.parse(cachedPhrases));
    }
    
    // ALWAYS fetch fresh data on load
    fetchPhrasesFromSheet();

    // Fetch YouTube Data
    const getYT = async () => {
      try {
        const playlists = await fetchChannelData();
        setYtPlaylists(playlists);
        setYtLoading(false);
      } catch (error) {
        console.error("Error fetching YouTube data", error);
        setYtLoading(false);
      }
    };
    getYT();
  }, []);

  const toggleLearned = async (phraseId: string) => {
    const isLearned = learnedPhrases.includes(phraseId);
    const newLearned = isLearned
      ? learnedPhrases.filter(id => id !== phraseId)
      : [...learnedPhrases, phraseId];
    
    setLearnedPhrases(newLearned);
    localStorage.setItem('learned_phrases', JSON.stringify(newLearned));
  };

  const markVideoAsPlayed = async (videoId: string) => {
    if (!playedVideos.includes(videoId)) {
      const newPlayed = [...playedVideos, videoId];
      setPlayedVideos(newPlayed);
      localStorage.setItem('played_videos', JSON.stringify(newPlayed));
    }
  };

  // Filter phrases based on publish date
  const publishedPhrases = phrases.filter(phrase => {
    if (!phrase.publishDate || phrase.publishDate.trim() === '') return false;
    try {
      let publishTime: Date;
      const now = Date.now();

      // Try parsing "YYYY-MM-DD | HH:MM"
      if (phrase.publishDate.includes('|')) {
        const [datePart, timePart] = phrase.publishDate.split('|').map(s => s.trim());
        
        // Handle various date formats (MM/DD/YYYY, YYYY-MM-DD, etc.)
        let isoDate = datePart;
        if (datePart.includes('/')) {
          const parts = datePart.split('/');
          if (parts[0].length === 4) { // YYYY/MM/DD
            isoDate = `${parts[0]}-${parts[1].padStart(2, '0')}-${parts[2].padStart(2, '0')}`;
          } else { // MM/DD/YYYY
            isoDate = `${parts[2]}-${parts[0].padStart(2, '0')}-${parts[1].padStart(2, '0')}`;
          }
        }
        
        // Treat sheet time as US Eastern Time (ET)
        // March 25 is EDT (-04:00)
        publishTime = new Date(`${isoDate}T${timePart}:00-04:00`);
      } else {
        // Fallback to standard Date parsing
        publishTime = new Date(phrase.publishDate);
      }
      
      const timeMs = publishTime.getTime();
      if (isNaN(timeMs)) {
        console.warn("Invalid date for phrase:", phrase.title, phrase.publishDate);
        return true; // Show if invalid date to avoid hiding content
      }
      
      const isPast = timeMs <= now;
      if (!isPast) {
        console.log(`Filtering out future phrase: "${phrase.title}" (Scheduled: ${publishTime.toLocaleString()}, Now: ${new Date(now).toLocaleString()})`);
      }
      return isPast;
    } catch (e) {
      console.error("Error filtering phrase by date:", e);
      return true; // Show if error occurs to avoid hiding content
    }
  });

  const renderView = () => {
    switch (activeView) {
      case 'home':
        return (
          <>
            {/* Hero Section */}
            <section className="relative pt-[10px] pb-20 px-6 overflow-hidden">
              <div className="max-w-7xl mx-auto">
                <div className="flex flex-col lg:flex-row gap-12 items-start">
                  <div className="lg:w-1/2">
                    <motion.div
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.5 }}
                    >
                      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-2">
                        <h2 className="text-[32px] font-serif font-bold italic leading-tight tracking-tight">
                          Speak English to <span className="text-brand-orange">Impress</span>,<br />
                          and Feel <span className="text-brand-orange">Proud</span>.
                        </h2>
                        <button 
                          onClick={fetchPhrasesFromSheet}
                          disabled={isSyncing}
                          className="flex items-center gap-2 text-[8px] font-bold uppercase tracking-widest text-brand-ink/30 hover:text-brand-orange transition-colors disabled:opacity-50"
                        >
                          <RefreshCw className={cn("w-2 h-2", isSyncing && "animate-spin")} />
                          {isSyncing ? "Syncing..." : "Sync latest"}
                        </button>
                      </div>
                    </motion.div>
                  </div>
                  <div className="lg:w-1/2 grid grid-cols-1 gap-6 mt-[15px]">
                    {isSyncing && phrases.length === 0 ? (
                      <div className="p-12 rounded-[2.5rem] border-2 border-brand-ink/5 flex flex-col items-center justify-center text-center animate-pulse">
                        <RefreshCw className="w-8 h-8 text-brand-orange/20 mb-4 animate-spin" />
                        <p className="text-sm font-bold uppercase tracking-widest text-brand-ink/40">Fetching phrases...</p>
                      </div>
                    ) : publishedPhrases.length > 0 ? (
                      [...publishedPhrases].reverse().slice(0, 2).map((phrase, i) => (
                        <PhraseCard
                          key={phrase.id}
                          phrase={phrase}
                          index={i}
                          isLearned={learnedPhrases.includes(phrase.id)}
                          onToggleLearned={() => toggleLearned(phrase.id)}
                        />
                      ))
                    ) : (
                      <div className="p-12 rounded-[2.5rem] border-2 border-dashed border-brand-ink/10 flex flex-col items-center justify-center text-center">
                        <Sparkles className="w-8 h-8 text-brand-orange/20 mb-4" />
                        <p className="text-sm font-bold uppercase tracking-widest text-brand-ink/40">New phrases are scheduled and will appear soon!</p>
                      </div>
                    )}
                    {publishedPhrases.length > 0 && (
                      <button 
                        onClick={() => setActiveView('phrases')}
                        className="flex items-center justify-center gap-2 py-4 rounded-2xl border-2 border-brand-ink/5 hover:border-brand-orange/30 text-brand-ink/40 hover:text-brand-orange transition-all font-bold text-sm uppercase tracking-widest"
                      >
                        View All Phrases <ChevronRight className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </section>

            {/* Quick Podcast Preview */}
            <div className="bg-brand-ink text-brand-cream pt-[15px] pb-20">
              <div className="max-w-7xl mx-auto px-6">
                <div className="flex justify-between items-end mb-[10px]">
                  <h3 className="text-4xl font-serif font-bold italic">Chattable podcast episodes:</h3>
                </div>
                <PodcastSection 
                  playlists={ytPlaylists} 
                  loading={ytLoading} 
                  playedVideos={playedVideos}
                  onVideoPlayed={markVideoAsPlayed}
                />
              </div>
            </div>
          </>
        );
      case 'phrases':
        return (
          <section className="py-12 px-6 max-w-7xl mx-auto">
            <div className="mb-[15px]">
              <h2 className="text-5xl font-serif font-bold italic">Daily Phrases</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* Reversed chronological order */}
              {[...publishedPhrases].reverse().map((phrase, i) => (
                <div key={phrase.id} className="relative">
                  {i === 0 && (
                    <div className="absolute -top-3 -left-3 z-10 bg-brand-orange text-white text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-full shadow-lg">
                      Latest
                    </div>
                  )}
                  <PhraseCard
                    phrase={phrase}
                    index={i}
                    isLearned={learnedPhrases.includes(phrase.id)}
                    onToggleLearned={() => toggleLearned(phrase.id)}
                  />
                </div>
              ))}
              {publishedPhrases.length === 0 && (
                <div className="col-span-full p-20 rounded-[2.5rem] bg-brand-cream/20 border-2 border-dashed border-brand-ink/5 text-center">
                  <p className="text-brand-ink/40 font-bold uppercase tracking-widest">No phrases published yet.</p>
                </div>
              )}
            </div>
          </section>
        );
      case 'podcast':
        return (
          <div className="bg-brand-ink text-brand-cream min-h-screen pt-12 pb-12">
            <div className="max-w-7xl mx-auto px-6 mb-[10px]">
              <h2 className="text-5xl font-serif font-bold italic">Chattable podcast episodes:</h2>
            </div>
            <PodcastSection 
              playlists={ytPlaylists} 
              loading={ytLoading} 
              playedVideos={playedVideos}
              onVideoPlayed={markVideoAsPlayed}
            />
          </div>
        );
      case 'settings':
        return (
          <section className="py-12 px-6 max-w-3xl mx-auto">
            <h2 className="text-5xl font-serif font-bold italic mb-12">Settings</h2>
            <div className="space-y-8">
              <NotificationSettings />
              <div className="p-8 rounded-3xl bg-white border border-brand-ink/5">
                <h4 className="font-bold mb-4">Learning Data</h4>
                <p className="text-sm text-brand-ink/60 mb-6">Your progress is saved locally. You can clear it here if you want to start fresh.</p>
                <button 
                  onClick={() => {
                    if (confirm("Clear all learned phrases?")) {
                      setLearnedPhrases([]);
                      localStorage.removeItem('learned_phrases');
                    }
                  }}
                  className="px-6 py-2 rounded-full border-2 border-red-100 text-red-600 font-bold text-sm hover:bg-red-50 transition-colors"
                >
                  Reset Progress
                </button>
              </div>
            </div>
          </section>
        );
      case 'about':
        return (
          <section className="py-12 px-6 max-w-3xl mx-auto">
            <h2 className="text-5xl font-serif font-bold italic mb-8">About Chattable</h2>
            <div className="prose prose-brand-ink">
              <p className="text-xl text-brand-ink/70 leading-relaxed mb-6">
                Chattable Daily is your go-to companion for mastering the nuances of the English language. 
                We believe that learning a language should be as natural and engaging as a conversation with friends.
              </p>
              <p className="text-brand-ink/60 leading-relaxed mb-8">
                Our team carefully selects phrases that are not just grammatically correct, but culturally relevant and widely used in modern contexts. 
                Whether it's a new idiom or a professional expression, we provide the background and examples you need to speak with confidence.
              </p>
              <div className="p-8 rounded-3xl bg-brand-orange/5 border border-brand-orange/20 italic">
                "Our mission is to help you speak English to impress, and feel proud of your progress every single day."
              </div>
            </div>
          </section>
        );
    }
  };

  return (
    <div className="min-h-screen selection:bg-brand-orange selection:text-white pb-32">
      {/* Navigation / Header */}
      <header className="sticky top-0 z-50 bg-brand-cream/80 backdrop-blur-xl border-b border-brand-ink/5 px-4 pt-2 pb-[5px]">
        <div className="max-w-7xl mx-auto flex justify-between items-end">
          <div className="flex items-end gap-4">
            <button onClick={() => setActiveView('home')} className="pb-0">
              <Logo className="origin-left" />
            </button>
          </div>
          <div className="flex items-start gap-4 self-start">
            {/* Phrases Learned Counter */}
            <motion.div 
              key={learnedPhrases.length}
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="flex items-center gap-2 bg-brand-ink text-white px-3 py-1.5 rounded-full shadow-lg shadow-brand-ink/20"
            >
              <div className="w-5 h-5 rounded-full bg-brand-orange flex items-center justify-center text-[9px] font-bold">
                {learnedPhrases.length}
              </div>
              <span className="text-[9px] font-bold uppercase tracking-widest whitespace-nowrap">Phrases Learned</span>
            </motion.div>
          </div>
        </div>
      </header>

      <main>
        <AnimatePresence mode="wait">
          <motion.div
            key={activeView}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3 }}
          >
            {renderView()}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Floating Bottom Navigation */}
      <nav className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50 px-4 py-3 bg-brand-ink/90 backdrop-blur-xl rounded-full shadow-2xl border border-white/10 flex items-center gap-2 md:gap-4">
        {[
          { id: 'home', label: 'Home', icon: Home },
          { id: 'phrases', label: 'Phrases', icon: BookOpen },
          { id: 'podcast', label: 'Podcast', icon: Mic2 },
          { id: 'settings', label: 'Settings', icon: Settings },
          { id: 'about', label: 'About', icon: Info },
        ].map((item) => (
          <button
            key={item.id}
            onClick={() => setActiveView(item.id as View)}
            className={cn(
              "flex items-center gap-2 px-4 py-2 rounded-full transition-all duration-300 border-2",
              activeView === item.id 
                ? "bg-brand-orange border-brand-orange text-white" 
                : "bg-transparent border-white/10 text-white/40 hover:border-white/30 hover:text-white"
            )}
          >
            <item.icon className="w-4 h-4" />
            <span className={cn(
              "text-[10px] font-bold uppercase tracking-widest hidden sm:block",
              activeView === item.id ? "block" : "hidden group-hover:block"
            )}>
              {item.label}
            </span>
          </button>
        ))}
      </nav>
      <Toaster position="top-center" richColors />
    </div>
  );
}
