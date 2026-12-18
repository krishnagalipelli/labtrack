const mongoose = require('mongoose');

// Connects to MongoDB once when the server starts.
// If the connection fails, there is no point running the API, so we stop the process.
async function connectDB(uri) {
  try {
    await mongoose.connect(uri);
    console.log('MongoDB connected');
  } catch (err) {
    console.error('MongoDB connection failed:', err.message);
    process.exit(1);
  }
}

module.exports = connectDB;
