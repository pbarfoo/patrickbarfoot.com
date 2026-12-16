const gallery = document.querySelector('.films')
if (gallery) {
  const items = [...gallery.querySelectorAll('li')]
  const filters = document.querySelector('.filters')
  const controls = [...filters.querySelectorAll('button')]
  const status = document.querySelector('#films [role="status"]')
  // Each rectangular group fills the available width, including its gutters.
  // Justified rows change widths rather than cropping the source artwork.
  function arrange() {
    const css = getComputedStyle(gallery)
    const count = Math.max(1, Number(css.getPropertyValue('--columns')) || 1)
    const gap = parseFloat(css.columnGap) || 0
    const width = gallery.clientWidth
    const tiles = items.filter(li => !li.hidden).map(li => {
      const img = li.querySelector('img')
      const w = Number(img.getAttribute('width'))
      const h = Number(img.getAttribute('height'))
      return {li, ratio: li.classList.contains('tile-standard') ? 3/2 : h/w}
    })
    let y = 0
    function place(tile,x,top,w,h) {
      Object.assign(tile.li.style,{left:x+'px',top:top+'px',width:w+'px',height:h+'px'})
    }
    function row(group) {
      if (!group.length) return
      const h = (width-(group.length-1)*gap)/group.reduce((sum,t)=>sum+1/t.ratio,0)
      let x = 0
      for (const tile of group) {
        const w = h/tile.ratio
        place(tile,x,y,w,h)
        x += w+gap
      }
      y += h+gap
    }
    // Fit a portrait alongside a vertical stack without altering any image ratio.
    function stacked(left,right) {
      const sum = right.reduce((total,t)=>total+t.ratio,0)
      const leftWidth = ((width-gap)*sum+gap*(right.length-1))/(left.ratio+sum)
      const rightWidth = width-gap-leftWidth
      const height = leftWidth*left.ratio
      place(left,0,y,leftWidth,height)
      let top = y
      for (const tile of right) {
        const h = rightWidth*tile.ratio
        place(tile,leftWidth+gap,top,rightWidth,h)
        top += h+gap
      }
      y += height+gap
    }
    // Preserve the established two-column feature widths and same-size posters.
    // The Constant Refugee receives a minimal vertical trim to make the block flush.
    function featured([jaan,constant,bomb,music]) {
      const half = (width-gap)/2
      const small = (half-gap)/2
      const height = half*jaan.ratio
      const portraitHeight = small*bomb.ratio
      const landscapeHeight = height-gap-portraitHeight
      place(jaan,0,y,half,height)
      place(constant,half+gap,y,half,landscapeHeight)
      place(bomb,half+gap,y+landscapeHeight+gap,small,portraitHeight)
      place(music,half+gap+small+gap,y+landscapeHeight+gap,small,portraitHeight)
      y += height+gap
    }
    if (count === 1) {
      tiles.forEach(tile=>row([tile]))
    } else if (tiles.length === 9) {
      if (count === 12) {
        featured(tiles.slice(0,4))
        row(tiles.slice(4,6))
        row(tiles.slice(6,9))
      } else {
        row(tiles.slice(0,1))
        row(tiles.slice(1,2))
        row(tiles.slice(2,4))
        row(tiles.slice(4,5))
        stacked(tiles[5],tiles.slice(6,8))
        row(tiles.slice(8,9))
      }
    } else if (tiles.length === 3 || tiles.length === 5) {
      // The director and producer filters also form complete, flush rectangles.
      if (count === 12) {
        stacked(tiles[0],tiles.slice(1,3))
        row(tiles.slice(3))
      } else {
        row(tiles.slice(0,1))
        if (tiles.length === 3) row(tiles.slice(1,3))
        else {
          row(tiles.slice(1,2))
          stacked(tiles[2],tiles.slice(3,5))
        }
      }
    } else {
      // Future additions still produce justified, gap-free rows in source order.
      const max = count === 12 ? 3 : 2
      for (let i=0;i<tiles.length;i+=max) row(tiles.slice(i,i+max))
    }
    gallery.style.height = Math.max(0,y-gap)+'px'
    gallery.classList.add('ready')
  }
  function filter(role) {
    controls.forEach(b=>b.setAttribute('aria-pressed',String(role===b.dataset.filter)))
    for (const item of items) item.hidden = role!=='all' && !item.dataset.role.split(' ').includes(role)
    arrange()
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches && gallery.dataset.filtered){
      items.filter(i=>!i.hidden).forEach((li,index)=>li.animate(
        [{opacity:.25,transform:'translateY(8px)'},{opacity:1,transform:'translateY(0)'}],
        {duration:260,delay:index*22,fill:'backwards'}))
    }
    gallery.dataset.filtered=role
    status.textContent = items.filter(i=>!i.hidden).length + ' films'
  }
  controls.forEach(b=>b.addEventListener('click',()=>{
    filter(b.dataset.filter)
    try {sessionStorage.setItem('barfoot-gallery-role',b.dataset.filter)} catch {}
  }))
  filters.hidden=false
  let initial='all'
  try {initial=sessionStorage.getItem('barfoot-gallery-role')||initial} catch {}
  filter(controls.some(b=>b.dataset.filter===initial)?initial:'all')
  let lastWidth = gallery.clientWidth
  let lastColumns = getComputedStyle(gallery).getPropertyValue('--columns')
  const onResize = () => {
    const columns = getComputedStyle(gallery).getPropertyValue('--columns')
    if (gallery.clientWidth !== lastWidth || columns !== lastColumns) {
      lastWidth = gallery.clientWidth
      lastColumns = columns
      arrange()
    }
  }
  const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(onResize) : null
  if (observer) observer.observe(gallery)
  else window.addEventListener('resize',onResize)
  window.portfolioCleanup = () => {
    if (observer) observer.disconnect()
    else window.removeEventListener('resize',onResize)
    delete window.portfolioCleanup
  }
}

