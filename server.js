import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import path from "path";
import { fileURLToPath } from "url";

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, { cors: { origin: "*" } });
const PORT = process.env.PORT || 3001;
const rooms = new Map();
const __dirname = path.dirname(fileURLToPath(import.meta.url));

const questions = [
  "What is my ideal date: a movie night or a sunset walk?",
  "Which snack would I pick first?",
  "What always makes me smile?",
  "Where would I love us to travel together?",
  "What is my most-used phrase?",
  "What is one thing I never get bored of?",
  "Who is more likely to fall asleep during a movie?",
  "What would my perfect lazy Sunday look like?"
];
const choices = [
  ["Beach sunset 🌅", "Cozy movie night 🍿"],
  ["Pizza date 🍕", "Ice cream date 🍦"],
  ["A surprise letter 💌", "A surprise gift 🎁"],
  ["Mountains 🏔️", "A cute city café ☕"],
  ["Call all night ☎️", "Text all day 💬"],
  ["Matching outfits 🎀", "Matching bracelets 💗"]
];
const challenges = [
  "Give your person a 10-second compliment 💌",
  "Send your cutest selfie 📸",
  "Describe your first impression of each other 🥹",
  "Plan your dream date in 3 sentences 🌷",
  "Say one thing you appreciate about them 💗",
  "Do your best heart pose for the camera 🫶",
  "Share a song that reminds you of them 🎶",
  "Tell them your favorite little memory together ✨"
];

function freshRoom(code, host) {
  return {
    code,
    players: [{ id: host.id, name: host.name, mark: "💗" }],
    hostId: host.id,
    game: "home",
    scores: {},
    turn: 0,
    tic: Array(9).fill(""),
    ticWinner: "",
    ticMessage: "Dudu goes first! (X)",
    prompt: "",
    answers: {},
    wheelResult: "",
    questionIndex: 0,
    currentChoice: null,
    choiceVotes: {},
    lastAction: "Your little room is ready. Invite your person! ♡"
  };
}
function publicRoom(room) {
  return room;
}
function sendRoom(code) {
  const room = rooms.get(code);
  if (room) io.to(code).emit("room:update", publicRoom(room));
}

