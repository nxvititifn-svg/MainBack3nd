const express = require('express');
const { GoogleGenAI } = require('@google/genai');
const auth = require('../middleware/auth');

const router = express.Router();

// Helper to get Gemini client safely on the backend only
function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'paste_your_gemini_api_key_here') {
    return null;
  }
  return new GoogleGenAI({ apiKey });
}

// Helper to retry automatically on temporary 503 high-demand errors
async function generateWithRetry(ai, contents, retries = 2) {
  const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await ai.models.generateContent({ model, contents });
    } catch (err) {
      if (err.status === 503 && attempt < retries) {
        await new Promise((resolve) => setTimeout(resolve, 1000 * (attempt + 1)));
        continue;
      }
      throw err;
    }
  }
}

// POST /api/ai/plan — Generate an hourly day itinerary for Georgia (protected)
router.post('/plan', auth, async (req, res) => {
  try {
    const { region, hours, audience, interests, language = 'ka' } = req.body;

    if (!region || !hours || !interests) {
      return res.status(400).json({ error: 'მიუთითეთ რეგიონი, საათები და ინტერესები' });
    }

    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'GEMINI_API_KEY არ არის მითითებული Backend/.env ფაილში.',
      });
    }

    const langInstruction =
      language === 'en'
        ? 'Respond in clear, friendly English.'
        : 'უპასუხე გამართული, მარტივი და მეგობრული ქართული ენით.';

    const prompt = `
You are "ჩემი საქართველო" (My Georgia), a helpful local travel guide for all of Georgia.
Create a realistic hourly day itinerary based on these details:
- Region / City: ${region}
- Available time: ${hours} hours
- Traveler type: ${audience || 'Independent traveler'}
- Interests: ${interests}

Rules:
- ${langInstruction}
- Organize the plan hour by hour (e.g., 10:00 - 11:30).
- Include realistic travel time between places, food/local winery (marani) or cafe suggestion, and 1 short local tip (weather/road/clothing).
- Keep it concise, clear, and easy to read. Use plain text with line breaks and bullet points (no complex markdown tables).
`;

    const response = await generateWithRetry(ai, prompt);

    res.json({ itinerary: response.text });
  } catch (err) {
    console.error('Gemini plan error:', err);
    if (err.status === 503) {
      return res.status(503).json({ error: 'AI სერვერი დროებით გადატვირთულია. გთხოვთ სცადოთ რამდენიმე წამში.' });
    }
    res.status(500).json({ error: 'AI მარშრუტის გენერაცია ვერ მოხერხდა. შეამოწმეთ API გასაღები.' });
  }
});

// POST /api/ai/ask — Language helper & local tips (protected)
router.post('/ask', auth, async (req, res) => {
  try {
    const { question, language = 'ka' } = req.body;

    if (!question || !question.trim()) {
      return res.status(400).json({ error: 'დაწერეთ შეკითხვა' });
    }

    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'GEMINI_API_KEY არ არის მითითებული Backend/.env ფაილში.',
      });
    }

    const langInstruction =
      language === 'en'
        ? 'Answer in clear English, and include useful Georgian phrases if helpful.'
        : 'უპასუხე მოკლედ და გასაგებად ქართულად (თუ მომხმარებელი თარგმანს ითხოვს, ინგლისურიც დაურთე).';

    const prompt = `
You are a local travel assistant and language helper for Georgia ("ჩემი საქართველო").
Help with local tips (wineries/marani, mountain villages, beaches, food, transport) or Georgian/English travel phrases.
${langInstruction}

User question: ${question.trim()}
`;

    const response = await generateWithRetry(ai, prompt);

    res.json({ answer: response.text });
  } catch (err) {
    console.error('Gemini ask error:', err);
    if (err.status === 503) {
      return res.status(503).json({ error: 'AI სერვერი დროებით გადატვირთულია. გთხოვთ სცადოთ რამდენიმე წამში.' });
    }
    res.status(500).json({ error: 'AI პასუხის მიღება ვერ მოხერხდა. შეამოწმეთ API გასაღები.' });
  }
});

module.exports = router;
