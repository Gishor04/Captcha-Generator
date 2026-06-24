const express = require('express');
const router = express.Router();
const Captcha = require('../models/Captcha');

// Generate a new captcha and save it to MongoDB
router.get('/generate', async (req, res) => {
  try {
    const randomString = Math.random().toString(36).substring(2, 7);
    const captchaText = randomString
      .split('')
      .map((char) => (Math.random() > 0.5 ? char.toUpperCase() : char))
      .join('');

    const captcha = await Captcha.create({ captchaText });

    res.json({
      captchaId: captcha._id,
      captchaText: captchaText.split('').join('   '),
    });
  } catch (error) {
    console.error('Generate error:', error);
    res.status(500).json({ error: 'Failed to generate captcha' });
  }
});

// Validate a captcha submission
router.post('/validate', async (req, res) => {
  try {
    const { captchaId, userInput } = req.body;

    if (!captchaId || !userInput) {
      return res.status(400).json({ error: 'captchaId and userInput are required' });
    }

    const captcha = await Captcha.findById(captchaId);

    if (!captcha) {
      return res.status(404).json({ error: 'Captcha not found or expired. Please refresh.' });
    }

    if (captcha.isValidated) {
      return res.status(400).json({ error: 'Captcha already used. Please refresh.' });
    }

    const isCorrect = userInput.trim() === captcha.captchaText;

    await Captcha.findByIdAndUpdate(captchaId, {
      isValidated: true,
      isCorrect,
      userInput: userInput.trim(),
      validatedAt: new Date(),
    });

    res.json({
      isCorrect,
      message: isCorrect ? 'Captcha is correct!' : 'Captcha is incorrect!',
    });
  } catch (error) {
    console.error('Validate error:', error);
    res.status(500).json({ error: 'Validation failed. Please try again.' });
  }
});

// Get attempt statistics from MongoDB
router.get('/stats', async (req, res) => {
  try {
    const totalAttempts = await Captcha.countDocuments({ isValidated: true });
    const correctAttempts = await Captcha.countDocuments({ isValidated: true, isCorrect: true });
    const incorrectAttempts = totalAttempts - correctAttempts;
    const successRate =
      totalAttempts > 0 ? Math.round((correctAttempts / totalAttempts) * 100) : 0;

    const recentAttempts = await Captcha.find({ isValidated: true })
      .sort({ validatedAt: -1 })
      .limit(5)
      .select('isCorrect userInput captchaText validatedAt -_id');

    res.json({
      totalAttempts,
      correctAttempts,
      incorrectAttempts,
      successRate,
      recentAttempts,
    });
  } catch (error) {
    console.error('Stats error:', error);
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

module.exports = router;
