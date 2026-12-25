<template>
  <div class="ny-login-wrapper">
    <!-- Background Music -->
    <audio ref="lobbyMusic" loop src="https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3"></audio>

    <!-- Animated Fireworks Canvas -->
    <canvas ref="fireworksCanvas" class="fireworks-canvas" aria-hidden="true"></canvas>

    <!-- Ambient Festive Glows & Twinkling Stardust -->
    <div class="ambient-glow glow-left"></div>
    <div class="ambient-glow glow-right"></div>
    <div class="particles-container" aria-hidden="true">
      <div class="particle p1"></div>
      <div class="particle p2"></div>
      <div class="particle p3"></div>
      <div class="particle p4"></div>
      <div class="particle p5"></div>
      <div class="particle p6"></div>
      <div class="particle p7"></div>
      <div class="particle p8"></div>
      <div class="particle p9"></div>
      <div class="particle p10"></div>
    </div>

    <!-- Top Utility Controls -->
    <div class="ny-top-row">
      <button class="ny-circle-btn" @click="toggleMusic" :class="{ muted: isMuted }" title="Festive Music">
        <span class="music-icon">{{ isMuted ? '🔈' : '🔊' }}</span>
      </button>

      <!-- Live Countdown Pill -->
      <div class="ny-countdown-pill" :class="{ arrived: countdown.isNewYear }">
        <span class="countdown-sparkle">{{ countdown.isNewYear ? '🎆' : '⏳' }}</span>
        <span v-if="!countdown.isNewYear" class="countdown-text">
          นับถอยหลังสู่ปี 2027:
          <strong>{{ countdown.days }}d : {{ countdown.hours }}h : {{ countdown.minutes }}m : {{ countdown.seconds }}s</strong>
        </span>
        <span v-else class="countdown-text">
          <strong>🎉 HAPPY NEW YEAR 2027!</strong> ขอให้มั่งคั่งตลอดปีใหม่
        </span>
      </div>

      <div class="ny-system-buttons">
        <button class="ny-circle-btn" @click="alertSettings" title="Settings">⚙️</button>
        <button class="ny-circle-btn text-btn" @click="alertSettings">TH</button>
        <button class="ny-circle-btn" @click="alertSettings" title="System Info">✨</button>
      </div>
    </div>

    <!-- Center Cinematic Section -->
    <div class="ny-cinematic-container">
      <!-- New Year 2027 Title Area -->
      <div class="ny-title-area animate-fade-in">
        <div class="ny-edition-badge">🥂 HAPPY NEW YEAR 2027 EDITION ✨</div>
        <h1 class="ny-game-title">FINFLOW <span class="title-year">2027</span></h1>
        <p class="ny-game-subtitle">CELEBRATE WEALTH &amp; NEW BEGINNINGS</p>
      </div>

      <!-- Main Interaction Window -->
      <div class="ny-interface-panel animate-scale-up">
        <div class="panel-shimmer-top"></div>
        <div class="panel-inner-content">

          <!-- View 1: Profile Selection -->
          <div v-if="view === 'quick'">
            <h3 class="ny-section-title">WELCOME TO 2027</h3>
            <p class="ny-section-desc">เลือกบัญชีเพื่อเริ่มต้นปีใหม่ทางการเงินของคุณ</p>

            <div class="hero-select-grid">
              <!-- Profile 1: Oat -->
              <div
                class="hero-card"
                :class="{ active: tempSelected === 'oat' }"
                @click="tempSelected = 'oat'"
              >
                <div class="hero-portrait-frame">
                  <img
                    src="https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=150&q=80"
                    alt="Oat"
                    class="hero-avatar"
                  />
                  <div class="hero-role-badge gold">PROSPERITY</div>
                </div>
                <h4 class="hero-name">Oat</h4>
                <p class="hero-stats">2027 Wealth Builder</p>
              </div>

              <!-- Profile 2: Beem -->
              <div
                class="hero-card"
                :class="{ active: tempSelected === 'beem' }"
                @click="tempSelected = 'beem'"
              >
                <div class="hero-portrait-frame">
                  <img
                    src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&q=80"
                    alt="Beem"
                    class="hero-avatar"
                  />
                  <div class="hero-role-badge rose">FORTUNE</div>
                </div>
                <h4 class="hero-name">Beem</h4>
                <p class="hero-stats">2027 Smart Saver</p>
              </div>
            </div>

            <!-- Primary Celebration CTA Button -->
            <div class="action-section">
              <button
                class="ny-start-btn"
                :disabled="!tempSelected"
                @click="confirmHero"
              >
                <span class="btn-glowing-effect"></span>
                ✨ ENTER FINFLOW 2027
              </button>

              <div class="extra-login-actions">
                <button class="ny-text-link" @click="goToCustom">Switch Account</button>
                <span class="divider">|</span>
                <button class="ny-text-link" @click="alertCreate">Create Account</button>
              </div>
            </div>
          </div>

          <!-- View 2: Passcode Lock Entry -->
          <div v-else-if="view === 'password'" class="secure-passcode-view">
            <button class="ny-back-btn" @click="backToSelect">❮ Back to Accounts</button>

            <h3 class="ny-section-title">NEW YEAR ACCESS</h3>
            <p class="ny-section-desc">กรุณาระบุรหัสผ่านของบัญชี {{ selectedUser.displayName }}</p>

            <div class="selected-hero-shield animate-pulse-soft">
              <div class="shield-portrait-wrapper">
                <img :src="selectedUser.avatar" alt="Avatar" class="shield-avatar" />
              </div>
              <div class="shield-name">{{ selectedUser.displayName }}</div>
            </div>

            <form @submit.prevent="handleQuickLogin" class="ny-game-form">
              <div class="ny-input-group">
                <span class="input-icon">🔑</span>
                <input
                  v-model="password"
                  :type="showPassword ? 'text' : 'password'"
                  :placeholder="'PASSCODE FOR ' + selectedUser.displayName.toUpperCase()"
                  required
                  class="ny-game-input"
                  ref="passwordInput"
                />
                <button
                  type="button"
                  class="ny-pwd-toggle"
                  @click="showPassword = !showPassword"
                >
                  {{ showPassword ? 'HIDE' : 'SHOW' }}
                </button>
              </div>

              <button type="submit" class="ny-enter-btn" :disabled="isLoading">
                <span v-if="isLoading">UNLOCKING...</span>
                <span v-else>🥂 CELEBRATE &amp; ENTER</span>
              </button>

              <div class="extra-links">
                <a href="#" @click.prevent="alertForgot">Forgotten password?</a>
              </div>
            </form>
          </div>

          <!-- View 3: Custom Credentials Login -->
          <div v-else-if="view === 'custom'" class="secure-passcode-view">
            <button class="ny-back-btn" @click="backToSelect">❮ Back to Accounts</button>

            <h3 class="ny-section-title">ACCOUNT SIGN IN</h3>
            <p class="ny-section-desc">ลงชื่อเข้าใช้งานด้วยบัญชีของคุณ</p>

            <form @submit.prevent="handleCustomLogin" class="ny-game-form" style="margin-top: 15px;">
              <div class="ny-input-group">
                <span class="input-icon">👤</span>
                <input
                  v-model="username"
                  type="text"
                  placeholder="USERNAME OR ID"
                  required
                  class="ny-game-input"
                />
              </div>

              <div class="ny-input-group">
                <span class="input-icon">🔑</span>
                <input
                  v-model="password"
                  :type="showPassword ? 'text' : 'password'"
                  placeholder="PASSWORD"
                  required
                  class="ny-game-input"
                />
                <button
                  type="button"
                  class="ny-pwd-toggle"
                  @click="showPassword = !showPassword"
                >
                  {{ showPassword ? 'HIDE' : 'SHOW' }}
                </button>
              </div>

              <button type="submit" class="ny-enter-btn" :disabled="isLoading">
                <span v-if="isLoading">LOGGING IN...</span>
                <span v-else>✨ LOG IN</span>
              </button>

              <div class="extra-links">
                <a href="#" @click.prevent="alertForgot">Forgotten password?</a>
              </div>
            </form>
          </div>

        </div>
        <div class="panel-shimmer-bottom"></div>
      </div>
    </div>

    <!-- Studio Branding Footer -->
    <div class="ny-footer">
      <p class="branding-title">FINFLOW STUDIO • NEW YEAR 2027</p>
      <p class="legal-text">© 2027 FINFLOW PERSONAL FINANCE. WISHING YOU WEALTH &amp; HAPPINESS.</p>
    </div>
  </div>
