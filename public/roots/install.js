const button = document.querySelector('#install');
const help = document.querySelector('#help');
let promptEvent;
function message(text) {
  help.hidden = false;
  help.textContent = text;
}
function installed() {
  button.hidden = true;
  button.style.display = 'none';
  message('Відкривай ROOTS з головного екрана.');
}
if (matchMedia('(display-mode: standalone)').matches) installed();
window.addEventListener('appinstalled', installed);
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  promptEvent = event;
  help.hidden = true;
});
button.onclick = async () => {
  if (promptEvent) {
    const event = promptEvent;
    promptEvent = null;
    try {
      await event.prompt();
      if ((await event.userChoice).outcome === 'accepted') message('Встановлення розпочато.');
      return;
    } catch {}
  }
  message('Відкрий цю сторінку в Chrome на Android. У меню ⋮ вибери «Додати на головний екран», потім «Встановити». Якщо ROOTS уже є на телефоні, відкрий застосунок з іконки.');
};
