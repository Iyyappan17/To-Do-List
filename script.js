/* ==========================================================================
   My Todo - Application Logic & LocalStorage Persistence
   ========================================================================== */

(function () {
  'use strict';

  const STORAGE_KEYS = {
    USER_NAME: 'mytodo_user_name',
    TASKS: 'mytodo_tasks',
    THEME: 'mytodo_theme'
  };

  const VALID_PRIORITIES = ['High', 'Medium', 'Low'];
  const VALID_THEMES = ['system', 'light', 'dark'];
  const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
  const MAX_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB
  const IDB_NAME = 'mytodo_db';
  const IDB_STORE = 'profile';
  const IDB_AVATAR_KEY = 'avatar';
  const PAGE_TITLES = {
    home: 'My Todo',
    tasks: 'My Tasks',
    calendar: 'Calendar',
    completed: 'Completed',
    settings: 'Settings'
  };

  // Application State
  const state = {
    userName: '',
    profileImage: '',
    tasks: [],
    theme: 'system',
    currentPage: 'home',
    calendarYear: new Date().getFullYear(),
    calendarMonth: new Date().getMonth(),
    selectedDate: getTodayISO(),
    confirmCallback: null,
    cancelCallback: null,
    exitDisarmed: false
  };

  // DOM References
  const el = {
    welcomeScreen: document.getElementById('welcome-screen'),
    welcomeForm: document.getElementById('welcome-form'),
    welcomeNameInput: document.getElementById('welcome-name-input'),
    welcomeError: document.getElementById('welcome-error'),
    appShell: document.getElementById('app-shell'),

    sidebarAvatar: document.getElementById('sidebar-avatar'),
    sidebarAvatarImg: document.getElementById('sidebar-avatar-img'),
    sidebarUsername: document.getElementById('sidebar-username'),
    mobileBackBtn: document.getElementById('mobile-back-btn'),
    mobilePageTitle: document.getElementById('mobile-page-title'),
    mobileQuickAddBtn: document.getElementById('mobile-quick-add-btn'),

    navItems: document.querySelectorAll('.nav-item'),
    bottomNavItems: document.querySelectorAll('.bottom-nav-item'),
    backToHomeBtns: document.querySelectorAll('.back-to-home-btn'),
    pages: {
      home: document.getElementById('page-home'),
      tasks: document.getElementById('page-tasks'),
      calendar: document.getElementById('page-calendar'),
      completed: document.getElementById('page-completed'),
      settings: document.getElementById('page-settings')
    },

    // Home
    homeGreeting: document.getElementById('home-greeting'),
    homeDate: document.getElementById('home-date'),
    homeQuickAddBtn: document.getElementById('home-quick-add-btn'),
    statTotal: document.getElementById('stat-total'),
    statCompleted: document.getElementById('stat-completed'),
    statPending: document.getElementById('stat-pending'),
    statProgress: document.getElementById('stat-progress'),
    progressSummary: document.getElementById('progress-summary'),
    progressBadge: document.getElementById('progress-badge'),
    progressBarTrack: document.getElementById('progress-bar-track'),
    progressBarFill: document.getElementById('progress-bar-fill'),
    homeTodayList: document.getElementById('home-today-list'),
    viewAllTasksBtn: document.getElementById('view-all-tasks-btn'),

    // My Tasks
    tasksCountSubtitle: document.getElementById('tasks-count-subtitle'),
    tasksAddBtn: document.getElementById('tasks-add-btn'),
    taskSearchInput: document.getElementById('task-search-input'),
    filterStatus: document.getElementById('filter-status'),
    filterPriority: document.getElementById('filter-priority'),
    sortTasks: document.getElementById('sort-tasks'),
    tasksList: document.getElementById('tasks-list'),

    // Calendar
    calendarMonthLabel: document.getElementById('calendar-month-label'),
    calendarTodayBtn: document.getElementById('calendar-today-btn'),
    calendarPrevBtn: document.getElementById('calendar-prev-btn'),
    calendarNextBtn: document.getElementById('calendar-next-btn'),
    calendarGrid: document.getElementById('calendar-grid'),
    calendarSelectedDateLabel: document.getElementById('calendar-selected-date-label'),
    calendarSelectedCount: document.getElementById('calendar-selected-count'),
    calendarAddTaskBtn: document.getElementById('calendar-add-task-btn'),
    calendarTasksList: document.getElementById('calendar-tasks-list'),

    // Completed
    completedCountSubtitle: document.getElementById('completed-count-subtitle'),
    completedList: document.getElementById('completed-list'),

    // Settings
    settingsAvatarFallback: document.getElementById('settings-avatar-fallback'),
    settingsAvatarImg: document.getElementById('settings-avatar-img'),
    profileImageInput: document.getElementById('profile-image-input'),
    removeProfileImageBtn: document.getElementById('remove-profile-image-btn'),
    profileImageError: document.getElementById('profile-image-error'),
    settingsNameForm: document.getElementById('settings-name-form'),
    settingsNameInput: document.getElementById('settings-name-input'),
    settingsNameError: document.getElementById('settings-name-error'),
    themeRadios: document.querySelectorAll('input[name="theme"]'),
    exportBackupBtn: document.getElementById('export-backup-btn'),
    importBackupInput: document.getElementById('import-backup-input'),
    clearTasksBtn: document.getElementById('clear-tasks-btn'),
    clearAllBtn: document.getElementById('clear-all-btn'),

    // Task Modal
    taskModal: document.getElementById('task-modal'),
    taskModalTitle: document.getElementById('task-modal-title'),
    taskModalClose: document.getElementById('task-modal-close'),
    taskModalCancel: document.getElementById('task-modal-cancel'),
    taskForm: document.getElementById('task-form'),
    taskIdInput: document.getElementById('task-id-input'),
    taskTitleInput: document.getElementById('task-title-input'),
    taskTitleError: document.getElementById('task-title-error'),
    taskDescInput: document.getElementById('task-desc-input'),
    taskDueInput: document.getElementById('task-due-input'),
    taskPriorityInput: document.getElementById('task-priority-input'),

    // Confirm Modal
    confirmModal: document.getElementById('confirm-modal'),
    confirmModalTitle: document.getElementById('confirm-modal-title'),
    confirmModalMessage: document.getElementById('confirm-modal-message'),
    confirmModalClose: document.getElementById('confirm-modal-close'),
    confirmModalCancel: document.getElementById('confirm-modal-cancel'),
    confirmModalOk: document.getElementById('confirm-modal-ok'),

    // Toast
    toastContainer: document.getElementById('toast-container')
  };

  /* ========================================================================
     Utilities
     ======================================================================== */

  function getTodayISO() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function generateId() {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') {
      return window.crypto.randomUUID();
    }
    return 'task_' + Date.now() + '_' + Math.random().toString(36).slice(2, 9);
  }

  function formatDisplayDate(isoDate) {
    if (!isoDate) return '';
    const parts = isoDate.split('-');
    if (parts.length !== 3) return isoDate;
    const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    if (Number.isNaN(date.getTime())) return isoDate;
    return date.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  }

  function formatTimestamp(isoString) {
    if (!isoString) return '';
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return '';
    return date.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  }

  function getGreetingPrefix() {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  }

  function escapeHTML(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  function showToast(message, type = 'default') {
    const toast = document.createElement('div');
    toast.className = 'toast' + (type === 'success' ? ' toast-success' : type === 'error' ? ' toast-error' : '');
    toast.textContent = message;
    el.toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.remove();
    }, 3200);
  }

  /* ========================================================================
     LocalStorage Persistence (Safe Read/Write)
     ======================================================================== */

  function sanitizeTask(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const title = typeof raw.title === 'string' ? raw.title.trim() : '';
    if (!title) return null;

    const status = raw.status === 'completed' ? 'completed' : 'pending';
    const priority = VALID_PRIORITIES.includes(raw.priority) ? raw.priority : 'Medium';
    const dueDate = typeof raw.dueDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.dueDate) ? raw.dueDate : '';
    const createdAt = typeof raw.createdAt === 'string' && !Number.isNaN(Date.parse(raw.createdAt))
      ? raw.createdAt
      : new Date().toISOString();
    const completedAt = status === 'completed'
      ? (typeof raw.completedAt === 'string' && !Number.isNaN(Date.parse(raw.completedAt)) ? raw.completedAt : createdAt)
      : null;

    return {
      id: typeof raw.id === 'string' && raw.id.trim() ? raw.id : generateId(),
      title: title.slice(0, 120),
      description: typeof raw.description === 'string' ? raw.description.slice(0, 500) : '',
      dueDate,
      priority,
      status,
      createdAt,
      completedAt
    };
  }

  function loadState() {
    try {
      const savedName = localStorage.getItem(STORAGE_KEYS.USER_NAME);
      state.userName = typeof savedName === 'string' ? savedName.trim() : '';

      const savedTheme = localStorage.getItem(STORAGE_KEYS.THEME);
      state.theme = VALID_THEMES.includes(savedTheme) ? savedTheme : 'system';

      const rawTasks = localStorage.getItem(STORAGE_KEYS.TASKS);
      if (rawTasks) {
        const parsed = JSON.parse(rawTasks);
        if (Array.isArray(parsed)) {
          state.tasks = parsed.map(sanitizeTask).filter(Boolean);
        } else {
          state.tasks = [];
        }
      } else {
        state.tasks = [];
      }
    } catch (err) {
      console.error('Failed to read from LocalStorage:', err);
      state.tasks = [];
      showToast('Some saved data could not be read and was safely reset.', 'error');
    }
  }

  function saveUserName(name) {
    state.userName = name.trim();
    try {
      localStorage.setItem(STORAGE_KEYS.USER_NAME, state.userName);
    } catch (err) {
      console.error('Failed to save user name:', err);
      showToast('Unable to save name to browser storage.', 'error');
    }
  }

  function saveTasks() {
    try {
      localStorage.setItem(STORAGE_KEYS.TASKS, JSON.stringify(state.tasks));
    } catch (err) {
      console.error('Failed to save tasks:', err);
      showToast('Unable to save tasks to browser storage.', 'error');
    }
  }

  function saveTheme(theme) {
    state.theme = VALID_THEMES.includes(theme) ? theme : 'system';
    try {
      localStorage.setItem(STORAGE_KEYS.THEME, state.theme);
    } catch (err) {
      console.error('Failed to save theme:', err);
    }
  }

  /* ========================================================================
     Theme Management
     ======================================================================== */

  const colorSchemeMedia = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

  function applyTheme() {
    let resolved = 'light';
    if (state.theme === 'dark') {
      resolved = 'dark';
    } else if (state.theme === 'system') {
      resolved = colorSchemeMedia && colorSchemeMedia.matches ? 'dark' : 'light';
    }
    document.documentElement.setAttribute('data-theme', resolved);

    el.themeRadios.forEach((radio) => {
      radio.checked = radio.value === state.theme;
    });
  }

  if (colorSchemeMedia) {
    const handleSystemThemeChange = () => {
      if (state.theme === 'system') {
        applyTheme();
      }
    };
    if (typeof colorSchemeMedia.addEventListener === 'function') {
      colorSchemeMedia.addEventListener('change', handleSystemThemeChange);
    } else if (typeof colorSchemeMedia.addListener === 'function') {
      colorSchemeMedia.addListener(handleSystemThemeChange);
    }
  }

  /* ========================================================================
     Navigation & Back / Exit Handling
     ======================================================================== */

  function initHistoryStack() {
    // Establish an exit-trap base entry and an active Home entry
    history.replaceState({ page: 'home', isExitTrap: true }, '', '#home');
    history.pushState({ page: 'home', isExitTrap: false }, '', '#home');
  }

  function showPage(pageName, options = {}) {
    if (!el.pages[pageName]) pageName = 'home';
    const prevPage = state.currentPage;
    state.currentPage = pageName;

    Object.entries(el.pages).forEach(([key, section]) => {
      if (key === pageName) {
        section.classList.remove('hidden');
        section.classList.add('active');
      } else {
        section.classList.add('hidden');
        section.classList.remove('active');
      }
    });

    el.navItems.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.page === pageName);
    });
    el.bottomNavItems.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.page === pageName);
    });

    el.mobilePageTitle.textContent = PAGE_TITLES[pageName] || 'My Todo';
    el.mobileBackBtn.classList.toggle('hidden', pageName === 'home');

    if (!options.skipHistory) {
      if (pageName === 'home' && prevPage !== 'home') {
        history.back();
        return;
      } else if (pageName !== 'home' && prevPage === 'home') {
        history.pushState({ page: pageName }, '', '#' + pageName);
      } else if (pageName !== 'home' && prevPage !== 'home' && prevPage !== pageName) {
        history.replaceState({ page: pageName }, '', '#' + pageName);
      }
    }

    renderCurrentPage();
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  window.addEventListener('popstate', (event) => {
    if (!state.userName) return;

    const targetState = event.state;

    // If a modal is open, close it and restore current state
    if (!el.taskModal.classList.contains('hidden')) {
      closeTaskModal();
      history.pushState({ page: state.currentPage, isExitTrap: false }, '', '#' + state.currentPage);
      return;
    }

    if (targetState && targetState.isExitTrap) {
      if (state.exitDisarmed) {
        return;
      }
      // User pressed Back while on Home -> show Exit confirmation without pushing yet
      openExitConfirmDialog();
      return;
    }

    // Navigating back from another page -> return to Home without exit dialog
    showPage('home', { skipHistory: true });
  });

  function openExitConfirmDialog() {
    openConfirmModal({
      title: 'Exit Application?',
      message: 'Are you sure you want to exit?',
      okText: 'Exit',
      okClass: 'btn-danger',
      onCancel: () => {
        if (state.currentPage === 'home' && history.state && history.state.isExitTrap) {
          history.pushState({ page: 'home', isExitTrap: false }, '', '#home');
        }
      },
      onConfirm: () => {
        state.exitDisarmed = true;
        try {
          window.close();
        } catch (err) {
          // Ignore if browser blocks window.close()
        }
        setTimeout(() => {
          if (!window.closed) {
            showToast('You can now safely close this tab or app.');
          }
        }, 120);
      }
    });
  }

  /* ========================================================================
     Task CRUD Operations
     ======================================================================== */

  function createTask({ title, description, dueDate, priority }) {
    const newTask = {
      id: generateId(),
      title: title.trim(),
      description: description.trim(),
      dueDate: dueDate || '',
      priority: VALID_PRIORITIES.includes(priority) ? priority : 'Medium',
      status: 'pending',
      createdAt: new Date().toISOString(),
      completedAt: null
    };
    state.tasks.unshift(newTask);
    saveTasks();
    renderAllRelevant();
    showToast('Task added.', 'success');
  }

  function updateTask(id, { title, description, dueDate, priority }) {
    const task = state.tasks.find((t) => t.id === id);
    if (!task) return;
    task.title = title.trim();
    task.description = description.trim();
    task.dueDate = dueDate || '';
    task.priority = VALID_PRIORITIES.includes(priority) ? priority : 'Medium';
    saveTasks();
    renderAllRelevant();
    showToast('Task updated.', 'success');
  }

  function toggleTaskStatus(id) {
    const task = state.tasks.find((t) => t.id === id);
    if (!task) return;

    if (task.status === 'pending') {
      task.status = 'completed';
      task.completedAt = new Date().toISOString();
      showToast('Task marked as completed.', 'success');
    } else {
      task.status = 'pending';
      task.completedAt = null;
      showToast('Task restored to pending.', 'success');
    }
    saveTasks();
    renderAllRelevant();
  }

  function deleteTask(id) {
    const task = state.tasks.find((t) => t.id === id);
    if (!task) return;

    openConfirmModal({
      title: 'Delete Task',
      message: `Are you sure you want to delete "${task.title}"?`,
      okText: 'Delete',
      okClass: 'btn-danger',
      onConfirm: () => {
        state.tasks = state.tasks.filter((t) => t.id !== id);
        saveTasks();
        renderAllRelevant();
        showToast('Task deleted.');
      }
    });
  }

  /* ========================================================================
     Profile Image Storage (IndexedDB)
     ======================================================================== */

  function openProfileDB() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) {
        reject(new Error('IndexedDB not supported'));
        return;
      }
      const req = window.indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function loadProfileImage() {
    try {
      const db = await openProfileDB();
      return await new Promise((resolve) => {
        const tx = db.transaction(IDB_STORE, 'readonly');
        const store = tx.objectStore(IDB_STORE);
        const getReq = store.get(IDB_AVATAR_KEY);
        getReq.onsuccess = () => resolve(typeof getReq.result === 'string' ? getReq.result : '');
        getReq.onerror = () => resolve('');
      });
    } catch (err) {
      return '';
    }
  }

  async function saveProfileImage(dataUrl) {
    const db = await openProfileDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      const putReq = store.put(dataUrl, IDB_AVATAR_KEY);
      putReq.onsuccess = () => resolve();
      putReq.onerror = () => reject(putReq.error);
    });
  }

  async function deleteProfileImage() {
    try {
      const db = await openProfileDB();
      await new Promise((resolve) => {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        const store = tx.objectStore(IDB_STORE);
        const delReq = store.delete(IDB_AVATAR_KEY);
        delReq.onsuccess = () => resolve();
        delReq.onerror = () => resolve();
      });
    } catch (err) {
      // Ignore if IndexedDB is unavailable
    }
  }

  function handleProfileImageUpload(file) {
    el.profileImageError.classList.add('hidden');
    el.profileImageError.textContent = '';
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      el.profileImageError.textContent = 'Please select a valid JPG, JPEG, PNG, or WebP image.';
      el.profileImageError.classList.remove('hidden');
      el.profileImageInput.value = '';
      return;
    }

    if (file.size > MAX_IMAGE_BYTES) {
      el.profileImageError.textContent = 'Image is too large. Maximum allowed size is 2 MB.';
      el.profileImageError.classList.remove('hidden');
      el.profileImageInput.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result || '');
      if (!dataUrl.startsWith('data:image/')) {
        el.profileImageError.textContent = 'Invalid image file.';
        el.profileImageError.classList.remove('hidden');
        return;
      }
      try {
        await saveProfileImage(dataUrl);
        state.profileImage = dataUrl;
        renderProfileUI();
        showToast('Profile image updated.', 'success');
      } catch (err) {
        console.error('Failed to store profile image:', err);
        showToast('Unable to save profile image in browser storage.', 'error');
      } finally {
        el.profileImageInput.value = '';
      }
    };
    reader.onerror = () => {
      el.profileImageError.textContent = 'Could not read the selected image.';
      el.profileImageError.classList.remove('hidden');
      el.profileImageInput.value = '';
    };
    reader.readAsDataURL(file);
  }

  /* ========================================================================
     Rendering Helpers
     ======================================================================== */

  function renderProfileUI() {
    const name = state.userName || 'User';
    const initial = name.charAt(0).toUpperCase();
    el.sidebarUsername.textContent = name;
    el.sidebarAvatar.textContent = initial;
    el.settingsAvatarFallback.textContent = initial;
    el.settingsNameInput.value = name;

    const hasImage = Boolean(state.profileImage);
    if (hasImage) {
      el.sidebarAvatarImg.src = state.profileImage;
      el.sidebarAvatarImg.classList.remove('hidden');
      el.sidebarAvatar.classList.add('hidden');

      el.settingsAvatarImg.src = state.profileImage;
      el.settingsAvatarImg.classList.remove('hidden');
      el.settingsAvatarFallback.classList.add('hidden');
      el.removeProfileImageBtn.classList.remove('hidden');
    } else {
      el.sidebarAvatarImg.removeAttribute('src');
      el.sidebarAvatarImg.classList.add('hidden');
      el.sidebarAvatar.classList.remove('hidden');

      el.settingsAvatarImg.removeAttribute('src');
      el.settingsAvatarImg.classList.add('hidden');
      el.settingsAvatarFallback.classList.remove('hidden');
      el.removeProfileImageBtn.classList.add('hidden');
    }
  }

  function buildTaskElement(task, options = {}) {
    const item = document.createElement('article');
    item.className = 'task-item' + (task.status === 'completed' ? ' is-completed' : '');
    item.dataset.id = task.id;

    const priorityClass = task.priority === 'High'
      ? 'badge-high'
      : task.priority === 'Low'
        ? 'badge-low'
        : 'badge-medium';

    const checkIcon = task.status === 'completed'
      ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"></polyline></svg>`
      : '';

    const dueBadge = task.dueDate
      ? `<span class="badge badge-date">Due: ${escapeHTML(formatDisplayDate(task.dueDate))}</span>`
      : '';

    const completedBadge = task.status === 'completed' && task.completedAt
      ? `<span class="badge badge-completed">Completed: ${escapeHTML(formatTimestamp(task.completedAt))}</span>`
      : '';

    const descHtml = task.description
      ? `<p class="task-desc">${escapeHTML(task.description)}</p>`
      : '';

    const actionsHtml = options.completedView
      ? `
        <button type="button" class="btn btn-secondary btn-sm action-restore" title="Restore to pending">Restore</button>
        <button type="button" class="btn btn-danger btn-sm action-delete" title="Delete task">Delete</button>
      `
      : `
        <button type="button" class="icon-btn action-edit" aria-label="Edit task" title="Edit task">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
          </svg>
        </button>
        <button type="button" class="icon-btn action-delete" aria-label="Delete task" title="Delete task">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <polyline points="3 6 5 6 21 6"></polyline>
            <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path>
            <path d="M10 11v6"></path>
            <path d="M14 11v6"></path>
            <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"></path>
          </svg>
        </button>
      `;

    item.innerHTML = `
      <div class="task-main">
        <button type="button" class="task-checkbox ${task.status === 'completed' ? 'checked' : ''}" aria-label="${task.status === 'completed' ? 'Mark as pending' : 'Mark as completed'}">
          ${checkIcon}
        </button>
        <div class="task-body">
          <h3 class="task-title">${escapeHTML(task.title)}</h3>
          ${descHtml}
          <div class="task-meta">
            <span class="badge ${priorityClass}">${escapeHTML(task.priority)}</span>
            ${dueBadge}
            ${completedBadge}
          </div>
        </div>
      </div>
      <div class="task-actions">
        ${actionsHtml}
      </div>
    `;

    item.querySelector('.task-checkbox').addEventListener('click', () => toggleTaskStatus(task.id));
    const editBtn = item.querySelector('.action-edit');
    if (editBtn) editBtn.addEventListener('click', () => openTaskModal(task));
    const restoreBtn = item.querySelector('.action-restore');
    if (restoreBtn) restoreBtn.addEventListener('click', () => toggleTaskStatus(task.id));
    const deleteBtn = item.querySelector('.action-delete');
    if (deleteBtn) deleteBtn.addEventListener('click', () => deleteTask(task.id));

    return item;
  }

  function renderEmptyState(container, title, description) {
    container.innerHTML = `
      <div class="empty-state">
        <svg class="empty-state-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <rect x="3" y="4" width="18" height="16" rx="2"></rect>
          <path d="M8 10h8"></path>
          <path d="M8 14h5"></path>
        </svg>
        <p class="empty-state-title">${escapeHTML(title)}</p>
        <p class="empty-state-desc">${escapeHTML(description)}</p>
      </div>
    `;
  }

  function renderHome() {
    const todayISO = getTodayISO();
    el.homeGreeting.textContent = `${getGreetingPrefix()}, ${state.userName}!`;
    el.homeDate.textContent = new Date().toLocaleDateString(undefined, {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric'
    });

    const total = state.tasks.length;
    const completed = state.tasks.filter((t) => t.status === 'completed').length;
    const pending = total - completed;

    const todayTasks = state.tasks.filter((t) => t.dueDate === todayISO);
    const todayCompleted = todayTasks.filter((t) => t.status === 'completed').length;
    const todayPct = todayTasks.length > 0 ? Math.round((todayCompleted / todayTasks.length) * 100) : 0;

    el.statTotal.textContent = String(total);
    el.statCompleted.textContent = String(completed);
    el.statPending.textContent = String(pending);
    el.statProgress.textContent = `${todayPct}%`;

    el.progressSummary.textContent = `${todayCompleted} of ${todayTasks.length} tasks due today completed`;
    el.progressBadge.textContent = `${todayPct}%`;
    el.progressBarTrack.setAttribute('aria-valuenow', String(todayPct));
    el.progressBarFill.style.width = `${todayPct}%`;

    el.homeTodayList.innerHTML = '';
    if (todayTasks.length === 0) {
      renderEmptyState(
        el.homeTodayList,
        'No tasks due today',
        'Use Quick Add Task above or schedule tasks on the Calendar.'
      );
      return;
    }

    const sortedToday = [...todayTasks].sort((a, b) => {
      if (a.status !== b.status) return a.status === 'pending' ? -1 : 1;
      return new Date(b.createdAt) - new Date(a.createdAt);
    });

    sortedToday.forEach((task) => {
      el.homeTodayList.appendChild(buildTaskElement(task));
    });
  }

  function renderTasksPage() {
    const query = el.taskSearchInput.value.trim().toLowerCase();
    const statusFilter = el.filterStatus.value;
    const priorityFilter = el.filterPriority.value;
    const sortBy = el.sortTasks.value;

    let filtered = state.tasks.filter((task) => {
      if (query && !task.title.toLowerCase().includes(query)) return false;
      if (statusFilter !== 'all' && task.status !== statusFilter) return false;
      if (priorityFilter !== 'all' && task.priority !== priorityFilter) return false;
      return true;
    });

    filtered.sort((a, b) => {
      if (sortBy === 'created-asc') return new Date(a.createdAt) - new Date(b.createdAt);
      if (sortBy === 'created-desc') return new Date(b.createdAt) - new Date(a.createdAt);
      if (sortBy === 'due-asc') {
        if (!a.dueDate && !b.dueDate) return 0;
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return a.dueDate.localeCompare(b.dueDate);
      }
      if (sortBy === 'due-desc') {
        if (!a.dueDate && !b.dueDate) return 0;
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return b.dueDate.localeCompare(a.dueDate);
      }
      return 0;
    });

    el.tasksCountSubtitle.textContent = `${filtered.length} ${filtered.length === 1 ? 'task' : 'tasks'} shown`;
    el.tasksList.innerHTML = '';

    if (filtered.length === 0) {
      renderEmptyState(
        el.tasksList,
        state.tasks.length === 0 ? 'No tasks yet' : 'No matching tasks',
        state.tasks.length === 0
          ? 'Click "Add Task" to create your first task.'
          : 'Try adjusting your search or filter criteria.'
      );
      return;
    }

    filtered.forEach((task) => {
      el.tasksList.appendChild(buildTaskElement(task));
    });
  }

  function renderCalendarPage() {
    const year = state.calendarYear;
    const month = state.calendarMonth;
    const todayISO = getTodayISO();

    const firstDayOfMonth = new Date(year, month, 1);
    const monthName = firstDayOfMonth.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
    el.calendarMonthLabel.textContent = monthName;

    const startWeekday = firstDayOfMonth.getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysInPrevMonth = new Date(year, month, 0).getDate();

    const datesWithTasks = new Set(state.tasks.map((t) => t.dueDate).filter(Boolean));

    el.calendarGrid.innerHTML = '';

    for (let i = 0; i < 42; i++) {
      let dayNum;
      let cellYear = year;
      let cellMonth = month;
      let isOtherMonth = false;

      if (i < startWeekday) {
        dayNum = daysInPrevMonth - startWeekday + i + 1;
        cellMonth = month - 1;
        if (cellMonth < 0) {
          cellMonth = 11;
          cellYear -= 1;
        }
        isOtherMonth = true;
      } else if (i >= startWeekday + daysInMonth) {
        dayNum = i - (startWeekday + daysInMonth) + 1;
        cellMonth = month + 1;
        if (cellMonth > 11) {
          cellMonth = 0;
          cellYear += 1;
        }
        isOtherMonth = true;
      } else {
        dayNum = i - startWeekday + 1;
      }

      const iso = `${cellYear}-${String(cellMonth + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'calendar-day';
      if (isOtherMonth) btn.classList.add('other-month');
      if (iso === todayISO) btn.classList.add('is-today');
      if (iso === state.selectedDate) btn.classList.add('is-selected');
      btn.setAttribute('aria-label', formatDisplayDate(iso));

      const numSpan = document.createElement('span');
      numSpan.textContent = String(dayNum);
      btn.appendChild(numSpan);

      if (datesWithTasks.has(iso)) {
        const dot = document.createElement('span');
        dot.className = 'calendar-dot';
        dot.setAttribute('aria-hidden', 'true');
        btn.appendChild(dot);
      }

      btn.addEventListener('click', () => {
        state.selectedDate = iso;
        if (isOtherMonth) {
          state.calendarYear = cellYear;
          state.calendarMonth = cellMonth;
        }
        renderCalendarPage();
      });

      el.calendarGrid.appendChild(btn);
    }

    // Selected Date Tasks Panel
    el.calendarSelectedDateLabel.textContent = formatDisplayDate(state.selectedDate);
    const dayTasks = state.tasks.filter((t) => t.dueDate === state.selectedDate);
    el.calendarSelectedCount.textContent = `${dayTasks.length} ${dayTasks.length === 1 ? 'task' : 'tasks'}`;
    el.calendarTasksList.innerHTML = '';

    if (dayTasks.length === 0) {
      renderEmptyState(
        el.calendarTasksList,
        'No tasks scheduled',
        'Click "Add Task" to schedule a task for this date.'
      );
      return;
    }

    dayTasks.forEach((task) => {
      el.calendarTasksList.appendChild(buildTaskElement(task));
    });
  }

  function renderCompletedPage() {
    const completedTasks = state.tasks
      .filter((t) => t.status === 'completed')
      .sort((a, b) => new Date(b.completedAt || b.createdAt) - new Date(a.completedAt || a.createdAt));

    el.completedCountSubtitle.textContent = `${completedTasks.length} ${completedTasks.length === 1 ? 'task' : 'tasks'} completed`;
    el.completedList.innerHTML = '';

    if (completedTasks.length === 0) {
      renderEmptyState(
        el.completedList,
        'No completed tasks yet',
        'Tasks you mark as completed will appear here.'
      );
      return;
    }

    completedTasks.forEach((task) => {
      el.completedList.appendChild(buildTaskElement(task, { completedView: true }));
    });
  }

  function renderCurrentPage() {
    if (state.currentPage === 'home') renderHome();
    else if (state.currentPage === 'tasks') renderTasksPage();
    else if (state.currentPage === 'calendar') renderCalendarPage();
    else if (state.currentPage === 'completed') renderCompletedPage();
    else if (state.currentPage === 'settings') renderProfileUI();
  }

  function renderAllRelevant() {
    renderProfileUI();
    renderCurrentPage();
  }

  /* ========================================================================
     Modals (Task Modal & Confirmation Modal)
     ======================================================================== */

  function openTaskModal(task = null, presetDate = '') {
    el.taskTitleError.classList.add('hidden');
    el.taskTitleError.textContent = '';

    if (task) {
      el.taskModalTitle.textContent = 'Edit Task';
      el.taskIdInput.value = task.id;
      el.taskTitleInput.value = task.title;
      el.taskDescInput.value = task.description || '';
      el.taskDueInput.value = task.dueDate || '';
      el.taskPriorityInput.value = task.priority || 'Medium';
    } else {
      el.taskModalTitle.textContent = 'Add Task';
      el.taskIdInput.value = '';
      el.taskTitleInput.value = '';
      el.taskDescInput.value = '';
      el.taskDueInput.value = presetDate || getTodayISO();
      el.taskPriorityInput.value = 'Medium';
    }

    el.taskModal.classList.remove('hidden');
    setTimeout(() => el.taskTitleInput.focus(), 20);
  }

  function closeTaskModal() {
    el.taskModal.classList.add('hidden');
  }

  function openConfirmModal({ title, message, okText = 'Confirm', okClass = 'btn-danger', onConfirm, onCancel = null }) {
    el.confirmModalTitle.textContent = title;
    el.confirmModalMessage.textContent = message;
    el.confirmModalOk.textContent = okText;
    el.confirmModalOk.className = 'btn ' + okClass;
    state.confirmCallback = onConfirm;
    state.cancelCallback = onCancel;
    el.confirmModal.classList.remove('hidden');
    setTimeout(() => el.confirmModalCancel.focus(), 20);
  }

  function closeConfirmModal(runCancel = true) {
    const cancelCb = state.cancelCallback;
    el.confirmModal.classList.add('hidden');
    state.confirmCallback = null;
    state.cancelCallback = null;
    if (runCancel && typeof cancelCb === 'function') {
      cancelCb();
    }
  }

  /* ========================================================================
     Backup Export & Import
     ======================================================================== */

  function exportBackup() {
    const payload = {
      app: 'My Todo',
      version: 1,
      exportedAt: new Date().toISOString(),
      userName: state.userName,
      theme: state.theme,
      tasks: state.tasks
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'my-todo-backup.json';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showToast('Backup exported as my-todo-backup.json', 'success');
  }

  function handleImportBackup(file) {
    if (!file) return;
    const reader = new FileReader();

    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result));
        if (!data || typeof data !== 'object' || !Array.isArray(data.tasks)) {
          throw new Error('Invalid backup structure');
        }

        const sanitizedTasks = data.tasks.map(sanitizeTask).filter(Boolean);
        if (data.tasks.length > 0 && sanitizedTasks.length === 0) {
          throw new Error('No valid tasks found in backup');
        }

        openConfirmModal({
          title: 'Restore Backup',
          message: `Import ${sanitizedTasks.length} ${sanitizedTasks.length === 1 ? 'task' : 'tasks'} from this backup? Existing tasks will be replaced.`,
          okText: 'Restore',
          okClass: 'btn-primary',
          onConfirm: () => {
            state.tasks = sanitizedTasks;
            saveTasks();

            if (typeof data.userName === 'string' && data.userName.trim()) {
              saveUserName(data.userName.trim().slice(0, 40));
            }
            if (VALID_THEMES.includes(data.theme)) {
              saveTheme(data.theme);
              applyTheme();
            }

            renderAllRelevant();
            showToast('Backup restored successfully.', 'success');
          }
        });
      } catch (err) {
        console.error('Import failed:', err);
        showToast('Invalid or corrupted backup file. Please select a valid My Todo JSON backup.', 'error');
      } finally {
        el.importBackupInput.value = '';
      }
    };

    reader.onerror = () => {
      showToast('Could not read the selected file.', 'error');
      el.importBackupInput.value = '';
    };

    reader.readAsText(file);
  }

  /* ========================================================================
     Event Listeners
     ======================================================================== */

  function bindEvents() {
    // Welcome Form
    el.welcomeForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = el.welcomeNameInput.value.trim();
      if (!name) {
        el.welcomeError.textContent = 'Please enter your name to get started.';
        el.welcomeError.classList.remove('hidden');
        el.welcomeNameInput.focus();
        return;
      }
      el.welcomeError.classList.add('hidden');
      saveUserName(name);
      startApp();
    });

    // Navigation
    el.navItems.forEach((btn) => {
      btn.addEventListener('click', () => showPage(btn.dataset.page));
    });
    el.bottomNavItems.forEach((btn) => {
      btn.addEventListener('click', () => showPage(btn.dataset.page));
    });
    el.backToHomeBtns.forEach((btn) => {
      btn.addEventListener('click', () => showPage('home'));
    });
    el.mobileBackBtn.addEventListener('click', () => showPage('home'));
    el.viewAllTasksBtn.addEventListener('click', () => showPage('tasks'));

    // Quick Add & Add Task Buttons
    el.homeQuickAddBtn.addEventListener('click', () => openTaskModal(null, getTodayISO()));
    el.mobileQuickAddBtn.addEventListener('click', () => openTaskModal(null, getTodayISO()));
    el.tasksAddBtn.addEventListener('click', () => openTaskModal());
    el.calendarAddTaskBtn.addEventListener('click', () => openTaskModal(null, state.selectedDate));

    // Task Filters & Search
    el.taskSearchInput.addEventListener('input', renderTasksPage);
    el.filterStatus.addEventListener('change', renderTasksPage);
    el.filterPriority.addEventListener('change', renderTasksPage);
    el.sortTasks.addEventListener('change', renderTasksPage);

    // Calendar Navigation
    el.calendarPrevBtn.addEventListener('click', () => {
      state.calendarMonth -= 1;
      if (state.calendarMonth < 0) {
        state.calendarMonth = 11;
        state.calendarYear -= 1;
      }
      renderCalendarPage();
    });

    el.calendarNextBtn.addEventListener('click', () => {
      state.calendarMonth += 1;
      if (state.calendarMonth > 11) {
        state.calendarMonth = 0;
        state.calendarYear += 1;
      }
      renderCalendarPage();
    });

    el.calendarTodayBtn.addEventListener('click', () => {
      const now = new Date();
      state.calendarYear = now.getFullYear();
      state.calendarMonth = now.getMonth();
      state.selectedDate = getTodayISO();
      renderCalendarPage();
    });

    // Task Modal
    el.taskModalClose.addEventListener('click', closeTaskModal);
    el.taskModalCancel.addEventListener('click', closeTaskModal);
    el.taskModal.addEventListener('click', (e) => {
      if (e.target === el.taskModal) closeTaskModal();
    });

    el.taskForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const title = el.taskTitleInput.value.trim();
      if (!title) {
        el.taskTitleError.textContent = 'Task title cannot be empty.';
        el.taskTitleError.classList.remove('hidden');
        el.taskTitleInput.focus();
        return;
      }
      el.taskTitleError.classList.add('hidden');

      const payload = {
        title,
        description: el.taskDescInput.value,
        dueDate: el.taskDueInput.value,
        priority: el.taskPriorityInput.value
      };

      const existingId = el.taskIdInput.value;
      if (existingId) {
        updateTask(existingId, payload);
      } else {
        createTask(payload);
      }
      closeTaskModal();
    });

    // Confirm Modal
    el.confirmModalClose.addEventListener('click', closeConfirmModal);
    el.confirmModalCancel.addEventListener('click', closeConfirmModal);
    el.confirmModal.addEventListener('click', (e) => {
      if (e.target === el.confirmModal) closeConfirmModal();
    });
    el.confirmModalOk.addEventListener('click', () => {
      const cb = state.confirmCallback;
      closeConfirmModal(false);
      if (typeof cb === 'function') cb();
    });

    // Keyboard Escape for Modals
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (!el.confirmModal.classList.contains('hidden')) closeConfirmModal();
        else if (!el.taskModal.classList.contains('hidden')) closeTaskModal();
      }
    });

    // Settings: Profile Image & Name
    el.profileImageInput.addEventListener('change', (e) => {
      handleProfileImageUpload(e.target.files[0]);
    });

    el.removeProfileImageBtn.addEventListener('click', async () => {
      await deleteProfileImage();
      state.profileImage = '';
      el.profileImageError.classList.add('hidden');
      renderProfileUI();
      showToast('Profile image removed.');
    });

    el.settingsNameForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const newName = el.settingsNameInput.value.trim();
      if (!newName) {
        el.settingsNameError.textContent = 'Name cannot be empty.';
        el.settingsNameError.classList.remove('hidden');
        el.settingsNameInput.focus();
        return;
      }
      el.settingsNameError.classList.add('hidden');
      saveUserName(newName);
      renderAllRelevant();
      showToast('Profile updated.', 'success');
    });

    // Settings: Theme
    el.themeRadios.forEach((radio) => {
      radio.addEventListener('change', () => {
        if (radio.checked) {
          saveTheme(radio.value);
          applyTheme();
          showToast('Theme updated.', 'success');
        }
      });
    });

    // Settings: Data Management
    el.exportBackupBtn.addEventListener('click', exportBackup);
    el.importBackupInput.addEventListener('change', (e) => {
      handleImportBackup(e.target.files[0]);
    });

    el.clearTasksBtn.addEventListener('click', () => {
      openConfirmModal({
        title: 'Clear All Tasks?',
        message: 'This will permanently delete all pending and completed tasks. Your name and theme preference will remain.',
        okText: 'Clear Tasks',
        okClass: 'btn-danger',
        onConfirm: () => {
          state.tasks = [];
          saveTasks();
          renderAllRelevant();
          showToast('All tasks cleared.');
        }
      });
    });

    el.clearAllBtn.addEventListener('click', () => {
      openConfirmModal({
        title: 'Clear All Application Data?',
        message: 'This will permanently delete your name, theme preference, and all tasks, returning My Todo to the welcome screen.',
        okText: 'Reset App',
        okClass: 'btn-danger',
        onConfirm: async () => {
          try {
            localStorage.removeItem(STORAGE_KEYS.USER_NAME);
            localStorage.removeItem(STORAGE_KEYS.TASKS);
            localStorage.removeItem(STORAGE_KEYS.THEME);
          } catch (err) {
            console.error(err);
          }
          await deleteProfileImage();
          state.userName = '';
          state.profileImage = '';
          state.tasks = [];
          state.theme = 'system';
          applyTheme();
          renderProfileUI();
          el.welcomeNameInput.value = '';
          el.appShell.classList.add('hidden');
          el.welcomeScreen.classList.remove('hidden');
          showToast('Application data cleared.');
        }
      });
    });
  }

  /* ========================================================================
     Initialization
     ======================================================================== */

  function startApp() {
    el.welcomeScreen.classList.add('hidden');
    el.appShell.classList.remove('hidden');
    initHistoryStack();
    renderProfileUI();
    showPage('home', { skipHistory: true });
  }

  async function init() {
    loadState();
    applyTheme();
    bindEvents();

    state.profileImage = await loadProfileImage();

    if (state.userName) {
      startApp();
    } else {
      el.welcomeScreen.classList.remove('hidden');
      el.appShell.classList.add('hidden');
    }
  }

  init();
})();
