import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Volume2, CheckCircle2, Calendar, Tag, ChevronLeft, ChevronRight } from 'lucide-react';
import { PhraseEntry } from '@/src/data/phrases';
import { cn } from '@/src/lib/utils';

interface PhraseCardProps {
  phrase: PhraseEntry;
  isLearned: boolean;
  onToggleLearned: () => void;
  index: number;
}

export const PhraseCard: React.FC<PhraseCardProps> = ({ phrase, isLearned, onToggleLearned, index }) => {
  const [currentPage, setCurrentPage] = useState(0);

  // Define pages based on available data
  const pages = phrase.pages && phrase.pages.length > 0 
    ? phrase.pages 
    : [
        { title: 'Usage Examples', content: phrase.examples },
        { title: 'Notes & Origin', content: phrase.notes },
      ].filter(p => p.content && p.content.length > 0);

  const cleanText = (text: string) => {
    // Check if it's a dialogue (contains at least two lines with "Name:")
    const lines = text.split('\n');
    // More flexible regex for names: allows letters, spaces, and some punctuation before the colon
    const dialogueLines = lines.filter(line => /^[\w\s\.\-']+:\s/.test(line.trim()));
    
    if (dialogueLines.length >= 2) {
      return text; // Keep as is for dialogue
    }
    
    // Otherwise remove outer quotation marks
    return text.replace(/^["']|["']$/g, '').trim();
  };

  const handleNext = () => {
    if (currentPage < pages.length - 1) {
      setCurrentPage(prev => prev + 1);
    }
  };

  const handlePrev = () => {
    if (currentPage > 0) {
      setCurrentPage(prev => prev - 1);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      className={cn(
        "group relative p-8 rounded-[3rem] border-2 transition-all duration-500",
        isLearned 
          ? "bg-brand-orange/5 border-brand-orange/20" 
          : "bg-[#FDF2ED] border-brand-ink/5 shadow-sm"
      )}
    >
      {/* Navigation Arrows */}
      <div className="absolute inset-y-0 -left-6 -right-6 flex items-center justify-between pointer-events-none z-10">
        <button
          onClick={handlePrev}
          disabled={currentPage === 0}
          className={cn(
            "p-3 rounded-full bg-white/80 backdrop-blur-sm border border-brand-ink/5 shadow-lg pointer-events-auto transition-all",
            currentPage === 0 
              ? "opacity-30 cursor-not-allowed text-brand-ink/20" 
              : "hover:bg-brand-orange hover:text-white text-brand-orange"
          )}
        >
          <ChevronLeft className="w-6 h-6" />
        </button>
        <button
          onClick={handleNext}
          disabled={currentPage === pages.length - 1}
          className={cn(
            "p-3 rounded-full bg-white/80 backdrop-blur-sm border border-brand-ink/5 shadow-lg pointer-events-auto transition-all",
            currentPage === pages.length - 1 
              ? "opacity-30 cursor-not-allowed text-brand-ink/20" 
              : "hover:bg-brand-orange hover:text-white text-brand-orange"
          )}
        >
          <ChevronRight className="w-6 h-6" />
        </button>
      </div>

      <div className="flex justify-between items-start mb-1">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-brand-orange/60">
            <Calendar className="w-3.5 h-3.5" /> {phrase.publishDate.replace(/^\d{4}[-/]/, '')}
          </div>
          <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-brand-ink/30">
            <Tag className="w-3.5 h-3.5" /> {phrase.category}
          </div>
          {isLearned && (
            <motion.div 
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-green-600 bg-green-50 px-3 py-1 rounded-full border border-green-100"
            >
              <CheckCircle2 className="w-3.5 h-3.5" /> Learned
            </motion.div>
          )}
        </div>
        <button 
          onClick={() => {
            const utterance = new SpeechSynthesisUtterance(phrase.title);
            utterance.lang = 'en-US';
            window.speechSynthesis.speak(utterance);
          }}
          className="p-4 rounded-full bg-white hover:bg-brand-orange hover:text-white transition-all duration-300 shadow-md"
        >
          <Volume2 className="w-6 h-6" />
        </button>
      </div>

      <div className="mb-2">
        <h3 className="text-5xl font-serif font-bold italic tracking-tight text-brand-orange leading-tight">
          {cleanText(phrase.title)}
        </h3>
      </div>

      <div className="relative overflow-hidden min-h-[220px]">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentPage}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            onDragEnd={(_, info) => {
              if (info.offset.x < -50) handleNext();
              if (info.offset.x > 50) handlePrev();
            }}
            className="space-y-6 cursor-grab active:cursor-grabbing"
          >
            <div className="space-y-6">
              <h4 className="text-[11px] font-bold uppercase tracking-[0.2em] text-brand-ink/30">
                {pages[currentPage]?.title}
              </h4>
              <div className="p-8 rounded-[2rem] bg-white/60 backdrop-blur-sm border border-brand-ink/5 shadow-inner">
                {pages[currentPage]?.content.map((item, i) => (
                  <div 
                    key={i} 
                    className={cn(
                      "leading-relaxed text-base text-brand-ink/80",
                      i > 0 && "mt-4 pt-4 border-top border-brand-ink/5"
                    )}
                  >
                    {cleanText(item)}
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      <button
        onClick={onToggleLearned}
        className={cn(
          "mt-8 w-full py-4 rounded-2xl font-bold text-sm uppercase tracking-widest transition-all duration-300",
          isLearned
            ? "bg-brand-ink text-white hover:bg-brand-ink/90"
            : "bg-brand-orange text-white hover:shadow-lg hover:shadow-brand-orange/20"
        )}
      >
        {isLearned ? "Mark as Unlearned" : "Got it!"}
      </button>
    </motion.div>
  );
};
