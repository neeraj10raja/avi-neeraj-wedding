(() => {
  const one = (selector, root = document) => root.querySelector(selector);
  const all = (selector, root = document) => [...root.querySelectorAll(selector)];
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.body.classList.add('env-js');

  const petals = one('.env-petals');
  if (petals && !reduceMotion) {
    const positions = [6, 15, 24, 37, 48, 59, 68, 77, 87, 95, 31, 73];
    positions.forEach((left, index) => {
      const petal = document.createElement('i');
      petal.style.setProperty('--left', left + '%');
      petal.style.setProperty('--fall', (7 + (index % 5) * 1.15) + 's');
      petal.style.setProperty('--delay', (-index * .73) + 's');
      petal.style.transform = 'scale(' + (.65 + (index % 4) * .16) + ')';
      petals.append(petal);
    });
  }

  const gate = one('#envelopeStage');
  const envelope = one('.envelope3d');
  const seal = one('#openEnvelope');
  const letter = one('.env-letter');
  const portal = one('.env-card-portal');
  if (seal && gate && envelope) {
    const beginPortalZoom = () => {
      if (!letter || !portal) {
        gate.classList.add('zooming');
        return;
      }
      const rect = letter.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const farthestX = Math.max(centerX, innerWidth - centerX);
      const farthestY = Math.max(centerY, innerHeight - centerY);
      const coverScale = Math.min(7.5, Math.max(3.1, Math.max(
        farthestX * 2 / rect.width,
        farthestY * 2 / rect.height
      ) * 1.1));
      portal.style.setProperty('--portal-left', rect.left + 'px');
      portal.style.setProperty('--portal-top', rect.top + 'px');
      portal.style.setProperty('--portal-width', rect.width + 'px');
      portal.style.setProperty('--portal-height', rect.height + 'px');
      portal.style.setProperty('--portal-scale', coverScale.toFixed(3));
      portal.classList.add('portal-ready');
      requestAnimationFrame(() => requestAnimationFrame(() => gate.classList.add('zooming')));
    };
    seal.onclick = () => {
      seal.disabled = true;
      navigator.vibrate?.([24, 38, 14]);
      document.body.classList.add('invitation-revealing');
      gate.classList.add('opening');
      envelope.classList.add('open');
      setTimeout(beginPortalZoom, reduceMotion ? 40 : 1380);
      setTimeout(() => gate.classList.add('portal-dissolve'), reduceMotion ? 60 : 2210);
      setTimeout(() => gate.classList.add('finishing'), reduceMotion ? 80 : 3020);
      setTimeout(() => {
        gate.classList.add('gone');
        document.body.style.overflow = 'auto';
        document.body.classList.add('invitation-open');
        document.body.classList.remove('invitation-revealing');
        one('#welcome')?.scrollIntoView({block: 'start'});
      }, reduceMotion ? 140 : 3220);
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
      title: 'Avi & Neeraj · Sangeet Sandhya',
      location: "Flag's Banquet, Lokhandwala Complex, Andheri West, Mumbai",
      description: 'Music, dance and garba. Dress code: Shimmer & Shine. Dinner from 8:00 PM.'
    },
    wedding: {
      filename: 'Avi-Neeraj-Wedding.ics',
      uid: 'wedding-20261228-avi-neeraj',
      start: '20261228T100000Z',
      end: '20261228T173000Z',
      title: 'Avi & Neeraj · Shubh Lagna',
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
      'PRODID:-//Avi and Neeraj//Wedding Invitation//EN',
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
      'We ' + attendance + ' Avi & Neeraj’s wedding invitation.',
      isAttending && celebrations.length ? 'Celebrations: ' + celebrations.join(' & ') : '',
      note ? 'Warm message: ' + note : '',
      'With love and best wishes to both families.'
    ].filter(Boolean);
    window.open('https://wa.me/?text=' + encodeURIComponent(lines.join('\n')), '_blank', 'noopener');
  });
})();
