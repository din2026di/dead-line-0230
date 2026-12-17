// Rain, air, electrical hum, strings, tension and room reflections.
const places = {
  menu:    [.63, .67, .00, .94, .08, .42],
  morgue:  [.11, .26, .95, .63, .12, .48],
  city:    [.87, .78, .02, .54, .08, .29],
  tram:    [.28, .81, .56, .57, .15, .41],
  depot:   [.22, .39, .77, .59, .10, .84],
  quay:    [.58, .86, .07, .78, .12, .43],
  tunnel:  [.05, .49, .27, .66, .18, .96],
  station: [.22, .39, .53, .58, .12, .79],
  roof:    [.74, 1.0, .01, .87, .06, .31],
  ending:  [.27, .31, .00, .73, .00, .65],
  chase:   [.53, .68, .01, .62, .99, .32]
};
const random = (lo, hi) => lo + Math.random() * (hi - lo);
const note = semitones => 146.8324 * 2 ** (semitones / 12);
const motifs = [[12, 19, 14, 15], [7, 17, 15], [19, 14, 12, 7], [10, 7, 14], [15, 22, 19, 14]];

export class Soundscape {
  constructor() {
    this.enabled = false;
    this.place = 'menu';
    this.danger = 0;
    this.last = new Map();
    this.foot = 1;
    this.motif = 0;
    this.onVisibility = () => {
      if (!this.enabled) return;
      this.master.gain.setTargetAtTime(document.hidden ? 0 : .82, this.ctx.currentTime, .065);
      if (!document.hidden && this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
    };
  }

  async enable() {
    const Context = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!Context) return false;
    clearTimeout(this.sleep);
    try {
      if (!this.ctx || this.ctx.state === 'closed') {
        this.ctx = new Context();
        this._build();
      }
      this.enabled = true;
      const resume = this.ctx.resume();
      this._mix();
      globalThis.document?.addEventListener('visibilitychange', this.onVisibility);
      this.master.gain.setTargetAtTime(globalThis.document?.hidden ? 0 : .82, this.ctx.currentTime, .075);
      if (!this.clock) {
        this._resetClock();
        this.clock = setInterval(() => this._tick(), 105);
      }
      await resume;
      return this.enabled && this.ctx.state === 'running';
    } catch {
      this.disable();
      return false;
    }
  }

  disable() {
    this.enabled = false;
    clearInterval(this.clock);
    this.clock = null;
    globalThis.document?.removeEventListener('visibilitychange', this.onVisibility);
    if (!this.master || this.ctx.state === 'closed') return;
    this.master.gain.setTargetAtTime(0, this.ctx.currentTime, .025);
    clearTimeout(this.sleep);
    this.sleep = setTimeout(() => {
      if (!this.enabled && this.ctx.state === 'running') this.ctx.suspend().catch(() => {});
    }, 215);
  }

  scene(name, dangerLevel = 0) {
    const place = Object.prototype.hasOwnProperty.call(places, name) ? name : 'menu';
    const danger = Math.max(0, Math.min(1, Number(dangerLevel) / 100 || 0));
    if (place === this.place && danger === this.danger) return;
    if (this.clock && place !== this.place) this._resetClock();
    this.place = place;
    this.danger = danger;
    if (this.enabled) this._mix();
  }

  _gain(value, to) {
    const gain = this.ctx.createGain();
    gain.gain.value = value;
    if (to) gain.connect(to);
    return gain;
  }

  _filter(type, hz, q = .65) {
    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = hz;
    filter.Q.value = q;
    return filter;
  }

  _buffer(seconds, channels, fill, rate = 24000) {
    const buf = this.ctx.createBuffer(channels, Math.floor(seconds * rate), rate);
    for (let ch = 0; ch < channels; ch++) fill(buf.getChannelData(ch), rate);
    return buf;
  }

