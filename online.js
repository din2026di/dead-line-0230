import {connectRelay} from './relay.js'
// The code is the invitation. The game state lives on the two devices.
// PeerJS only handles finding the other player and establishing a data channel.
// On one device, tabs of the same origin can pair even without Internet access.
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const randomId = (size = 24) =>
  Array.from(crypto.getRandomValues(new Uint8Array(size)), n => alphabet[n % 32]).join('')
const clean = code => String(code || '').toUpperCase().replace(/[\s-]/g, '')
const valid = code => [8,24].includes(code.length) && [...code].every(c => alphabet.includes(c))
const label = 'ml-river-1'
const maxSize = 128 * 1024

export function createLink({ onStatus = () => {}, onMessage = () => {}, onVoice = () => {} } = {}) {
  let room
  function enter(isHost, code) {
    room?.close()
    room = new Room(isHost, code, onStatus, onMessage, onVoice)
    room.start()
  }
  return {
    get code() { return room?.code || '' },
    get connected() { return !!room?.other },
    host(savedCode) {
      const code = clean(savedCode)
      enter(true, valid(code) ? code : randomId())
      return room.code
    },
    join(code) {
      code = clean(code)
      if (!valid(code)) return false
      enter(false, code)
      return true
    },
    send(value) { return room?.send('data', value) || false },
    voice(enabled) { return room?.call.toggle(enabled) },
    close() {
      if (!room) return
      room.close()
      room = null
      onStatus('closed', 'Связь завершена')
    }
  }
}

class Room {
  constructor(isHost, code, onStatus, onMessage, onVoice) {
    this.host = isHost
    this.code = code
    this.id = randomId(16)
    this.onStatus = onStatus
    this.onMessage = onMessage
    this.call = new Voice(this, onVoice)
    this.failures = 0
    this.wake = () => this.check()
    this.hide = e => {
      this.close(e.persisted)
      if (e.persisted) this.status('reconnecting', 'Связь приостановлена')
    }
    this.show = () => this.start()
  }

  status(name, detail) {
    if (this.last === name + detail) return
    this.last = name + detail
    this.onStatus(name, detail)
  }

  start() {
    this.closed = false
    this.status('connecting', this.host ? 'Включаем маяк…' : 'Ищем маяк…')
    addEventListener('pagehide', this.hide)
    addEventListener('online', this.wake)
    try {
      this.local = new BroadcastChannel(label + '-' + this.code)
      this.local.onmessage = e => this.receive(this.local, e.data)
    } catch { this.local = null }
    if(this.code.length===24)connectRelay(this).catch(()=>this.status('error','Не удалось открыть защищённый канал. Открой игру в обычном браузере по HTTPS.'))
    this.loop = setInterval(this.wake, 2500)
    this.retryAt = Date.now() + 300
    this.check()
    this.first = setTimeout(this.wake, 320)
  }

  close(suspended = false) {
    this.closed = true
    removeEventListener('pagehide', this.hide)
    removeEventListener('pageshow', this.show)
    removeEventListener('online', this.wake)
    if (suspended) addEventListener('pageshow', this.show, { once: true })
    clearTimeout(this.first)
    clearInterval(this.loop)
    this.send('bye')
    this.other = this.channel = null
    this.call.end()
    this.resetNetwork()
    const relay=this.relay; this.relay=null;setTimeout(()=>relay?.close(),250)
    this.local?.close()
    this.local = null
  }

  check() {
    if (this.closed) return
    const now = Date.now()
    if (this.other) {
      // Background tabs can have their timers throttled to one tick a minute.
      if (now - this.seen > 24000) return this.lost()
      if (now - this.pinged > 6500) {
        this.pinged = now
        if (!this.send('ping')) this.lost()
      }
      return
    }
    if (!this.host && this.local) this.write(this.local, '', 'hello')
    if(this.code.length===24){
      if(!this.host && this.relay?.open)this.write(this.relay,'','hello')
      return
    }
    if (this.deadline && now > this.deadline) return this.fail('timeout')
    if (now < this.retryAt || this.loading) return
    if (!this.peer) this.connect()
    else if (!this.host && this.peer.open && !this.dial) this.dialHost()
  }