</template>

<script>
import { ref, nextTick, onMounted, onUnmounted } from 'vue';

export default {
  name: 'Login',
  emits: ['login-success'],
  setup(props, { emit }) {
    const view = ref('quick'); // 'quick', 'password', 'custom'
    const username = ref('');
    const password = ref('');
    const showPassword = ref(false);
    const isLoading = ref(false);

    // Media & Sound state
    const lobbyMusic = ref(null);
    const isMuted = ref(true);

    // Hero selection state
    const tempSelected = ref('');
    const selectedUser = ref({
      username: '',
      displayName: '',
      avatar: '',
    });

    const passwordInput = ref(null);
    const fireworksCanvas = ref(null);

    // Live New Year 2027 Countdown
    const countdown = ref({
      isNewYear: false,
      days: '00',
      hours: '00',
      minutes: '00',
      seconds: '00',
    });

    let countdownTimer = null;
    let animationFrameId = null;
    let resizeHandler = null;

    const updateCountdown = () => {
      const target = new Date(2027, 0, 1, 0, 0, 0).getTime();
      const now = Date.now();
      const diff = target - now;

      if (diff <= 0) {
        countdown.value = {
          isNewYear: true,
          days: '00',
          hours: '00',
          minutes: '00',
          seconds: '00',
        };
        return;
      }

      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const minutes = Math.floor((diff / (1000 * 60)) % 60);
      const seconds = Math.floor((diff / 1000) % 60);

      countdown.value = {
        isNewYear: false,
        days: String(days).padStart(2, '0'),
        hours: String(hours).padStart(2, '0'),
        minutes: String(minutes).padStart(2, '0'),
        seconds: String(seconds).padStart(2, '0'),
      };
    };

    const startFireworks = () => {
      const canvas = fireworksCanvas.value;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const setSize = () => {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
      };
      setSize();
      resizeHandler = setSize;
      window.addEventListener('resize', resizeHandler);

      const colors = ['#ffd700', '#f5d076', '#fb7185', '#34d399', '#60a5fa', '#fde68a'];
      const bursts = [];
      let tick = 0;

      const createBurst = () => {
        const cx = Math.random() * canvas.width * 0.8 + canvas.width * 0.1;
        const cy = Math.random() * canvas.height * 0.45 + canvas.height * 0.08;
        const color = colors[Math.floor(Math.random() * colors.length)];
        const count = 28 + Math.floor(Math.random() * 18);

        for (let i = 0; i < count; i++) {
          const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.2;
          const speed = 1.2 + Math.random() * 3.0;
          bursts.push({
            x: cx,
            y: cy,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            alpha: 1,
            decay: 0.012 + Math.random() * 0.012,
            radius: 1.5 + Math.random() * 1.8,
            color,
          });
        }
      };

      createBurst();

      const animate = () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        tick++;
        if (tick % 65 === 0 && bursts.length < 180) {
          createBurst();
        }

        for (let i = bursts.length - 1; i >= 0; i--) {
          const p = bursts[i];
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.025; // subtle gravity
          p.vx *= 0.985;
          p.vy *= 0.985;
          p.alpha -= p.decay;

          if (p.alpha <= 0) {
            bursts.splice(i, 1);
            continue;
          }

          ctx.save();
          ctx.globalAlpha = p.alpha * 0.85;
          ctx.fillStyle = p.color;
          ctx.shadowBlur = 10;
          ctx.shadowColor = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        animationFrameId = requestAnimationFrame(animate);
      };

      animationFrameId = requestAnimationFrame(animate);
    };

    onMounted(() => {
      updateCountdown();
      countdownTimer = setInterval(updateCountdown, 1000);
      startFireworks();
    });

    onUnmounted(() => {
      if (countdownTimer) clearInterval(countdownTimer);
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
      if (resizeHandler) window.removeEventListener('resize', resizeHandler);
    });

    const toggleMusic = () => {
      if (!lobbyMusic.value) return;
      if (isMuted.value) {
        lobbyMusic.value.play().catch((e) => console.log('Audio playback blocked:', e));
        isMuted.value = false;
      } else {
        lobbyMusic.value.pause();
        isMuted.value = true;
      }
    };

    const confirmHero = () => {
      if (tempSelected.value === 'oat') {
        selectProfile(
          'oat',
          'Oat',
          'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=150&q=80'
        );
      } else if (tempSelected.value === 'beem') {
        selectProfile(
          'beem',
          'Beem',
          'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&q=80'
        );
      }
    };

    const selectProfile = (userKey, displayName, avatar) => {
      selectedUser.value = {
        username: userKey,
        displayName,
        avatar,
      };
      password.value = '';
      showPassword.value = false;
      view.value = 'password';

      nextTick(() => {
        if (passwordInput.value) {
          passwordInput.value.focus();
        }
      });
    };

    const backToSelect = () => {
      view.value = 'quick';
      tempSelected.value = '';
    };

    const goToCustom = () => {
      view.value = 'custom';
      username.value = '';
      password.value = '';
    };

    const handleQuickLogin = async () => {
      isLoading.value = true;
      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            username: selectedUser.value.username,
            password: password.value,
          }),
        });

        const data = await res.json();
        if (res.ok && data.success) {
          emit('login-success', data.user);
        } else {
          alert(data.error || 'Incorrect password.');
        }
      } catch (err) {
        console.error(err);
        alert('Cannot connect to the server.');
      } finally {
        isLoading.value = false;
      }
    };

    const handleCustomLogin = async () => {
      isLoading.value = true;
      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            username: username.value,
            password: password.value,
          }),
        });

        const data = await res.json();
        if (res.ok && data.success) {
          emit('login-success', data.user);
        } else {
          alert(data.error || 'Incorrect username or password.');
        }
      } catch (err) {
        console.error(err);
        alert('Cannot connect to the server.');
      } finally {
        isLoading.value = false;
      }
    };

    const alertForgot = () => {
      alert('คำใบ้รหัสผ่าน: รหัสผ่านเริ่มต้นของ Oat และ Beem คือ 123 🔑');
    };

    const alertCreate = () => {
      alert('ระบบปิดการสมัครสมาชิกชั่วคราว กรุณาใช้บัญชี Oat หรือ Beem (รหัสผ่าน: 123) ครับ 🔒');
    };

    const alertSettings = () => {
      alert('FinFlow New Year 2027 Edition ✨ พร้อมใช้งานแล้วครับ!');
    };

    return {
      view,
      username,
      password,
      showPassword,
      isLoading,
      lobbyMusic,
      isMuted,
      tempSelected,
      selectedUser,
      passwordInput,
      fireworksCanvas,
      countdown,
      toggleMusic,
      confirmHero,
      selectProfile,
      backToSelect,
      goToCustom,
      handleQuickLogin,
      handleCustomLogin,
      alertForgot,
      alertCreate,
      alertSettings,
    };
  },
};
</script>

