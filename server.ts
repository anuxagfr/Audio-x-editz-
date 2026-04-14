import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";
import ytdl from "@distube/ytdl-core";
import Stripe from "stripe";

dotenv.config();

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// Initialize Stripe lazily
let stripe: Stripe | null = null;
const getStripe = () => {
  if (!stripe && process.env.STRIPE_SECRET_KEY && process.env.STRIPE_SECRET_KEY !== "sk_test_...") {
    stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
  }
  return stripe;
};

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Helper for YouTube API responses
  const handleYouTubeResponse = async (response: Response, res: express.Response) => {
    const data = await response.json();
    if (!response.ok) {
      const error = data.error || {};
      const isQuotaError = error.errors?.some((e: any) => e.reason === 'quotaExceeded');
      
      if (response.status === 403) {
        if (isQuotaError) {
          console.warn("YouTube API Quota Exceeded. Using fallbacks.");
          return res.status(403).json({ 
            error: "YouTube API Quota Exceeded", 
            message: "The daily limit for YouTube API requests has been reached. Please try again tomorrow or configure a different API key.",
            details: data
          });
        } else {
          console.error("YouTube API Access Forbidden:", JSON.stringify(data, null, 2));
          return res.status(403).json({
            error: "YouTube API Access Forbidden",
            message: "The API key is valid but does not have permission to access the YouTube Data API v3. Ensure the API is enabled in your Google Cloud Console.",
            details: data
          });
        }
      }
      
      // Only log as error if it's not a known quota issue
      console.error("YouTube API Error:", JSON.stringify(data, null, 2));
      return res.status(response.status).json(data);
    }
    return res.json(data);
  };

  // API Routes
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  // Stripe Checkout Session
  app.post("/api/create-checkout-session", async (req, res) => {
    const { priceId, userId } = req.body;
    const stripeClient = getStripe();

    if (!stripeClient) {
      return res.status(503).json({ 
        error: "Stripe service unavailable", 
        message: "Stripe API key is not configured. Please add STRIPE_SECRET_KEY to your secrets." 
      });
    }

    try {
      const session = await stripeClient.checkout.sessions.create({
        payment_method_types: ["card"],
        line_items: [
          {
            price: priceId, // e.g., 'price_123...'
            quantity: 1,
          },
        ],
        mode: "payment",
        success_url: `${process.env.APP_URL}/creator?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${process.env.APP_URL}/creator`,
        metadata: {
          userId: userId,
        },
      });

      res.json({ id: session.id, url: session.url });
    } catch (error: any) {
      console.error("Stripe Error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Stripe Webhook (Optional but recommended for production)
  app.post("/api/webhook", express.raw({ type: "application/json" }), async (req, res) => {
    const sig = req.headers["stripe-signature"];
    const stripeClient = getStripe();
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

    if (!stripeClient || !webhookSecret || !sig || Array.isArray(sig)) {
      return res.status(400).send("Webhook Error: Missing configuration or invalid signature");
    }

    let event;

    try {
      event = stripeClient.webhooks.constructEvent(req.body, sig, webhookSecret);
    } catch (err: any) {
      return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    // Handle the event
    if (event.type === "checkout.session.completed") {
      const session = event.data.object as Stripe.Checkout.Session;
      console.log("Payment successful for session:", session.id);
      // Here you would update the user's status in Firestore
    }

    res.json({ received: true });
  });

  // Lyrics Endpoint using Gemini
  app.get("/api/lyrics", async (req, res) => {
    const { title, artist } = req.query;
    if (!title || !artist) {
      return res.status(400).json({ error: "Title and artist are required" });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
      console.error("Gemini API Key is missing or invalid");
      return res.status(500).json({ error: "Lyrics service unavailable (API Key missing)" });
    }

    try {
      const result = await ai.models.generateContent({
        model: "gemini-1.5-flash",
        contents: [{ role: 'user', parts: [{ text: `Find the lyrics for the song "${title}" by "${artist}". Return ONLY the lyrics text. If you cannot find them, return "Lyrics not found."` }] }],
      });
      
      const lyrics = result.text || "Lyrics not found.";
      res.json({ lyrics });
    } catch (error) {
      console.error("Gemini Lyrics Error:", error);
      res.status(500).json({ error: "Failed to fetch lyrics" });
    }
  });

  // Artist Biography Endpoint using Gemini
  app.get("/api/artist/bio", async (req, res) => {
    const { name } = req.query;
    if (!name) {
      return res.status(400).json({ error: "Artist name is required" });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
      return res.status(500).json({ error: "Biography service unavailable" });
    }

    try {
      const result = await ai.models.generateContent({
        model: "gemini-1.5-flash",
        contents: [{ role: 'user', parts: [{ text: `Write a short, engaging biography (2-3 paragraphs) for the music artist "${name}". Focus on their style, impact, and notable characteristics. If they are a niche YouTube creator, describe their contribution to the "slowed + reverb" or "audio edit" community. Return ONLY the biography text.` }] }],
      });
      
      const bio = result.text || "Biography not available.";
      res.json({ bio });
    } catch (error) {
      console.error("Gemini Bio Error:", error);
      res.status(500).json({ error: "Failed to fetch biography" });
    }
  });

  // YouTube YouTube API Proxy (to keep key secret)
  app.get("/api/youtube/search", async (req, res) => {
    const { q, maxResults = 10, videoDuration, publishedAfter, order = 'relevance', type = 'video' } = req.query;
    const API_KEY = process.env.YOUTUBE_API_KEY;
    
    if (!API_KEY || API_KEY === "YOUR_YOUTUBE_API_KEY") {
      return res.status(401).json({ error: "YouTube API Key not configured" });
    }

    try {
      let url = `https://www.googleapis.com/youtube/v3/search?part=snippet&q=${q}&maxResults=${maxResults}&type=${type}&order=${order}&key=${API_KEY}`;
      
      if (videoDuration && videoDuration !== 'any') {
        url += `&videoDuration=${videoDuration}`;
      }
      
      if (publishedAfter) {
        url += `&publishedAfter=${publishedAfter}`;
      }

      const response = await fetch(url);
      return handleYouTubeResponse(response, res);
    } catch (error) {
      console.error("YouTube Fetch Error:", error);
      res.status(500).json({ error: "Failed to fetch from YouTube" });
    }
  });

  // YouTube Playlist Items Endpoint
  app.get("/api/youtube/playlistItems", async (req, res) => {
    const { playlistId, maxResults = 10 } = req.query;
    const API_KEY = process.env.YOUTUBE_API_KEY;
    
    if (!API_KEY || API_KEY === "YOUR_YOUTUBE_API_KEY") {
      return res.status(401).json({ error: "YouTube API Key not configured" });
    }

    try {
      const response = await fetch(
        `https://www.googleapis.com/youtube/v3/playlistItems?part=snippet,contentDetails&playlistId=${playlistId}&maxResults=${maxResults}&key=${API_KEY}`
      );
      return handleYouTubeResponse(response, res);
    } catch (error) {
      console.error("YouTube Playlist Fetch Error:", error);
      res.status(500).json({ error: "Failed to fetch playlist items from YouTube" });
    }
  });

  // YouTube Video Details Endpoint
  app.get("/api/youtube/video", async (req, res) => {
    const { id } = req.query;
    const API_KEY = process.env.YOUTUBE_API_KEY;
    
    if (!API_KEY || API_KEY === "YOUR_YOUTUBE_API_KEY") {
      return res.status(401).json({ error: "YouTube API Key not configured" });
    }

    try {
      const response = await fetch(
        `https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails&id=${id}&key=${API_KEY}`
      );
      return handleYouTubeResponse(response, res);
    } catch (error) {
      console.error("YouTube Video Fetch Error:", error);
      res.status(500).json({ error: "Failed to fetch video details from YouTube" });
    }
  });

// Simple in-memory cache for video info to reduce YouTube requests
const videoInfoCache = new Map<string, { info: any, timestamp: number }>();
const CACHE_TTL = 1000 * 60 * 60; // 1 hour

const USER_AGENTS = [
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:123.0) Gecko/20100101 Firefox/123.0',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:123.0) Gecko/20100101 Firefox/123.0'
];

const getRandomUserAgent = () => USER_AGENTS[Math.floor(Math.random() * USER_AGENTS.length)];

// YouTube Audio Download/Stream Proxy
app.get("/api/download", async (req, res) => {
  const { id } = req.query;
  if (!id || typeof id !== 'string') {
    return res.status(400).json({ error: "Video ID is required" });
  }

  if (!ytdl.validateID(id)) {
    return res.status(400).json({ error: "Invalid YouTube Video ID" });
  }

  const maxRetries = 3;
  let retryCount = 0;

  const attemptDownload = async () => {
    try {
      let info;
      const cached = videoInfoCache.get(id);
      
      if (cached && (Date.now() - cached.timestamp < CACHE_TTL)) {
        info = cached.info;
      } else {
        info = await ytdl.getInfo(id, {
          requestOptions: {
            headers: {
              'User-Agent': getRandomUserAgent(),
              'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
              'Accept-Language': 'en-US,en;q=0.9',
              'Sec-Fetch-Mode': 'navigate',
              'Cookie': 'CONSENT=YES+cb.20210328-17-p0.en+FX+417' // Basic consent cookie to bypass some blocks
            }
          }
        });
        videoInfoCache.set(id, { info, timestamp: Date.now() });
      }
      
      const format = ytdl.chooseFormat(info.formats, { 
        quality: 'highestaudio', 
        filter: 'audioonly' 
      });

      if (!format) {
        throw new Error("No suitable audio format found");
      }

      res.setHeader('Content-Type', 'audio/mpeg');
      res.setHeader('Content-Disposition', `attachment; filename="${id}.mp3"`);
      res.setHeader('Accept-Ranges', 'bytes');

      const stream = ytdl(id, { 
        format,
        requestOptions: {
          headers: {
            'User-Agent': getRandomUserAgent(),
            'Accept': '*/*',
            'Range': 'bytes=0-',
            'Referer': 'https://www.youtube.com/watch?v=' + id,
            'Cookie': 'CONSENT=YES+cb.20210328-17-p0.en+FX+417'
          }
        }
      });

      stream.on('error', (err) => {
        console.error("Stream error:", err);
        if (!res.headersSent) {
          res.status(500).json({ error: "Streaming failed", details: err.message });
        }
      });

      stream.pipe(res);

    } catch (error: any) {
      if ((error.message?.includes('429') || error.message?.includes('403')) && retryCount < maxRetries) {
        retryCount++;
        const delay = Math.pow(2, retryCount) * 1000 + Math.random() * 1000;
        console.warn(`YouTube error ${error.message?.includes('429') ? '429' : '403'} detected. Retrying in ${Math.round(delay)}ms... (Attempt ${retryCount}/${maxRetries})`);
        await new Promise(resolve => setTimeout(resolve, delay));
        return attemptDownload();
      }

      console.error("Download error:", error);
      let message = "Failed to stream audio from YouTube";
      let status = 500;

      if (error.message?.includes('429')) {
        message = "YouTube is rate-limiting requests. Please try again in a few minutes.";
        status = 429;
      } else if (error.message?.includes('403')) {
        message = "YouTube access forbidden. This video might be restricted or blocked in this region.";
        status = 403;
      } else if (error.message?.includes('410') || error.message?.includes('bot')) {
        message = "YouTube is temporarily blocking the request. Please try again later.";
      }

      if (!res.headersSent) {
        res.status(status).json({ 
          error: message,
          details: error.message 
        });
      }
    }
  };

  await attemptDownload();
});

  // YouTube Channel Details Endpoint
  app.get("/api/youtube/channel", async (req, res) => {
    const { id } = req.query;
    const API_KEY = process.env.YOUTUBE_API_KEY;
    
    if (!API_KEY || API_KEY === "YOUR_YOUTUBE_API_KEY") {
      return res.status(401).json({ error: "YouTube API Key not configured" });
    }

    try {
      const response = await fetch(
        `https://www.googleapis.com/youtube/v3/channels?part=snippet,brandingSettings,statistics&id=${id}&key=${API_KEY}`
      );
      return handleYouTubeResponse(response, res);
    } catch (error) {
      console.error("YouTube Channel Fetch Error:", error);
      res.status(500).json({ error: "Failed to fetch channel details from YouTube" });
    }
  });

  // YouTube Channel Videos Endpoint
  app.get("/api/youtube/channelVideos", async (req, res) => {
    const { channelId, maxResults = 20, order = 'date' } = req.query;
    const API_KEY = process.env.YOUTUBE_API_KEY;
    
    if (!API_KEY || API_KEY === "YOUR_YOUTUBE_API_KEY") {
      return res.status(401).json({ error: "YouTube API Key not configured" });
    }

    try {
      const response = await fetch(
        `https://www.googleapis.com/youtube/v3/search?part=snippet&channelId=${channelId}&maxResults=${maxResults}&type=video&order=${order}&key=${API_KEY}`
      );
      return handleYouTubeResponse(response, res);
    } catch (error) {
      console.error("YouTube Channel Videos Fetch Error:", error);
      res.status(500).json({ error: "Failed to fetch channel videos from YouTube" });
    }
  });

  // Vite middleware for development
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
