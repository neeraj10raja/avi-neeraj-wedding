(() => {
  const one = (selector, root = document) => root.querySelector(selector);
  const all = (selector, root = document) => [...root.querySelectorAll(selector)];
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.body.classList.add('env-js');

  const gate = one('#envelopeStage');
  const seal = one('#openEnvelope');
  const invitationCard = one('#revealedInviteCard');
  const zoomCard = one('#envelopeZoomCard');
  const instruction = one('.env-instruction');
  const musicToggle = one('#musicToggle');
  const AudioEngine = window.AudioContext || window.webkitAudioContext;
  const musicPattern = [293.66, 329.63, 392, 440, 392, 329.63, 493.88, 440, 392, 329.63, 293.66, 220];
  let musicContext;
  let musicMaster;
  let musicBus;
  let musicTimer;
  let musicNextNote = 0;
  let musicStep = 0;
  let musicWantsPlayback = false;
  let musicSuspendTimer;

  const updateMusicUI = (playing) => {
    document.body.classList.toggle('music-playing', playing);
    if (!musicToggle) return;
    musicToggle.setAttribute('aria-pressed', String(playing));
    musicToggle.setAttribute('aria-label', playing ? 'Pause background music' : 'Play background music');
  };

  const makeReverb = (context) => {
    const length = Math.floor(context.sampleRate * 3.2);
    const impulse = context.createBuffer(2, length, context.sampleRate);
    for (let channel = 0; channel < impulse.numberOfChannels; channel += 1) {
      const data = impulse.getChannelData(channel);
      for (let index = 0; index < length; index += 1) {
        data[index] = (Math.random() * 2 - 1) * Math.pow(1 - index / length, 3.1);
      }
    }
    return impulse;
  };

  const playSoftNote = (frequency, when) => {
    if (!musicContext || !musicBus) return;
    const duration = 4.8;
    const oscillator = musicContext.createOscillator();
    const harmonic = musicContext.createOscillator();
    const harmonicGain = musicContext.createGain();
    const filter = musicContext.createBiquadFilter();
    const envelope = musicContext.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(frequency, when);
    harmonic.type = 'triangle';
    harmonic.frequency.setValueAtTime(frequency * 2, when);
    harmonic.detune.setValueAtTime(3, when);
    harmonicGain.gain.setValueAtTime(.16, when);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1650, when);
    filter.Q.setValueAtTime(.7, when);
    envelope.gain.setValueAtTime(.0001, when);
    envelope.gain.exponentialRampToValueAtTime(.1, when + .42);
    envelope.gain.exponentialRampToValueAtTime(.0001, when + duration);
    oscillator.connect(filter);
    harmonic.connect(harmonicGain);
    harmonicGain.connect(filter);
    filter.connect(envelope);
    envelope.connect(musicBus);
    oscillator.start(when);
    harmonic.start(when);
    oscillator.stop(when + duration + .1);
    harmonic.stop(when + duration + .1);
  };

  const playSoftChime = (frequency, when) => {
    if (!musicContext || !musicBus) return;
    const chime = musicContext.createOscillator();
    const envelope = musicContext.createGain();
    chime.type = 'sine';
    chime.frequency.setValueAtTime(frequency, when);
    chime.frequency.exponentialRampToValueAtTime(frequency * .996, when + 3.2);
    envelope.gain.setValueAtTime(.0001, when);
    envelope.gain.exponentialRampToValueAtTime(.032, when + .04);
    envelope.gain.exponentialRampToValueAtTime(.0001, when + 3.2);
    chime.connect(envelope);
    envelope.connect(musicBus);
    chime.start(when);
    chime.stop(when + 3.3);
  };

  const fillMusicQueue = () => {
    if (!musicContext || musicContext.state !== 'running') return;
    while (musicNextNote < musicContext.currentTime + 1) {
      const frequency = musicPattern[musicStep % musicPattern.length];
      playSoftNote(frequency, musicNextNote);
      if (musicStep % 4 === 2) playSoftChime(frequency * 2, musicNextNote + .85);
      musicNextNote += musicStep % 3 === 1 ? 3 : 2.7;
      musicStep += 1;
    }
  };

  const setupMusic = () => {
    if (musicContext) return true;
    if (!AudioEngine || !musicToggle) return false;
    musicContext = new AudioEngine();
    musicMaster = musicContext.createGain();
    musicBus = musicContext.createGain();
    const reverb = musicContext.createConvolver();
    const reverbLevel = musicContext.createGain();
    const compressor = musicContext.createDynamicsCompressor();
    const droneFilter = musicContext.createBiquadFilter();
    const droneGain = musicContext.createGain();
    reverb.buffer = makeReverb(musicContext);
    reverbLevel.gain.value = .16;
    musicBus.gain.value = .9;
    musicMaster.gain.value = .0001;
    compressor.threshold.value = -22;
    compressor.knee.value = 24;
    compressor.ratio.value = 4;
    compressor.attack.value = .006;
    compressor.release.value = .28;
    musicBus.connect(musicMaster);
    musicBus.connect(reverb);
    reverb.connect(reverbLevel);
    reverbLevel.connect(musicMaster);
    musicMaster.connect(compressor);
    compressor.connect(musicContext.destination);
    droneFilter.type = 'lowpass';
    droneFilter.frequency.value = 720;
    droneGain.gain.value = .033;
    [146.83, 220].forEach((frequency, index) => {
      const drone = musicContext.createOscillator();
      drone.type = index ? 'sine' : 'triangle';
      drone.frequency.value = frequency;
      drone.detune.value = index ? 4 : -3;
      drone.connect(droneFilter);
      drone.start();
    });
    const breath = musicContext.createOscillator();
    const breathDepth = musicContext.createGain();
    breath.frequency.value = .07;
    breathDepth.gain.value = .006;
    breath.connect(breathDepth);
    breathDepth.connect(droneGain.gain);
    breath.start();
    droneFilter.connect(droneGain);
    droneGain.connect(musicBus);
    musicNextNote = musicContext.currentTime + .15;
    musicTimer = window.setInterval(fillMusicQueue, 450);
    musicToggle.hidden = false;
    document.body.classList.add('music-ready');
    return true;
  };

  const resumeMusic = async () => {
    if (!setupMusic()) return;
    clearTimeout(musicSuspendTimer);
    musicWantsPlayback = true;
    await musicContext.resume();
    musicNextNote = Math.max(musicNextNote, musicContext.currentTime + .12);
    musicMaster.gain.cancelScheduledValues(musicContext.currentTime);
    musicMaster.gain.setValueAtTime(Math.max(musicMaster.gain.value, .0001), musicContext.currentTime);
    musicMaster.gain.linearRampToValueAtTime(.24, musicContext.currentTime + 2.2);
    fillMusicQueue();
    updateMusicUI(true);
  };

  const pauseMusic = () => {
    if (!musicContext || !musicMaster) return;
    musicWantsPlayback = false;
    musicMaster.gain.cancelScheduledValues(musicContext.currentTime);
    musicMaster.gain.setValueAtTime(Math.max(musicMaster.gain.value, .0001), musicContext.currentTime);
    musicMaster.gain.exponentialRampToValueAtTime(.0001, musicContext.currentTime + .6);
    updateMusicUI(false);
    clearTimeout(musicSuspendTimer);
    musicSuspendTimer = window.setTimeout(() => {
      if (!musicWantsPlayback) musicContext.suspend();
    }, 650);
  };

  musicToggle?.addEventListener('click', () => {
    if (musicWantsPlayback) pauseMusic();
    else void resumeMusic();
  });
  document.addEventListener('visibilitychange', () => {
    if (!musicContext) return;
    if (document.hidden) musicContext.suspend();
    else if (musicWantsPlayback) void musicContext.resume().then(fillMusicQueue);
  });

  const enterInvitation = () => {
    if (!gate) return;
    gate.classList.add('gone');
    document.body.style.overflow = 'auto';
    document.body.classList.remove('invitation-revealing');
    document.body.classList.add('invitation-open');
    window.scrollTo(0, 0);
  };
  const zoomIntoInvitation = () => {
    if (!gate || !invitationCard || !zoomCard || reduceMotion) {
      enterInvitation();
      return;
    }
    const cardRect = invitationCard.getBoundingClientRect();
    const viewportWidth = Math.max(window.innerWidth, 1);
    const viewportHeight = Math.max(window.innerHeight, 1);
    const startTransform = `translate3d(${cardRect.left}px, ${cardRect.top}px, 0) scale(${cardRect.width / viewportWidth}, ${cardRect.height / viewportHeight})`;
    document.body.classList.add('invitation-revealing');
    gate.classList.add('zooming');
    zoomCard.style.opacity = '1';
    zoomCard.style.visibility = 'visible';
    const finish = () => {
      if (gate.classList.contains('gone')) return;
      enterInvitation();
    };
    if (!zoomCard.animate) {
      zoomCard.style.transform = 'none';
      window.setTimeout(finish, 900);
      return;
    }
    const zoomAnimation = zoomCard.animate([
      {transform: startTransform, borderRadius: '6px', opacity: .22},
      {offset: .14, opacity: 1},
      {transform: 'translate3d(0, 0, 0) scale(1)', borderRadius: '0px', opacity: 1}
    ], {
      duration: 1450,
      easing: 'cubic-bezier(.2,.76,.18,1)',
      fill: 'forwards'
    });
    zoomAnimation.addEventListener('finish', finish, {once: true});
    zoomAnimation.addEventListener('cancel', finish, {once: true});
  };
  if (seal && gate && invitationCard) {
    seal.onclick = () => {
      seal.disabled = true;
      void resumeMusic();
      gate.classList.add('flap-opening');
      if (instruction) instruction.textContent = 'Opening envelope';
      setTimeout(() => {
        gate.classList.add('card-revealed');
        if (instruction) instruction.textContent = 'Opening invitation';
      }, reduceMotion ? 20 : 950);
      setTimeout(zoomIntoInvitation, reduceMotion ? 70 : 2450);
    };
  }

  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in-view');
        revealObserver.unobserve(entry.target);
      }
    });
  }, {threshold: .12, rootMargin: '0px 0px -8% 0px'});
  all('[data-reveal]').forEach((element) => revealObserver.observe(element));

  const navItems = all('.env-journey [data-section]');
  const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      navItems.forEach((item) => item.classList.toggle('active', item.dataset.section === entry.target.id));
    });
  }, {rootMargin: '-42% 0px -45% 0px'});
  all('.env-observed').forEach((section) => sectionObserver.observe(section));

  const hero = one('.env-hero');
  let ticking = false;
  const updateParallax = () => {
    if (hero && !reduceMotion) {
      const offset = Math.min(Math.max(scrollY * .12, 0), 90);
      hero.style.setProperty('--hero-shift', offset + 'px');
    }
    ticking = false;
  };
  addEventListener('scroll', () => {
    if (!ticking) {
      requestAnimationFrame(updateParallax);
      ticking = true;
    }
  }, {passive: true});

  const scratch = one('#envScratch');
  const scratchMeter = one('#scratchProgress');
  if (scratch && scratchMeter) {
    let lastPoint = null;
    let distance = 0;
    const updateMeter = (event) => {
      if (!lastPoint || !(event.buttons & 1)) return;
      distance += Math.hypot(event.clientX - lastPoint.x, event.clientY - lastPoint.y);
      lastPoint = {x: event.clientX, y: event.clientY};
      scratchMeter.style.setProperty('--scratch', Math.min(distance / 9, 100) + '%');
      if (Number.parseFloat(scratch.style.opacity || '1') < .3) scratchMeter.style.setProperty('--scratch', '100%');
    };
    scratch.addEventListener('pointerdown', (event) => {
      lastPoint = {x: event.clientX, y: event.clientY};
      navigator.vibrate?.(8);
    });
    scratch.addEventListener('pointermove', updateMeter);
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((type) => scratch.addEventListener(type, () => { lastPoint = null; }));
    scratch.addEventListener('transitionend', () => scratchMeter.style.setProperty('--scratch', '100%'));
  }

  const danceFloor = one('.env-sangeet');
  one('#discoBall')?.addEventListener('click', () => {
    const isLit = danceFloor?.classList.toggle('lit');
    navigator.vibrate?.(isLit ? [25, 35, 25] : 15);
    window.toast?.(isLit ? 'Dance floor lights on ✦' : 'Dance floor lights dimmed');
  });

  const calendarEvents = {
    sangeet: {
      filename: 'Avi-Neeraj-Sangeet.ics',
      uid: 'sangeet-20261227-avi-neeraj',
      start: '20261227T113000Z',
      end: '20261227T170000Z',
      title: 'Neeraj & Avi · Sangeet Sandhya',
      location: "Flag's Banquet, Lokhandwala Complex, Andheri West, Mumbai",
      description: 'Music, dance and garba. Dress code: Shimmer & Shine. Dinner from 8:00 PM.'
    },
    wedding: {
      filename: 'Avi-Neeraj-Wedding.ics',
      uid: 'wedding-20261228-avi-neeraj',
      start: '20261228T100000Z',
      end: '20261228T173000Z',
      title: 'Neeraj & Avi · Shubh Lagna',
      location: 'Hotel Sea Princess, 969 Juhu Tara Road, Juhu, Mumbai 400049',
      description: 'Baraat at 3:30 PM, Varmala at 5:30 PM, Mangal Fera at 6:00 PM, dinner and reception from 8:00 PM.'
    }
  };
  const escapeIcs = (value) => value.replaceAll('\\', '\\\\').replaceAll(',', '\\,').replaceAll(';', '\\;').replaceAll('\n', '\\n');
  all('[data-calendar]').forEach((button) => button.addEventListener('click', () => {
    const event = calendarEvents[button.dataset.calendar];
    if (!event) return;
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Neeraj and Avi//Wedding Invitation//EN',
      'CALSCALE:GREGORIAN',
      'BEGIN:VEVENT',
      'UID:' + event.uid + '@avi-neeraj-wedding',
      'DTSTAMP:' + new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''),
      'DTSTART:' + event.start,
      'DTEND:' + event.end,
      'SUMMARY:' + escapeIcs(event.title),
      'LOCATION:' + escapeIcs(event.location),
      'DESCRIPTION:' + escapeIcs(event.description),
      'END:VEVENT',
      'END:VCALENDAR'
    ].join('\r\n');
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([ics], {type: 'text/calendar;charset=utf-8'}));
    link.download = event.filename;
    document.body.append(link);
    link.click();
    setTimeout(() => {
      URL.revokeObjectURL(link.href);
      link.remove();
    }, 500);
    window.toast?.('Calendar invitation ready');
  }));

  const rsvpForm = one('#envRsvpForm');
  const attendanceInputs = rsvpForm ? all('input[name="attendance"]', rsvpForm) : [];
  const celebrationInputs = rsvpForm ? all('input[name="event"]', rsvpForm) : [];
  const syncRsvpOptions = () => {
    if (!rsvpForm) return;
    const isAttending = one('input[name="attendance"]:checked', rsvpForm)?.value === 'joyfully accept';
    celebrationInputs.forEach((input) => { input.disabled = !isAttending; });
    rsvpForm.classList.toggle('is-declining', !isAttending);
  };
  attendanceInputs.forEach((input) => input.addEventListener('change', syncRsvpOptions));
  syncRsvpOptions();
  rsvpForm?.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!rsvpForm.reportValidity()) return;
    const name = one('#rsvpName')?.value.trim();
    const attendance = one('input[name="attendance"]:checked', rsvpForm)?.value || 'joyfully accept';
    const celebrations = all('input[name="event"]:checked', rsvpForm).map((input) => input.value);
    const note = one('#rsvpNote')?.value.trim();
    const isAttending = attendance === 'joyfully accept';
    const lines = [
      'Hello! This is ' + name + '.',
      'We ' + attendance + ' Neeraj & Avi’s wedding invitation.',
      isAttending && celebrations.length ? 'Celebrations: ' + celebrations.join(' & ') : '',
      note ? 'Warm message: ' + note : '',
      'With love and best wishes to both families.'
    ].filter(Boolean);
    window.open('https://wa.me/?text=' + encodeURIComponent(lines.join('\n')), '_blank', 'noopener');
  });
})();
