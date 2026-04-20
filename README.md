# 🔐 Anonymous SMS Bot

A full-stack web application for sending SMS messages with custom/masked sender IDs through a premium dark-themed dashboard.

## Features

- 📱 **Send Anonymous SMS** — Send messages with custom sender IDs (Alert, Private, Info, etc.)
- 📊 **Dashboard Analytics** — Real-time stats: total sent, success rate, daily messages
- 📋 **Message History** — Searchable, filterable table with pagination
- 🔐 **Authentication** — Secure JWT-based login/register system
- 🎨 **Premium UI** — Dark glassmorphism design with animated backgrounds
- 🛡️ **Security** — Helmet, CORS, rate limiting, bcrypt password hashing
- 📱 **Responsive** — Works on desktop, tablet, and mobile

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | HTML + CSS + Vanilla JS |
| Backend | Node.js + Express.js |
| Database | SQLite (better-sqlite3) |
| SMS API | Twilio |
| Auth | JWT + bcrypt |

## Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment
Copy `.env.example` to `.env` and fill in your values:
```bash
cp .env.example .env
```

Edit `.env`:
```env
PORT=3000
JWT_SECRET=your-secret-key

# Twilio (get from https://console.twilio.com)
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=your-auth-token
TWILIO_PHONE_NUMBER=+1234567890
DEFAULT_SENDER_ID=Alert
```

> **Note:** Without valid Twilio credentials, the app runs in **simulation mode** — all SMS sends are logged but not actually sent.

### 3. Start the Server
```bash
# Development (with auto-reload)
npm run dev

# Production
npm start
```

### 4. Open Dashboard
Navigate to `http://localhost:3000` in your browser.

## Setting Up Twilio

1. Sign up at [twilio.com](https://www.twilio.com)
2. Get your **Account SID** and **Auth Token** from the Console
3. Buy a phone number or set up an **Alphanumeric Sender ID**
4. Add credentials to your `.env` file

### Alphanumeric Sender IDs
Custom sender names (e.g., "Alert", "Private") are supported in 100+ countries but **not available** in the US/Canada. 

## API Endpoints

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/auth/register` | Create account | ❌ |
| POST | `/api/auth/login` | Login | ❌ |
| POST | `/api/sms/send` | Send SMS | ✅ |
| GET | `/api/messages` | Message history | ✅ |
| GET | `/api/messages/stats` | Usage stats | ✅ |

## Deployment

### Render
1. Push code to GitHub
2. Create new Web Service on [render.com](https://render.com)
3. Set environment variables
4. Deploy

### Railway
1. Connect GitHub repo on [railway.app](https://railway.app)
2. Add environment variables
3. Deploy automatically

## License

ISC