<style scoped>
/* Full Screen New Year Festive 2027 Wrapper */
.ny-login-wrapper {
  min-height: 100vh;
  width: 100vw;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  align-items: center;
  position: relative;
  overflow: hidden;
  background:
    radial-gradient(circle at 20% 15%, rgba(245, 208, 118, 0.14) 0%, transparent 45%),
    radial-gradient(circle at 80% 25%, rgba(251, 113, 133, 0.12) 0%, transparent 40%),
    radial-gradient(circle at 50% 85%, rgba(52, 211, 153, 0.08) 0%, transparent 50%),
    linear-gradient(160deg, #050814 0%, #0b132b 50%, #16102b 100%);
  font-family: 'Outfit', 'Sarabun', 'Noto Sans Thai', sans-serif;
  color: #f8fafc;
}

.fireworks-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 1;
}

.ambient-glow {
  position: absolute;
  width: 480px;
  height: 480px;
  border-radius: 50%;
  filter: blur(110px);
  pointer-events: none;
  z-index: 0;
}

.glow-left {
  top: -120px;
  left: -120px;
  background: rgba(245, 208, 118, 0.18);
}

.glow-right {
  bottom: -140px;
  right: -100px;
  background: rgba(251, 113, 133, 0.14);
}

/* Golden Stardust Particles */
.particles-container {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 1;
}

