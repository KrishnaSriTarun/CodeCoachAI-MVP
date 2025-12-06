# CodeQuest - AI-Powered Coding Practice Platform

## Overview
CodeQuest is a web-based coding practice platform where users solve AI-generated coding challenges. The platform supports Python, JavaScript, and Java, with problems that progress from basic to advanced levels. Users write code in a built-in Monaco editor, execute it via the Piston API, and receive AI-powered feedback with an XP-based progression system.

## Features
- **AI-Generated Problems**: Dynamic coding challenges at easy, medium, and hard difficulty levels
- **User Accounts**: Persistent progress with Replit Auth
- **XP & Leveling**: Earn XP for solving problems, track progress across sessions
- **Submission History**: Review past attempts with detailed test results and AI feedback
- **Leaderboard**: Weekly and all-time rankings by XP
- **AI Hints**: Progressive hints (3 levels) for stuck users, costs XP
- **Collaborative Coding**: Real-time pair programming with WebSocket sync

## Project Structure
```
├── client/                  # React frontend
│   ├── src/
│   │   ├── components/      # UI components
│   │   │   ├── code-editor.tsx      # Monaco editor wrapper
│   │   │   ├── editor-toolbar.tsx   # Run/Submit/New problem buttons
│   │   │   ├── feedback-panel.tsx   # AI feedback modal
│   │   │   ├── navbar.tsx           # Top navigation with XP
│   │   │   ├── output-console.tsx   # Execution output
│   │   │   ├── problem-panel.tsx    # Problem description + hints
│   │   │   ├── theme-provider.tsx   # Dark/light mode
│   │   │   └── theme-toggle.tsx     # Theme switch button
│   │   ├── hooks/
│   │   │   ├── useAuth.ts           # Replit Auth hook
│   │   │   ├── useCollabSession.ts  # WebSocket collaboration hook
│   │   │   └── use-toast.ts         # Toast notifications
│   │   ├── pages/
│   │   │   ├── landing-page.tsx     # Landing for unauthenticated users
│   │   │   ├── coding-page.tsx      # Main coding interface
│   │   │   ├── submissions-page.tsx # Submission history list
│   │   │   ├── submission-detail-page.tsx # Individual submission details
│   │   │   ├── leaderboard-page.tsx # XP rankings
│   │   │   ├── collab-lobby-page.tsx # Create/join collaboration sessions
│   │   │   └── collab-page.tsx      # Collaborative coding interface
│   │   └── App.tsx
│   └── index.html
├── server/                  # Express backend
│   ├── anthropic.ts         # AI integration for questions/feedback/hints
│   ├── piston.ts            # Code execution via Piston API
│   ├── routes.ts            # REST API endpoints
│   ├── websocket.ts         # WebSocket server for collaboration
│   ├── storage.ts           # Database operations
│   └── db.ts                # Drizzle ORM setup
└── shared/
    └── schema.ts            # Shared types, schemas, and tables
```

## Tech Stack
- **Frontend**: React, TypeScript, Tailwind CSS, Shadcn UI, Monaco Editor
- **Backend**: Express.js, TypeScript, WebSocket (ws)
- **Database**: PostgreSQL with Drizzle ORM
- **AI**: Anthropic Claude (via Replit AI Integrations)
- **Code Execution**: Piston API (public code execution service)
- **Auth**: Replit Auth (OIDC)
- **State Management**: TanStack Query

## API Endpoints

### Authentication
- `GET /api/auth/user` - Get current user info
- `GET /api/login` - Initiate login with Replit Auth
- `GET /api/logout` - Log out

### Questions
- `POST /api/questions/generate` - Generate AI coding question
- `GET /api/questions` - List all questions
- `GET /api/questions/:id` - Get specific question

### Code Execution
- `POST /api/code/execute` - Run code with examples
- `POST /api/code/submit` - Submit solution for evaluation

### Submissions
- `GET /api/submissions` - Get user's submission history
- `GET /api/submissions/:id` - Get specific submission details

### AI Hints
- `POST /api/hints` - Request a hint (costs XP)
  - Level 1: 5 XP - General approach
  - Level 2: 10 XP - Specific guidance
  - Level 3: 15 XP - Detailed solution

### Leaderboard
- `GET /api/leaderboard?filter=all|weekly` - Get rankings

### Collaboration
- `POST /api/collab/sessions` - Create new session
- `GET /api/collab/sessions/:id` - Get session info
- `WebSocket /ws` - Real-time code sync

## Database Tables
- `users` - User accounts with XP, level, streak
- `sessions` - Replit Auth session storage
- `submissions` - Code submission history with test results
- `collab_sessions` - Collaboration session metadata
- `collab_session_participants` - Active participants in sessions

## XP System
- Easy problems: 10 XP
- Medium problems: 25 XP
- Hard problems: 50 XP
- Perfect solution bonus: +15 XP
- Level up every 100 XP
- Hints cost XP (5/10/15 per level)

## Keyboard Shortcuts
- `Ctrl/Cmd + Enter`: Run code
- `Ctrl/Cmd + Shift + Enter`: Submit solution

## Design System
- Primary: #0070F3 (Next.js blue)
- Success: #22C55E (green)
- Warning: #F59E0B (amber)
- Editor: #1E1E1E (VS Code dark)
- Fonts: Inter (UI), JetBrains Mono (code)

## Recent Changes (December 2025)
- User accounts with Replit Auth integration
- PostgreSQL database for persistent progress
- Submission history with detailed test results
- Leaderboard with weekly/all-time filters
- AI hints system with XP cost
- Collaborative coding via WebSocket
