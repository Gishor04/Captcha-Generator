const captchaTextBox = document.querySelector('.captch_box input');
const refreshButton = document.querySelector('.refresh_button');
const captchaInputBox = document.querySelector('.captch_input input');
const message = document.querySelector('.message');
const submitButton = document.querySelector('.button');

let currentCaptchaId = null;

const loadStats = async () => {
  try {
    const res = await fetch('/api/captcha/stats');
    if (!res.ok) return;
    const data = await res.json();
    document.getElementById('totalAttempts').textContent = data.totalAttempts;
    document.getElementById('correctAttempts').textContent = data.correctAttempts;
    document.getElementById('incorrectAttempts').textContent = data.incorrectAttempts;
    document.getElementById('successRate').textContent = data.successRate + '%';
  } catch (err) {
    console.error('Failed to load stats:', err);
  }
};

const generateCaptcha = async () => {
  captchaTextBox.value = 'Loading...';
  captchaInputBox.value = '';
  currentCaptchaId = null;
  submitButton.classList.add('disabled');
  message.classList.remove('active');

  try {
    const res = await fetch('/api/captcha/generate');
    if (!res.ok) throw new Error('Server error');
    const data = await res.json();
    currentCaptchaId = data.captchaId;
    captchaTextBox.value = data.captchaText;
  } catch (err) {
    captchaTextBox.value = 'Error — retry';
    console.error('Failed to generate captcha:', err);
  }
};

const captchaKeyUpValidate = () => {
  submitButton.classList.toggle('disabled', !captchaInputBox.value.trim());
  if (!captchaInputBox.value.trim()) message.classList.remove('active');
};

const submitBtnClick = async () => {
  if (!currentCaptchaId || !captchaInputBox.value.trim()) return;

  submitButton.classList.add('disabled');

  try {
    const res = await fetch('/api/captcha/validate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        captchaId: currentCaptchaId,
        userInput: captchaInputBox.value.trim(),
      }),
    });

    const data = await res.json();

    message.classList.add('active');

    if (!res.ok) {
      message.innerText = data.error || 'Validation error. Please refresh.';
      message.style.color = '#FF2525';
      generateCaptcha();
      return;
    }

    message.innerText = data.message;
    message.style.color = data.isCorrect ? '#826afb' : '#FF2525';

    await loadStats();
    setTimeout(generateCaptcha, 1500);
  } catch (err) {
    message.classList.add('active');
    message.innerText = 'Server error. Please try again.';
    message.style.color = '#FF2525';
    submitButton.classList.remove('disabled');
    console.error('Validation error:', err);
  }
};

refreshButton.addEventListener('click', generateCaptcha);
captchaInputBox.addEventListener('keyup', captchaKeyUpValidate);
submitButton.addEventListener('click', submitBtnClick);

generateCaptcha();
loadStats();