.particle {
  position: absolute;
  background: radial-gradient(circle, #fde68a 0%, rgba(245, 208, 118, 0) 75%);
  border-radius: 50%;
  bottom: -20px;
  opacity: 0;
  animation: floatSparkle 14s infinite linear;
}

.p1 { left: 8%; width: 5px; height: 5px; animation-delay: 0s; animation-duration: 11s; }
.p2 { left: 18%; width: 7px; height: 7px; animation-delay: 2s; animation-duration: 16s; }
.p3 { left: 30%; width: 4px; height: 4px; animation-delay: 4s; animation-duration: 13s; }
.p4 { left: 45%; width: 8px; height: 8px; animation-delay: 1s; animation-duration: 15s; }
.p5 { left: 58%; width: 5px; height: 5px; animation-delay: 5s; animation-duration: 12s; }
.p6 { left: 70%; width: 7px; height: 7px; animation-delay: 3s; animation-duration: 17s; }
.p7 { left: 82%; width: 4px; height: 4px; animation-delay: 6s; animation-duration: 14s; }
.p8 { left: 92%; width: 6px; height: 6px; animation-delay: 2.5s; animation-duration: 15s; }
.p9 { left: 24%; width: 5px; height: 5px; animation-delay: 7s; animation-duration: 13s; }
.p10 { left: 65%; width: 6px; height: 6px; animation-delay: 4.5s; animation-duration: 18s; }

@keyframes floatSparkle {
  0% { transform: translateY(0) scale(0.8); opacity: 0; }
  15% { opacity: 0.85; }
  85% { opacity: 0.4; }
  100% { transform: translateY(-108vh) scale(0.2); opacity: 0; }
}

/* Top Utility Row */
.ny-top-row {
  width: 92%;
  max-width: 1320px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  padding: 20px 0;
  z-index: 10;
  flex-wrap: wrap;
}

.ny-countdown-pill {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 18px;
  border-radius: 999px;
  background: rgba(15, 23, 42, 0.72);
  border: 1px solid rgba(245, 208, 118, 0.35);
  backdrop-filter: blur(14px);
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.35), inset 0 0 12px rgba(245, 208, 118, 0.08);
  font-size: 0.82rem;
  color: #e2e8f0;
}

