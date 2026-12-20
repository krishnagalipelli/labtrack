require('dotenv').config();
const app = require('./app');
const connectDB = require('./config/db');

const PORT = process.env.PORT || 4000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/labtrack';

connectDB(MONGO_URI).then(() => {
  app.listen(PORT, () => console.log(`LabTrack API running on http://localhost:${PORT}`));
});
