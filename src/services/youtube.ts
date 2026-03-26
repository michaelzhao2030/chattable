import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

export interface YouTubeVideo {
  id: string;
  title: string;
  thumbnail: string;
  publishedAt: string;
}

export interface YouTubePlaylist {
  id: string;
  title: string;
  videos: YouTubeVideo[];
}

export async function fetchChannelData(): Promise<YouTubePlaylist[]> {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Search for the 10 most recent videos from the YouTube channel "@ChattableEnglish" (Chattable English).
      Use the search query: 'site:youtube.com "@ChattableEnglish" videos'
      
      For each video, provide:
      - title (remove "Chattable / " prefix if present)
      - id (the 11-character YouTube video ID)
      - publishedAt (ISO date string)
      - thumbnail (URL to the video thumbnail)
      
      CRITICAL: 
      1. Every video MUST be from the @ChattableEnglish channel. 
      2. If a search result for a title comes from a different channel (like "Fluent English"), DO NOT include it.
      3. Verify the video ID by ensuring it is associated with @ChattableEnglish in your search results.
      4. Return the data as a JSON array of playlists.`,
      config: {
        systemInstruction: "You are a precise YouTube data extractor. Your absolute priority is ensuring that every video ID returned belongs to the @ChattableEnglish channel. Do not hallucinate IDs. Do not return videos from similar-sounding channels. If you are unsure about a video's source, do not include it.",
        tools: [{ googleSearch: {} }],
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              title: { type: Type.STRING },
              videos: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    title: { type: Type.STRING },
                    thumbnail: { type: Type.STRING },
                    publishedAt: { type: Type.STRING },
                  },
                  required: ["id", "title"],
                },
              },
            },
            required: ["title", "videos"],
          },
        },
      },
    });

    console.log("YouTube API Raw Response:", response.text);

    let data = JSON.parse(response.text || "[]");
    console.log("YouTube Parsed Data:", data);
    
    // If it's an object with a playlists property (sometimes model ignores schema)
    if (data && !Array.isArray(data) && data.playlists) {
      data = data.playlists;
    }
    
    // If it's still not an array, wrap it
    if (!Array.isArray(data)) {
      data = data ? [data] : [];
    }

    if (data.length === 0) {
      console.warn("No YouTube data returned from Gemini");
      return [];
    }
    
    const validatedData = data.map((playlist: any) => ({
      id: playlist.id || `pl-${Math.random().toString(36).substr(2, 9)}`,
      title: playlist.title || "Latest Episodes",
      videos: (playlist.videos || []).filter((v: any) => v && (v.id || v.videoId)).map((v: any) => {
        const videoId = v.id || v.videoId;
        // Extract 11-char ID if it's a full URL
        let cleanId = String(videoId).trim().replace(/['"]/g, '');
        
        // Handle various YouTube URL formats
        if (cleanId.includes('v=')) {
          cleanId = cleanId.split('v=')[1].split('&')[0];
        } else if (cleanId.includes('youtu.be/')) {
          cleanId = cleanId.split('youtu.be/')[1].split('?')[0];
        } else if (cleanId.includes('embed/')) {
          cleanId = cleanId.split('embed/')[1].split('?')[0];
        } else if (cleanId.includes('shorts/')) {
          cleanId = cleanId.split('shorts/')[1].split('?')[0];
        }
        
        // Final cleanup: remove any characters that aren't valid in a YouTube ID
        cleanId = cleanId.replace(/[^a-zA-Z0-9_-]/g, '');
        
        // If it's still long, it might be a weird string, try to find 11-char pattern
        if (cleanId.length > 11) {
          const match = cleanId.match(/[a-zA-Z0-9_-]{11}/);
          if (match) cleanId = match[0];
          else cleanId = cleanId.substring(0, 11);
        }
        
        return {
          id: cleanId,
          title: (v.title || "Untitled Video").replace(/^Chattable \/ /i, ""),
          thumbnail: v.thumbnail || `https://img.youtube.com/vi/${cleanId}/hqdefault.jpg`,
          publishedAt: v.publishedAt || new Date().toISOString(),
        };
      }),
    })).filter((pl: any) => pl.videos.length > 0);

    return validatedData;
  } catch (e) {
    console.error("Failed to fetch or parse channel data", e);
    return [];
  }
}
