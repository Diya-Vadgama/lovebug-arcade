import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { io } from "socket.io-client";
import "./style.css";

const socket = io();
const GAMES = [
  { id: "choice", icon: "💌", title: "This or That", desc: "Are your hearts on the same wavelength?" },
  { id: "quiz", icon: "🧸", title: "How Well Do You Know Me?", desc: "Sweet questions, sweeter answers." },
  { id: "tic", icon: "🎀", title: "Tic Tac Toe", desc: "A tiny battle for the love crown." },
  { id: "wheel", icon: "🎡", title: "Love Wheel", desc: "Spin for a cute little challenge." }
];
const QUESTIONS = [
  "What is my ideal date: a movie night or a sunset walk?",
  "Which snack would I pick first?",
  "What always makes me smile?",
  "Where would I love us to travel together?",
  "What is my most-used phrase?",
  "What is one thing I never get bored of?",
  "Who is more likely to fall asleep during a movie?",
  "What would my perfect lazy Sunday look like?"
];
const CHOICES = [
  ["Beach sunset 🌅", "Cozy movie night 🍿"],
  ["Pizza date 🍕", "Ice cream date 🍦"],
  ["A surprise letter 💌", "A surprise gift 🎁"],
  ["Mountains 🏔️", "A cute city café ☕"],
  ["Call all night ☎️", "Text all day 💬"],
  ["Matching outfits 🎀", "Matching bracelets 💗"]
];