.ny-countdown-pill.arrived {
  border-color: rgba(251, 191, 36, 0.7);
  background: linear-gradient(135deg, rgba(245, 208, 118, 0.16), rgba(251, 113, 133, 0.12));
}

.countdown-text strong {
  color: #fde68a;
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.5px;
  margin-left: 4px;
}

.ny-system-buttons {
  display: flex;
  gap: 10px;
}

.ny-circle-btn {
  background: rgba(15, 23, 42, 0.72);
  border: 1px solid rgba(245, 208, 118, 0.35);
  border-radius: 50%;
  width: 42px;
  height: 42px;
  display: flex;
  justify-content: center;
  align-items: center;
  cursor: pointer;
  color: #f5d076;
  font-size: 16px;
  backdrop-filter: blur(12px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
  transition: all 0.25s ease;
}

.ny-circle-btn:hover {
  transform: translateY(-2px) scale(1.06);
  border-color: #fde68a;
  box-shadow: 0 0 18px rgba(245, 208, 118, 0.4);
}

.ny-circle-btn.muted {
  border-color: rgba(148, 163, 184, 0.3);
  opacity: 0.72;
}

.ny-circle-btn.text-btn {
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.5px;
}

/* Center Cinematic Container */
.ny-cinematic-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 92%;
  max-width: 560px;
  z-index: 10;
  margin: auto 0;
  padding: 8px 0 16px;
}

