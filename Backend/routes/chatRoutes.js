const express = require('express');
const router = express.Router();

router.post('/', async (req, res) => {
    try {
        const userMsg = req.body.message;
        if (!userMsg) return res.status(400).json({ error: "Message is required" });
        
        // Use Node's built-in fetch with timeout to avoid hanging requests
        const fetchRes = await fetch(
            `https://text.pollinations.ai/${encodeURIComponent(userMsg + " (Answer as a helpful CareerSync AI Assistant)")}`,
            { signal: AbortSignal.timeout(10000) }
        );
        if (!fetchRes.ok) {
            return res.status(502).json({ error: "AI service temporarily unavailable" });
        }
        const text = await fetchRes.text();
        
        res.json({ reply: text });
    } catch (error) {
        console.error("Pollinations API Error:", error);
        res.status(500).json({ error: "Failed to connect to AI" });
    }
});

module.exports = router;
