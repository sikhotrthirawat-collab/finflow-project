<template>
  <div v-if="!currentUser">
    <Login @login-success="handleLoginSuccess" />
  </div>

  <div v-else class="app-container">
    <!-- Sidebar Navigation -->
    <aside class="sidebar" :class="{ collapsed: isSidebarCollapsed }">
      <!-- Floating collapse button centered vertically on the right border -->
      <button
        @click="isSidebarCollapsed = !isSidebarCollapsed"
        class="sidebar-toggle-btn"
        :title="isSidebarCollapsed ? 'ขยายเมนู' : 'ย่อเมนู'"
      >
        <svg viewBox="0 0 24 24" width="12" height="12" stroke="currentColor" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round">
          <polyline :points="isSidebarCollapsed ? '9 18 15 12 9 6' : '15 18 9 12 15 6'"></polyline>
        </svg>
      </button>

      <div class="brand" style="display: flex; align-items: center; gap: 12px; margin-bottom: 2.5rem; padding-left: 8px;">
        <span class="brand-icon" style="flex-shrink: 0;">🎆</span>
        <div v-if="!isSidebarCollapsed" style="display: flex; align-items: center; gap: 8px;">
          <span class="brand-name">FinFlow</span>
          <span class="brand-year-badge">2027</span>
        </div>
      </div>

      <ul class="nav-links">
        <li class="nav-item" :class="{ active: currentTab === 'dashboard' }">
          <button @click="currentTab = 'dashboard'">
            <svg viewBox="0 0 24 24" width="24" height="24" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round">
              <rect x="3" y="3" width="7" height="9"></rect>
              <rect x="14" y="3" width="7" height="5"></rect>
              <rect x="14" y="12" width="7" height="9"></rect>
              <rect x="3" y="16" width="7" height="5"></rect>
            </svg>
            <span class="nav-text">ภาพรวม &amp; Pockets</span>
          </button>
        </li>
        <li class="nav-item" :class="{ active: currentTab === 'transactions' }">
          <button @click="currentTab = 'transactions'">
            <svg viewBox="0 0 24 24" width="24" height="24" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round">
              <line x1="12" y1="1" x2="12" y2="23"></line>
              <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path>
            </svg>
            <span class="nav-text">ประวัติรับ-จ่าย</span>
          </button>
        </li>
        <li class="nav-item" :class="{ active: currentTab === 'investments' }">
          <button @click="currentTab = 'investments'">
            <svg viewBox="0 0 24 24" width="24" height="24" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round">
              <line x1="18" y1="20" x2="18" y2="10"></line>
              <line x1="12" y1="20" x2="12" y2="4"></line>
              <line x1="6" y1="20" x2="6" y2="14"></line>
            </svg>
            <span class="nav-text">พอร์ตการลงทุน</span>
          </button>
        </li>
        <li class="nav-item" :class="{ active: currentTab === 'budgets' }">
          <button @click="currentTab = 'budgets'">
            <svg viewBox="0 0 24 24" width="24" height="24" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="12" r="10"></circle>
              <circle cx="12" cy="12" r="6"></circle>
              <circle cx="12" cy="12" r="2"></circle>
            </svg>
            <span class="nav-text">ตั้งค่างบ &amp; หมวดหมู่</span>
          </button>
        </li>
      </ul>

      <!-- Theme Toggle Switch at bottom of Sidebar -->
      <div class="theme-toggle-container" style="margin-top: auto; padding-top: 1.5rem; border-top: 1px solid var(--border-color); display: flex; align-items: center; justify-content: space-between;">
        <span v-if="!isSidebarCollapsed" style="font-size: 0.8rem; color: var(--text-secondary); font-weight: 600;">โหมดสว่าง / มืด</span>
        <button
          @click="toggleTheme"
          class="theme-switch-btn"
          :style="{ margin: isSidebarCollapsed ? '0 auto' : '0' }"
          title="สลับโหมดหน้าจอ"
        >
          {{ isDarkMode ? '🌙' : '☀️' }}<span v-if="!isSidebarCollapsed" style="margin-left: 4px;">{{ isDarkMode ? 'มืด' : 'สว่าง' }}</span>
        </button>
      </div>
    </aside>

    <!-- Main Content Area -->
    <main class="main-content" :class="{ collapsed: isSidebarCollapsed }">
      <!-- New Year 2027 Celebration Ribbon -->
      <div class="ny-header-banner">
        <div class="ny-banner-left">
          <span class="ny-banner-icon">{{ countdown.isNewYear ? '🥂' : '✨' }}</span>
          <span v-if="!countdown.isNewYear">
            <strong>New Year 2027 Countdown:</strong>
            อีก <span class="ny-banner-timer">{{ countdown.days }} วัน {{ countdown.hours }}:{{ countdown.minutes }}:{{ countdown.seconds }}</span> สู่ปีใหม่ 2570
          </span>
          <span v-else>
            <strong>Happy New Year 2027! 🎉</strong> ขอให้ปี 2570 เป็นปีที่มั่งคั่งและมั่นคงทางการเงิน
          </span>
        </div>
        <span class="ny-banner-tag">2027 Festive Edition</span>
      </div>

      <header style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 15px;">
        <div class="page-title">
          <h1>{{ tabTitle }}</h1>
          <p>{{ tabSubtitle }}</p>
        </div>

        <!-- Global Month Selector & User Controls -->
        <div style="display: flex; align-items: center; gap: 12px; flex-wrap: wrap;">
          <div class="month-picker" style="margin: 0;">
            <label style="font-size: 0.8rem; color: var(--text-secondary); margin-right: 8px;">ประจำเดือน:</label>
            <select v-model="selectedMonth">
              <option v-for="m in monthOptions" :key="m.value" :value="m.value">
                {{ m.label }}
              </option>
            </select>
          </div>

          <div style="display: flex; align-items: center; gap: 12px; padding-left: 12px; border-left: 1px solid var(--border-color);">
            <div class="user-info-text" style="text-align: right;">
              <div style="font-size: 0.65rem; color: var(--text-secondary); font-weight: 600;">ผู้ใช้งาน</div>
              <div style="font-size: 0.85rem; font-weight: 800; text-transform: capitalize; color: var(--color-primary);">{{ currentUser.username }}</div>
            </div>
            <button
              @click="handleLogout"
              class="btn btn-secondary"
              style="padding: 6px 12px; border-radius: 10px; font-size: 0.75rem; font-weight: 700; color: var(--color-danger); border-color: rgba(255, 59, 48, 0.25); background: rgba(255, 59, 48, 0.06);"
              title="ออกจากระบบ"
            >
              ออก 🚪
            </button>
          </div>
        </div>
      </header>

      <!-- Sub-Components -->
      <component
        :is="activeComponent"
        :month="selectedMonth"
        @update-data="triggerDataRefresh"
        ref="activeCompRef"
      />
    </main>
  </div>