io.on("connection", socket => {
  socket.on("room:create", ({ name }, callback) => {
    const code = Math.random().toString(36).slice(2, 7).toUpperCase();
    const room = freshRoom(code, { id: socket.id, name: String(name || "Dudu").slice(0, 18) });
    rooms.set(code, room);
    socket.join(code);
    callback?.({ ok: true, code, room });
    sendRoom(code);
  });

  socket.on("room:join", ({ code, name }, callback) => {
    code = String(code || "").toUpperCase().trim();
    const room = rooms.get(code);
    if (!room) return callback?.({ ok: false, error: "That room link is expired or doesn't exist. Ask your person to create a new one." });
    const existing = room.players.find(p => p.id === socket.id);
    if (!existing && room.players.length >= 2) {
      const sameName = room.players.find(p => p.name.toLowerCase() === String(name || "").toLowerCase());
      if (!sameName) return callback?.({ ok: false, error: "This room already has two players. 💗" });
    }
    if (!existing && room.players.length < 2) {
      room.players.push({ id: socket.id, name: String(name || "Susu").slice(0, 18), mark: "💞" });
      room.scores[socket.id] = room.scores[socket.id] || 0;
    }
    socket.join(code);
    callback?.({ ok: true, code, room });
    sendRoom(code);
  });

  socket.on("room:rejoin", ({ code, name }, callback) => {
    const room = rooms.get(String(code || "").toUpperCase());
    if (!room) return callback?.({ ok: false });
    let player = room.players.find(p => p.id === socket.id);
    if (!player) {
      player = room.players.find(p => p.name === name) || null;
      if (player) player.id = socket.id;
      else if (room.players.length < 2) {
        player = { id: socket.id, name: String(name || "Player").slice(0, 18), mark: "💞" };
        room.players.push(player);
      }
    }
    if (!player) return callback?.({ ok: false });
    socket.join(room.code);
    callback?.({ ok: true, room });
    sendRoom(room.code);
  });

  socket.on("game:select", ({ code, game }) => {
    const room = rooms.get(code);
    if (!room || !room.players.some(p => p.id === socket.id)) return;
    room.game = game;
    room.lastAction = "Let's play! ♡";
    sendRoom(code);
  });

  socket.on("tic:move", ({ code, index }) => {
    const room = rooms.get(code);
    if (!room || room.game !== "tic" || room.ticWinner || room.tic[index] || room.players.length < 2) return;
    const playerIndex = room.players.findIndex(p => p.id === socket.id);
    if (playerIndex !== room.turn) return;
    room.tic[index] = playerIndex === 0 ? "X" : "O";
    const lines = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
    const line = lines.find(([a,b,c]) => room.tic[a] && room.tic[a] === room.tic[b] && room.tic[a] === room.tic[c]);
    if (line) {
      room.ticWinner = room.tic[line[0]];
      room.scores[socket.id] = (room.scores[socket.id] || 0) + 2;
      room.ticMessage = `${room.players[playerIndex].name} wins! +2 love points 💗`;
    } else if (room.tic.every(Boolean)) {
      room.ticWinner = "draw";
      room.ticMessage = "A draw! Still a perfect match. 💞";
    } else {
      room.turn = 1 - room.turn;
      room.ticMessage = `${room.players[room.turn].name}'s turn`;
    }
    sendRoom(code);
  });

  socket.on("tic:reset", ({ code }) => {
    const room = rooms.get(code);
    if (!room || !room.players.some(p => p.id === socket.id)) return;
    room.tic = Array(9).fill("");
    room.ticWinner = "";
    room.turn = 0;
    room.ticMessage = `${room.players[0]?.name || "Player"} goes first! (X)`;
    sendRoom(code);
  });

  socket.on("choice:vote", ({ code, choice }) => {
    const room = rooms.get(code);
    if (!room || !room.players.some(p => p.id === socket.id) || ![0,1].includes(choice)) return;
    room.choiceVotes[socket.id] = choice;
    if (room.players.every(p => room.choiceVotes[p.id] !== undefined)) {
      const vals = room.players.map(p => room.choiceVotes[p.id]);
      room.lastAction = vals[0] === vals[1] ? "MATCH! Same taste, same heart. +2 points each 💗" : "Opposites attract! Cute answers, both of you 💞";
      if (vals[0] === vals[1]) room.players.forEach(p => room.scores[p.id] = (room.scores[p.id] || 0) + 2);
      room.currentChoice = null;
      room.choiceVotes = {};
    }
    sendRoom(code);
  });

  socket.on("choice:next", ({ code }) => {
    const room = rooms.get(code);
    if (!room || !room.players.some(p => p.id === socket.id)) return;
    room.currentChoice = Math.floor(Math.random() * choices.length);
    room.choiceVotes = {};
    room.lastAction = "Pick your answer! Don't peek at theirs 👀";
    sendRoom(code);
  });

  socket.on("quiz:answer", ({ code, answer }) => {
    const room = rooms.get(code);
    if (!room || !room.players.some(p => p.id === socket.id)) return;
    room.answers[socket.id] = String(answer || "").slice(0, 100);
    if (room.players.every(p => room.answers[p.id] !== undefined)) {
      room.lastAction = "Both answers are in! Read them out loud and give each other a point if they made you smile. 💌";
    }
    sendRoom(code);
  });

  socket.on("quiz:next", ({ code }) => {
    const room = rooms.get(code);
    if (!room || !room.players.some(p => p.id === socket.id)) return;
    room.questionIndex = (room.questionIndex + 1) % questions.length;
    room.answers = {};
    room.lastAction = "New question! Answer honestly 💗";
    sendRoom(code);
  });

  socket.on("wheel:spin", ({ code }) => {
    const room = rooms.get(code);
    if (!room || !room.players.some(p => p.id === socket.id)) return;
    room.wheelResult = challenges[Math.floor(Math.random() * challenges.length)];
    room.lastAction = `${room.players.find(p => p.id === socket.id)?.name || "Someone"} spun the love wheel!`;
    sendRoom(code);
  });

  socket.on("score:add", ({ code, amount }) => {
    const room = rooms.get(code);
    if (!room || !room.players.some(p => p.id === socket.id)) return;
    room.scores[socket.id] = Math.max(0, (room.scores[socket.id] || 0) + Math.max(-5, Math.min(5, Number(amount) || 0)));
    sendRoom(code);
  });

  socket.on("room:leave", ({ code }) => {
    socket.leave(code);
  });
});

app.use(express.static(path.join(__dirname, "dist")));
app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "dist", "index.html"), err => {
    if (err) res.status(404).send("Build the app first with npm run build.");
  });
});
httpServer.listen(PORT, () => console.log(`Lovebug Arcade running on ${PORT}`));