const cinema = document.querySelector('.cinema')
if (cinema && typeof cinema.showModal === 'function') {
  const stage = cinema.querySelector('.player-slot')
  const notice = cinema.querySelector('.playback-notice')
  const retry = cinema.querySelector('.retry')
  const message = cinema.querySelector('.playback-message')
  const info = cinema.querySelector('.film-info')
  const external = cinema.querySelector('.external')
  const close = cinema.querySelector('.close')
  const title = cinema.querySelector('#film-title')
  let activeLink, activePlayer, activeOrigin, readyTimeout
  const clearTimer = () => {
    if (readyTimeout !== undefined) clearTimeout(readyTimeout)
    readyTimeout = undefined
  }
  const stop = () => {
    clearTimer()
    activePlayer = undefined
    activeOrigin = undefined
    stage.replaceChildren()
    notice.hidden = true
  }
  const fail = () => {
    if (!activePlayer) return
    stop()
    message.textContent = 'The video could not load in this view.'
    retry.hidden = false
    notice.hidden = false
  }
  const receiveMessage = event => {
    if (!activePlayer || event.source !== activePlayer.contentWindow || event.origin !== activeOrigin) return
    let data = event.data
    if (typeof data === 'string') {
      try {data = JSON.parse(data)} catch {return}
    }
    if (data && (data.event === 'ready' || data.method === 'ping')) {
      clearTimer()
      notice.hidden = true
    }
    if (data?.event === 'error' && ['PrivacyError','PasswordError'].includes(data.data?.name)) fail()
  }
  const deniedFrame = event => {
    if (!activePlayer || !['frame-src','child-src'].includes(event.effectiveDirective)) return
    if (event.blockedURI && event.blockedURI.startsWith(activeOrigin)) fail()
  }
  window.addEventListener('message',receiveMessage)
  document.addEventListener('securitypolicyviolation',deniedFrame)
  function start(link) {
    stop()
    activeLink = link
    cinema.querySelector('.stage').style.aspectRatio = link.dataset.playerAspect || '16 / 9'
    title.textContent = link.dataset.film
    info.hidden = link.classList.contains('watch')
    if (!info.hidden) info.href = link.getAttribute('href')
    external.href = link.dataset.source
    external.textContent = link.dataset.source.includes('youtube.com') ? 'Open on YouTube' : 'Open on Vimeo'
    const player = document.createElement('iframe')
    player.title = title.textContent
    player.allow = 'autoplay; fullscreen; picture-in-picture; clipboard-write; encrypted-media; web-share'
    player.allowFullscreen = true
    player.referrerPolicy = 'strict-origin-when-cross-origin'
    activePlayer = player
    activeOrigin = new URL(link.dataset.embed).origin
    player.addEventListener('error',()=>{if(activePlayer===player)fail()})
    // Vimeo's usual ready/ping messages let us detect blocked players. An iframe's
    // load event alone cannot indicate whether the browser allowed its contents.
    if (activeOrigin === 'https://player.vimeo.com') {
      message.textContent = 'Loading film…'
      retry.hidden = true
      notice.hidden = false
      player.addEventListener('load',()=> {
        if (activePlayer===player) player.contentWindow?.postMessage(JSON.stringify({method:'ping'}),activeOrigin)
      })
      readyTimeout = setTimeout(()=>{if(activePlayer===player)fail()},12000)
    }
    player.src = link.dataset.embed
    stage.replaceChildren(player)
    if (!cinema.open) cinema.showModal()
  }
  close.addEventListener('click', () => cinema.close())
  retry.addEventListener('click', () => {if(activeLink)start(activeLink)})
  cinema.addEventListener('close', () => { if (!cinema.open) stop() })
  cinema.addEventListener('click', event => {
    if (event.target === cinema) cinema.close()
  })
  info.addEventListener('click', () => cinema.close())
  for (const link of document.querySelectorAll('a[data-embed]')) {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
      event.preventDefault()
      start(link)
    })
  }
  const previousCleanup = window.portfolioCleanup
  window.portfolioCleanup = () => {
    stop()
    window.removeEventListener('message',receiveMessage)
    document.removeEventListener('securitypolicyviolation',deniedFrame)
    previousCleanup?.()
    delete window.portfolioCleanup
  }
}

