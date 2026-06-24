const mongoose = require('mongoose');

const CaptchaSchema = new mongoose.Schema({
  captchaText: { type: String, required: true },
  isValidated: { type: Boolean, default: false },
  isCorrect: { type: Boolean, default: null },
  userInput: { type: String, default: null },
  createdAt: { type: Date, default: Date.now },
  validatedAt: { type: Date, default: null },
  expiresAt: {
    type: Date,
    default: () => new Date(Date.now() + 10 * 60 * 1000),
  },
});

// Auto-delete captchas 10 minutes after creation (TTL index)
CaptchaSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model('Captcha', CaptchaSchema);