function App() {
  const params = new URLSearchParams(window.location.search);
  const inviteCode = params.get("room") || "";
  const [name, setName] = useState(inviteCode ? "Susu" : "Dudu");
  const [room, setRoom] = useState(null);
  const [myId, setMyId] = useState(socket.id);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [answer, setAnswer] = useState("");
  const [connected, setConnected] = useState(socket.connected);

  useEffect(() => {
    const onConnect = () => { setConnected(true); setMyId(socket.id); };
    const onDisconnect = () => setConnected(false);
    const onUpdate = data => setRoom(data);
    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("room:update", onUpdate);
    if (inviteCode) {
      socket.emit("room:join", { code: inviteCode, name: "Susu" }, result => {
        if (result?.ok) setRoom(result.room);
        else setError(result?.error || "Could not join this room.");
      });
    }
    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("room:update", onUpdate);
    };
  }, []);

  const me = room?.players?.find(p => p.id === myId) || room?.players?.find(p => p.name === name);
  const partner = room?.players?.find(p => p.id !== me?.id);
  const myScore = me ? room?.scores?.[me.id] || 0 : 0;
  const partnerScore = partner ? room?.scores?.[partner.id] || 0 : 0;
  const inviteUrl = room ? `${window.location.origin}${window.location.pathname}?room=${room.code}` : "";

  function createRoom() {
    setError("");
    socket.emit("room:create", { name: name || "Dudu" }, result => {
      if (result?.ok) {
        setRoom(result.room);
        window.history.replaceState({}, "", `${window.location.pathname}?room=${result.code}`);
      } else setError("Couldn't create a room. Please try again.");
    });
  }
  function joinRoom() {
    setError("");
    const code = inviteCode || window.prompt("Enter your room code 💗");
    if (!code) return;
    socket.emit("room:join", { code, name: name || "Susu" }, result => {
      if (result?.ok) {
        setRoom(result.room);
        window.history.replaceState({}, "", `${window.location.pathname}?room=${result.code}`);
      } else setError(result?.error || "Couldn't join this room.");
    });
  }
  async function copyInvite() {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      window.prompt("Copy your invite link:", inviteUrl);
    }
  }
  function selectGame(game) { socket.emit("game:select", { code: room.code, game }); }
  function backHome() { selectGame("home"); setAnswer(""); }

  if (!room) return <main className="landing">
    <div className="floating f1">♡</div><div className="floating f2">✿</div><div className="floating f3">♡</div>
    <div className="landing-card">
      <div className="tiny-label">A PRIVATE LITTLE ARCADE</div>
      <div className="logo-bow">🎀</div>
      <h1>Lovebug <span>Arcade</span></h1>
      <p className="subtitle">Two hearts, one tiny playground.</p>
      <div className="name-field">
        <label>Your nickname</label>
        <input value={name} onChange={e => setName(e.target.value)} maxLength={18} placeholder="Your cute nickname" />
      </div>
      {inviteCode ? <button className="primary full" onClick={joinRoom}>Join your lovebug room 💗</button> :
        <button className="primary full" onClick={createRoom}>Create a room & invite him ✨</button>}
      {!inviteCode && <button className="text-button" onClick={joinRoom}>Have a room code? Join instead</button>}
      {error && <p className="error">{error}</p>}
      <div className="landing-foot">made with ♡ for Dudu & Susu</div>
    </div>
    <div className="connection">{connected ? "● connected" : "○ reconnecting..."}</div>
  </main>;

  return <main className="app-shell">
    <header className="topbar">
      <button className="brand" onClick={backHome}><span>🎀</span> Lovebug Arcade</button>
      <div className="room-pill">ROOM {room.code}</div>
      <div className="online"><i /> {room.players.length}/2 here</div>
    </header>
    <section className="welcome">
      <div>
        <div className="eyebrow">YOUR LITTLE CORNER OF THE INTERNET</div>
        <h1>Hi, {me?.name || name}! <span className="wave">♡</span></h1>
        <p>{partner ? `${partner.name} is here! Let the cuteness begin.` : "Your person is one invite away. Send them the link!"}</p>
      </div>
      <div className="scoreboard">
        <div className="score"><span>🎀</span><b>{myScore}</b><small>{me?.name || "You"}</small></div>
        <div className="score-heart">♡</div>
        <div className="score"><span>💗</span><b>{partnerScore}</b><small>{partner?.name || "Them"}</small></div>
      </div>
    </section>
    {!partner && <section className="invite-banner">
      <div className="invite-icon">💌</div>
      <div className="invite-copy"><b>Waiting for your favourite human</b><span>Send this link so they can join from anywhere.</span></div>
      <button className="primary copy" onClick={copyInvite}>{copied ? "Copied! ✓" : "Copy invite link"}</button>
    </section>}
    {room.lastAction && <div className="activity">✧ {room.lastAction}</div>}
    {room.game === "home" ? <section className="games-section">
      <div className="section-heading"><div><div className="eyebrow">PICK YOUR PLAYDATE</div><h2>What shall we play?</h2></div><span className="sparkle">✧ ✧ ✧</span></div>
      <div className="game-grid">
        {GAMES.map((g, i) => <button className={`game-card card-${i}`} key={g.id} onClick={() => selectGame(g.id)}>
          <span className="game-icon">{g.icon}</span><span className="game-title">{g.title}</span><span className="game-desc">{g.desc}</span><span className="play-link">Play together <b>↗</b></span>
        </button>)}
      </div>
      <div className="sweet-note">“Distance means so little when someone means so much.” <span>♡</span></div>
    </section> : <section className="play-area">
      <button className="back-button" onClick={backHome}>← All games</button>
      {room.game === "choice" && <div className="game-panel">
        <div className="panel-icon">💌</div><div className="eyebrow">GAME 01 · MATCH YOUR HEARTS</div><h2>This or That</h2>
        <p className="muted">Choose your favourite. Your answers will be revealed together!</p>
        {room.currentChoice === null ? <button className="primary" onClick={() => socket.emit("choice:next", { code: room.code })}>Pick a question ✨</button> : <>
          <h3 className="question">{CHOICES[room.currentChoice]?.join("  OR  ")}</h3>
          <div className="choice-grid">{CHOICES[room.currentChoice]?.map((c, i) => <button key={i} className="choice-button" onClick={() => socket.emit("choice:vote", { code: room.code, choice: i })}>{c}</button>)}</div>
          <p className="muted">{Object.keys(room.choiceVotes || {}).length}/2 answers locked in 🔒</p>
          {room.lastAction?.includes("MATCH") || room.lastAction?.includes("Opposites") ? <button className="primary" onClick={() => socket.emit("choice:next", { code: room.code })}>Next question 💗</button> : null}
        </>}
      </div>}
      {room.game === "quiz" && <div className="game-panel">
        <div className="panel-icon">🧸</div><div className="eyebrow">GAME 02 · A LITTLE MIND READING</div><h2>How Well Do You Know Me?</h2>
        <div className="question-count">QUESTION {room.questionIndex + 1} / {QUESTIONS.length}</div>
        <h3 className="question">{QUESTIONS[room.questionIndex]}</h3>
        <textarea value={answer} onChange={e => setAnswer(e.target.value)} placeholder="Type your sweet answer here..." maxLength={100}/>
        <button className="primary" onClick={() => { socket.emit("quiz:answer", { code: room.code, answer }); setAnswer(""); }}>Lock in my answer 🔐</button>
        <div className="answer-status">{room.players.filter(p => room.answers?.[p.id] !== undefined).length}/2 answers submitted</div>
        {room.players.some(p => room.answers?.[p.id] !== undefined) && <div className="answers">{room.players.map(p => room.answers?.[p.id] !== undefined && <p key={p.id}><b>{p.name}:</b> {room.answers[p.id]}</p>)}</div>}
        {room.players.every(p => room.answers?.[p.id] !== undefined) && <button className="secondary" onClick={() => socket.emit("quiz:next", { code: room.code })}>Next question →</button>}
      </div>}
      {room.game === "tic" && <div className="game-panel">
        <div className="panel-icon">🎀</div><div className="eyebrow">GAME 03 · FRIENDLY COMPETITION</div><h2>Tic Tac Toe</h2>
        <p className="muted">{room.ticMessage}</p>
        <div className="tic-grid">{room.tic.map((v, i) => <button key={i} className={`tic-cell ${v ? "filled" : ""}`} onClick={() => socket.emit("tic:move", { code: room.code, index: i })}>{v === "X" ? "🎀" : v === "O" ? "💗" : ""}</button>)}</div>
        {!partner && <p className="muted">Waiting for your opponent to join...</p>}
        {room.ticWinner && <button className="primary" onClick={() => socket.emit("tic:reset", { code: room.code })}>Play again ♡</button>}
      </div>}
      {room.game === "wheel" && <div className="game-panel">
        <div className="panel-icon wheel-icon">🎡</div><div className="eyebrow">GAME 04 · SPREAD THE LOVE</div><h2>Love Wheel</h2>
        <p className="muted">A tiny surprise challenge for your duo.</p>
        <div className="wheel-result">{room.wheelResult || "✨ Spin me for a sweet surprise ✨"}</div>
        <button className="primary" onClick={() => socket.emit("wheel:spin", { code: room.code })}>Spin the love wheel 💞</button>
      </div>}
    </section>}
    <footer>made with extra love · Dudu <span>♡</span> Susu</footer>
  </main>;
}

createRoot(document.getElementById("root")).render(<App />);