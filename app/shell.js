const $ = (s) => document.querySelector(s)
desktop.onState((s) => {
  document.body.classList.toggle('fresh', !!s.fresh); if (s.fresh) { $('form').classList.add('on'); $('input').focus(); return }
  document.body.classList.toggle('bad', !s.ok); if (!s.ok && !$('input').value) $('input').value = s.address.replace('https://', '') })
$('#retry').onclick = () => { document.body.classList.remove('bad'); desktop.retry() }
$('#other').onclick = () => { $('form').classList.toggle('on'); $('input').focus() }
$('form').onsubmit = async (e) => { e.preventDefault(); const wrong = (await desktop.address($('input').value.trim())) || ''; $('#err').textContent = wrong; if (!wrong) document.body.classList.remove('fresh', 'bad') }
