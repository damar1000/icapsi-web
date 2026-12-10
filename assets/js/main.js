// ICAPSI 2027 — Full 3D WebGL World, Interactive 3D Tilt, Parallax & Interactions
(function () {
  var prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Countdown to 5 November 2027, 08:00 WIB (UTC+7)
  var target = new Date('2027-11-05T08:00:00+07:00').getTime();
  var els = {
    d: document.getElementById('cd-days'),
    h: document.getElementById('cd-hours'),
    m: document.getElementById('cd-mins'),
    s: document.getElementById('cd-secs')
  };
  function pad(n) { return String(n).padStart(2, '0'); }
  function tick() {
    var diff = Math.max(0, target - Date.now());
    els.d.textContent = Math.floor(diff / 86400000);
    els.h.textContent = pad(Math.floor(diff / 3600000) % 24);
    els.m.textContent = pad(Math.floor(diff / 60000) % 60);
    els.s.textContent = pad(Math.floor(diff / 1000) % 60);
  }
  if (els.d) { tick(); setInterval(tick, 1000); }

  // Header background & floating Back-to-Top visibility on scroll
  var header = document.querySelector('.site-header');
  var toTopButtons = document.querySelectorAll('.to-top');
  function onScrollHeader() {
    var y = window.scrollY;
    if (header) header.classList.toggle('scrolled', y > 40);
    toTopButtons.forEach(function (btn) { btn.classList.toggle('visible', y > 320); });
  }
  window.addEventListener('scroll', onScrollHeader, { passive: true });
  onScrollHeader();

  // Mobile nav
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.querySelector('.main-nav');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open);
    });
    nav.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') {
        nav.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
      }
    });
  }

  // Dark / Light Theme Switch (Dark Mode is default)
  var themeBtn = document.getElementById('theme-toggle');
  var onThemeChange = null;
  function isLightTheme() {
    return document.documentElement.getAttribute('data-theme') === 'light';
  }
  function updateThemeButton() {
    if (!themeBtn) return;
    var light = isLightTheme();
    themeBtn.setAttribute('aria-label', light ? 'Switch to dark mode' : 'Switch to light mode');
    themeBtn.setAttribute('title', light ? 'Switch to dark mode' : 'Switch to light mode');
  }
  updateThemeButton();
  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      var nextLight = !isLightTheme();
      if (nextLight) {
        document.documentElement.setAttribute('data-theme', 'light');
      } else {
        document.documentElement.removeAttribute('data-theme');
      }
      try { localStorage.setItem('icapsi-theme', nextLight ? 'light' : 'dark'); } catch (e) {}
      updateThemeButton();
      if (onThemeChange) onThemeChange(nextLight);
    });
  }

  // Batch 1 / Batch 2 Timeline Switcher
  var batchTabs = document.querySelectorAll('.batch-tab');
  var timelineList = document.getElementById('timeline-list');
  if (batchTabs.length && timelineList) {
    batchTabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        var batch = tab.getAttribute('data-batch');
        batchTabs.forEach(function (t) {
          var active = t === tab;
          t.classList.toggle('active', active);
          t.setAttribute('aria-selected', active ? 'true' : 'false');
        });
        timelineList.querySelectorAll('[data-b1][data-b2]').forEach(function (el) {
          el.textContent = el.getAttribute('data-b' + batch);
        });
      });
    });
  }

  // Smooth Back to Top (works reliably even with fixed header)
  document.querySelectorAll('.to-top').forEach(function (btn) {
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    });
  });

  // Active nav link + reveal on scroll
  if ('IntersectionObserver' in window) {
    if (nav) {
      var links = nav.querySelectorAll('a:not(.btn)');
      var spy = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          links.forEach(function (a) {
            a.classList.toggle('active', a.getAttribute('href') === '#' + entry.target.id);
          });
        });
      }, { rootMargin: '-45% 0px -50% 0px' });
      document.querySelectorAll('section[id]').forEach(function (s) { spy.observe(s); });
    }

    var revealTargets = document.querySelectorAll('.section-head, .track, .speaker, .card, .fee-card, .timeline li, .pv, .organizer, .venue-visual');
    var rev = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { entry.target.classList.add('in'); rev.unobserve(entry.target); }
      });
    }, { threshold: 0.08 });
    revealTargets.forEach(function (el) { el.classList.add('reveal'); rev.observe(el); });
  }

  // Interactive 3D Mouse-Tilt & Specular Sheen for [data-tilt] cards
  if (!prefersReducedMotion && window.matchMedia('(pointer: fine)').matches) {
    document.querySelectorAll('[data-tilt]').forEach(function (card) {
      card.addEventListener('mousemove', function (e) {
        var rect = card.getBoundingClientRect();
        var x = e.clientX - rect.left;
        var y = e.clientY - rect.top;
        var px = (x / rect.width) - 0.5;
        var py = (y / rect.height) - 0.5;
        var rx = (-py * 13).toFixed(2);
        var ry = (px * 13).toFixed(2);
        card.style.setProperty('--mx', (x / rect.width * 100).toFixed(1) + '%');
        card.style.setProperty('--my', (y / rect.height * 100).toFixed(1) + '%');
        card.style.transform = 'perspective(1100px) rotateX(' + rx + 'deg) rotateY(' + ry + 'deg) translateZ(12px)';
      });
      card.addEventListener('mouseleave', function () {
        card.style.transform = '';
      });
    });
  }

  // Smooth scroll parallax for [data-parallax]
  if (!prefersReducedMotion) {
    var parallaxEls = Array.prototype.slice.call(document.querySelectorAll('[data-parallax]'));
    var ticking = false;

    function updateParallax() {
      ticking = false;
      var vh = window.innerHeight || 800;
      parallaxEls.forEach(function (el) {
        var speed = parseFloat(el.getAttribute('data-parallax')) || 0;
        var rect = el.getBoundingClientRect();
        var centerOffset = rect.top + rect.height / 2 - vh / 2;
        var offset = Math.max(-85, Math.min(85, centerOffset * speed));
        el.style.transform = 'translate3d(0, ' + offset.toFixed(1) + 'px, 0)';
      });
    }

    function requestParallax() {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(updateParallax);
      }
    }

    window.addEventListener('scroll', requestParallax, { passive: true });
    window.addEventListener('resize', requestParallax, { passive: true });
    updateParallax();
  }

  // Full-Page Three.js 3D Architectural World (#webgl-world)
  var canvas = document.getElementById('webgl-world');
  if (window.THREE && canvas && !prefersReducedMotion) {
    var THREE = window.THREE;
    var scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x09101A, 0.0014);

    var camera = new THREE.PerspectiveCamera(55, window.innerWidth / Math.max(1, window.innerHeight), 1, 1200);
    camera.position.set(0, 0, 290);

    var renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);

    // 1. Lively 3D Architectural Globe (Nested Polyhedra + Dual Orbital Rings)
    var coreGroup = new THREE.Group();
    scene.add(coreGroup);

    var innerGeo = new THREE.IcosahedronGeometry(72, 1);
    var innerMat = new THREE.MeshBasicMaterial({
      color: 0xD29E56,
      wireframe: true,
      transparent: true,
      opacity: 0.24
    });
    var innerMesh = new THREE.Mesh(innerGeo, innerMat);
    coreGroup.add(innerMesh);

    var outerGeo = new THREE.IcosahedronGeometry(100, 1);
    var outerMat = new THREE.MeshBasicMaterial({
      color: 0x5B7A9E,
      wireframe: true,
      transparent: true,
      opacity: 0.18
    });
    var outerMesh = new THREE.Mesh(outerGeo, outerMat);
    coreGroup.add(outerMesh);

    var ring1Geo = new THREE.TorusGeometry(130, 0.48, 16, 180);
    var ring1Mat = new THREE.MeshBasicMaterial({
      color: 0xE8C48B,
      transparent: true,
      opacity: 0.3,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    var ring1 = new THREE.Mesh(ring1Geo, ring1Mat);
    ring1.rotation.x = Math.PI * 0.36;
    ring1.rotation.y = Math.PI * 0.14;
    coreGroup.add(ring1);

    var ring2Geo = new THREE.TorusGeometry(158, 0.38, 16, 180);
    var ring2Mat = new THREE.MeshBasicMaterial({
      color: 0x6E95BF,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    var ring2 = new THREE.Mesh(ring2Geo, ring2Mat);
    ring2.rotation.x = -Math.PI * 0.28;
    ring2.rotation.y = -Math.PI * 0.22;
    coreGroup.add(ring2);

    // Smooth circular glow sprite (strictly transparent outer margin)
    var spriteCanvas = document.createElement('canvas');
    spriteCanvas.width = 64;
    spriteCanvas.height = 64;
    var sctx = spriteCanvas.getContext('2d');
    sctx.clearRect(0, 0, 64, 64);
    var grad = sctx.createRadialGradient(32, 32, 1, 32, 32, 26);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.35, 'rgba(255,255,255,0.82)');
    grad.addColorStop(0.75, 'rgba(255,255,255,0.16)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    sctx.fillStyle = grad;
    sctx.beginPath();
    sctx.arc(32, 32, 26, 0, Math.PI * 2);
    sctx.fill();
    var nodeTexture = new THREE.CanvasTexture(spriteCanvas);

    // 2. Clean Floating Bokeh Stars (no busy spiderweb lines)
    var count = window.innerWidth < 768 ? 28 : 50;
    var spreadX = 520;
    var spreadY = 340;
    var spreadZ = 320;
    var positions = new Float32Array(count * 3);
    var colors = new Float32Array(count * 3);
    var velocities = [];

    var gold = new THREE.Color(0xD29E56);
    var goldLight = new THREE.Color(0xE8C48B);
    var blueSoft = new THREE.Color(0x6E95BF);

    for (var i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * spreadX;
      positions[i * 3 + 1] = (Math.random() - 0.5) * spreadY;
      positions[i * 3 + 2] = (Math.random() - 0.5) * spreadZ;
      velocities.push({
        x: (Math.random() - 0.5) * 0.12,
        y: (Math.random() - 0.5) * 0.12,
        z: (Math.random() - 0.5) * 0.09
      });
      var c = i % 3 === 0 ? gold : (i % 3 === 1 ? goldLight : blueSoft);
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    var particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    particleGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    var particleMat = new THREE.PointsMaterial({
      size: 6.5,
      map: nodeTexture,
      vertexColors: true,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    var points = new THREE.Points(particleGeo, particleMat);
    scene.add(points);

    function applyThreeTheme(light) {
      scene.fog.color.setHex(light ? 0xF2F6FB : 0x09101A);
      innerMat.color.setHex(light ? 0xB57F35 : 0xD29E56);
      innerMat.opacity = light ? 0.24 : 0.24;
      outerMat.color.setHex(light ? 0x3A506B : 0x5B7A9E);
      outerMat.opacity = light ? 0.2 : 0.18;
      ring1Mat.color.setHex(light ? 0xB57F35 : 0xE8C48B);
      ring1Mat.blending = light ? THREE.NormalBlending : THREE.AdditiveBlending;
      ring1Mat.opacity = light ? 0.34 : 0.3;
      ring2Mat.color.setHex(light ? 0x3A506B : 0x6E95BF);
      ring2Mat.blending = light ? THREE.NormalBlending : THREE.AdditiveBlending;
      ring2Mat.opacity = light ? 0.28 : 0.24;
      particleMat.blending = light ? THREE.NormalBlending : THREE.AdditiveBlending;
      particleMat.opacity = light ? 0.55 : 0.78;
      innerMat.needsUpdate = true;
      outerMat.needsUpdate = true;
      ring1Mat.needsUpdate = true;
      ring2Mat.needsUpdate = true;
      particleMat.needsUpdate = true;
    }
    onThemeChange = applyThreeTheme;
    applyThreeTheme(isLightTheme());

    var pointerX = 0;
    var pointerY = 0;
    var scrollProgress = 0;

    window.addEventListener('mousemove', function (e) {
      pointerX = (e.clientX / window.innerWidth - 0.5) * 2;
      pointerY = (e.clientY / window.innerHeight - 0.5) * 2;
    }, { passive: true });

    function updateScrollProgress() {
      var docH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      scrollProgress = Math.max(0, Math.min(1, window.scrollY / docH));
    }
    window.addEventListener('scroll', updateScrollProgress, { passive: true });
    updateScrollProgress();

    window.addEventListener('resize', function () {
      var w = window.innerWidth;
      var h = Math.max(1, window.innerHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });

    function animate() {
      window.requestAnimationFrame(animate);

      // Gentle drift for ambient stars
      var posArr = particleGeo.attributes.position.array;
      for (var i = 0; i < count; i++) {
        var ix = i * 3;
        posArr[ix] += velocities[i].x;
        posArr[ix + 1] += velocities[i].y;
        posArr[ix + 2] += velocities[i].z;

        if (posArr[ix] > spreadX / 2 || posArr[ix] < -spreadX / 2) velocities[i].x *= -1;
        if (posArr[ix + 1] > spreadY / 2 || posArr[ix + 1] < -spreadY / 2) velocities[i].y *= -1;
        if (posArr[ix + 2] > spreadZ / 2 || posArr[ix + 2] < -spreadZ / 2) velocities[i].z *= -1;
      }
      particleGeo.attributes.position.needsUpdate = true;

      // Lively globe rotation + responsive mouse-following tilt
      innerMesh.rotation.y += 0.0022;
      innerMesh.rotation.x += 0.0012;
      outerMesh.rotation.y -= 0.0015;
      outerMesh.rotation.z += 0.001;
      ring1.rotation.z += 0.0018;
      ring2.rotation.z -= 0.0014;

      var targetCoreX = Math.sin(scrollProgress * Math.PI * 2) * 75 + pointerX * 22;
      var targetCoreY = (0.5 - scrollProgress) * 34 - pointerY * 16;
      coreGroup.position.x += (targetCoreX - coreGroup.position.x) * 0.05;
      coreGroup.position.y += (targetCoreY - coreGroup.position.y) * 0.05;
      coreGroup.rotation.y += (scrollProgress * Math.PI * 1.2 + pointerX * 0.45 - coreGroup.rotation.y) * 0.05;
      coreGroup.rotation.x += (-pointerY * 0.32 - coreGroup.rotation.x) * 0.05;

      var targetCamZ = 290 - Math.sin(scrollProgress * Math.PI) * 60;
      var targetCamX = pointerX * 30;
      var targetCamY = -pointerY * 20;
      camera.position.x += (targetCamX - camera.position.x) * 0.055;
      camera.position.y += (targetCamY - camera.position.y) * 0.055;
      camera.position.z += (targetCamZ - camera.position.z) * 0.055;
      camera.lookAt(0, 0, 0);

      renderer.render(scene, camera);
    }

    animate();
  }
})();
