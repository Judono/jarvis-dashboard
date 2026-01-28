'use client';

import { useState, useEffect } from 'react';
import { 
  Activity, 
  Cpu, 
  GitBranch, 
  MessageSquare, 
  Calendar, 
  CheckCircle, 
  Clock, 
  AlertCircle,
  Server,
  Database,
  FileCode,
  Zap,
  RefreshCw,
  Plus
} from 'lucide-react';
import { format } from 'date-fns';

interface UsageStats {
  totalTokens: number;
  totalCost: number;
  messagesSent: number;
  activeTime: string;
  model: string;
  lastSession?: string;
  error?: string;
  contextWindow?: number;
  source?: string;
  pricing?: {
    model: string;
    inputCacheHit: number;
    inputCacheMiss: number;
    output: number;
    contextWindow: number;
    unit: string;
    currency: string;
  };
  breakdown?: {
    inputTokens: number;
    inputCacheHit: number;
    inputCacheMiss: number;
    outputTokens: number;
    inputCostHit: number;
    inputCostMiss: number;
    outputCost: number;
    cacheReadTokens?: number;
    cacheWriteTokens?: number;
  };
}

interface Task {
  id: string;
  title: string;
  status: 'pending' | 'in-progress' | 'completed';
  project: string;
  createdAt: string;
  updatedAt?: string;
}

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

