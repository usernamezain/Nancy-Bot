module.exports = {
  apps: [
    {
      name: "nancy-bot",
      script: "./index.js",
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: "1500M",
      env: {
        NODE_ENV: "production"
      }
    }
  ]
};
