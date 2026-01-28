# Jarvis Dashboard

A comprehensive Next.js dashboard for monitoring AI usage, managing projects, tracking tasks (Kanban board), and overseeing development operations.

## Overview

Jarvis Dashboard is a personal control center designed for managing multiple software projects, tracking AI token usage and costs, and organizing daily tasks. It integrates with Clawdbot session data, GitHub repositories, PM2 processes, and provides real-time metrics.

## Features

### 📊 Usage Monitoring
- **Live Token Tracking**: Real-time token usage from Clawdbot sessions
- **Cost Calculation**: Automatic cost estimation based on Kimi K2.5 pricing
  - Input (Cache Hit): $0.10 / 1M tokens
  - Input (Cache Miss): $0.60 / 1M tokens
  - Output: $3.00 / 1M tokens
- **Token Estimator**: Tool to estimate token count and cost before sending prompts (uses Moonshot API)
- **Session Analytics**: Messages count, active time, model information

### 📋 Task Management (Kanban Board)
- **3-Column Kanban**: To Do → In Progress → Done
- **Swipeable on Mobile**: Horizontal scroll with snap points
- **Auto-logging API**: Programmatic task creation via `/api/tasks/auto`
- **Project Organization**: Categorize tasks by project (Jarvis, Sihulu, PJT Akunting, etc.)
- **Quick Actions**: Move tasks between columns, delete with hover/long-press

### 🚀 Project Management
- **Git Repository Tracking**: Auto-detects repos in `/home/clawd/projects/`
- **Real-time Status**: Shows branch, last deploy, platform (Vercel/Railway)
- **PM2 Integration**: Live process monitoring (CPU, memory, uptime)

### 🖥️ Dev Server Management
- **PM2 Process Monitor**: View running processes with metrics
- **Quick Templates**: Access to project scaffolding scripts
- **Live Logs**: Real-time log streaming capability

## Architecture

```
jarvis-dashboard/
├── src/
│   └── app/
│       ├── api/
│       │   ├── status/           # PM2 + Git status
│       │   ├── usage/            # Token usage from clawdbot
│       │   ├── tasks/            # CRUD for kanban tasks
│       │   ├── tasks/auto/       # Auto-logging endpoint
│       │   └── tokenize/         # Moonshot API token estimation
│       ├── page.tsx              # Main dashboard UI
│       ├── layout.tsx
│       └── globals.css
├── data/
│   └── tasks.json               # Task persistence
├── scripts/
│   ├── update-usage.sh          # Cron job for usage updates
│   └── log-task.sh              # CLI task logging
├── public/
│   └── usage.json               # Cached usage data
└── pm2.config.js               # PM2 configuration
```

## API Endpoints

### GET /api/usage
Returns current session usage stats:
```json
{
  "totalTokens": 59690,
  "totalCost": 0.026669,
  "messagesSent": 130,
  "activeTime": "0m",
  "model": "kimi-k2.5",
  "pricing": { "inputCacheHit": 0.1, "inputCacheMiss": 0.6, "output": 3.0 },
  "breakdown": { "inputTokens": 59314, "outputTokens": 376, ... }
}
```

### GET /api/status
Returns projects and PM2 status:
```json
{
  "pm2": [{ "name": "jarvis-dashboard", "status": "online", "cpu": "0.2%", ... }],
  "projects": [{ "name": "Sihulu Backend", "branch": "main", "status": "running", ... }]
}
```

### GET/POST /api/tasks
CRUD operations for kanban tasks.

### POST /api/tasks/auto
Auto-log tasks from CLI/scripts:
```bash
curl -X POST /api/tasks/auto \
  -d '{"action":"completed","description":"Fixed auth bug","project":"Sihulu"}'
```

### GET /api/tokenize?text=...
Quick token estimation (approximation).

### POST /api/tokenize
Accurate token count using Moonshot API:
```bash
curl -X POST /api/tokenize \
  -d '{"model":"kimi-k2.5","messages":[{"role":"user","content":"Hello"}]}'
```

## Tech Stack

- **Framework**: Next.js 15 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **UI Components**: Lucide React (icons), date-fns (formatting)
- **Process Management**: PM2
- **APIs**: Moonshot AI (token estimation)
- **Authentication**: None (local dashboard)

## Environment Variables

Optional - for enhanced features:
```env
MOONSHOT_API_KEY=sk-...  # For accurate token estimation
```

## Installation

```bash
# Clone repository
git clone https://github.com/Judono/jarvis-dashboard.git
cd jarvis-dashboard

# Install dependencies
npm install

# Build for production
npm run build

# Start with PM2
pm2 start pm2.config.js
# or
npm start
```

## Development

```bash
npm run dev
# Opens on http://localhost:3456 (or PORT env)
```

## Deployment

### VPS (Current Setup)
```bash
# Build
npm run build

# Start with PM2
pm2 start pm2.config.js --name jarvis-dashboard

# Setup auto-start on boot
pm2 save
pm2 startup
```

### Vercel (Alternative)
```bash
vercel --prod
```

## Mobile Support

The dashboard is fully responsive with mobile-optimized features:
- Horizontal scrollable navigation
- Swipeable Kanban columns (snap scrolling)
- Touch-friendly buttons (larger hit areas)
- Compact stat cards
- Responsive grids (2 cols mobile → 4 cols desktop)

## Cron Jobs

Update usage stats every 2 minutes:
```bash
crontab -e
# Add: */2 * * * * /home/clawd/dashboard/scripts/update-usage.sh
```

## CLI Integration

Auto-log tasks from command line:
```bash
# Add to bashrc
alias log-task='/home/clawd/dashboard/scripts/log-task.sh'

# Usage
log-task "completed" "Fixed critical bug" "Sihulu"
log-task "working_on" "Building new feature" "Jarvis"
```

## Project Context for LLMs

This dashboard was built as a personal assistant control center. It connects to:
- **Clawdbot**: AI assistant framework (provides session data)
- **GitHub**: Source code management
- **PM2**: Process management
- **Sihulu**: Water management system (client project)
- **PJT Akunting**: Financial document system (client project)

The dashboard owner manages multiple software projects and needs:
1. Visibility into AI usage costs
2. Task tracking across projects
3. Quick access to deployment tools
4. Development environment monitoring

## Related Projects

- [Sihulu Backend](https://github.com/Sihulu/backend)
- [Sihulu Webapp](https://github.com/Sihulu/webapp)
- [Sihulu Mobile](https://github.com/Sihulu/mobile_app)
- [PJT Akunting Backend](https://github.com/PJT-Akunting/backend)
- [PJT Akunting Frontend](https://github.com/PJT-Akunting/frontend)

## Author

Built by Jarvis (AI Assistant) for R J (@jd0n0)

## License

Private - Personal Use Only
