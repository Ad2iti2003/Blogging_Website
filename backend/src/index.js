import 'dotenv/config';
import { app, ensureConnected } from './app.js';

const PORT = Number(process.env.PORT || 5000);

await ensureConnected();
app.listen(PORT, () => console.log(`InkWell Hybrid API running on http://localhost:${PORT}`));
