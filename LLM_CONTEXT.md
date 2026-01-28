# LLM Context: Jarvis Dashboard

> This document provides complete context for AI assistants working on the Jarvis Dashboard project.

## Project Identity

**Name**: Jarvis Dashboard  
**Type**: Personal AI Assistant Control Center  
**Owner**: R J (@jd0n0 / Judono on GitHub)  
**Purpose**: Monitor AI usage, manage software projects, track tasks  
**Created**: January 28, 2026  
**Built By**: Jarvis (AI Assistant)

## Owner Context

**Who is the owner?**
- Name: R J ( prefers "Robert")
- Location: Bandung, Indonesia (UTC+7)
- Telegram: @jd0n0
- GitHub: Judono
- Business: Runs PT Alpha Jaya Inovasi (software house)

**What does he do?**
- Manages multiple software projects for clients
- Uses AI assistants (Clawdbot + Jarvis) for development
- Needs visibility into AI costs and project status
- Wants to track daily tasks across different projects

**What projects does he manage?**
1. **Sihulu** - Water management system for Perum Jasa Tirta II
   - Backend: Node.js/Fastify + PostgreSQL + Redis
   - Frontend: Next.js + shadcn/ui
   - Mobile: React Native/Expo

2. **PJT Akunting** - Financial document automation
   - Backend: Node.js/Fastify + PostgreSQL
   - Frontend: Next.js + shadcn/ui
   - Storage: Cloudflare R2

## Technical Architecture

### Frontend (Next.js 15)
```
src/app/
├── page.tsx              # Main dashboard UI (all tabs)
├── layout.tsx            # Root layout with fonts
├── globals.css           # Tailwind + custom utilities
└── api/                  # API routes
    ├── usage/            # GET - Returns session usage
    ├── status/           # GET - Returns PM2 + Git status
    ├── tasks/            # GET/POST/PUT/DELETE - Task CRUD
    ├── tasks/auto/       # POST - Auto-logging
    └── tokenize/         # GET/POST - Token estimation
```

### Data Persistence
- **Tasks**: JSON file at `/data/tasks.json`
- **Usage Stats**: JSON file at `/public/usage.json` (updated by cron)
- **No Database**: Uses filesystem for simplicity

### External Integrations
1. **Clawdbot Status**: `clawdbot status --json` for session data
2. **PM2**: `pm2 jlist` for process monitoring
3. **Git**: Local repo scanning in `/home/clawd/projects/`
4. **Moonshot API**: Token estimation endpoint

### Cron Jobs
```bash
# Update usage stats every 2 minutes
*/2 * * * * /home/clawd/dashboard/scripts/update-usage.sh
```

## Key Features & Logic

### 1. Usage Tracking
**File**: `scripts/update-usage.sh`  
**Logic**:
- Runs `clawdbot status --json` to get session data
- Calculates cost using Kimi K2.5 pricing:
  - Input Cache Hit: $0.10 / 1M tokens (80% of input assumed cached)
  - Input Cache Miss: $0.60 / 1M tokens
  - Output: $3.00 / 1M tokens
- Writes to `/public/usage.json`

**API Route**: `src/app/api/usage/route.ts`  
- Simply reads the JSON file and returns it
- Fallback values if file missing

### 2. Kanban Board
**File**: `src/app/page.tsx` (Tasks tab section)  
**Components**:
- `KanbanColumn`: Renders a column with tasks
- Tasks have: id, title, status, project, createdAt
- Status values: 'pending' | 'in-progress' | 'completed'

**Mobile Behavior**:
- Horizontal scroll container
- Each column is 85vw width on mobile
- Snap scrolling between columns
- Touch-friendly buttons (always visible on mobile)

**Auto-logging**:
- Endpoint: `/api/tasks/auto`
- Usage: `log-task.sh <action> <description> [project]`
- Actions: started, working_on, completed, fixed, deployed
- Auto-detects project from description text

### 3. Project Status
**File**: `src/app/api/status/route.ts`  
**Logic**:
- Lists directories in `/home/clawd/projects/`
- For each: git branch, last commit date
- Detects platform (Vercel/Railway) from naming
- Gets PM2 status for running processes

### 4. Token Estimator
**File**: `src/app/api/tokenize/route.ts`  
**Modes**:
- GET: Quick approximation (1 token ≈ 4 chars)
- POST: Accurate count via Moonshot API

**Component**: `TokenEstimator` in page.tsx  
- Textarea for input
- Shows token count + cost preview
- Assumes 30% output ratio for cost estimation

## Mobile Responsiveness