  async connect() {
    this.loading = true
    try {
      // Loading lazily keeps solo play and the menu independent of WebRTC.
      await import('./vendor/peerjs.min.js')
      if (this.other || this.closed) return
      const id = this.host ? label + '-' + this.code : label + '-guest-' + this.id
      const peer = this.peer = new window.peerjs.Peer(id, { secure: true, debug: 0 })
      this.deadline = Date.now() + 18000
      peer.on('open', () => {
        if (this.peer !== peer || this.other) return
        this.deadline = 0
        if (this.host) this.status('waiting', 'Маяк в эфире. Ждём второго игрока…')
        else this.dialHost()
      })
      peer.on('connection', channel => {
        if (this.peer !== peer || !this.host || channel.label !== label) channel.close()
        else this.bind(channel)
      })
      peer.on('call', call => call.close())
      peer.on('error', err => {
        if (this.peer === peer && !this.other) this.fail(err.type)
      })
      peer.on('disconnected', () => {
        // A live WebRTC data channel can outlast the signalling socket.
        if (this.peer === peer && !this.other) this.fail('network')
      })
    } catch {
      this.fail('network')
    } finally {
      this.loading = false
    }
  }

  dialHost() {
    this.deadline = Date.now() + 24000
    const channel = this.peer.connect(label + '-' + this.code, { label, reliable: true })
    if (!channel) return this.fail('network')
    this.dial = channel
    this.bind(channel)
  }

  bind(channel) {
    const peer = this.peer
    const dropped = () => {
      if (this.closed || this.peer !== peer) return
      if (this.channel === channel) this.lost()
      else if (this.dial === channel) this.fail('network')
    }
    channel.on('open', () => {
      if (this.peer === peer && !this.host) this.write(channel, '', 'hello')
    })
    channel.on('data', packet => {
      if (this.peer === peer) this.receive(channel, packet)
    })
    channel.on('close', dropped)
    channel.on('error', dropped)
  }

  resetNetwork() {
    const peer = this.peer
    this.dial = this.peer = null
    this.deadline = 0
    peer?.destroy()
  }

  fail(reason) {
    if (this.other || this.closed) return
    // A missing host doesn't invalidate our signalling registration.
    if (this.peer?.open && (reason === 'busy' || reason === 'peer-unavailable')) {
      const dial = this.dial
      this.dial = null
      this.deadline = 0
      dial?.close()
    } else this.resetNetwork()
    this.failures++
    this.retryAt = Date.now() + Math.min(15000, 1200 * 2 ** Math.min(this.failures, 4))
    const messages = {
      busy: 'В комнате уже двое. Ждём освобождения места…',
      'unavailable-id': 'Маяк с этим кодом уже открыт. Проверьте другие вкладки.',
      'peer-unavailable': 'Маяк не найден. Проверьте код. Продолжаем поиск…',
      timeout: 'Маяк не отвечает. Повторяем подключение…',
      network: 'Нет связи с сервером. Пробуем ещё раз…'
    }
    this.status(this.failures < 3 && reason !== 'busy' ? 'reconnecting' : 'error', messages[reason] || messages.network)
  }

  lost() {
    const channel = this.channel
    this.other = this.channel = this.dial = null
    this.call.end()
    // Keep an open host registered while a partner reloads their tab.
    if (this.peer?.open && channel !== this.local) channel?.close()
    else this.resetNetwork()
    this.retryAt = Date.now() + 800
    this.status('reconnecting', 'Сигнал пропал. Восстанавливаем связь…')
  }

  write(channel, to, op, value) {
    if (!channel) return false
    try {
      const raw = JSON.stringify({ from: this.id, to, op, value })
      if (raw.length > maxSize) return false
      if (channel === this.local) channel.postMessage(raw)
      else if (channel.open) channel.send(raw)
      else return false
      return true
    } catch { return false }
  }

  send(op, value) {
    return !!this.other && this.write(this.channel, this.other, op, value)
  }

  receive(channel, raw) {
    if (this.closed || !channel || typeof raw !== 'string' || raw.length > maxSize) return
    let frame
    try { frame = JSON.parse(raw) } catch { return }
    if (!frame || typeof frame.from !== 'string' || frame.from.length !== 16) return
    const { from, to, op, value } = frame
    if (from === this.id || (to !== this.id && op !== 'hello')) return
    if (op === 'hello' && this.host) {
      if (this.other && (this.other !== from || this.channel !== channel)) {
        this.write(channel, from, 'busy')
        return
      }
      if (!this.write(channel, from, 'welcome')) return
      if (!this.other) this.pair(channel, from)
      return
    }
    if (!this.host && !this.other) {
      if (op === 'welcome') this.pair(channel, from)
      else if (op === 'busy') this.fail('busy')
      return
    }
    if (from !== this.other || this.channel !== channel) return
    this.seen = Date.now()
    if (op === 'ping') this.send('pong')
    else if (op === 'bye') this.lost()
    else if (op === 'voice') this.call.signal(value)
    else if (op === 'data' && value && typeof value === 'object') this.onMessage(value)
  }