  _build() {
    const c = this.ctx;
    this.master = this._gain(0, c.destination);
    const compressor = c.createDynamicsCompressor();
    compressor.threshold.value = -16;
    compressor.knee.value = 9;
    compressor.ratio.value = 4;
    compressor.attack.value = .004;
    compressor.release.value = .21;
    this.bus = this._filter('highpass', 29);
    this.bus.connect(compressor).connect(this.master);

    // One shared acoustic space. The irregular early reflections soften into a diffuse tail.
    this.room = c.createConvolver();
    this.room.buffer = this._buffer(1.95, 2, (data, rate) => {
      let low = 0;
      for (let i = Math.floor(random(.016, .026) * rate); i < data.length; i++) {
        low += .32 * (random(-1, 1) - low);
        data[i] = low * (1 - i / data.length) ** 3;
      }
    }, c.sampleRate);
    this.layers = places.menu.map(() => this._gain(0, this.bus));
    const [rain, wind, hum, pad, stress, echo] = this.layers;
    this.room.connect(echo);

    this.noise = this._buffer(6.7, 1, data => {
      for (let i = 0; i < data.length; i++) data[i] = random(-1, 1);
    });
    // The soft bed of rain is punctuated by individual impacts on glass and metal.
    const shower = this._buffer(11.9, 2, (data, rate) => {
      for (let i = 0; i < data.length; i++) data[i] = random(-.37, .37);
      for (let drop = 0; drop < 420; drop++) {
        const start = Math.floor(random(0, data.length));
        const freq = random(660, 3500) * 2 * Math.PI / rate;
        const length = Math.floor(rate * random(.012, .074));
        const volume = random(.12, .76);
        for (let j = 0; j < length; j++) {
          const splash = .32 * Math.sin(freq * j) + random(-.58, .58);
          data[(start + j) % data.length] += volume * splash * (1 - j / length) ** 3;
        }
      }
    });
    this._bed(shower, 560, 5400, .205, rain, .15, .043);
    this._bed(this.noise, 40, 185, .67, wind, .42, .067);
    this._bed(this.noise, 270, 580, .115, wind, .31, .103);
    this._bed(this.noise, 110, 340, .25, stress, .5, 1.92);
    this._bed(this.noise, 1900, 3600, .025, hum, .25, .48);
    for (const [hz, volume] of [[50, .019], [100.14, .013], [200.13, .004]])
      this._drone(hz, volume, hum, .24, .12);
    for (const [hz, volume, speed] of [[73.416, .038, .046], [110.04, .016, .059], [146.51, .012, .071], [147.04, .009, .039], [220.25, .004, .052]])
      this._drone(hz, volume, pad, .55, speed);
    this._drone(77.73, .034, stress, .44, 1.89);
    this._drone(155.09, .017, stress, .5, .96);
  }

  _modulate(param, hz, depth) {
    const osc = this.ctx.createOscillator();
    osc.frequency.value = hz;
    osc.connect(this._gain(depth, param));
    osc.start();
  }

  _bed(buffer, low, high, volume, to, depth, rate) {
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const gain = this._gain(volume, to);
    src.connect(this._filter('highpass', low)).connect(this._filter('lowpass', high)).connect(gain);
    this._modulate(gain.gain, rate, depth * volume);
    src.start(0, random(0, buffer.duration));
  }

  _drone(hz, volume, to, depth, rate) {
    const osc = this.ctx.createOscillator();
    osc.frequency.value = hz;
    const gain = this._gain(volume, to);
    this._modulate(gain.gain, rate, volume * depth);
    this._modulate(osc.detune, random(.08, .2), 1.9);
    osc.connect(gain);
    osc.start();
  }

  _mix() {
    const levels = [...places[this.place]];
    const balance = [.38, .23, .57, .57, .48, 1];
    if (this.place !== 'ending') levels[4] = Math.max(levels[4], this.danger ** 1.65 * .86);
    this.layers.forEach((layer, i) => layer.gain.setTargetAtTime(levels[i] * balance[i], this.ctx.currentTime, i === 4 ? .33 : .86));
  }

  // Every short-lived sound uses a rounded attack and a smooth finish, even under rapid input.
  _voice(source, tail, time, length, volume, attack, pan, wet) {
    const env = this._gain(0);
    env.gain.setValueAtTime(0, time);
    env.gain.linearRampToValueAtTime(volume, time + attack);
    env.gain.exponentialRampToValueAtTime(.00001, time + length);
    tail.connect(env);
    let output = env;
    if (pan && this.ctx.createStereoPanner) {
      output = this.ctx.createStereoPanner();
      output.pan.value = pan;
      env.connect(output);
    }
    output.connect(this.bus);
    if (wet) output.connect(this._gain(wet, this.room));
    if (source.buffer) source.start(time, random(0, this.noise.duration - length));
    else source.start(time);
    source.stop(time + length + .01);
  }

  _tone(time, hz, length, volume, attack = .006, pan = 0, wet = .25, endHz = hz) {
    const src = this.ctx.createOscillator();
    src.frequency.setValueAtTime(hz, time);
    if (endHz !== hz) src.frequency.exponentialRampToValueAtTime(endHz, time + length * .56);
    this._voice(src, src, time, length, volume, attack, pan, wet);
  }

