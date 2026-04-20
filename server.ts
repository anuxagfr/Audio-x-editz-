import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";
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

// Spotify Token Cache
let spotifyToken: { token: string, expires: number } | null = null;

const getSpotifyToken = async () => {
  if (spotifyToken && Date.now() < spotifyToken.expires) {
    return spotifyToken.token;
  }

  const clientId = process.env.SPOTIFY_CLIENT_ID;
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    throw new Error("Spotify credentials not configured");
  }

  const response = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      "Authorization": "Basic " + Buffer.from(clientId + ":" + clientSecret).toString("base64"),
    },
    body: "grant_type=client_credentials",
  });

  const data = await response.json();
  if (!response.ok) throw new Error(data.error_description || "Failed to get Spotify token");

  spotifyToken = {
    token: data.access_token,
    expires: Date.now() + (data.expires_in * 1000) - 60000, // Expire 1 min early
  };

  return data.access_token;
};

// Spotify Playlist Tracks Endpoint
app.get("/api/spotify/playlist", async (req, res) => {
  const { id } = req.query;
  if (!id || typeof id !== 'string') {
    return res.status(400).json({ error: "Playlist ID is required" });
  }

  try {
    const token = await getSpotifyToken();
    const response = await fetch(`https://api.spotify.com/v1/playlists/${id}/tracks?fields=items(track(name,artists(name),album(images)))`, {
      headers: { "Authorization": `Bearer ${token}` }
    });

    const data = await response.json();
    if (!response.ok) return res.status(response.status).json(data);

    const tracks = data.items.map((item: any) => ({
      title: item.track.name,
      artist: item.track.artists.map((a: any) => a.name).join(", "),
      thumbnail: item.track.album.images[0]?.url
    }));

    res.json({ tracks });
  } catch (error: any) {
    console.error("Spotify Error:", error);
    res.status(500).json({ error: error.message || "Failed to fetch Spotify playlist" });
  }
});

// SoundCloud Resolve Endpoint
app.get("/api/soundcloud/resolve", async (req, res) => {
  const { url } = req.query;
  const clientId = process.env.SOUNDCLOUD_CLIENT_ID;

  if (!url || typeof url !== 'string') {
    return res.status(400).json({ error: "SoundCloud URL is required" });
  }

  if (!clientId) {
    return res.status(503).json({ error: "SoundCloud Client ID not configured" });
  }

  try {
    const response = await fetch(`https://api-v2.soundcloud.com/resolve?url=${encodeURIComponent(url)}&client_id=${clientId}`);
    const data = await response.json();

    if (!response.ok) {
      console.error("SoundCloud API Error Response:", data);
      return res.status(response.status).json(data);
    }

    if (data.kind === 'track') {
      res.json({
        type: 'track',
        tracks: [{
          title: data.title || 'Unknown Title',
          artist: data.user?.username || 'Unknown Artist',
          thumbnail: data.artwork_url || data.user?.avatar_url || 'https://picsum.photos/seed/music/200/200'
        }]
      });
    } else if (data.kind === 'playlist') {
      const tracks = (data.tracks || []).map((t: any) => ({
        title: t.title || 'Unknown Title',
        artist: t.user?.username || 'Unknown Artist',
        thumbnail: t.artwork_url || t.user?.avatar_url || 'https://picsum.photos/seed/music/200/200'
      }));
      res.json({
        type: 'playlist',
        tracks
      });
    } else {
      res.status(400).json({ error: "Unsupported SoundCloud link type" });
    }
  } catch (error: any) {
    console.error("SoundCloud Resolve Error:", error);
    res.status(500).json({ 
      error: "Failed to resolve SoundCloud URL",
      details: error.message 
    });
  }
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
