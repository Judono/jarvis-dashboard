import { NextRequest, NextResponse } from 'next/server';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

interface Project {
  name: string;
  repo: string;
  branch: string;
  lastDeploy: string;
  status: 'running' | 'building' | 'error' | 'idle';
  type: 'frontend' | 'backend';
  platform: 'vercel' | 'railway' | 'render' | 'local';
  url?: string;
}

interface PM2Process {
  name: string;
  status: string;
  uptime: string;
  cpu: string;
  memory: string;
}

export async function GET(req: NextRequest) {
  try {
    // Get PM2 status
    let pm2Processes: PM2Process[] = [];
    try {
      const { stdout: pm2Output } = await execAsync('pm2 jlist 2>/dev/null || echo "[]"', {
        env: { ...process.env, PATH: '/home/clawd/.npm-global/bin:/usr/local/bin:/usr/bin:/bin' }
      });
      const pm2Data = JSON.parse(pm2Output || '[]');
      pm2Processes = pm2Data.map((p: any) => ({
        name: p.name,
        status: p.pm2_env?.status || 'unknown',
        uptime: formatUptime(p.pm2_env?.pm_uptime),
        cpu: `${p.monit?.cpu || 0}%`,
        memory: formatBytes(p.monit?.memory || 0),
      }));
    } catch (e) {
      console.error('PM2 fetch error:', e);
    }

    // Get GitHub repo status
    let projects: Project[] = [];
    try {
      // List repos from projects directory
      const { stdout: reposOutput } = await execAsync(
        'ls -1 /home/clawd/projects/ 2>/dev/null | head -20'
      );
      const repoNames = reposOutput.trim().split('\n').filter(Boolean);
      
      for (const repoName of repoNames) {
        const repoPath = `/home/clawd/projects/${repoName}`;
        try {
          // Get git info
          const { stdout: branchOutput } = await execAsync(
            `git rev-parse --abbrev-ref HEAD 2>/dev/null || echo "main"`,
            { cwd: repoPath }
          );
          const branch = branchOutput.trim();
          
          const { stdout: lastCommitOutput } = await execAsync(
            `git log -1 --format=%cd --date=short 2>/dev/null || echo "2026-01-28"`,
            { cwd: repoPath }
          );
          const lastDeploy = lastCommitOutput.trim();

          // Detect project type
          const type = repoName.includes('frontend') || repoName.includes('webapp') 
            ? 'frontend' 
            : 'backend';
          
          // Detect platform from git remotes or config
          let platform: Project['platform'] = 'local';
          try {
            const { stdout: remoteOutput } = await execAsync(
              `git remote -v 2>/dev/null || echo ""`,
              { cwd: repoPath }
            );
            if (remoteOutput.includes('vercel')) platform = 'vercel';
            else if (remoteOutput.includes('railway')) platform = 'railway';
            else if (repoName.includes('sihulu') || repoName.includes('pjt')) {
              // Default based on naming convention
              platform = type === 'frontend' ? 'vercel' : 'railway';
            }
          } catch (e) {}

          // Check if running in PM2
          const pm2Process = pm2Processes.find(p => 
            p.name.toLowerCase().includes(repoName.toLowerCase())
          );
          
          projects.push({
            name: repoName.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
            repo: repoName,
            branch,
            lastDeploy,
            status: pm2Process?.status === 'online' ? 'running' : 'idle',
            type,
            platform,
          });
        } catch (e) {
          // Skip repos we can't read
        }
      }
    } catch (e) {
      console.error('GitHub/repo fetch error:', e);
    }

    // Fallback to static list if no repos found
    if (projects.length === 0) {
      projects = [
        { name: 'Sihulu Webapp', repo: 'sihulu-webapp', branch: 'main', lastDeploy: '2026-01-28', status: 'running', type: 'frontend', platform: 'vercel' },
        { name: 'Sihulu Backend', repo: 'sihulu-backend', branch: 'main', lastDeploy: '2026-01-28', status: 'running', type: 'backend', platform: 'railway' },
        { name: 'PJT Akunting Frontend', repo: 'pjt-akunting-frontend', branch: 'main', lastDeploy: '2026-01-27', status: 'running', type: 'frontend', platform: 'vercel' },
        { name: 'PJT Akunting Backend', repo: 'pjt-akunting-backend', branch: 'main', lastDeploy: '2026-01-27', status: 'running', type: 'backend', platform: 'railway' },
      ];
    }

    return NextResponse.json({
      pm2: pm2Processes,
      projects,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Error fetching status:', error);
    return NextResponse.json({ error: 'Failed to fetch status' }, { status: 500 });
  }
}

function formatUptime(timestamp: number): string {
  if (!timestamp) return '0s';
  const diff = Date.now() - timestamp;
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
}

function formatBytes(bytes: number): string {
  const mb = bytes / (1024 * 1024);
  return `${mb.toFixed(1)}mb`;
}