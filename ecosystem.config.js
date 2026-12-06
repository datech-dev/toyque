module.exports = {
  apps: [
    {
      name: "toyque-web",
      script: "node_modules/next/dist/bin/next",
      args: "start -p 3030",
      cwd: "./",
      instances: "max",
      exec_mode: "cluster",
      autorestart: true,
      watch: false,
      max_memory_restart: "1G",
      env: {
        NODE_ENV: "production",
        PORT: 3030,
      },
    },
    {
      name: "toyque-worker",
      script: "node_modules/.bin/tsx",
      args: "scripts/run-outbox-worker.ts",
      cwd: "./",
      instances: 1,
      exec_mode: "fork",
      autorestart: true,
      watch: false,
      max_memory_restart: "512M",
      env: {
        NODE_ENV: "production",
      },
    },
  ],
};
