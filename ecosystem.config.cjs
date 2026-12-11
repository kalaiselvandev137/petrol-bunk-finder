// pm2 process file —  pm2 start ecosystem.config.cjs  &&  pm2 save
module.exports = {
  apps: [
    {
      name: 'petromoney-api',
      script: 'index.js',
      cwd: __dirname,
      instances: 1, // socket.io presence lives in memory → keep 1 instance (or add a Redis adapter first)
      exec_mode: 'fork',
      autorestart: true,
      max_memory_restart: '700M',
      env: { NODE_ENV: 'production' },
      time: true,
    },
  ],
};