  pair(channel, from) {
    this.other = from
    this.channel = channel
    this.failures = this.deadline = 0
    this.seen = this.pinged = Date.now()
    if (channel === this.local) this.resetNetwork()
    this.status('connected', 'Напарник на связи')
  }
}

// Negotiate voice over the existing data channel only after both people opt in.
// No microphone is requested on arrival or when the other person calls.
class Voice {
  constructor(room, notify) {
    this.room = room
    this.notify = notify
    this.generation = 0
  }

  async toggle(enable) {
    if (!enable) return this.end(true)
    if (!this.room.other) return this.notify('error', 'Сначала соединитесь с напарником')
    if (this.local || this.asking) return
    if (!navigator.mediaDevices?.getUserMedia || !window.RTCPeerConnection)
      return this.end(true, 'Для звонка откройте игру по HTTPS в браузере с поддержкой микрофона')
    const gen = ++this.generation
    this.asking = true
    this.notify('waiting', 'Ожидаем разрешение на микрофон…')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })
      if (gen !== this.generation) {
        stream.getTracks().forEach(track => track.stop())
        return
      }
      this.asking = false
      this.local = stream
      stream.getAudioTracks()[0].onended = () => this.end(true, 'Микрофон отключён')
      this.room.send('voice', { ready: true })
      if (this.remote) this.begin()
      else {
        this.notify('waiting', 'Ждём ответа напарника…')
        this.timer = setTimeout(() => this.end(true, 'Напарник не ответил'), 60000)
      }
    } catch {
      if (gen === this.generation) this.end(true, 'Проверьте микрофон и разрешите доступ в настройках браузера')
    }
  }

  end(send = false, error) {
    const changed = this.local || this.remote || this.asking
    this.generation++
    clearTimeout(this.timer)
    if (send && changed) this.room.send('voice', { stop: true })
    this.local?.getTracks().forEach(track => track.stop())
    this.pc?.close()
    if (this.audio) {
      this.audio.pause()
      this.audio.srcObject = null
    }
    this.pc = this.local = this.audio = null
    this.asking = this.remote = false
    if (error) this.notify('error', error)
    else if (changed) this.notify('off', 'Звонок завершён')
  }

  signal(msg) {
    if (!msg || typeof msg !== 'object') return
    if (msg.stop) return this.end()
    if (msg.ready && !this.remote) {
      this.remote = true
      if (this.local) this.begin()
      else if (!this.asking) this.notify('requested', 'Входящий звонок от напарника')
      return
    }
    if (!this.pc) return
    const pc = this.pc
    // Keep ICE candidates ordered behind their session description.
    this.queue = this.queue.then(async () => {
      if (this.pc !== pc) return
      if (msg.sdp) {
        await pc.setRemoteDescription(msg.sdp)
        if (!this.room.host) await this.describe(pc)
      } else if (msg.ice) await pc.addIceCandidate(msg.ice)
    }).catch(() => this.failed(pc))
  }

  async describe(pc) {
    await pc.setLocalDescription()
    if (this.pc === pc) this.room.send('voice', { sdp: pc.localDescription.toJSON() })
  }

  failed(pc) {
    if (this.pc === pc) this.end(true, 'Звонок прерван. Можно перезвонить или продолжить в чате')
  }

  begin() {
    clearTimeout(this.timer)
    this.notify('waiting', 'Устанавливаем голосовую связь…')
    try {
      const pc = this.pc = new RTCPeerConnection(this.room.peer?.options.config || {iceServers:[{urls:'stun:stun.l.google.com:19302'}]})
      this.timer = setTimeout(() => this.failed(pc), 30000)
      this.audio = new Audio()
      this.audio.playsInline = true
      pc.ontrack = ({ streams }) => {
        if (pc !== this.pc) return
        this.audio.srcObject = streams[0]
        this.audio.play().catch(() => this.failed(pc))
      }
      pc.onicecandidate = ({ candidate }) => {
        if (pc === this.pc && candidate) this.room.send('voice', { ice: candidate.toJSON() })
      }
      pc.onconnectionstatechange = () => {
        if (pc !== this.pc) return
        if (pc.connectionState === 'connected') {
          clearTimeout(this.timer)
          this.notify('active', 'Голосовая связь включена')
        } else if (pc.connectionState === 'failed') this.failed(pc)
      }
      for (const track of this.local.getAudioTracks()) pc.addTrack(track, this.local)
      this.queue = this.room.host ? this.describe(pc).catch(() => this.failed(pc)) : Promise.resolve()
    } catch { this.end(true, 'Голосовая связь недоступна на этом устройстве') }
  }
}