  _hiss(time, low, high, length, volume, attack = .005, pan = 0, wet = .2) {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    const tail = src.connect(this._filter('highpass', low)).connect(this._filter('lowpass', high));
    this._voice(src, tail, time, length, volume, attack, pan, wet);
  }

  _bell(time, hz, length, volume, pan = 0, attack = .008) {
    this._tone(time, hz, length, volume, attack, pan, .74);
    this._tone(time, hz * 2.003, length * .66, volume * .33, attack, pan, .64);
    this._tone(time, hz * 3.986, length * .29, volume * .07, attack * .46, pan, .6);
  }

  _beat(t, v) {
    this._tone(t, 94, .23, .144 * v, .016, 0, .08, 46);
    this._hiss(t, 45, 205, .2, .38 * v, .018);
    this._tone(t + .166, 87, .17, .098 * v, .014, 0, .05, 54);
  }

  _step(t, v) {
    const pan = (this.foot *= -1) * random(.16, .33);
    this._hiss(t, 40, 240, .27, .95 * v, .012, pan, .64);
    this._tone(t, random(105, 137), .13, .055 * v, .01, pan, .41, 58);
    this._hiss(t + .04, 360, 1650, .29, .18 * v, .016, pan, .47);
    this._hiss(t + .085, 670, 4300, .17, .06 * v, .025, pan, .5);
  }

  _thunder(t, volume) {
    volume *= .63;
    const pan = random(-.61, .61);
    this._hiss(t, 42, 155, 4.8, 1.15 * volume, .29, pan, 1);
    this._hiss(t + .17, 65, 570, 2.24, .19 * volume, .14, pan, .85);
    this._hiss(t + .47, 32, 99, 5.3, 1.26 * volume, .63, -pan, 1.3);
    this._hiss(t + 1.3, 36, 118, 3.7, .69 * volume, .86, 0, 1);
  }

  _resetClock() {
    const t = this.ctx.currentTime;
    this.due = { step: t, breath: t + .28, beat: t + .1, texture: t + random(3, 7),
      thunder: t + random(6, 14), score: t + random(4, 11), motion: t + 1.2 };
  }

  _tick() {
    const c = this.ctx;
    if (!this.enabled || c.state !== 'running' || globalThis.document?.hidden) return;
    const t = c.currentTime, due = this.due, place = this.place;
    const chase = place === 'chase';
    const tension = chase ? 1 : this.danger;
    if (tension > .55 && place !== 'ending' && due.beat < t + .13) {
      const start = Math.max(t, due.beat);
      this._beat(start, (tension - .45) * 1.52);
      due.beat = start + .99 - .52 * tension;
    }
    if (chase && due.step < t + .13) {
      const start = Math.max(t, due.step);
      this._step(start, random(.55, .81));
      due.step = start + random(.286, .336);
    }
    if (chase && due.breath < t) {
      this._hiss(t, 440, 1900, 1.04, .136, .188, .1, .14);
      this._hiss(t + .66, 620, 2500, .81, .091, .23, -.09, .12);
      due.breath = t + random(1.6, 2.1);
    }
    if (due.motion < t && place === 'tram') {
      const speed = 1.86 + .38 * Math.sin(t * .17);
      for (const [offset, pan] of [[0, -.45], [speed * .125, .35]]) {
        this._hiss(t + offset, 74, 460, .35, random(.14, .26), .009, pan, .7);
        this._tone(t + offset, 189, .28, .019, .01, pan, .7, 147);
      }
      due.motion = t + speed;
    }
    if (due.motion < t && place === 'quay') {
      const pan = random(-.72, .72);
      this._hiss(t, 120, 970, 2.3, .11, .38, pan, .41);
      this._hiss(t + .2, 710, 3400, 1.8, .048, .36, pan, .49);
      due.motion = t + random(2.4, 4.7);
    }
    if (due.texture < t && !chase) {
      const pan = random(-.83, .83);
      if (place === 'depot' || place === 'tram') {
        const f = random(560, 720);
        this._hiss(t, 470, 1400, 1.8, .051, .19, pan, 1.3);
        this._tone(t, f, 1.71, .008, .29, pan, 1.25, f * .87);
        this._tone(t, f * 1.49, 1.23, .004, .29, pan, 1.37, f * 1.29);
      } else if (place === 'tunnel' || place === 'station' || place === 'morgue') {
        const f = random(480, 860);
        this._hiss(t, 940, 4200, .15, .061, .003, pan, 1.3);
        this._tone(t, f, .165, .023, .001, pan, 1.4, f * 1.65);
        this._tone(t + .21, f * .91, .127, .011, .001, -pan, 1.1, f * 1.42);
      } else if (place === 'quay' || place === 'roof') {
        this._tone(t, 97.99, 4.3, .019, .74, pan, 1.4, 97.67);
        this._tone(t, 195.98, 4.5, .012, .72, pan, 1.56, 195);
        this._tone(t, 293.9, 3.64, .006, .66, pan, 1.5, 292);
      } else {
        this._hiss(t, 220, 1030, 4.5, .109, 1.65, pan, 1.4);
        this._tone(t, 338, 5.8, .006, 1.74, pan, 1.3, 251);
        this._tone(t, 340, 5.2, .004, 1.66, pan, 1.2, 249);
      }
      due.texture = t + random(10, 27);
    }
    if (due.thunder < t) {
      this._thunder(t, (.14 + places[place][0] * .7) * random(.72, 1));
      due.thunder = t + random(24, 53);
    }
    if (due.score < t && !chase) {
      const phrase = motifs[this.motif++ % motifs.length];
      const tempo = random(.74, 1.21);
      phrase.forEach((n, i) => this._bell(t + [0, 1.5, 2.5, 4.8][i] * tempo, note(n), 5.7,
        random(.012, .021) * (place === 'menu' ? 1.46 : 1), random(-.47, .47), .18));
      due.score = t + random(18, 35);
    }
  }