/* Title Area */
.ny-title-area {
  text-align: center;
  margin-bottom: 24px;
}

.ny-edition-badge {
  display: inline-block;
  padding: 5px 14px;
  border-radius: 999px;
  background: rgba(245, 208, 118, 0.12);
  border: 1px solid rgba(245, 208, 118, 0.35);
  color: #fde68a;
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 2px;
  margin-bottom: 12px;
}

.ny-game-title {
  font-family: 'Cinzel', 'Outfit', serif;
  font-size: 3.35rem;
  font-weight: 900;
  letter-spacing: 6px;
  margin: 0;
  background: linear-gradient(180deg, #ffffff 15%, #fde68a 58%, #d4af37 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  filter: drop-shadow(0 6px 24px rgba(245, 208, 118, 0.28));
}

.title-year {
  background: linear-gradient(135deg, #fde68a 0%, #fb7185 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
}

.ny-game-subtitle {
  font-size: 0.85rem;
  letter-spacing: 4.5px;
  color: #cbd5e1;
  margin: 6px 0 0;
  font-weight: 500;
}

/* Main Frosted Celebration Panel */
.ny-interface-panel {
  width: 100%;
  background: rgba(15, 23, 42, 0.78);
  backdrop-filter: blur(22px);
  border: 1px solid rgba(245, 208, 118, 0.32);
  border-radius: 24px;
  box-shadow:
    0 24px 60px rgba(0, 0, 0, 0.65),
    inset 0 0 36px rgba(245, 208, 118, 0.05);
  position: relative;
  overflow: hidden;
}

.panel-shimmer-top,
.panel-shimmer-bottom {
  height: 2px;
  width: 100%;
  background: linear-gradient(90deg, transparent, rgba(253, 230, 138, 0.85), rgba(251, 113, 133, 0.6), transparent);
}

.panel-inner-content {
  padding: 32px 30px;
}

.ny-section-title {
  text-align: center;
  color: #fde68a;
  font-family: 'Cinzel', 'Outfit', serif;
  font-size: 1.35rem;
  font-weight: 700;
  letter-spacing: 3px;
  margin: 0 0 6px;
}

.ny-section-desc {
  text-align: center;
  color: #94a3b8;
  font-size: 0.88rem;
  margin: 0 0 24px;
}

/* Profile Cards Grid */
.hero-select-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 18px;
  margin-bottom: 24px;
}

.hero-card {
  background: rgba(30, 41, 59, 0.52);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 18px;
  padding: 20px 14px;
  text-align: center;
  cursor: pointer;
  transition: all 0.28s cubic-bezier(0.25, 0.8, 0.25, 1);
  position: relative;
}

.hero-card:hover {
  background: rgba(30, 41, 59, 0.82);
  border-color: rgba(245, 208, 118, 0.55);
  transform: translateY(-4px);
}

.hero-card.active {
  background: linear-gradient(180deg, rgba(245, 208, 118, 0.14) 0%, rgba(30, 41, 59, 0.88) 100%);
  border: 2px solid #f5d076;
  box-shadow: 0 10px 28px rgba(245, 208, 118, 0.22);
  transform: translateY(-4px);
}

.hero-portrait-frame {
  position: relative;
  width: 82px;
  height: 82px;
  margin: 0 auto 14px;
}

.hero-avatar {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  object-fit: cover;
  border: 2px solid rgba(245, 208, 118, 0.6);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.45);
  transition: all 0.28s ease;
}

