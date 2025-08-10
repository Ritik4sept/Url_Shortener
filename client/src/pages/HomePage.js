import React, { useState } from 'react';
import axios from 'axios';

const API = process.env.REACT_APP_API_BASE_URL || 'http://localhost:5000';

export default function HomePage() {
  const [longUrl, setLongUrl] = useState('');
  const [shortUrl, setShortUrl] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setShortUrl('');
    if (!longUrl) {
      setError('Please enter a URL');
      return;
    }

    try {
      setLoading(true);
      const res = await axios.post(`${API}/api/shorten`, { longUrl });
      setShortUrl(res.data.shortUrl);
    } catch (err) {
      setError(err.response?.data?.error || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h1>URL Shortener</h1>
      <form onSubmit={handleSubmit}>
        <input
          type="text"
          value={longUrl}
          onChange={(e) => setLongUrl(e.target.value)}
          placeholder="Enter long URL (e.g. https://example.com/long/path)"
          style={{ width: '70%', padding: 8 }}
        />
        <button type="submit" style={{ marginLeft: 8, padding: 8 }} disabled={loading}>
          {loading ? 'Shortening...' : 'Shorten'}
        </button>
      </form>

      {error && <div style={{ color: 'red', marginTop: 12 }}>{error}</div>}

      {shortUrl && (
        <div style={{ marginTop: 20 }}>
          <div>Short URL:</div>
          <a href={shortUrl} target="_blank" rel="noopener noreferrer">{shortUrl}</a>
          <div style={{ marginTop: 8 }}>
            <button onClick={() => navigator.clipboard.writeText(shortUrl)}>Copy</button>
          </div>
        </div>
      )}
    </div>
  );
}