  // A voiced pulse, breath and three vowel resonances. No microphone or sample downloads.
  _cry(time, length, pitch, pan, level, intercom = false) {
    const c = this.ctx, src = c.createBufferSource();
    src.buffer = this._buffer(length, 1, (samples, rate) => {
      let phase = 0, jitter = 0;
      for (let i = 0; i < samples.length; i++) {
        const x = i / samples.length, s = i / rate, air = random(-1, 1);
        jitter += .028 * (air - jitter);
        const rise = 1 - .38 * Math.exp(-x * 26);
        const strain = .035 * Math.sin(s * 39 + 5*x*x) + .018 * Math.sin(s * 83);
        phase += pitch * (rise - .42*x*x + strain + .19*jitter) / rate;
        const cycle = phase % 1;
        const pulse = cycle < .62 ? Math.sin(cycle * 10.134) : 0;
        const rough = .76 + .2*Math.sin(Math.PI*phase) + .14*Math.sin(s*52);
        const env = Math.min(1, s*32, (1-x)*4) * (1-.42*Math.exp(-900*(x-.61)**2));
        samples[i] = env * (rough*pulse + air*(.13+.28*x*x));
      }
    });
    const output = this._gain(level);
    for (const [hz,q,gain] of [[980,2,.85],[1710,4,.63],[3260,5,.36]]) {
      const band = this._filter('bandpass',hz,q);
      band.frequency.linearRampToValueAtTime(hz*.81,time+length);
      src.connect(band).connect(this._gain(gain,output));
    }
    let tail = output;
    if (intercom) tail = tail.connect(this._filter('highpass',710)).connect(this._filter('lowpass',2150));
    if (c.createStereoPanner) {
      tail = tail.connect(c.createStereoPanner());
      tail.pan.value = pan;
    }
    tail.connect(this.bus);
    tail.connect(this._gain(intercom ? .32 : 1.15,this.room));
    src.start(time);
  }

  infected(pan, distance, behind, chasing) {
    if (!this.enabled || this.ctx.state !== 'running') return;
    const t=this.ctx.currentTime+.01, level=Math.min(1,1.3/(distance+.34));
    this._hiss(t,45,behind?480:1080,.52,.46*level,.012,pan,.51);
    this._tone(t,93,.33,.083*level,.015,pan,.46,56);
    this._hiss(t+.19,210,behind?930:1950,.74,.24*level,.12,pan,.67);
    if(chasing || distance<2.1)this._cry(t+.11,.68,behind?104:138,pan,.165*level);
  }

