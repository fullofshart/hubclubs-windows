let chosen
const $ = (s) => document.querySelector(s)
desktop.sources().then((all) => {
  for (const [title, set] of [['Screens', all.filter((s) => s.screen)], ['Windows', all.filter((s) => !s.screen)]]) {
    if (!set.length) continue
    const h = document.createElement('h2'), g = document.createElement('div'); h.textContent = title; g.className = 'grid'
    for (const s of set) {
      const b = document.createElement('button'), i = new Image(), n = document.createElement('span'); i.src = s.img; i.alt = ''; n.textContent = s.name; b.append(i, n)
      b.onclick = () => { document.querySelector('.on')?.classList.remove('on'); b.classList.add('on'); chosen = s.id; $('#go').disabled = false }
      b.ondblclick = () => $('#go').click(); g.append(b)
    }
    $('#list').append(h, g)
  }
})
$('#go').onclick = () => desktop.pick(chosen, $('#sound').checked)
$('#no').onclick = () => window.close()
onkeydown = (e) => e.key === 'Escape' && window.close()