**Breakpoints**:
- Default: Mobile-first
- `sm:` (640px+): Small tablets
- `md:` (768px+): Tablets
- `lg:` (1024px+): Desktop

**Key Mobile Optimizations**:
```css
/* globals.css utilities */
.scrollbar-hide::-webkit-scrollbar { display: none; }
.touch-manipulation { touch-action: manipulation; }
.line-clamp-2 { -webkit-line-clamp: 2; }
```

**Navigation**: Horizontal scroll with `overflow-x-auto` and hidden scrollbar

**Kanban**: Horizontal flex with `snap-x snap-mandatory`, each column `w-[85vw]`

## Pricing Constants

Current Kimi K2.5 pricing (as of 2026-01-28):
```javascript
const PRICING = {
  inputCacheHit: 0.10,   // $0.10 per 1M tokens
  inputCacheMiss: 0.60,  // $0.60 per 1M tokens
  output: 3.00,          // $3.00 per 1M tokens
  contextWindow: 262144  // 256K tokens
};
```

Source: https://platform.moonshot.ai/docs/pricing/chat

## Common Tasks for LLMs

### Adding a New Tab
1. Add to `tabs` array in page.tsx
2. Add case in main switch statement
3. Create component or inline JSX

### Modifying the Kanban
- Task interface at top of page.tsx
- `KanbanColumn` component for layout
- Update colors in `colorStyles` object
- API routes in `/api/tasks/`

### Adding New API Endpoint
1. Create folder: `src/app/api/new-endpoint/`
2. Create `route.ts` with GET/POST handlers
3. Use `NextResponse.json()` for responses
4. Access with `fetch('/api/new-endpoint')`

### Updating Pricing
1. Edit `scripts/update-usage.sh`
2. Update `PRICING` object
3. Modify Usage tab display in page.tsx
4. Update this LLM_CONTEXT.md

### Styling Changes
- Uses Tailwind CSS
- Color scheme: Gray-950 (bg), Gray-900 (cards), Gray-800 (borders)
- Accent colors: Blue-600 (primary), Green-500 (success), Red-500 (error)

## Security Considerations

- No authentication (personal dashboard)
- API keys in environment variables
- `.secure-envs/` directory with 700 permissions
- Env files never committed to git

## Deployment Context

**Current Setup**:
- VPS: 57.128.251.237 (Ubuntu 22.04)
- Path: `/home/clawd/dashboard/`
- Port: 3456
- Process Manager: PM2
- URL: http://57.128.251.237:3456

**Build Process**:
```bash
npm run build        # Creates .next/
pm2 restart jarvis-dashboard  # Or: npm start
```

## Dependencies

```json
{
  "next": "15.1.6",
  "react": "^19.0.0",
  "typescript": "^5",
  "tailwindcss": "^3.4.1",
  "lucide-react": "^0.474.0",
  "date-fns": "^4.1.0"
}
```

## Related Files Outside Repo

- `/home/clawd/projects/` - Git repositories monitored
- `/home/clawd/.secure-envs/` - Environment variables
- `/home/clawd/.clawdbot/` - Clawdbot configuration
- `/home/clawd/clawd/` - Agent memory and context

## Owner's Preferences

- **Mobile-first**: Everything must work well on phone
- **Real-time**: Data should refresh automatically
- **Cost-aware**: Track every cent of AI usage
- **Kanban-style**: Visual task management
- **Secure**: No secrets in chat, use file-based env

## Success Metrics

- Can view dashboard on phone without horizontal scroll issues
- Token usage updates every 2 minutes automatically
- Tasks persist across sessions
- Can estimate costs before sending prompts
- All 5 projects (Sihulu + PJT Akunting) visible in Projects tab

## When Making Changes

1. **Test on mobile**: Use browser devtools mobile view
2. **Update docs**: Keep README.md and LLM_CONTEXT.md in sync
3. **Build before deploying**: `npm run build` catches TypeScript errors
4. **Restart PM2**: After build, restart the process
5. **Log tasks**: Use `/home/clawd/dashboard/scripts/log-task.sh` to track work

## Questions to Ask Owner

If unclear about requirements:
- "Which project is the priority right now?"
- "Do you want me to add feature X to the dashboard?"
- "Should I push these changes to GitHub?"
- "Is the mobile view working well for you?"

## Git Workflow

```bash
# Make changes
git add .
git commit -m "feat: description"
git push origin main

# If behind remote
git pull origin main --rebase
```

## Emergency Contacts

- Owner: @jd0n0 (Telegram)
- Dashboard URL: http://57.128.251.237:3456
- Server: VPS at 57.128.251.237
- PM2: `pm2 logs jarvis-dashboard` for errors
