require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const validUrl = require('valid-url');
const crypto = require('crypto');
const Url = require('./models/Url');



const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/url_shortener';
const BASE_URL = process.env.BASE_URL || `http://localhost:${PORT}`;
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || 'supersecrettoken123';

mongoose.connect(MONGO_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true
}).then(() => console.log('Connected to MongoDB'))
  .catch((err) => {
    console.error('MongoDB connection error:', err);
    process.exit(1);
  });

const ALPHABET = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
function generateShortCode(length = 6) {
  const bytes = crypto.randomBytes(length);
  let result = '';
  for (let i = 0; i < bytes.length; i++) {
    result += ALPHABET[bytes[i] % ALPHABET.length];
  }
  return result;
}

function adminAuth(req, res, next) {
  const token = req.headers['x-admin-token'] || (req.headers['authorization'] && req.headers['authorization'].replace(/^Bearer\s+/i, ''));
  if (!token || token !== ADMIN_TOKEN) {
    return res.status(403).json({ error: 'Forbidden - admin only' });
  }
  next();
}


app.post('/api/shorten', async (req, res) => {
  const { longUrl } = req.body;
  if (!longUrl) return res.status(400).json({ error: 'longUrl is required' });

  let normalized = longUrl.trim();
  if (!/^https?:\/\//i.test(normalized)) {
    normalized = 'http://' + normalized;
  }

  if (!validUrl.isUri(normalized)) {
    return res.status(400).json({ error: 'Invalid URL' });
  }

  try {
    let existing = await Url.findOne({ longUrl: normalized });
    if (existing) {
      return res.json({ shortUrl: `${BASE_URL}/${existing.shortCode}`, shortCode: existing.shortCode, longUrl: existing.longUrl });
    }

    let shortCode;
    let collision;
    do {
      shortCode = generateShortCode(6);
      collision = await Url.findOne({ shortCode });
    } while (collision);

    const newUrl = new Url({ longUrl: normalized, shortCode });
    await newUrl.save();

    return res.json({ shortUrl: `${BASE_URL}/${shortCode}`, shortCode, longUrl: normalized });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Server error' });
  }
});


app.get('/api/info/:shortCode', async (req, res) => {
  try {
    const urlDoc = await Url.findOne({ shortCode: req.params.shortCode });
    if (!urlDoc) return res.status(404).json({ error: 'Not found' });
    return res.json({
      longUrl: urlDoc.longUrl,
      shortCode: urlDoc.shortCode,
      clicks: urlDoc.clicks,
      createdAt: urlDoc.createdAt
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Server error' });
  }
});


app.get('/api/admin/urls', adminAuth, async (req, res) => {
  try {
    const urls = await Url.find().sort({ createdAt: -1 });
    res.json(urls);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});


app.delete('/api/admin/:shortCode', adminAuth, async (req, res) => {
  try {
    const doc = await Url.findOneAndDelete({ shortCode: req.params.shortCode });
    if (!doc) return res.status(404).json({ error: 'Not found' });
    res.json({ message: 'Deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});


app.get('/:shortCode', async (req, res) => {
  const { shortCode } = req.params;
  try {
    const urlDoc = await Url.findOne({ shortCode });
    if (!urlDoc) return res.status(404).send('Short URL not found');
    urlDoc.clicks = (urlDoc.clicks || 0) + 1;
    await urlDoc.save();
    return res.redirect(urlDoc.longUrl);
  } catch (err) {
    console.error(err);
    return res.status(500).send('Server error');
  }
});



app.listen(PORT, () => console.log(`Server running on ${BASE_URL}`));
