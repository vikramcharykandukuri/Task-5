// CosmoVoyage: Orbit Docking Simulator module

export function initDockingSimulator(showToast) {
  const canvas = document.getElementById('docking-canvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  
  // UI Overlays
  const overlay = document.getElementById('sim-overlay');
  const overlayTitle = document.getElementById('sim-overlay-title');
  const overlayDesc = document.getElementById('sim-overlay-desc');
  const resetBtn = document.getElementById('sim-reset-btn');
  const audioToggleBtn = document.getElementById('sim-audio-toggle');
  
  // HUD Elements
  const hudVelocity = document.getElementById('hud-velocity');
  const hudDistance = document.getElementById('hud-distance');
  const hudFuel = document.getElementById('hud-fuel');
  const hudAngle = document.getElementById('hud-angle');

  // Simulation Parameters
  let ship = {
    x: 120,
    y: 250,
    vx: 0,
    vy: 0,
    angle: 0, // In radians
    fuel: 100, // percentage
    width: 24,
    height: 16,
    thrusting: false,
    rotatingCW: false,
    rotatingCCW: false
  };

  const anchor = {
    x: 400,
    y: 250,
    radius: 40,
    gravity: 0.15 // Gravity constant
  };

  const station = {
    x: 650,
    y: 250,
    radius: 65,
    angle: 0,
    rotationSpeed: 0.004,
    portDistance: 72, // Docking port offset from station center
    portAngleOffset: Math.PI, // Port starts opposite
    portWidth: 16
  };

  let gameState = 'playing'; // 'playing', 'success', 'failed'
  let keys = {};
  let animationFrameId = null;
  let isAudioEnabled = false;

  // Web Audio Variables
  let audioCtx = null;
  let synthEngine = null; // engine hum oscillator
  let engineGain = null;
  let alarmInterval = null;
  let lastAlarmTime = 0;

  // 1. Web Audio Initializer
  function initAudio() {
    if (audioCtx) return;
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AudioContextClass();
      
      // Thruster Hum Synthesizer
      synthEngine = audioCtx.createOscillator();
      synthEngine.type = 'triangle';
      synthEngine.frequency.setValueAtTime(55, audioCtx.currentTime); // Low-pitched rumble (55Hz)
      
      // Filter out harsh highs
      const lowpass = audioCtx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.setValueAtTime(150, audioCtx.currentTime);

      engineGain = audioCtx.createGain();
      engineGain.gain.setValueAtTime(0, audioCtx.currentTime);

      synthEngine.connect(lowpass);
      lowpass.connect(engineGain);
      engineGain.connect(audioCtx.destination);
      
      synthEngine.start();
      isAudioEnabled = true;
      audioToggleBtn.textContent = 'Toggle Synth Audio: On';
      audioToggleBtn.classList.remove('btn-secondary');
      audioToggleBtn.classList.add('btn-primary');
    } catch (e) {
      console.warn("Web Audio API not supported or blocked in this browser.", e);
    }
  }

  // Play custom synthesized sounds
  function playSynthesizedSound(type) {
    if (!audioCtx || audioCtx.state === 'suspended' || !isAudioEnabled) return;

    const time = audioCtx.currentTime;
    
    if (type === 'crash') {
      // Noise / Explosion Sound
      const bufferSize = audioCtx.sampleRate * 0.8;
      const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      
      const noise = audioCtx.createBufferSource();
      noise.buffer = buffer;

      const filter = audioCtx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(800, time);
      filter.frequency.exponentialRampToValueAtTime(10, time + 0.8);

      const gain = audioCtx.createGain();
      gain.gain.setValueAtTime(0.3, time);
      gain.gain.exponentialRampToValueAtTime(0.01, time + 0.8);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(audioCtx.destination);
      noise.start(time);
    } 
    else if (type === 'success') {
      // Harmonic arpeggio melody
      const notes = [261.63, 329.63, 392.00, 523.25, 659.25, 783.99, 1046.50]; // C Major arpeggio
      notes.forEach((freq, idx) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, time + idx * 0.1);
        
        gain.gain.setValueAtTime(0.12, time + idx * 0.1);
        gain.gain.exponentialRampToValueAtTime(0.001, time + idx * 0.1 + 0.4);
        
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        
        osc.start(time + idx * 0.1);
        osc.stop(time + idx * 0.1 + 0.5);
      });
    }
  }

  // 2. scheduler.yield() polyfill to keep browser main-thread free
  async function yieldMainThread() {
    if (window.scheduler && window.scheduler.yield) {
      await window.scheduler.yield();
    } else {
      await new Promise(resolve => setTimeout(resolve, 0));
    }
  }

  // 3. Game controls listeners
  window.addEventListener('keydown', (e) => {
    if (['KeyW', 'KeyS', 'KeyA', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      // Prevent scrolling while playing
      if (document.activeElement === canvas || document.activeElement === document.body) {
        e.preventDefault();
      }
    }
    keys[e.code] = true;
    initAudio(); // Activate AudioContext on first keyboard interaction
  });

  window.addEventListener('keyup', (e) => {
    keys[e.code] = false;
  });

  // 4. Collision/Physics calculations
  function updatePhysics() {
    if (gameState !== 'playing') {
      if (engineGain) engineGain.gain.setValueAtTime(0, audioCtx ? audioCtx.currentTime : 0);
      return;
    }

    // A. Apply rotation (Keys A / D)
    if (keys['KeyA'] || keys['ArrowLeft']) {
      ship.angle -= 0.05;
      ship.rotatingCCW = true;
    } else {
      ship.rotatingCCW = false;
    }

    if (keys['KeyD'] || keys['ArrowRight']) {
      ship.angle += 0.05;
      ship.rotatingCW = true;
    } else {
      ship.rotatingCW = false;
    }

    // B. Apply engine thrust (Keys W / S)
    let isThrusting = false;
    if (ship.fuel > 0) {
      if (keys['KeyW'] || keys['ArrowUp']) {
        const thrust = 0.08;
        ship.vx += Math.cos(ship.angle) * thrust;
        ship.vy += Math.sin(ship.angle) * thrust;
        ship.fuel -= 0.18;
        isThrusting = true;
      } else if (keys['KeyS'] || keys['ArrowDown']) {
        const reverseThrust = 0.04;
        ship.vx -= Math.cos(ship.angle) * reverseThrust;
        ship.vy -= Math.sin(ship.angle) * reverseThrust;
        ship.fuel -= 0.09;
        isThrusting = true;
      }
    }
    ship.thrusting = isThrusting;
    ship.fuel = Math.max(0, ship.fuel);

    // Dynamic Sound modulation
    if (audioCtx && engineGain && isAudioEnabled) {
      const now = audioCtx.currentTime;
      if (isThrusting) {
        engineGain.gain.linearRampToValueAtTime(0.18, now + 0.1);
        synthEngine.frequency.linearRampToValueAtTime(65, now + 0.2); // pitch shift up
      } else {
        engineGain.gain.linearRampToValueAtTime(0, now + 0.15);
        synthEngine.frequency.linearRampToValueAtTime(55, now + 0.25);
      }
    }

    // C. Apply Central Celestial Anchor Gravity
    const dx = anchor.x - ship.x;
    const dy = anchor.y - ship.y;
    const distanceToAnchor = Math.sqrt(dx * dx + dy * dy);
    
    if (distanceToAnchor < anchor.radius + ship.width/2) {
      triggerFailure("Celestial Impact Detected", "Your spaceship was pulled into the central celestial anchor's critical mass core. Navigation failed.");
      return;
    }

    // F = G * m1 * m2 / r^2
    const gravityForce = anchor.gravity * 250 / (distanceToAnchor * distanceToAnchor);
    ship.vx += (dx / distanceToAnchor) * gravityForce;
    ship.vy += (dy / distanceToAnchor) * gravityForce;

    // D. Friction drag (simulates tiny solar wind/dust friction for playability)
    ship.vx *= 0.994;
    ship.vy *= 0.994;

    // E. Apply velocity
    ship.x += ship.vx;
    ship.y += ship.vy;

    // F. Arena Boundaries check
    if (ship.x < 0 || ship.x > canvas.width || ship.y < 0 || ship.y > canvas.height) {
      triggerFailure("Lost in Deep Void", "Your spaceship drifted past the secure flight perimeter bounds. Safe signal lost.");
      return;
    }

    // G. Rotation of orbital station
    station.angle += station.rotationSpeed;
    
    // H. Calculate docking target coordinate details
    // The docking port rotates with the station
    const portX = station.x + Math.cos(station.angle + station.portAngleOffset) * station.portDistance;
    const portY = station.y + Math.sin(station.angle + station.portAngleOffset) * station.portDistance;
    
    const distToPort = Math.sqrt((portX - ship.x) * (portX - ship.x) + (portY - ship.y) * (portY - ship.y));
    const speed = Math.sqrt(ship.vx * ship.vx + ship.vy * ship.vy);

    // Beeping Alarm rate changes by distance to target
    if (isAudioEnabled && audioCtx && distToPort < 200) {
      const now = audioCtx.currentTime;
      const beepInterval = distToPort < 60 ? 0.18 : (distToPort < 120 ? 0.35 : 0.6);
      if (now - lastAlarmTime > beepInterval) {
        lastAlarmTime = now;
        
        // Synthesize single alarm pulse
        const beepOsc = audioCtx.createOscillator();
        const beepGain = audioCtx.createGain();
        beepOsc.type = 'sine';
        beepOsc.frequency.setValueAtTime(distToPort < 60 ? 1200 : 880, now);
        
        beepGain.gain.setValueAtTime(0.06, now);
        beepGain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
        
        beepOsc.connect(beepGain);
        beepGain.connect(audioCtx.destination);
        beepOsc.start(now);
        beepOsc.stop(now + 0.1);
      }
    }

    // Check Docking alignment conditions
    if (distToPort < 16) {
      // Core alignment condition:
      // 1. Slow speed (under 1.5 pixels/frame)
      // 2. Facing the center of the station within a narrow angular window
      const stationVectorX = station.x - ship.x;
      const stationVectorY = station.y - ship.y;
      const shipFaceX = Math.cos(ship.angle);
      const shipFaceY = Math.sin(ship.angle);
      
      // Calculate dot product to check if ship is facing directly forward into the port
      const dotProd = (stationVectorX * shipFaceX + stationVectorY * shipFaceY) / Math.sqrt(stationVectorX*stationVectorX + stationVectorY*stationVectorY);
      const aligned = dotProd > 0.95; // highly aligned face forward

      if (speed < 1.3 && aligned) {
        triggerSuccess();
      } else {
        triggerFailure("Docking Collision", `Your velocity (${(speed * 3.5).toFixed(1)} m/s) was too high or entry angle was unaligned. You crashed into the solar grid array.`);
      }
    }

    // I. HUD Updates
    hudVelocity.textContent = `${(speed * 3.5).toFixed(2)} m/s`;
    if (speed * 3.5 > 6.0) {
      hudVelocity.classList.add('critical');
    } else {
      hudVelocity.classList.remove('critical');
    }

    hudDistance.textContent = `${(distToPort * 1.5).toFixed(1)} m`;
    hudFuel.textContent = `${Math.round(ship.fuel)} %`;
    
    if (ship.fuel < 25) {
      hudFuel.classList.add('critical');
    } else {
      hudFuel.classList.remove('critical');
    }

    // Target Angle misalignment
    const portDirAngle = Math.atan2(portY - ship.y, portX - ship.x);
    let angleDiff = Math.abs(ship.angle - portDirAngle) % (Math.PI * 2);
    if (angleDiff > Math.PI) angleDiff = Math.PI * 2 - angleDiff;
    hudAngle.textContent = `${(angleDiff * 180 / Math.PI).toFixed(1)}°`;
  }

  // 5. Drawing Loop
  function draw() {
    // Clear screen with custom charcoal space base color
    ctx.fillStyle = '#0f111a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle clean background grid (Simple space blueprint feel)
    ctx.strokeStyle = '#171b2a';
    ctx.lineWidth = 1;
    const gridSpacing = 40;
    for (let x = 0; x < canvas.width; x += gridSpacing) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }
    for (let y = 0; y < canvas.height; y += gridSpacing) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }

    // A. Draw Central Celestial Anchor (Clean, elegant orange/amber glowing star)
    const gravityGlow = ctx.createRadialGradient(anchor.x, anchor.y, 5, anchor.x, anchor.y, anchor.radius * 2);
    gravityGlow.addColorStop(0, 'rgba(235, 150, 40, 1.0)');
    gravityGlow.addColorStop(0.3, 'rgba(235, 120, 20, 0.4)');
    gravityGlow.addColorStop(0.6, 'rgba(235, 80, 20, 0.15)');
    gravityGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = gravityGlow;
    ctx.beginPath();
    ctx.arc(anchor.x, anchor.y, anchor.radius * 2, 0, Math.PI * 2);
    ctx.fill();

    // Solid core
    ctx.fillStyle = '#ffb366';
    ctx.beginPath();
    ctx.arc(anchor.x, anchor.y, anchor.radius, 0, Math.PI * 2);
    ctx.fill();

    // Subtle gravity orbit path lines (Visual indicators of gravitational bounds)
    ctx.strokeStyle = 'rgba(255, 179, 102, 0.2)';
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.arc(anchor.x, anchor.y, anchor.radius * 2.8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]); // clear

    // B. Draw Orbital Space Station
    ctx.save();
    ctx.translate(station.x, station.y);
    ctx.rotate(station.angle);

    // Inner core sphere
    ctx.fillStyle = '#1e243b';
    ctx.strokeStyle = '#323f66';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Structural connecting spokes
    ctx.strokeStyle = '#323f66';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, station.radius);
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -station.radius);
    ctx.stroke();

    // Outer rotating wheel rim
    ctx.strokeStyle = '#4e5f94';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, station.radius, 0, Math.PI * 2);
    ctx.stroke();

    // Neon docking port indicator on station opposite rim (Math.PI)
    const px = Math.cos(station.portAngleOffset) * station.radius;
    const py = Math.sin(station.portAngleOffset) * station.radius;

    const dockGlow = ctx.createRadialGradient(px, py, 2, px, py, 14);
    dockGlow.addColorStop(0, '#5eead4');
    dockGlow.addColorStop(0.4, 'rgba(94, 234, 212, 0.4)');
    dockGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = dockGlow;
    ctx.beginPath();
    ctx.arc(px, py, 14, 0, Math.PI * 2);
    ctx.fill();

    // Small physical port box
    ctx.fillStyle = '#5eead4';
    ctx.beginPath();
    ctx.arc(px, py, 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // C. Draw Spacecraft Shuttle
    ctx.save();
    ctx.translate(ship.x, ship.y);
    ctx.rotate(ship.angle);

    // Draw thruster plume if firing
    if (ship.thrusting && ship.fuel > 0) {
      ctx.fillStyle = 'rgba(235, 80, 20, 0.8)';
      ctx.beginPath();
      ctx.moveTo(-ship.width/2 - 4, -4);
      ctx.lineTo(-ship.width/2 - 18 - Math.random() * 8, 0);
      ctx.lineTo(-ship.width/2 - 4, 4);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = 'rgba(255, 180, 50, 0.9)';
      ctx.beginPath();
      ctx.moveTo(-ship.width/2 - 4, -2);
      ctx.lineTo(-ship.width/2 - 10 - Math.random() * 4, 0);
      ctx.lineTo(-ship.width/2 - 4, 2);
      ctx.closePath();
      ctx.fill();
    }

    // Spaceship Hull
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#5eead4';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(ship.width / 2, 0); // Nose cone
    ctx.lineTo(-ship.width / 2, -ship.height / 2); // Top left
    ctx.lineTo(-ship.width / 3, 0); // Rear notch
    ctx.lineTo(-ship.width / 2, ship.height / 2); // Bottom left
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cabin glass cockpit dot
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(ship.width/6, 0, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // 6. Win State Trigger
  function triggerSuccess() {
    gameState = 'success';
    playSynthesizedSound('success');
    showToast("Docking Complete! Mission Succeeded. Transit authorization granted.", "success");
    
    overlayTitle.textContent = "Mission Succeeded";
    overlayTitle.className = "sim-state-title success";
    overlayDesc.textContent = `Perfect approach speed. Your spaceship successfully locked into the docking bay coordinates of orbit station.`;
    overlay.classList.add('visible');

    // Dynamically update cadet training metrics in dashboard!
    const academyDock = document.getElementById('docking-accuracy-val');
    const academyDockBar = document.getElementById('docking-accuracy-bar');
    if (academyDock && academyDockBar) {
      academyDock.textContent = '100%';
      academyDockBar.style.width = '100%';
    }
  }

  // 7. Lose State Trigger
  function triggerFailure(title, reason) {
    gameState = 'failed';
    playSynthesizedSound('crash');
    showToast(`Simulation Failed: ${title}`, "error");

    overlayTitle.textContent = title;
    overlayTitle.className = "sim-state-title failure";
    overlayDesc.textContent = reason;
    overlay.classList.add('visible');
  }

  // 8. Game Loop Orchestrator
  let lastTickTime = performance.now();
  async function simulationTick() {
    const now = performance.now();
    
    // Performance guard: yield if frame takes too long to avoid dragging the UI event loops (highly optimizes INP)
    if (now - lastTickTime > 40) {
      await yieldMainThread();
    }
    lastTickTime = performance.now();

    updatePhysics();
    draw();

    if (gameState === 'playing') {
      animationFrameId = requestAnimationFrame(simulationTick);
    }
  }

  // 9. Reset and Initialize Simulation Run
  function resetSimulation() {
    if (animationFrameId) {
      cancelAnimationFrame(animationFrameId);
    }

    ship = {
      x: 120,
      y: 100 + Math.random() * 300,
      vx: 0.8 + Math.random() * 0.4, // give it a subtle initial drift vector
      vy: 0.2 - Math.random() * 0.4,
      angle: 0,
      fuel: 100,
      width: 24,
      height: 16,
      thrusting: false,
      rotatingCW: false,
      rotatingCCW: false
    };

    station.angle = Math.random() * Math.PI;
    gameState = 'playing';
    keys = {};
    overlay.classList.remove('visible');

    hudVelocity.classList.remove('critical');
    hudFuel.classList.remove('critical');

    simulationTick();
  }

  // Reset Button Bind
  resetBtn.addEventListener('click', resetSimulation);

  // Audio Toggle Switch
  audioToggleBtn.addEventListener('click', () => {
    if (!audioCtx) {
      initAudio();
    } else {
      isAudioEnabled = !isAudioEnabled;
      if (isAudioEnabled) {
        audioToggleBtn.textContent = 'Toggle Synth Audio: On';
        audioToggleBtn.classList.remove('btn-secondary');
        audioToggleBtn.classList.add('btn-primary');
        if (audioCtx.state === 'suspended') audioCtx.resume();
      } else {
        audioToggleBtn.textContent = 'Toggle Synth Audio: Off';
        audioToggleBtn.classList.remove('btn-primary');
        audioToggleBtn.classList.add('btn-secondary');
        if (engineGain) engineGain.gain.setValueAtTime(0, audioCtx.currentTime);
      }
    }
  });

  // Start on Load
  resetSimulation();
}
