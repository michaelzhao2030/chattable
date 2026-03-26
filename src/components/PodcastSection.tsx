import React, { useState } from 'react';
import YouTube from 'react-youtube';
import { motion, AnimatePresence } from 'motion/react';
import { Youtube, ExternalLink, Play, ChevronRight, ChevronLeft } from 'lucide-react';
import { YouTubePlaylist, YouTubeVideo } from '@/src/services/youtube';
import { cn } from '@/src/lib/utils';

interface PodcastSectionProps {
  playlists: YouTubePlaylist[];
  loading: boolean;
  playedVideos: string[];
  onVideoPlayed: (videoId: string) => void;
}

export const PodcastSection: React.FC<PodcastSectionProps> = ({ playlists, loading, playedVideos, onVideoPlayed }) => {
  const [activeVideo, setActiveVideo] = useState<YouTubeVideo | null>(null);

  // Flatten and sort all videos from all playlists
  const allVideos = React.useMemo(() => {
    const videoMap = new Map<string, YouTubeVideo & { playlistTitles: string[] }>();
    
    playlists.forEach(pl => {
      pl.videos.forEach(v => {
        if (videoMap.has(v.id)) {
          videoMap.get(v.id)!.playlistTitles.push(pl.title);
        } else {
          videoMap.set(v.id, { ...v, playlistTitles: [pl.title] });
        }
      });
    });

    const unique = Array.from(videoMap.values());
    console.log("PodcastSection: Unique videos found:", unique.length);
    
    // Filter out future videos
    const now = Date.now();
    const published = unique.filter(v => {
      if (!v.publishedAt) return true;
      const date = new Date(v.publishedAt).getTime();
      const isPast = isNaN(date) || date <= now;
      if (!isPast) {
        console.log(`PodcastSection: Filtering out future video: "${v.title}" (Scheduled: ${v.publishedAt})`);
      }
      return isPast;
    });

    console.log("PodcastSection: Published videos:", published.length);

    // Sort by publishedAt DESC
    return published.sort((a, b) => {
      const dateA = a.publishedAt ? new Date(a.publishedAt).getTime() : 0;
      const dateB = b.publishedAt ? new Date(b.publishedAt).getTime() : 0;
      return dateB - dateA;
    });
  }, [playlists]);

  // Set initial active video when playlists load
  React.useEffect(() => {
    if (allVideos.length > 0 && !activeVideo) {
      setActiveVideo(allVideos[0]);
    }
  }, [allVideos, activeVideo]);

  // Filter videos for the list below
  const listVideos = React.useMemo(() => {
    if (!activeVideo) return [];
    return allVideos.filter(v => 
      v.id !== activeVideo.id && !playedVideos.includes(v.id)
    );
  }, [allVideos, activeVideo, playedVideos]);

  if (loading) {
    return (
      <div className="h-[400px] rounded-3xl bg-brand-cream/5 animate-pulse" />
    );
  }

  if (allVideos.length === 0) {
    return (
      <div className="p-12 rounded-[2.5rem] bg-brand-cream/5 border border-brand-cream/10 text-center flex flex-col items-center justify-center min-h-[300px]">
        <Youtube className="w-12 h-12 text-brand-cream/20 mb-4" />
        <p className="text-brand-cream/40 font-bold uppercase tracking-widest">No episodes found yet.</p>
        <p className="text-brand-cream/20 text-xs mt-2 mb-6">Check back soon for new content!</p>
        <button 
          onClick={() => window.location.reload()}
          className="px-6 py-2 rounded-full border border-brand-cream/20 text-brand-cream/60 hover:text-brand-cream hover:border-brand-cream transition-all text-xs font-bold uppercase tracking-widest"
        >
          Refresh Page
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-12 pt-2">
      <div className="flex flex-col gap-12">
        {/* Top: Video Player */}
        <div className="w-full">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeVideo?.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <div className="relative aspect-video rounded-3xl overflow-hidden shadow-2xl border-4 border-brand-cream/10 bg-black mb-6">
                {activeVideo && (
                  <YouTube
                    videoId={activeVideo.id}
                    className="absolute inset-0 w-full h-full"
                    onPlay={() => onVideoPlayed(activeVideo.id)}
                    opts={{
                      width: '100%',
                      height: '100%',
                      playerVars: {
                        autoplay: 0,
                        modestbranding: 1,
                        rel: 0,
                      },
                    }}
                  />
                )}
              </div>

              <div className="space-y-4">
                <h3 className="text-[14px] font-bold uppercase tracking-widest text-brand-cream">
                  {activeVideo?.title}
                </h3>
                
                <div className="flex items-center gap-4 text-[12px] font-bold uppercase tracking-widest text-brand-cream/40">
                  {(activeVideo as any)?.playlistTitles?.join(', ') || "Latest Episode"}
                </div>

                <div className="flex flex-wrap gap-4 pt-2">
                  <button 
                    onClick={() => {
                      if (navigator.share) {
                        navigator.share({
                          title: activeVideo?.title,
                          url: `https://www.youtube.com/watch?v=${activeVideo?.id}`
                        });
                      } else {
                        navigator.clipboard.writeText(`https://www.youtube.com/watch?v=${activeVideo?.id}`);
                        alert("Link copied to clipboard!");
                      }
                    }}
                    className="inline-flex items-center gap-3 px-8 py-3 rounded-full border-2 border-brand-cream/20 text-brand-cream font-bold hover:bg-brand-cream hover:text-brand-ink transition-all duration-300 text-sm"
                  >
                    Share Episode
                  </button>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Bottom: Latest Videos List */}
        {listVideos.length > 0 && (
          <div className="w-full">
            <h4 className="text-xs font-bold uppercase tracking-widest text-brand-cream/40 mb-8">
              More Episodes
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {listVideos.map((video) => (
                <button
                  key={video.id}
                  onClick={() => {
                    setActiveVideo(video);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="w-full text-left group"
                >
                  <div className="relative aspect-video rounded-2xl bg-black/40 overflow-hidden mb-4">
                    <img 
                      src={video.thumbnail} 
                      alt={video.title}
                      className="w-full h-full object-cover opacity-60 group-hover:opacity-100 transition-opacity"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <Play className="w-10 h-10 text-white/40 group-hover:text-white transition-colors" />
                    </div>
                  </div>
                  <h5 className="text-[14px] font-bold leading-tight text-brand-cream/80 group-hover:text-brand-cream transition-colors line-clamp-2 mb-2">
                    {video.title}
                  </h5>
                  <p className="text-[10px] font-mono text-brand-cream/30 uppercase tracking-wider">
                    {(video as any).playlistTitles?.join(', ')}
                  </p>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
