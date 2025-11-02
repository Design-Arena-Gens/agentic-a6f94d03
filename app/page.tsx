"use client";
import { useRouter } from 'next/navigation';
import { nanoid } from 'nanoid';
import { useState } from 'react';

export default function HomePage() {
  const router = useRouter();
  const [joinCode, setJoinCode] = useState('');

  function createRoom() {
    const id = nanoid(10);
    router.push(`/r/${id}?role=host`);
  }

  function joinRoom(e: React.FormEvent) {
    e.preventDefault();
    if (!joinCode.trim()) return;
    router.push(`/r/${encodeURIComponent(joinCode.trim())}`);
  }

  return (
    <div className="card">
      <h1 className="title">Private chat for two</h1>
      <p className="muted">Start a new chat and share the link, or join with a code.</p>

      <div className="actions">
        <button className="primary" onClick={createRoom}>Start new chat</button>
      </div>

      <form onSubmit={joinRoom} className="joinRow">
        <input
          placeholder="Enter chat code"
          value={joinCode}
          onChange={(e) => setJoinCode(e.target.value)}
          aria-label="Chat code"
        />
        <button type="submit">Join</button>
      </form>

      <div className="hint">
        Tip: Add to Home Screen on Android for a native-like app.
      </div>
    </div>
  );
}
