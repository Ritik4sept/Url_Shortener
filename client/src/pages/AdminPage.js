import React, { useEffect, useState } from 'react';
import axios from 'axios';

const API = process.env.REACT_APP_API_BASE_URL || 'http://localhost:5000';
const ADMIN_TOKEN = process.env.REACT_APP_ADMIN_TOKEN || 'supersecrettoken123';

export default function AdminPage() {
  const [urls, setUrls] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchUrls = async () => {
      try {
        const res = await axios.get(`${API}/api/admin/urls`, {
          headers: { 'x-admin-token': ADMIN_TOKEN }
        });
        setUrls(res.data);
      } catch (err) {
        console.error(err);
        setError(err.response?.data?.error || 'Could not fetch URLs (check admin token)');
      }
    };
    fetchUrls();
  }, []);

  return (
    <div>
      <h1>Admin — All Shortened URLs</h1>
      {error && <div style={{ color: 'red' }}>{error}</div>}
      <table style={{ marginTop: 12 }}>
        <thead>
          <tr>
            <th>Short Code</th>
            <th>Short URL</th>
            <th>Original URL</th>
            <th>Clicks</th>
            <th>Created At</th>
          </tr>
        </thead>
        <tbody>
          {urls.map((u) => (
            <tr key={u._id}>
              <td>{u.shortCode}</td>
              <td>
                <a href={`${API}/${u.shortCode}`} target="_blank" rel="noreferrer">
                  {`${API}/${u.shortCode}`}
                </a>
              </td>
              <td>
                <a href={u.longUrl} target="_blank" rel="noreferrer">
                  {u.longUrl}
                </a>
              </td>
              <td>{u.clicks}</td>
              <td>{new Date(u.createdAt).toLocaleString()}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