</template>

<script>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue';
import Dashboard from './components/Dashboard.vue';
import Transactions from './components/Transactions.vue';
import Budgets from './components/Budgets.vue';
import Investments from './components/Investments.vue';
import Login from './components/Login.vue';

export default {
  name: 'App',
  components: {
    Dashboard,
    Transactions,
    Budgets,
    Investments,
    Login,
  },
  setup() {
    // Authentication Session Management
    const currentUser = ref(null);
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      try {
        currentUser.value = JSON.parse(storedUser);
      } catch (e) {
        localStorage.removeItem('user');
      }
    }

    const handleLoginSuccess = (user) => {
      currentUser.value = user;
      localStorage.setItem('user', JSON.stringify(user));
    };

    const handleLogout = () => {
      currentUser.value = null;
      localStorage.removeItem('user');
    };

    const currentTab = ref('dashboard');
    const today = new Date();
    const defaultMonth = today.getFullYear() + '-' + String(today.getMonth() + 1).padStart(2, '0');

    // Lock and persist user-selected month in localStorage across page reloads/tab changes
    const savedMonth = localStorage.getItem('finflow_selected_month');
    const selectedMonth = ref(savedMonth || defaultMonth);

    watch(selectedMonth, (newMonth) => {
      if (newMonth) {
        localStorage.setItem('finflow_selected_month', newMonth);
      }
    });

    const activeCompRef = ref(null);
    const isSidebarCollapsed = ref(false);

    // Light/Dark Theme Control
    const isDarkMode = ref(localStorage.getItem('theme') !== 'light');

    if (!isDarkMode.value) {
      document.body.classList.add('light-theme');
    }

    const toggleTheme = () => {
      isDarkMode.value = !isDarkMode.value;
      if (isDarkMode.value) {
        document.body.classList.remove('light-theme');
        localStorage.setItem('theme', 'dark');
      } else {
        document.body.classList.add('light-theme');
        localStorage.setItem('theme', 'light');
      }
    };

    // Live New Year 2027 Countdown
    const countdown = ref({
      isNewYear: false,
      days: '00',
      hours: '00',
      minutes: '00',
      seconds: '00',
    });
    let countdownTimer = null;

    const updateCountdown = () => {
      const target = new Date(2027, 0, 1, 0, 0, 0).getTime();
      const diff = target - Date.now();
      if (diff <= 0) {
        countdown.value = { isNewYear: true, days: '00', hours: '00', minutes: '00', seconds: '00' };
        return;
      }
      countdown.value = {
        isNewYear: false,
        days: String(Math.floor(diff / (1000 * 60 * 60 * 24))),
        hours: String(Math.floor((diff / (1000 * 60 * 60)) % 24)).padStart(2, '0'),
        minutes: String(Math.floor((diff / (1000 * 60)) % 60)).padStart(2, '0'),
        seconds: String(Math.floor((diff / 1000) % 60)).padStart(2, '0'),
      };
    };

    onMounted(() => {
      updateCountdown();
      countdownTimer = setInterval(updateCountdown, 1000);
    });

    onUnmounted(() => {
      if (countdownTimer) clearInterval(countdownTimer);
    });

    // List of months for dropdown (2025 to 2028 / 2568 to 2571)
    const thaiMonths = [
      'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
      'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม',
    ];
    const monthOptions = [];
    for (let y = 2028; y >= 2025; y--) {
      for (let m = 12; m >= 1; m--) {
        monthOptions.push({
          value: `${y}-${String(m).padStart(2, '0')}`,
          label: `${thaiMonths[m - 1]} ${y + 543}`,
        });
      }
    }

    const activeComponent = computed(() => {
      switch (currentTab.value) {
        case 'dashboard': return Dashboard;
        case 'transactions': return Transactions;
        case 'budgets': return Budgets;
        case 'investments': return Investments;
        default: return Dashboard;
      }
    });

    const tabTitle = computed(() => {
      switch (currentTab.value) {
        case 'dashboard': return 'กระเป๋าเงิน & Pockets ปี 2027';
        case 'transactions': return 'ประวัติรายการเงินเข้า-ออก';
        case 'budgets': return 'ตั้งค่าวงเงินกระเป๋า (Pockets)';
        case 'investments': return 'การลงทุนและวิเคราะห์พอร์ตหุ้น';
        default: return 'FinFlow 2027';
      }
    });

    const tabSubtitle = computed(() => {
      switch (currentTab.value) {
        case 'dashboard': return 'บริหารกระเป๋าเงินก้อนหลักและการแบ่งสรรเงินลงกระเป๋าย่อยต้อนรับปีใหม่';
        case 'transactions': return 'บันทึกรายละเอียดรายรับและรายจ่ายประจำวัน';
        case 'budgets': return 'กำหนดเป้าหมายและขนาดของแต่ละกระเป๋าย่อยประจำเดือน';
        case 'investments': return 'บันทึกซื้อขายหุ้น คำนวณต้นทุนเฉลี่ย และวิเคราะห์กำไรขาดทุน (P&L) แบบเรียลไทม์';
        default: return '';
      }
    });

    const triggerDataRefresh = () => {
      console.log('Data changed, triggering refresh in components...');
    };

    return {
      currentUser,
      handleLoginSuccess,
      handleLogout,
      currentTab,
      selectedMonth,
      monthOptions,
      activeComponent,
      tabTitle,
      tabSubtitle,
      activeCompRef,
      triggerDataRefresh,
      isDarkMode,
      toggleTheme,
      isSidebarCollapsed,
      countdown,
    };
  },
};
</script>