export default function Dashboard() {
  const [currentTime, setCurrentTime] = useState<Date | null>(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [isLoading, setIsLoading] = useState(true);
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());

  // Live data states
  const [usage, setUsage] = useState<UsageStats>({
    totalTokens: 0,
    totalCost: 0,
    messagesSent: 0,
    activeTime: '0h 0m',
    model: 'kimi-k2.5'
  });

  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [pm2Processes, setPm2Processes] = useState<PM2Process[]>([]);

  // New task form
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskProject, setNewTaskProject] = useState('Jarvis');

  useEffect(() => {
    setCurrentTime(new Date());
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Fetch all data
  const fetchData = async () => {
    setIsLoading(true);
    try {
      // Fetch usage data
      const usageRes = await fetch('/api/usage');
      if (usageRes.ok) {
        const usageData = await usageRes.json();
        setUsage(usageData);
      }

      // Fetch status (projects + PM2)
      const statusRes = await fetch('/api/status');
      if (statusRes.ok) {
        const statusData = await statusRes.json();
        setProjects(statusData.projects || []);
        setPm2Processes(statusData.pm2 || []);
      }

      // Fetch tasks
      const tasksRes = await fetch('/api/tasks');
      if (tasksRes.ok) {
        const tasksData = await tasksRes.json();
        setTasks(tasksData);
      }

      setLastRefresh(new Date());
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Initial load and periodic refresh
  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 30000); // Refresh every 30s
    return () => clearInterval(interval);
  }, []);

  // Task management
  const addTask = async () => {
    if (!newTaskTitle.trim()) return;
    
    try {
      const res = await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: newTaskTitle, project: newTaskProject }),
      });
      
      if (res.ok) {
        setNewTaskTitle('');
        fetchData();
      }
    } catch (error) {
      console.error('Error adding task:', error);
    }
  };

  const updateTaskStatus = async (id: string, status: Task['status']) => {
    try {
      await fetch('/api/tasks', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status }),
      });
      fetchData();
    } catch (error) {
      console.error('Error updating task:', error);
    }
  };

  const deleteTask = async (id: string) => {
    try {
      await fetch(`/api/tasks?id=${id}`, { method: 'DELETE' });
      fetchData();
    } catch (error) {
      console.error('Error deleting task:', error);
    }
  };

  const tabs = [
    { id: 'overview', label: 'Overview', icon: Activity },
    { id: 'tasks', label: 'Tasks', icon: CheckCircle },
    { id: 'projects', label: 'Projects', icon: GitBranch },
    { id: 'usage', label: 'Usage', icon: Cpu },
    { id: 'dev-server', label: 'Dev Server', icon: Server },
  ];

  return (
    <div className="min-h-screen bg-gray-950">
      {/* Header - Mobile Optimized */}
      <header className="bg-gray-900 border-b border-gray-800">
        <div className="max-w-7xl mx-auto px-3 sm:px-4 py-3 sm:py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="w-8 h-8 sm:w-10 sm:h-10 bg-blue-600 rounded-lg flex items-center justify-center flex-shrink-0">
                <Zap className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
              </div>
              <div className="min-w-0">
                <h1 className="text-lg sm:text-xl font-bold text-white truncate">Jarvis Dashboard</h1>
                <p className="text-xs sm:text-sm text-gray-400 hidden sm:block">Your AI Assistant Control Center</p>
              </div>
            </div>
            <div className="flex items-center gap-2 sm:gap-4">
              <button 
                onClick={fetchData}
                className="p-2 text-gray-400 hover:text-white transition-colors"
                disabled={isLoading}
              >
                <RefreshCw className={`w-4 h-4 sm:w-5 sm:h-5 ${isLoading ? 'animate-spin' : ''}`} />
              </button>
              <div className="text-right">
                <p className="text-lg sm:text-2xl font-mono text-white">
                  {currentTime ? format(currentTime, 'HH:mm:ss') : '--:--:--'}
                </p>
                <p className="text-xs text-gray-400 hidden sm:block">
                  Last: {format(lastRefresh, 'HH:mm')}
                </p>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Navigation - Scrollable on mobile */}
      <nav className="bg-gray-900 border-b border-gray-800 overflow-x-auto scrollbar-hide">
        <div className="max-w-7xl mx-auto px-2 sm:px-4">
          <div className="flex gap-1 min-w-max">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2.5 sm:py-3 text-xs sm:text-sm font-medium transition-colors border-b-2 whitespace-nowrap ${
                    activeTab === tab.id
                      ? 'text-blue-400 border-blue-400 bg-blue-400/10'
                      : 'text-gray-400 border-transparent hover:text-gray-200 hover:bg-gray-800'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </nav>

      {/* Main Content - Mobile Optimized */}
      <main className="max-w-7xl mx-auto px-3 sm:px-4 py-4 sm:py-6">
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard 
                icon={MessageSquare} 
                label="Messages Today" 
                value={usage.messagesSent?.toString() || '0'} 
                subtext={`Model: ${usage.model}`}
                color="blue"
              />
              <StatCard 
                icon={Cpu} 
                label="Tokens Used" 
                value={formatNumber(usage.totalTokens)} 
                subtext={`$${usage.totalCost?.toFixed(4) || '0.0000'}`}
                color="purple"
              />
              <StatCard 
                icon={Clock} 
                label="Active Time" 
                value={usage.activeTime || '0h 0m'} 
                subtext={usage.lastSession ? format(new Date(usage.lastSession), 'MMM d') : 'N/A'}
                color="green"
              />
              <StatCard 
                icon={Database} 
                label="Projects" 
                value={projects.length.toString()} 
                subtext={`${projects.filter(p => p.status === 'running').length} running`}
                color="orange"
              />
            </div>

            {/* Quick Actions */}
            <div className="bg-gray-900 rounded-xl p-6 border border-gray-800">
              <h2 className="text-lg font-semibold text-white mb-4">Quick Actions</h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <QuickActionButton 
                  label="New Project" 
                  icon={FileCode} 
                  onClick={() => alert('Use CLI: /home/clawd/templates/next-shadcn/new-project.sh')}
                />
                <QuickActionButton 
                  label="Refresh Data" 
                  icon={RefreshCw} 
                  onClick={fetchData}
                />
                <QuickActionButton 
                  label="View Logs" 
                  icon={Activity} 
                  onClick={() => window.open('/api/logs', '_blank')}
                />
                <QuickActionButton 
                  label="PM2 Status" 
                  icon={Server} 
                  onClick={() => setActiveTab('dev-server')}
                />
              </div>
            </div>

            {/* Recent Activity */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-gray-900 rounded-xl p-6 border border-gray-800">
                <h2 className="text-lg font-semibold text-white mb-4">Recent Tasks</h2>
                <div className="space-y-3">
                  {tasks.slice(0, 5).map((task) => (
                    <div key={task.id} className="flex items-center gap-3 p-3 bg-gray-800/50 rounded-lg">
                      <StatusBadge status={task.status} />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-white truncate">{task.title}</p>
                        <p className="text-xs text-gray-400">{task.project}</p>
                      </div>
                    </div>
                  ))}
                  {tasks.length === 0 && (
                    <p className="text-gray-500 text-sm">No tasks yet. Add one in the Tasks tab.</p>
                  )}
                </div>
              </div>

              <div className="bg-gray-900 rounded-xl p-6 border border-gray-800">
                <h2 className="text-lg font-semibold text-white mb-4">Project Status</h2>
                <div className="space-y-3">
                  {projects.slice(0, 4).map((project) => (
                    <div key={project.name} className="flex items-center gap-3 p-3 bg-gray-800/50 rounded-lg">
                      <PlatformIcon platform={project.platform} />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-white truncate">{project.name}</p>
                        <p className="text-xs text-gray-400">{project.branch} • {project.lastDeploy}</p>
                      </div>
                      <StatusDot status={project.status} />
                    </div>
                  ))}
                  {projects.length === 0 && (
                    <p className="text-gray-500 text-sm">No projects found.</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'tasks' && (
          <div className="space-y-6">
            {/* Add Task Form */}
            <div className="bg-gray-900 rounded-xl p-6 border border-gray-800">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-white">Add New Task</h2>
                <div className="flex items-center gap-4 text-sm text-gray-400">
                  <span>Total: {tasks.length}</span>
                  <span className="text-yellow-400">To Do: {tasks.filter(t => t.status === 'pending').length}</span>
                  <span className="text-blue-400">In Progress: {tasks.filter(t => t.status === 'in-progress').length}</span>
                  <span className="text-green-400">Done: {tasks.filter(t => t.status === 'completed').length}</span>
                </div>
              </div>
              <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
                <input
                  type="text"
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  placeholder="What needs to be done?"
                  className="flex-1 bg-gray-800 border border-gray-700 rounded-lg px-3 sm:px-4 py-2.5 sm:py-3 text-sm sm:text-base text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  onKeyDown={(e) => e.key === 'Enter' && addTask()}
                />
                <div className="flex gap-2">
                  <select
                    value={newTaskProject}
                    onChange={(e) => setNewTaskProject(e.target.value)}
                    className="flex-1 sm:flex-none bg-gray-800 border border-gray-700 rounded-lg px-3 sm:px-4 py-2.5 sm:py-3 text-sm text-white focus:outline-none focus:border-blue-500"
                  >
                    <option value="Personal">Personal</option>
                    <option value="Jarvis">Jarvis</option>
                    <option value="Sihulu">Sihulu</option>
                    <option value="PJT Akunting">PJT Akunting</option>
                    <option value="Other">Other</option>
                  </select>
                  <button
                    onClick={addTask}
                    className="flex items-center justify-center gap-1.5 sm:gap-2 px-4 sm:px-6 py-2.5 sm:py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-500 transition-colors font-medium text-sm sm:text-base whitespace-nowrap"
                  >
                    <Plus className="w-4 h-4 sm:w-5 sm:h-5" />
                    <span className="hidden sm:inline">Add Task</span>
                    <span className="sm:hidden">Add</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Kanban Board - Horizontal scroll on mobile */}
            <div className="flex md:grid md:grid-cols-3 gap-4 overflow-x-auto pb-4 md:pb-0 md:overflow-visible snap-x snap-mandatory">
              {/* To Do Column */}
              <div className="snap-start flex-shrink-0 w-[85vw] sm:w-[300px] md:w-auto">
                <KanbanColumn 
                  title="To Do" 
                  status="pending" 
                  color="gray"
                  tasks={tasks.filter(t => t.status === 'pending')}
                  onMove={updateTaskStatus}
                  onDelete={deleteTask}
                />
              </div>
              
              {/* In Progress Column */}
              <div className="snap-start flex-shrink-0 w-[85vw] sm:w-[300px] md:w-auto">
                <KanbanColumn 
                  title="In Progress" 
                  status="in-progress" 
                  color="blue"
                  tasks={tasks.filter(t => t.status === 'in-progress')}
                  onMove={updateTaskStatus}
                  onDelete={deleteTask}
                />
              </div>
              
              {/* Done Column */}
              <div className="snap-start flex-shrink-0 w-[85vw] sm:w-[300px] md:w-auto">
                <KanbanColumn 
                  title="Done" 
                  status="completed" 
                  color="green"
                  tasks={tasks.filter(t => t.status === 'completed')}
                  onMove={updateTaskStatus}
                  onDelete={deleteTask}
                />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'projects' && (
          <div className="space-y-3 sm:space-y-4">
            {projects.map((project) => (
              <div key={project.name} className="bg-gray-900 rounded-xl p-4 sm:p-6 border border-gray-800">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <PlatformIcon platform={project.platform} />
                    <div className="min-w-0">
                      <h3 className="text-base sm:text-lg font-semibold text-white truncate">{project.name}</h3>
                      <p className="text-xs sm:text-sm text-gray-400 truncate">{project.repo} • {project.branch}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`px-2 sm:px-3 py-1 rounded-full text-xs font-medium ${
                      project.status === 'running' ? 'bg-green-500/20 text-green-400' :
                      project.status === 'building' ? 'bg-yellow-500/20 text-yellow-400' :
                      project.status === 'error' ? 'bg-red-500/20 text-red-400' :
                      'bg-gray-500/20 text-gray-400'
                    }`}>
                      {project.status}
                    </span>
                    <span className="px-2 sm:px-3 py-1 bg-gray-800 rounded-full text-xs text-gray-300">
                      {project.type}
                    </span>
                  </div>
                </div>
                <div className="mt-3 sm:mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-gray-400">
                  <span>Last: {project.lastDeploy}</span>
                  <span className="hidden sm:inline">•</span>
                  <span>{project.platform}</span>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'usage' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-gray-900 rounded-xl p-6 border border-gray-800">
                <p className="text-sm text-gray-400">Total Tokens</p>
                <p className="text-3xl font-bold text-white mt-1">{usage.totalTokens?.toLocaleString() || '0'}</p>
                {usage.breakdown && (
                  <p className="text-xs text-gray-500 mt-2">
                    In: {usage.breakdown.inputTokens?.toLocaleString()} / Out: {usage.breakdown.outputTokens?.toLocaleString()}
                  </p>
                )}
              </div>
              <div className="bg-gray-900 rounded-xl p-6 border border-gray-800">
                <p className="text-sm text-gray-400">Estimated Cost</p>
                <p className="text-3xl font-bold text-white mt-1">${usage.totalCost?.toFixed(4) || '0.0000'}</p>
                <p className="text-xs text-gray-500 mt-2">Based on pricing below</p>
              </div>
              <div className="bg-gray-900 rounded-xl p-6 border border-gray-800">
                <p className="text-sm text-gray-400">Messages</p>
                <p className="text-3xl font-bold text-white mt-1">{usage.messagesSent || '0'}</p>
                <p className="text-xs text-gray-500 mt-2">~{Math.round((usage.totalTokens || 0) / (usage.messagesSent || 1))} tokens/msg</p>
              </div>
            </div>
            
            {/* Pricing Information */}
            <div className="bg-gray-900 rounded-xl p-6 border border-gray-800">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-white">Pricing (Kimi K2.5)</h3>
                <div className="text-right">
                  <span className="text-xs text-gray-400">Context: 256K tokens</span>
                  <p className="text-xs text-gray-500">Verified 2026-01-28</p>
                </div>
              </div>
              
              {/* Input Pricing */}
              <div className="mb-4">
                <h4 className="text-sm font-medium text-gray-300 mb-2">Input Tokens (per 1M)</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="bg-green-900/20 border border-green-800 rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-green-400 mb-1">Cache Hit ✓</p>
                        <p className="text-2xl font-bold text-white">${usage.pricing?.inputCacheHit?.toFixed(2) || '0.10'}</p>
                      </div>
                      {usage.breakdown?.inputCostHit > 0 && (
                        <div className="text-right">
                          <p className="text-xs text-gray-400">Used</p>
                          <p className="text-sm text-green-400">${usage.breakdown.inputCostHit.toFixed(4)}</p>
                        </div>
                      )}
                    </div>
                    {usage.breakdown?.inputCacheHit > 0 && (
                      <p className="text-xs text-gray-500 mt-2">{usage.breakdown.inputCacheHit.toLocaleString()} tokens</p>
                    )}
                  </div>
                  <div className="bg-yellow-900/20 border border-yellow-800 rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-yellow-400 mb-1">Cache Miss</p>
                        <p className="text-2xl font-bold text-white">${usage.pricing?.inputCacheMiss?.toFixed(2) || '0.60'}</p>
                      </div>
                      {usage.breakdown?.inputCostMiss > 0 && (
                        <div className="text-right">
                          <p className="text-xs text-gray-400">Used</p>
                          <p className="text-sm text-yellow-400">${usage.breakdown.inputCostMiss.toFixed(4)}</p>
                        </div>
                      )}
                    </div>
                    {usage.breakdown?.inputCacheMiss > 0 && (
                      <p className="text-xs text-gray-500 mt-2">{usage.breakdown.inputCacheMiss.toLocaleString()} tokens</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Output Pricing */}
              <div className="mb-4">
                <h4 className="text-sm font-medium text-gray-300 mb-2">Output Tokens (per 1M)</h4>
                <div className="bg-blue-900/20 border border-blue-800 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-blue-400 mb-1">Generated Output</p>
                      <p className="text-2xl font-bold text-white">${usage.pricing?.output?.toFixed(2) || '3.00'}</p>
                    </div>
                    {usage.breakdown?.outputCost > 0 && (
                      <div className="text-right">
                        <p className="text-xs text-gray-400">Used</p>
                        <p className="text-sm text-blue-400">${usage.breakdown.outputCost.toFixed(4)}</p>
                        <p className="text-xs text-gray-500">{usage.breakdown.outputTokens?.toLocaleString()} tokens</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Reference Links */}
              <div className="flex items-center justify-between text-xs">
                <p className="text-gray-500">
                  Source: <a href="https://platform.moonshot.ai/docs/pricing/chat" target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:text-blue-300">Moonshot Pricing</a>
                </p>
                <p className="text-gray-500">
                  Your billing: <a href="https://platform.moonshot.ai/console/account" target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:text-blue-300">Console</a>
                </p>
              </div>
            </div>

            {/* Token Estimator */}
            <TokenEstimator />
            
            <div className="bg-gray-900 rounded-xl p-6 border border-gray-800">
              <h3 className="text-lg font-semibold text-white mb-4">Model Information</h3>
              <div className="space-y-2 text-sm">
                <p className="text-gray-400">Current Model: <span className="text-white">{usage.model}</span></p>
                <p className="text-gray-400">Last Session: <span className="text-white">{usage.lastSession ? new Date(usage.lastSession).toLocaleString() : 'N/A'}</span></p>
                {usage.error && (
                  <p className="text-yellow-400">Note: {usage.error}</p>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'dev-server' && (
          <div className="space-y-6">
            {/* PM2 Processes */}
            <div className="bg-gray-900 rounded-xl p-6 border border-gray-800">
              <h2 className="text-lg font-semibold text-white mb-4">PM2 Processes</h2>
              {pm2Processes.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="text-xs text-gray-400 uppercase bg-gray-800">
                      <tr>
                        <th className="px-4 py-3">Name</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3">Uptime</th>
                        <th className="px-4 py-3">CPU</th>
                        <th className="px-4 py-3">Memory</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pm2Processes.map((proc) => (
                        <tr key={proc.name} className="border-b border-gray-800">
                          <td className="px-4 py-3 font-medium text-white">{proc.name}</td>
                          <td className="px-4 py-3">
                            <span className={`px-2 py-1 rounded text-xs ${
                              proc.status === 'online' ? 'bg-green-500/20 text-green-400' :
                              'bg-red-500/20 text-red-400'
                            }`}>
                              {proc.status}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-gray-400">{proc.uptime}</td>
                          <td className="px-4 py-3 text-gray-400">{proc.cpu}</td>
                          <td className="px-4 py-3 text-gray-400">{proc.memory}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-gray-500">No PM2 processes running.</p>
              )}
            </div>

            {/* Quick Start Templates */}
            <div className="bg-gray-900 rounded-xl p-6 border border-gray-800">
              <h3 className="text-sm font-medium text-white mb-3">Quick Start Templates</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <TemplateCard name="Next.js + shadcn" icon={FileCode} command="/home/clawd/templates/next-shadcn/new-project.sh" />
                <TemplateCard name="Fastify API" icon={Server} command="/home/clawd/templates/fastify-api/new-api.sh" />
                <TemplateCard name="Deploy Frontend" icon={Zap} command="/home/clawd/templates/deploy-frontend.sh" />
                <TemplateCard name="Deploy Backend" icon={Database} command="/home/clawd/templates/deploy-backend.sh" />
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

interface KanbanColumnProps {
  title: string;
  status: 'pending' | 'in-progress' | 'completed';
  color: 'gray' | 'blue' | 'green';
  tasks: Task[];
  onMove: (id: string, status: Task['status']) => void;
  onDelete: (id: string) => void;
}

function KanbanColumn({ title, status, color, tasks, onMove, onDelete }: KanbanColumnProps) {
  const colorStyles = {
    gray: { bg: 'bg-gray-800/50', border: 'border-gray-700', header: 'text-gray-300', count: 'bg-gray-700' },
    blue: { bg: 'bg-blue-900/20', border: 'border-blue-800', header: 'text-blue-400', count: 'bg-blue-600' },
    green: { bg: 'bg-green-900/20', border: 'border-green-800', header: 'text-green-400', count: 'bg-green-600' },
  };
  const styles = colorStyles[color];

  const nextStatus: Record<string, Task['status']> = {
    'pending': 'in-progress',
    'in-progress': 'completed',
    'completed': 'pending',
  };

  const prevStatus: Record<string, Task['status']> = {
    'pending': 'completed',
    'in-progress': 'pending',
    'completed': 'in-progress',
  };

  return (
    <div className={`${styles.bg} rounded-xl border ${styles.border} p-3 sm:p-4 min-h-[300px] sm:min-h-[400px]`}>
      <div className="flex items-center justify-between mb-3 sm:mb-4">
        <h3 className={`font-semibold text-sm sm:text-base ${styles.header}`}>{title}</h3>
        <span className={`${styles.count} text-white text-xs px-2 py-1 rounded-full`}>
          {tasks.length}
        </span>
      </div>
      
      <div className="space-y-2 sm:space-y-3">
        {tasks.map((task) => (
          <div 
            key={task.id} 
            className="bg-gray-800 rounded-lg p-3 sm:p-4 border border-gray-700 hover:border-gray-600 transition-all group"
          >
            <p className="font-medium text-white text-sm mb-1.5 sm:mb-2 line-clamp-2">{task.title}</p>
            <div className="flex items-center justify-between text-xs">
              <span className="text-gray-500">{task.project}</span>
              <span className="text-gray-600">{format(new Date(task.createdAt), 'MMM d')}</span>
            </div>
            
            {/* Action buttons - Always visible on mobile for touch */}
            <div className="flex items-center justify-between mt-2 sm:mt-3 pt-2 sm:pt-3 border-t border-gray-700/50">
              <div className="flex gap-1">
                {status !== 'pending' && (
                  <button
                    onClick={() => onMove(task.id, prevStatus[status])}
                    className="p-2 sm:p-1.5 text-gray-500 hover:text-gray-300 hover:bg-gray-700 rounded transition-colors touch-manipulation"
                    title="Move left"
                  >
                    ←
                  </button>
                )}
                {status !== 'completed' && (
                  <button
                    onClick={() => onMove(task.id, nextStatus[status])}
                    className="p-2 sm:p-1.5 text-gray-500 hover:text-white hover:bg-gray-700 rounded transition-colors touch-manipulation"
                    title="Move right"
                  >
                    →
                  </button>
                )}
              </div>
              <button
                onClick={() => onDelete(task.id)}
                className="p-2 sm:p-1.5 text-gray-600 hover:text-red-400 hover:bg-red-500/10 rounded transition-colors sm:opacity-0 sm:group-hover:opacity-100 touch-manipulation"
                title="Delete"
              >
                ×
              </button>
            </div>
          </div>
        ))}
        
        {tasks.length === 0 && (
          <div className="text-center py-6 sm:py-8 border-2 border-dashed border-gray-700/50 rounded-lg">
            <p className="text-gray-600 text-sm">No tasks</p>
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, subtext, color }: { 
  icon: any, 
  label: string, 
  value: string, 
  subtext: string,
  color: string 
}) {
  const colors: Record<string, string> = {
    blue: 'bg-blue-500/20 text-blue-400',
    purple: 'bg-purple-500/20 text-purple-400',
    green: 'bg-green-500/20 text-green-400',
    orange: 'bg-orange-500/20 text-orange-400',
  };

  return (
    <div className="bg-gray-900 rounded-xl p-4 sm:p-6 border border-gray-800">
      <div className="flex items-center gap-2 sm:gap-3 mb-2 sm:mb-3">
        <div className={`w-8 h-8 sm:w-10 sm:h-10 rounded-lg flex items-center justify-center ${colors[color]}`}>
          <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
        </div>
      </div>
      <p className="text-xs sm:text-sm text-gray-400">{label}</p>
      <div className="flex items-end justify-between mt-1">
        <p className="text-xl sm:text-2xl font-bold text-white">{value}</p>
      </div>
      <p className="text-xs text-gray-500 mt-1 truncate">{subtext}</p>
    </div>
  );
}

function QuickActionButton({ label, icon: Icon, onClick }: { label: string, icon: any, onClick?: () => void }) {
  return (
    <button 
      onClick={onClick}
      className="flex flex-col items-center gap-1.5 sm:gap-2 p-3 sm:p-4 bg-gray-800 rounded-lg hover:bg-gray-700 transition-colors border border-gray-700 touch-manipulation"
    >
      <Icon className="w-5 h-5 sm:w-6 sm:h-6 text-blue-400" />
      <span className="text-xs sm:text-sm font-medium text-white text-center">{label}</span>
    </button>
  );
}

function TemplateCard({ name, icon: Icon, command }: { name: string, icon: any, command: string }) {
  return (
    <button 
      onClick={() => alert(`Run: ${command} <project-name>`)}
      className="flex flex-col items-center gap-2 p-4 bg-gray-800 rounded-lg hover:bg-gray-700 transition-colors border border-gray-700 border-dashed text-left"
    >
      <Icon className="w-6 h-6 text-gray-400" />
      <span className="text-sm text-gray-300">{name}</span>
    </button>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles = {
    pending: 'bg-gray-500/20 text-gray-400',
    'in-progress': 'bg-yellow-500/20 text-yellow-400',
    completed: 'bg-green-500/20 text-green-400',
  };

  const labels = {
    pending: 'Pending',
    'in-progress': 'In Progress',
    completed: 'Done',
  };

  return (
    <span className={`px-2 py-1 rounded-full text-xs font-medium ${styles[status as keyof typeof styles]}`}>
      {labels[status as keyof typeof labels]}
    </span>
  );
}

function StatusDot({ status }: { status: string }) {
  const colors = {
    running: 'bg-green-500',
    building: 'bg-yellow-500',
    error: 'bg-red-500',
    idle: 'bg-gray-500',
  };

  return (
    <span className={`w-2 h-2 rounded-full ${colors[status as keyof typeof colors]}`} />
  );
}

function PlatformIcon({ platform }: { platform: string }) {
  const icons: Record<string, string> = {
    vercel: '▲',
    railway: '🚂',
    render: '☁️',
    local: '🖥️',
  };

  return (
    <span className="w-8 h-8 bg-gray-800 rounded-lg flex items-center justify-center text-lg">
      {icons[platform] || '📦'}
    </span>
  );
}

function TokenEstimator() {
  const [text, setText] = useState('');
  const [result, setResult] = useState<{ tokenCount: number; characterCount: number; method: string } | null>(null);
  const [loading, setLoading] = useState(false);

  const estimateTokens = async () => {
    if (!text.trim()) return;
    
    setLoading(true);
    try {
      const res = await fetch('/api/tokenize?text=' + encodeURIComponent(text));
      const data = await res.json();
      setResult(data);
    } catch (e) {
      console.error('Failed to estimate:', e);
    } finally {
      setLoading(false);
    }
  };

  // Calculate cost preview
  const getCostPreview = (tokens: number) => {
    const cacheHitCost = (tokens / 1000000) * 0.10;
    const cacheMissCost = (tokens / 1000000) * 0.60;
    const outputCost = (Math.ceil(tokens * 0.3) / 1000000) * 3.00; // Assume 30% output
    
    return {
      inputHit: cacheHitCost,
      inputMiss: cacheMissCost,
      output: outputCost,
      totalHit: cacheHitCost + outputCost,
      totalMiss: cacheMissCost + outputCost,
    };
  };

  const costPreview = result ? getCostPreview(result.tokenCount) : null;

  return (
    <div className="bg-gray-900 rounded-xl p-4 sm:p-6 border border-gray-800">
      <div className="flex items-center justify-between mb-3 sm:mb-4">
        <h3 className="text-base sm:text-lg font-semibold text-white">Token Estimator</h3>
        <span className="text-xs text-gray-400">Moonshot API</span>
      </div>
      
      <div className="space-y-3 sm:space-y-4">
        <div>
          <label className="block text-xs sm:text-sm text-gray-400 mb-1.5 sm:mb-2">Enter text to estimate tokens</label>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Paste your prompt here..."
            className="w-full h-24 sm:h-32 bg-gray-800 border border-gray-700 rounded-lg p-2.5 sm:p-3 text-sm sm:text-base text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 resize-none"
          />
        </div>
        
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <p className="text-xs sm:text-sm text-gray-500">
            Characters: {text.length}
          </p>
          <button
            onClick={estimateTokens}
            disabled={!text.trim() || loading}
            className="px-3 sm:px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm touch-manipulation"
          >
            {loading ? 'Estimating...' : 'Estimate'}
          </button>
        </div>

        {result && (
          <div className="bg-gray-800/50 rounded-lg p-3 sm:p-4 space-y-2 sm:space-y-3">
            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              <div>
                <p className="text-xs sm:text-sm text-gray-400">Tokens</p>
                <p className="text-xl sm:text-2xl font-bold text-white">{result.tokenCount.toLocaleString()}</p>
              </div>
              <div>
                <p className="text-xs sm:text-sm text-gray-400">Chars</p>
                <p className="text-xl sm:text-2xl font-bold text-white">{result.characterCount.toLocaleString()}</p>
              </div>
            </div>
            
            {costPreview && (
              <div className="border-t border-gray-700 pt-2 sm:pt-3">
                <p className="text-xs sm:text-sm text-gray-400 mb-2">Est. Cost (30% output)</p>
                <div className="grid grid-cols-2 gap-2 sm:gap-3 text-xs sm:text-sm">
                  <div className="bg-green-900/20 rounded p-2">
                    <p className="text-green-400">Cache Hit</p>
                    <p className="text-white font-semibold">${costPreview.totalHit.toFixed(4)}</p>
                  </div>
                  <div className="bg-yellow-900/20 rounded p-2">
                    <p className="text-yellow-400">Cache Miss</p>
                    <p className="text-white font-semibold">${costPreview.totalMiss.toFixed(4)}</p>
                  </div>
                </div>
              </div>
            )}
            
            <p className="text-xs text-gray-500">
              {result.method === 'approximation' ? '~1 token per 4 chars' : 'Moonshot API'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function formatNumber(num: number): string {
  if (!num) return '0';
  if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
  if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
  return num.toString();
}