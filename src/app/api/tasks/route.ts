import { NextRequest, NextResponse } from 'next/server';
import { readFile, writeFile } from 'fs/promises';
import { join } from 'path';

const TASKS_FILE = join('/home/clawd/dashboard', 'data', 'tasks.json');

interface Task {
  id: string;
  title: string;
  status: 'pending' | 'in-progress' | 'completed';
  project: string;
  createdAt: string;
  updatedAt: string;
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
  await writeFile(TASKS_FILE, JSON.stringify(tasks, null, 2));
}

export async function GET() {
  try {
    const tasks = await readTasks();
    return NextResponse.json(tasks);
  } catch (error) {
    return NextResponse.json([], { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const tasks = await readTasks();
    
    const newTask: Task = {
      id: Date.now().toString(),
      title: body.title,
      status: body.status || 'pending',
      project: body.project || 'General',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    
    tasks.push(newTask);
    await writeTasks(tasks);
    
    return NextResponse.json(newTask, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to create task' }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json();
    const tasks = await readTasks();
    
    const index = tasks.findIndex(t => t.id === body.id);
    if (index === -1) {
      return NextResponse.json({ error: 'Task not found' }, { status: 404 });
    }
    
    tasks[index] = {
      ...tasks[index],
      ...body,
      updatedAt: new Date().toISOString(),
    };
    
    await writeTasks(tasks);
    return NextResponse.json(tasks[index]);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update task' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    
    if (!id) {
      return NextResponse.json({ error: 'ID required' }, { status: 400 });
    }
    
    const tasks = await readTasks();
    const filtered = tasks.filter(t => t.id !== id);
    await writeTasks(filtered);
    
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete task' }, { status: 500 });
  }
}