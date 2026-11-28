# Lovebug Arcade 🎀

A cute, two-player, real-time game room for Dudu and Susu. It includes:
- Invite links with room codes
- This or That (simultaneous choices)
- How Well Do You Know Me? (shared questions and answers)
- Tic Tac Toe (turn-based)
- Love Wheel (random cute challenges)
- Shared score counter

## 1. Install

Install Node.js (LTS) from https://nodejs.org, then open this folder in VS Code.

In the VS Code terminal run:

```bash
npm install
npm run dev
```

Open the Vite address shown in the terminal (usually http://localhost:5173).

## 2. Test multiplayer

The local address only works on your computer. To test two players on one computer, open the same address in two browser windows. For your boyfriend to join from another location, deploy the app first (next section).

## 3. Publish it so you can share an invite link

The easiest beginner-friendly option is Render:

1. Create a GitHub account if needed and create a new repository named `lovebug-arcade`.
2. Upload the contents of this folder to that repository.
3. Sign in at https://render.com and choose **New → Web Service**.
4. Connect your GitHub repository.
5. Set **Build Command** to `npm install && npm run build`.
6. Set **Start Command** to `npm start`.
7. Choose the Free instance if available, then deploy.
8. Render gives you a public URL such as `https://your-app.onrender.com`.

Open the public URL, create a room, and copy the invite link. Send that full link to your boyfriend. He opens it on his phone or laptop and joins the same room.

Note: free hosting may sleep when inactive, so the first visit can take a little time to wake up. Rooms are kept in server memory; if the server restarts or sleeps, an old room link may expire. Create a new room if that happens.

## 4. Customize names

The landing page defaults to Dudu and Susu. You can edit the names in `src/main.jsx` if you want different defaults.

## Project structure

```text
lovebug-arcade/
├── server.js
├── package.json
├── index.html
├── vite.config.js
└── src/
    ├── main.jsx
    └── style.css
```

## Important

This starter is designed for a private, casual two-player game. It does not require passwords or collect payment details. Anyone with the invite link can join while the room exists, so only share it with your intended person. The room state is temporary and resets when the server restarts.
# lovebug-arcade
