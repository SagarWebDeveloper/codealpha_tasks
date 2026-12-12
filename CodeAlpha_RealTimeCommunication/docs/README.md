# MeetSphere — Documentation

Screenshots and demo notes live here. Add the screenshot images before submitting.

## Screenshots

Suggested files:

| Screen | Suggested file |
| --- | --- |
| Lobby / authentication | `screenshots/auth.png` |
| Create / join room | `screenshots/lobby.png` |
| Two-party video call | `screenshots/call.png` |
| Multi-party grid | `screenshots/multi-party.png` |
| Screen sharing | `screenshots/screen-share.png` |
| Shared whiteboard | `screenshots/whiteboard.png` |
| In-call chat | `screenshots/chat.png` |
| Encrypted file transfer | `screenshots/file-transfer.png` |

Place the images in `docs/screenshots/` and update the paths above if you rename them.

## Notes

- There is no seed script. Register a new account from the lobby; with no `MONGO_URI`
  configured, users and rooms are kept in memory and reset when the server restarts.
- Camera, microphone, and screen capture require a secure context. `http://localhost`
  works for local demos; remote access needs HTTPS.
- Use two browsers (or an incognito window) to join the same room as two users.
- Optional MongoDB persistence and TURN are configured through environment variables;
  see the root `README.md` under "Configuration".
