# Frontend Mapping and Socket Contract

## REST Setup Flows
- `POST /api/v1/auth/login` -> `Login.tsx`
- `POST /api/v1/tournaments` and `PATCH /api/v1/tournaments/:id/status` -> `NewTournament.tsx`, `AdminControl.tsx`
- `POST /api/v1/athletes`, `POST /api/v1/clubs`, `POST /api/v1/registrations` -> registration forms
- `POST /api/v1/matches`, `POST /api/v1/brackets/generate` -> tournament setup
- `POST /api/v1/scheduling/mat-queue` + `PATCH /api/v1/scheduling/mat-queue/:id` -> admin scheduling UI

## Socket.IO Join Rooms
- `join:tournament` payload: `{ tournamentId }`
- `join:match` payload: `{ matchId }`
- `join:mat` payload: `{ matNumber }`

## Live Events (Backend -> Frontend)
- `match:start`
- `match:updateScore`
- `match:pause`
- `match:end`
- `bracket:update`
- `tournament:updateStatus`
- `athlete:checkin`
- `referee:decision`

## Recommended Frontend Binding
- `LiveHub.tsx`: subscribe to `tournament:*` room and listen to `bracket:update`, `tournament:updateStatus`
- `LiveScoreboard.tsx` and `MatchCard.tsx`: subscribe to `match:*` and `mat:*` for `match:*` events
- `TournamentDetails.tsx`: render bracket refresh on `bracket:update`
- `AdminControl.tsx`: trigger match state transitions and queue operations

## Match Update Payload
```json
{
  "tournamentId": "string",
  "matchId": "string",
  "matNumber": 1,
  "status": "Live",
  "scoreA": 3,
  "scoreB": 2,
  "penaltiesA": 0,
  "penaltiesB": 1,
  "round": 1,
  "timerMs": 93000,
  "winnerId": "optional-string"
}
```
