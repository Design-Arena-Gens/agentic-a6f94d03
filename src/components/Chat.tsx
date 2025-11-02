'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import Peer, { DataConnection } from 'peerjs';
import classNames from 'classnames';

type Role = 'host' | 'guest';

interface ChatProps {
  roomId: string;
  role: Role;
}

interface ChatMessage {
  id: string;
  author: 'me' | 'them';
  text: string;
  ts: number;
  kind?: 'text' | 'system' | 'typing';
}

const STUN = [{ urls: 'stun:stun.l.google.com:19302' }];

function formatTime(ts: number): string {
  const d = new Date(ts);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function Chat({ roomId, role }: ChatProps) {
  const [status, setStatus] = useState<string>('Connecting...');
  const [peerId, setPeerId] = useState<string>('');
  const [conn, setConn] = useState<DataConnection | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [inviteUrl, setInviteUrl] = useState('');
  const typingTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const listEndRef = useRef<HTMLDivElement | null>(null);

  // Persist messages per room in localStorage
  useEffect(() => {
    const key = `chat:${roomId}`;
    const stored = localStorage.getItem(key);
    if (stored) setMessages(JSON.parse(stored));
    return () => {
      // no-op
    };
  }, [roomId]);

  useEffect(() => {
    const key = `chat:${roomId}`;
    localStorage.setItem(key, JSON.stringify(messages.filter(m => m.kind !== 'typing')));
  }, [messages, roomId]);

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const targetHostId = useMemo(() => `${roomId}-host`, [roomId]);

  useEffect(() => {
    const peer = role === 'host'
      ? new Peer(targetHostId, { config: { iceServers: STUN }, debug: 0 })
      : new Peer({ config: { iceServers: STUN }, debug: 0 });

    function addSystem(text: string) {
      setMessages(prev => [...prev, { id: crypto.randomUUID(), author: 'me', text, ts: Date.now(), kind: 'system' }]);
    }

    function attach(conn: DataConnection) {
      setConn(conn);
      setStatus('Connected');

      conn.on('data', (data: any) => {
        if (typeof data === 'object' && data && data.__type === 'typing') {
          setMessages(prev => {
            // remove existing typing
            const withoutTyping = prev.filter(m => m.kind !== 'typing' || m.author !== 'them');
            return [...withoutTyping, { id: 'typing', author: 'them', text: 'typing...', ts: Date.now(), kind: 'typing' }];
          });
          if (typingTimeout.current) clearTimeout(typingTimeout.current);
          typingTimeout.current = setTimeout(() => {
            setMessages(prev => prev.filter(m => m.kind !== 'typing'));
          }, 1200);
          return;
        }
        if (typeof data === 'string') {
          setMessages(prev => prev.filter(m => m.kind !== 'typing').concat({ id: crypto.randomUUID(), author: 'them', text: data, ts: Date.now(), kind: 'text' }));
        }
      });

      conn.on('close', () => {
        setStatus('Disconnected');
        setConn(null);
        addSystem('Partner disconnected. Waiting to reconnect...');
      });
      conn.on('error', () => setStatus('Connection error'));
    }

    peer.on('open', (id) => {
      setPeerId(id);
      setInviteUrl(`${location.origin}/r/${roomId}`);
      if (role === 'guest') {
        const c = peer.connect(targetHostId, { reliable: true });
        c.on('open', () => attach(c));
        c.on('error', () => setStatus('Failed to connect. Is host online?'));
      } else {
        setStatus('Waiting for partner to join...');
      }
    });

    if (role === 'host') {
      peer.on('connection', (c) => {
        c.on('open', () => attach(c));
      });
    }

    peer.on('error', (err) => {
      setStatus(err.type === 'unavailable-id' ? 'ID in use. Close other tabs.' : 'Peer error');
    });

    return () => {
      try { peer.destroy(); } catch {}
    };
  }, [role, roomId, targetHostId]);

  function sendMessage() {
    const text = input.trim();
    if (!text || !conn) return;
    conn.send(text);
    setMessages(prev => prev.filter(m => m.kind !== 'typing').concat({ id: crypto.randomUUID(), author: 'me', text, ts: Date.now(), kind: 'text' }));
    setInput('');
  }

  function onTyping() {
    setInput(i => i);
    if (!conn) return;
    conn.send({ __type: 'typing' });
  }

  return (
    <div className="chatWrap">
      <div className="roomBar">
        <div>
          <div className="roomId">Room: {roomId}</div>
          <div className="status">{status}</div>
        </div>
        {role === 'host' && inviteUrl && (
          <button className="secondary" onClick={() => navigator.clipboard.writeText(inviteUrl)}>Copy invite link</button>
        )}
      </div>

      <div className="messages">
        {messages.map(m => (
          <div key={m.id} className={classNames('msg', m.author === 'me' ? 'me' : 'them', m.kind === 'system' && 'system', m.kind === 'typing' && 'typing')}>
            {m.kind !== 'system' && <div className="bubble">{m.text}</div>}
            {m.kind === 'system' && <div className="systemText">{m.text}</div>}
            {m.kind !== 'system' && <div className="ts">{formatTime(m.ts)}</div>}
          </div>
        ))}
        <div ref={listEndRef} />
      </div>

      <form className="composer" onSubmit={(e) => { e.preventDefault(); sendMessage(); }}>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onInput={onTyping}
          placeholder={conn ? 'Type a message' : 'Waiting for connection...'}
          disabled={!conn}
        />
        <button type="submit" className="primary" disabled={!conn || !input.trim()}>Send</button>
      </form>
    </div>
  );
}
