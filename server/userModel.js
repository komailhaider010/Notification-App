const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  isOnline: { type: Boolean, default: false },
  socketId: { type: String, default: "" }
});

module.exports = mongoose.model('User', UserSchema);