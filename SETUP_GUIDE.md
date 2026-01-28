# Quick Setup Guide for LLMs

## First Time Setup

```bash
# 1. Clone the repo
git clone https://github.com/Judono/jarvis-dashboard.git
cd jarvis-dashboard

# 2. Install dependencies
npm install

# 3. Build the project
npm run build

# 4. Start development server
npm run dev
# Or for production
pm2 start pm2.config.js
```

## Making Changes

```bash
# Edit files...
nano src/app/page.tsx

# Build
npm run build

# Restart if using PM2
pm2 restart jarvis-dashboard
```

## Key Files

- `src/app/page.tsx` - Main dashboard UI
- `src/app/api/*` - API routes
- `scripts/` - Shell scripts for cron jobs
- `data/` - Task storage (JSON)

## Testing Mobile

Open Chrome DevTools → Toggle Device Toolbar → Select iPhone/Samsung

## Owner's Priorities

1. **Mobile-first** - Must work perfectly on phone
2. **Real-time data** - Usage updates, task changes
3. **Cost tracking** - Every AI token matters
4. **Kanban** - Visual task management

## When Done

```bash
git add .
git commit -m "feat: what you changed"
git push origin master
```

## Need Help?

Read `LLM_CONTEXT.md` for complete project details.
