import { NextRequest, NextResponse } from 'next/server';
import { readFile, writeFile, mkdir } from 'fs/promises';
import { join } from 'path';

const DATA_DIR = join('/home/clawd/dashboard', 'data');
const TASKS_FILE = join(DATA_DIR, 'tasks.json');
const AUTO_LOG_FILE = join(DATA_DIR, 'auto-log.json');

interface Task {
  id: string;
  title: string;
  status: 'pending' | 'in-progress' | 'completed';
  project: string;
  createdAt: string;
  updatedAt: string;
  autoLogged?: boolean;
  source?: string;
}

interface AutoLogEntry {
  id: string;
  action: string;
  description: string;
  project: string;
  timestamp: string;
  taskId?: string;
}

async function ensureDataDir() {
  try {
    await mkdir(DATA_DIR, { recursive: true });
  } catch {}
}

async function readTasks(): Promise<Task[]> {
  try {
    const data = await readFile(TASKS_FILE, 'utf-8');
    return JSON.parse(data);
  } catch {
    return [];
  }
}

async function writeTasks(tasks: Task[]) {
  await ensureDataDir();
  await writeFile(TASKS_FILE, JSON.stringify(tasks, null, 2));
}

async function readAutoLog(): Promise<AutoLogEntry[]> {
  try {
    const data = await readFile(AUTO_LOG_FILE, 'utf-8');
    return JSON.parse(data);
  } catch {
    return [];
  }
}

async function writeAutoLog(entries: AutoLogEntry[]) {
  await ensureDataDir();
  await writeFile(AUTO_LOG_FILE, JSON.stringify(entries, null, 2));
}

// Extract project from context
function detectProject(text: string): string {
  const lower = text.toLowerCase();
  if (lower.includes('sihulu')) return 'Sihulu';
  if (lower.includes('pjt') || lower.includes('akunting')) return 'PJT Akunting';
  if (lower.includes('dashboard') || lower.includes('jarvis')) return 'Jarvis';
  if (lower.includes('deploy') || lower.includes('vercel')) return 'Deployment';
  return 'General';
}

// Auto-generate task title from action
function generateTaskTitle(action: string, description: string): string {
  // Clean up and shorten
  let title = description;
  
  // Remove common prefixes
  title = title.replace(/^(setting up|installed|configured|created|fixed|updated|deployed|built)\s+/i, '');
  
  // Capitalize first letter
  title = title.charAt(0).toUpperCase() + title.slice(1);
  
  // Limit length
  if (title.length > 60) {
    title = title.substring(0, 57) + '...';
  }
  
  return title;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action, description, project: explicitProject, autoComplete = false } = body;
    
    if (!action || !description) {
      return NextResponse.json({ error: 'action and description required' }, { status: 400 });
    }
    
    const project = explicitProject || detectProject(description);
    const title = generateTaskTitle(action, description);
    
    // Check if similar task already exists (to avoid duplicates)
    const tasks = await readTasks();
    const similarTask = tasks.find(t => 
      t.title.toLowerCase().includes(title.toLowerCase().substring(0, 20)) &&
      t.project === project &&
      t.status !== 'completed'
    );
    
    if (similarTask) {
      // Update existing task if it's in progress
      if (similarTask.status === 'pending' && action === 'working_on') {
        similarTask.status = 'in-progress';
        similarTask.updatedAt = new Date().toISOString();
        await writeTasks(tasks);
      }
      
      // Log the action
      const autoLog = await readAutoLog();
      autoLog.push({
        id: Date.now().toString(),
        action,
        description,
        project,
        timestamp: new Date().toISOString(),
        taskId: similarTask.id,
      });
      await writeAutoLog(autoLog.slice(-50)); // Keep last 50 entries
      
      return NextResponse.json({ 
        success: true, 
        task: similarTask,
        note: 'Updated existing task' 
      });
    }
    
    // Create new task
    const newTask: Task = {
      id: `auto-${Date.now()}`,
      title,
      status: autoComplete ? 'completed' : (action === 'working_on' ? 'in-progress' : 'pending'),
      project,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      autoLogged: true,
      source: action,
    };
    
    tasks.push(newTask);
    await writeTasks(tasks);
    
    // Log the action
    const autoLog = await readAutoLog();
    autoLog.push({
      id: Date.now().toString(),
      action,
      description,
      project,
      timestamp: new Date().toISOString(),
      taskId: newTask.id,
    });
    await writeAutoLog(autoLog.slice(-50));
    
    return NextResponse.json({ 
      success: true, 
      task: newTask 
    }, { status: 201 });
    
  } catch (error) {
    console.error('Error auto-logging task:', error);
    return NextResponse.json({ error: 'Failed to log task' }, { status: 500 });
  }
}

export async function GET() {
  try {
    const autoLog = await readAutoLog();
    return NextResponse.json(autoLog.slice(-20).reverse());
  } catch (error) {
    return NextResponse.json([]);
  }
}