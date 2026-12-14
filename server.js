'use strict';
const { createApp } = require('./src/app');

const PORT = Number(process.env.PORT) || 3000;
const app = createApp();

app.listen(PORT, () => {
  console.log(`SkillSwap running at http://localhost:${PORT}`);
  console.log(`Database: ${app.locals.db.name}`);
});