.hero-card.active .hero-avatar {
  border-color: #fde68a;
  box-shadow: 0 0 20px rgba(253, 230, 138, 0.55);
}

.hero-role-badge {
  position: absolute;
  bottom: -6px;
  left: 50%;
  transform: translateX(-50%);
  font-size: 9px;
  font-weight: 800;
  padding: 3px 10px;
  border-radius: 999px;
  letter-spacing: 0.8px;
  white-space: nowrap;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.45);
}

.hero-role-badge.gold {
  background: linear-gradient(135deg, #fde68a, #d4af37);
  color: #0f172a;
}

.hero-role-badge.rose {
  background: linear-gradient(135deg, #fda4af, #e11d48);
  color: #ffffff;
}

.hero-name {
  margin: 0 0 4px;
  font-size: 1.18rem;
  font-weight: 700;
  color: #ffffff;
  letter-spacing: 1px;
}

.hero-stats {
  margin: 0;
  font-size: 0.75rem;
  color: #cbd5e1;
}

/* Primary CTA Button */
.action-section {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
}

.ny-start-btn {
  width: 100%;
  padding: 15px;
  background: linear-gradient(135deg, #fde68a 0%, #d4af37 55%, #b48811 100%);
  border: 1px solid #fef08a;
  border-radius: 14px;
  color: #0b1120;
  font-family: 'Outfit', 'Sarabun', sans-serif;
  font-size: 1rem;
  font-weight: 800;
  letter-spacing: 1.5px;
  cursor: pointer;
  position: relative;
  overflow: hidden;
  box-shadow: 0 8px 25px rgba(212, 175, 55, 0.38);
  transition: all 0.25s ease;
}

.ny-start-btn:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 12px 30px rgba(253, 230, 138, 0.52);
  filter: brightness(1.06);
}

.ny-start-btn:disabled {
  background: rgba(51, 65, 85, 0.65);
  border-color: rgba(148, 163, 184, 0.25);
  color: #94a3b8;
  box-shadow: none;
  cursor: not-allowed;
}

.btn-glowing-effect {
  position: absolute;
  top: 0;
  left: -100%;
  width: 50%;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.45), transparent);
  transform: skewX(-25deg);
  transition: 0.7s;
}

.ny-start-btn:hover:not(:disabled) .btn-glowing-effect {
  left: 150%;
}

.extra-login-actions {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 0.82rem;
}

.ny-text-link {
  background: none;
  border: none;
  color: #cbd5e1;
  cursor: pointer;
  font-family: inherit;
  transition: color 0.2s;
  padding: 0;
}

.ny-text-link:hover {
  color: #fde68a;
  text-decoration: underline;
}

.divider {
  color: rgba(245, 208, 118, 0.35);
}

/* Back Button */
.ny-back-btn {
  background: none;
  border: none;
  color: #f5d076;
  font-size: 0.82rem;
  font-weight: 600;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 14px;
  padding: 0;
  transition: transform 0.2s, color 0.2s;
}

.ny-back-btn:hover {
  color: #fde68a;
  transform: translateX(-3px);
}

/* Selected Profile Shield */
.selected-hero-shield {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin: 14px 0 22px;
}

