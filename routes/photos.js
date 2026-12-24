const express = require('express');

const router = express.Router();

// GET /api/photos?q=Tbilisi&limit=6 — Fetch free photos from Wikimedia Commons (no API key needed)
router.get('/', async (req, res) => {
  try {
    const query = (req.query.q || '').trim();
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 6, 1), 20);

    if (!query) {
      return res.status(400).json({ error: 'მიუთითეთ საძიებო სიტყვა (?q=...)' });
    }

    const params = new URLSearchParams({
      action: 'query',
      generator: 'search',
      gsrsearch: `${query}`,
      gsrnamespace: '6', // File namespace
      gsrlimit: String(limit),
      prop: 'imageinfo',
      iiprop: 'url|size|mime',
      iiurlwidth: '1024',
      format: 'json',
    });

    const url = `https://commons.wikimedia.org/w/api.php?${params.toString()}`;
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'MyGeorgiaApp/1.0 (https://localhost:5173)',
      },
    });

    if (!response.ok) {
      return res.status(502).json({ error: 'ფოტოების სერვისთან კავშირი ვერ მოხერხდა' });
    }

    const data = await response.json();
    const pages = Object.values(data?.query?.pages || {});

    const photos = pages
      .map((page) => {
        const info = page.imageinfo?.[0];
        if (!info || !info.mime?.startsWith('image/')) return null;
        return {
          title: page.title.replace(/^File:/, ''),
          url: info.url,
          thumbUrl: info.thumburl || info.url,
          width: info.thumbwidth || info.width,
          height: info.thumbheight || info.height,
          pageUrl: info.descriptionurl,
        };
      })
      .filter(Boolean);

    res.json({ query, photos });
  } catch (err) {
    console.error('Photo fetch error:', err);
    res.status(500).json({ error: 'ფოტოების ჩატვირთვა ვერ მოხერხდა' });
  }
});

module.exports = router;
