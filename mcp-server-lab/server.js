const express = require('express');
const app = express();

app.get('/context', (req, res) => {
  res.json({
    message: "Hello from MCP Server",
    timestamp: new Date()
  });
});

app.get('/github', async (req, res) => {
  try {
    const response = await fetch('https://api.github.com/users/github');
    const data = await response.json();

    res.json({
      username: data.login,
      profile_url: data.html_url,
      public_repos: data.public_repos
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch GitHub data' });
  }
});

app.listen(3000, () => {
  console.log('MCP Server running on port 3000');
});

