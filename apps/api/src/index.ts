import { createSteamverseApp } from './app.js';

const PORT = Number(process.env.API_PORT ?? 4010);
const { app } = createSteamverseApp();

app.listen(PORT, () => {
  console.log(`STEAMVERSE API listening on http://localhost:${PORT}`);
});