  play(type) {
    if (!this.enabled || this.ctx.state === 'closed') return;
    const t = this.ctx.currentTime + .008;
    const gap = ['mimic','lunge','shaft','shaftRadio','sobs'].includes(type) ? 3 : type === 'tap' ? .045 : type === 'ending' ? 2 : type === 'signal' ? 1.35 : .13;
    if (t - (this.last.get(type) ?? -1e3) < gap) return;
    this.last.set(type, t);
    switch (type) {
      case 'decoy':
        for(const delay of [0,.48,.96])this._tone(t+delay,540,.59,.056,.12,0,.8,970);
        break;
      case 'sobs':
        [0,.38,1.14,1.52].forEach((dt,i)=>this._cry(t+dt,i%2?.54:.27,i%2?560:490,i<2?-.62:.62,.079));
        break;
      case 'shaft':
      case 'shaftRadio': {
        const radio = type === 'shaftRadio';
        if (radio) this._hiss(t,780,3500,.54,.19,.015);
        this._cry(t+.12,1.42,795,-.4,radio?.145:.16,radio);
        this._cry(t+.49,1.42,784,.56,.052,radio);
        break;
      }
      case 'mimic':
        this._cry(t,.84,860,.19,.22);
        [0,.19,.41].forEach((dt,i)=>this._cry(t+.78+dt,.16,390-i*59,-.3,.14));
        this._tone(t+.71,138,.98,.12,.02,0,.8,43);
        break;
      case 'lunge':
        this._hiss(t,90,1950,.75,.41,.018);
        this._cry(t+.05,.78,223,-.32,.23);
        this._tone(t,179,.86,.14,.012,.2,.9,45);
        break;
      case 'bolt':
        for(const dt of [0,.16]){
          this._hiss(t+dt,175,3500,.23,.42,.003);
          this._tone(t+dt,dt?225:420,.28,.11,.003,.13,.64,94);
        }
        break;
      case 'tap':
        this._hiss(t, 680, 3900, .045, .144, .002);
        this._tone(t, 476, .049, .055, .002, 0, .05, 261);
        break;
      case 'sms':
        this._bell(t, note(19), .47, .091, -.08);
        this._bell(t + .128, note(26), .81, .076, .08);
        break;
      case 'send':
        this._tone(t, 317, .195, .066, .035, .12, .17, 716);
        this._hiss(t, 750, 3100, .225, .093, .032);
        break;
      case 'evidence':
        this._hiss(t, 970, 4400, .34, .114, .049, -.24);
        this._bell(t + .066, note(14), 1.05, .065, -.09);
        this._bell(t + .23, note(19), 1.44, .06, .14);
        break;
      case 'good':
        [7, 15, 19].forEach((n, i) => this._bell(t + i * .109, note(n), 1.43, .062));
        break;
      case 'bad':
        this._hiss(t, 45, 490, 1.5, .48, .054, 0, .6);
        this._tone(t, 116, 1.39, .115, .034, 0, .63, 49);
        this._tone(t, 173, 1.09, .046, .049, .16, .78, 82);
        break;
      case 'heartbeat': this._beat(t, 1); break;
      case 'step': this._step(t, 1); break;
      case 'signal':
      case 'answer': {
        const pan = type === 'signal' ? -.32 : .26;
        const taps = type === 'signal' ? [0, .21, .42, .73] : [0, .21];
        taps.forEach((delta, i) => {
          this._hiss(t + delta, 184, 1450, .135, .24, .004, pan, .9);
          this._tone(t + delta, 281, i === 3 ? 1.17 : .22, .063, .004, pan, .91, 248);
          this._tone(t + delta, 648, i === 3 ? 1.07 : .15, .023, .004, pan, 1.1, 611);
          if (i === 3) this._hiss(t + delta, 545, 1940, .69, .09, .16, pan, .8);
        });
        break;
      }
      case 'radio':
        this._hiss(t, 990, 3950, .18, .16);
        this._hiss(t + .064, 440, 2560, .84, .19, .092);
        this._tone(t + .08, 930, .093, .032, .005, 0, .05, 921);
        this._hiss(t + .47, 890, 3550, .115, .16);
        break;
      case 'ending':
        [0, 7, 12, 14, 15, 7].forEach((n, i) => this._bell(t + [0, .6, 1.3, 2.4, 3.1, 4.6][i],
          note(n), 6.1, .052 - i * .003, i % 2 ? .18 : -.18, .12));
        break;
      case 'start':
        this._thunder(t, .84);
        this._tone(t, 91, 2.51, .106, .14, 0, .6, 55);
        this._bell(t + .38, note(12), 3.7, .042, .21, .22);
        break;
      case 'shutter':
        this._hiss(t, 820, 5150, .075, .226, .002);
        this._hiss(t + .062, 165, 1260, .21, .35, .005);
        this._hiss(t + .124, 990, 3600, .095, .235, .002);
        this._tone(t + .12, 463, .064, .052, .003, 0, .14, 188);
        break;
    }
  }
}
