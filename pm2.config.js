module.exports = {
  apps: [
    {
      name: 'jarvis-dashboard',
      cwd: '/home/clawd/dashboard',
      script: 'npm',
      args: 'run dev',
      env: {
        NODE_ENV: 'development',
        PORT: 3456
      },
      watch: false,
      restart_delay: 3000,
      max_restarts: 5,
      min_uptime: '10s'
    }
  ]
};