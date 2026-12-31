// packages/backend/src/index.ts
import { app } from './app';

const PORT = process.env.PORT || 8080;

app.listen(PORT, () => {
  console.log(`Soil Sista backend listening on :${PORT}`);
});

process.on('unhandledRejection', (err) => {
  console.error('Unhandled rejection:', err);
  process.exit(1);
});