.shield-portrait-wrapper {
  width: 78px;
  height: 78px;
  border-radius: 50%;
  padding: 3px;
  background: linear-gradient(135deg, #fde68a, #d4af37, #fb7185);
  box-shadow: 0 0 22px rgba(245, 208, 118, 0.45);
}

.shield-avatar {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  object-fit: cover;
}

.shield-name {
  margin-top: 8px;
  font-size: 1.05rem;
  font-weight: 700;
  color: #ffffff;
  letter-spacing: 1.5px;
}

/* Form Elements */
.ny-game-form {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.ny-input-group {
  display: flex;
  align-items: center;
  background: rgba(2, 6, 23, 0.72);
  border: 1px solid rgba(245, 208, 118, 0.32);
  border-radius: 12px;
  padding: 4px 14px;
  transition: border-color 0.25s, box-shadow 0.25s;
}

.ny-input-group:focus-within {
  border-color: #fde68a;
  box-shadow: 0 0 14px rgba(253, 230, 138, 0.28);
}

.input-icon {
  font-size: 16px;
  margin-right: 10px;
}

.ny-game-input {
  flex: 1;
  background: transparent !important;
  border: none !important;
  box-shadow: none !important;
  color: #ffffff !important;
  padding: 12px 0;
  font-family: inherit;
  font-size: 0.95rem;
  outline: none;
}

.ny-game-input::placeholder {
  color: #64748b;
  font-size: 0.82rem;
  letter-spacing: 1px;
}

.ny-pwd-toggle {
  background: none;
  border: none;
  color: #f5d076;
  font-size: 0.72rem;
  font-weight: 700;
  cursor: pointer;
  padding: 4px 6px;
  letter-spacing: 0.5px;
}

.ny-pwd-toggle:hover {
  color: #ffffff;
}

.ny-enter-btn {
  width: 100%;
  padding: 14px;
  background: linear-gradient(135deg, #fde68a 0%, #d4af37 55%, #b48811 100%);
  border: 1px solid #fef08a;
  border-radius: 12px;
  color: #0b1120;
  font-family: inherit;
  font-size: 0.95rem;
  font-weight: 800;
  letter-spacing: 1.5px;
  cursor: pointer;
  box-shadow: 0 6px 20px rgba(212, 175, 55, 0.35);
  transition: all 0.25s ease;
  margin-top: 4px;
}

.ny-enter-btn:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 8px 25px rgba(253, 230, 138, 0.5);
}

.ny-enter-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.extra-links {
  text-align: center;
  margin-top: 4px;
}

.extra-links a {
  color: #94a3b8;
  font-size: 0.8rem;
  text-decoration: none;
  transition: color 0.2s;
}

.extra-links a:hover {
  color: #fde68a;
}

/* Footer */
.ny-footer {
  text-align: center;
  padding: 14px 16px;
  z-index: 10;
}

.branding-title {
  margin: 0;
  font-size: 0.72rem;
  letter-spacing: 3px;
  color: #f5d076;
  font-weight: 700;
}

.legal-text {
  margin: 4px 0 0;
  font-size: 0.65rem;
  color: #64748b;
  letter-spacing: 1px;
}

/* Animations */
@keyframes fadeIn {
  from { opacity: 0; transform: translateY(-14px); }
  to { opacity: 1; transform: translateY(0); }
}

@keyframes scaleUp {
  from { opacity: 0; transform: scale(0.96); }
  to { opacity: 1; transform: scale(1); }
}

@keyframes pulseSoft {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.03); }
}

.animate-fade-in {
  animation: fadeIn 0.7s ease-out forwards;
}

.animate-scale-up {
  animation: scaleUp 0.5s cubic-bezier(0.2, 0.8, 0.2, 1) forwards;
}

.animate-pulse-soft {
  animation: pulseSoft 3.5s infinite ease-in-out;
}

@media (max-width: 600px) {
  .ny-top-row {
    justify-content: center;
  }
  .ny-countdown-pill {
    order: 3;
    width: 100%;
    justify-content: center;
    font-size: 0.76rem;
  }
  .ny-game-title {
    font-size: 2.35rem;
    letter-spacing: 3px;
  }
  .ny-game-subtitle {
    font-size: 0.72rem;
    letter-spacing: 2.5px;
  }
  .panel-inner-content {
    padding: 24px 18px;
  }
  .hero-select-grid {
    gap: 12px;
  }
}
</style>
