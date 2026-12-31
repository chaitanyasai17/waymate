# WayMate

Intercity carpooling across India backed by a mutual 50% escrow deposit.

## Features
- **Mutual Escrow Deposits**: Both passenger and driver lock a 50% security deposit before a booking confirms.
- **Deposit State Machine**: Completion, passenger no-show penalties, 24h+ free cancellation, emergency driver cancellation, and admin dispute resolution with audit logs.
- **Dashboards**: Dedicated Passenger, Driver (verification + ride publishing + earnings/escrow), and Admin (disputes + driver verification) panels.
- **Live Trip Tracking**: Simulated route progress, ETA, and speed tracker for confirmed bookings.
- **Multi-language UI**: 27 languages including English and 22 Indian languages.

## Stack
- **Frontend**: React 19, Vite 8, Tailwind CSS v4, React Router 6, Lucide Icons
- **Backend**: Express 4, SQLite3, JWT, bcryptjs
- **UI Typography & Palette**: Warm paper neutral ramp, highway forest green (`#164e3b`), Newsreader display serif, Instrument Sans, and IBM Plex Mono (tabular numerals)

## Run Locally
```bash
npm run install:all
npm run dev
```

Frontend runs via Vite with `/api` proxied to `http://localhost:5001` (or set `PORT` in `backend/.env`).

## Tests
```bash
npm test
```
Runs Jest unit tests against an isolated `:memory:` SQLite database.

## Credits
UI refined using [unslop](https://github.com/heydamir/unslop) by Damir Sokolovsky ([@heydamir](https://x.com/heydamir)), licensed under CC BY 4.0.
