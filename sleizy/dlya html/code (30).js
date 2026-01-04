
// --- Вставьте этот код в ваш ik.html, заменяя существующий <script> блок ---

// --- Global Variables ---
let currentUser = null;

// --- Helper Functions ---
function formatCurrency(amount) {
    if (typeof amount !== 'number' || isNaN(amount)) {
        return '0₽';
    }
    return Number(amount).toLocaleString('ru-RU') + '₽';
}

function showToast(message, type = 'success') {
    const container = document.querySelector('.toast-container');
    if (!container) {
        console.error("Toast container not found!");
        return;
    }
    const toast = document.createElement('div');
    toast.className = `bloody-toast bg-${type}`; 
    toast.innerHTML = `<i class="fas ${type === 'success' ? 'fa-check-circle' : 'fa-exclamation-triangle'} me-2"></i> ${message}`;
    container.appendChild(toast);

    setTimeout(() => toast.classList.add('show'), 100);
    setTimeout(() => {
        if (toast.parentNode) {
            toast.classList.remove('show');
            setTimeout(() => toast.remove(), 300);
        }
    }, 3000);
}

// --- Общая функция для работы с localStorage ---
function getItemsFromStorage(key) {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : [];
}

function saveItemsToStorage(key, items) {
    try {
        localStorage.setItem(key, JSON.stringify(items));
    } catch (e) {
        console.error(`Error saving to localStorage key "${key}":`, e);
        showToast(`Ошибка сохранения данных (${key}).`, "danger");
    }
}

// --- User Management ---
function initializeUser() {
    const defaultUser = {
        id: Math.random().toString(36).substring(2, 9).toUpperCase(),
        name: "Пользователь Bloody",
        avatar: 'https://via.placeholder.com/100/e30707/ffffff?text=User',
        balance: 5000000,
        inventory: [], // Инвентарь изначально пуст, т.к. покупки будут в bloody_purchases
        xp: 0,
        spent: 0,
        loginHistory: []
    };
    saveItemsToStorage('bloody_user', defaultUser);
    localStorage.setItem('isLoggedIn', 'true');
    console.log("User initialized and saved to localStorage.");
    return defaultUser;
}

function loadUser() {
    console.log("Attempting to load user data...");
    if (localStorage.getItem('isLoggedIn') !== 'true') {
        console.log("User is not logged in. Redirecting to siklo.html.");
        window.location.href = 'siklo.html'; 
        return null;
    }

    const userDataString = localStorage.getItem('bloody_user');
    if (!userDataString) {
        console.warn("bloody_user data not found in localStorage, despite isLoggedIn being true. Initializing new user.");
        showToast("Данные профиля не найдены, создан новый.", "info");
        return initializeUser();
    } else {
        try {
            currentUser = JSON.parse(userDataString);
            // Ensure all expected properties exist, providing defaults if not
            currentUser.inventory = currentUser.inventory || []; // Инвентарь должен существовать
            currentUser.xp = currentUser.xp || 0;
            currentUser.spent = currentUser.spent || 0;
            currentUser.loginHistory = currentUser.loginHistory || [];
            currentUser.balance = currentUser.balance !== undefined ? currentUser.balance : 5000000;
            currentUser.id = currentUser.id || Math.random().toString(36).substring(2, 9).toUpperCase();
            currentUser.name = currentUser.name || "Пользователь Bloody";
            currentUser.avatar = currentUser.avatar || 'https://via.placeholder.com/100/e30707/ffffff?text=User';
            
            console.log("User loaded successfully.");
            return currentUser;

        } catch (e) {
            console.error("Error parsing user data from localStorage:", e);
            showToast("Ошибка загрузки профиля. Данные повреждены. Будет создан новый профиль.", "danger");
            localStorage.removeItem('bloody_user'); 
            localStorage.removeItem('isLoggedIn'); 
            window.location.href = 'siklo.html'; 
            return null;
        }
    }
}

function saveUser() {
    if (!currentUser) {
        console.error("Cannot save user: currentUser is null.");
        return;
    }
    saveItemsToStorage('bloody_user', currentUser);
}

// --- Render UI Elements ---
function render() {
    if (!currentUser) {
        console.error("Cannot render UI: currentUser is null.");
        return;
    }

    // Sidebar rendering
    const sideNameEl = document.getElementById('sideName');
    const sideAvatarEl = document.getElementById('sideAvatar');
    const userLvlEl = document.getElementById('userLvl');
    const xpBarEl = document.getElementById('xpBar');

    if (sideNameEl) sideNameEl.textContent = currentUser.name;
    if (sideAvatarEl) sideAvatarEl.src = currentUser.avatar;
    
    const lvl = Math.floor(currentUser.xp / 100) + 1;
    const progress = currentUser.xp % 100;
    if (userLvlEl) userLvlEl.textContent = lvl;
    if (xpBarEl) xpBarEl.style.width = progress + "%";

    // Home Tab rendering
    const uiBalanceEl = document.getElementById('uiBalance');
    const uiIdEl = document.getElementById('uiId');
    const uiInvCountEl = document.getElementById('uiInvCount');
    const uiSpentTotalEl = document.getElementById('uiSpentTotal');

    if (uiBalanceEl) uiBalanceEl.textContent = formatCurrency(currentUser.balance);
    if (uiIdEl) uiIdEl.textContent = "#" + currentUser.id;
    if (uiInvCountEl) uiInvCountEl.textContent = currentUser.inventory.length;
    if (uiSpentTotalEl) uiSpentTotalEl.textContent = formatCurrency(currentUser.spent);

    // Settings Tab (General) input values
    const setNameInput = document.getElementById('setName');
    const setAvInput = document.getElementById('setAv');
    if (setNameInput) setNameInput.value = currentUser.name;
    if (setAvInput) setAvInput.value = currentUser.avatar;

    // Inventory Tab rendering
    const invListEl = document.getElementById('invList');
    if (invListEl) {
        if (currentUser.inventory.length === 0) {
            invListEl.innerHTML = "<div class='col-12 text-muted'>Ваш инвентарь пуст.</div>";
        } else {
            invListEl.innerHTML = currentUser.inventory.map(i => `
                <div class="col-md-6">
                    <div class="inv-item">
                        <img src="${i.img || 'https://via.placeholder.com/60'}" class="inv-img" alt="Item Image">
                        <div class="flex-grow-1">
                            <div class="fw-bold">${i.name}</div>
                            <div class="small text-muted">${i.date}</div>
                        </div>
                        <div class="fw-bold text-danger">${formatCurrency(i.price)}</div>
                    </div>
                </div>
            `).join('');
        }
    }

    renderPurchaseHistory(); // Render purchase history
    renderLoginHistory(); // Render login history
}

// --- Function to render purchase history ---
function renderPurchaseHistory() {
    const purchaseHistoryListEl = document.getElementById('purchaseHistoryList');
    if (!purchaseHistoryListEl) {
        console.error("Element 'purchaseHistoryList' not found. Cannot render purchase history.");
        return;
    }

    // --- Читаем историю покупок из localStorage ---
    const purchases = getItemsFromStorage('bloody_purchases');
    // --- Читаем корзину из localStorage ---
    const cartItems = getItemsFromStorage('cart');

    let htmlContent = '';

    if (purchases.length > 0) {
        htmlContent += purchases.map((item, index) => `
            <div class="col-md-6">
                <div class="purchase-history-item"> 
                    <img src="${item.image || 'https://via.placeholder.com/60'}" class="inv-img" alt="Item Image">
                    <div class="flex-grow-1">
                        <div class="fw-bold">${item.name}</div>
                        <div class="small text-muted">${item.purchaseDate || 'Дата неизвестна'}</div>
                    </div>
                    <div class="fw-bold text-danger">${formatCurrency(item.price)}</div>
                </div>
            </div>
        `).join('');
    }

    // --- Показываем товары из корзины, если покупок нет или для дополнения ---
    // (Опционально: можно убрать, если хотите показывать ТОЛЬКО завершенные покупки)
    if (cartItems.length > 0) {
        // Если покупок нет, показываем сообщение, что история пуста
        if (purchases.length === 0) {
             htmlContent += "<div class='col-12 text-muted mb-3'>История покупок пуста. Похоже, вы добавили товары в корзину, но не завершили покупку.</div>";
        }
       
        // Добавляем товары из корзины с пометкой
        htmlContent += cartItems.map((item, index) => `
            <div class="col-md-6">
                <div class="purchase-history-item" style="border-color: #ffc107; border-width: 2px;"> 
                    <img src="${item.image || 'https://via.placeholder.com/60'}" class="inv-img" alt="Item Image">
                    <div class="flex-grow-1">
                        <div class="fw-bold text-warning">В корзине: ${item.name}</div>
                        <div class="small text-muted">Добавлено: ${item.addedDate || 'неизвестно'}</div> 
                    </div>
                    <div class="fw-bold text-danger">${formatCurrency(item.price)}</div>
                </div>
            </div>
        `).join('');
    }

    // --- Если вообще ничего нет ---
    if (htmlContent === '') {
         purchaseHistoryListEl.innerHTML = "<div class='col-12 text-muted'>История покупок и корзина пусты.</div>";
    } else {
         purchaseHistoryListEl.innerHTML = htmlContent;
    }
    
    // --- Добавляем кнопку для переноса из корзины ---
    addTransferButtonIfNeeded(purchases.length === 0 && cartItems.length > 0);
}

// --- Добавляет кнопку для переноса товаров из корзины ---
function addTransferButtonIfNeeded(showButton) {
    const existingButton = document.getElementById('transferCartButton');
    if (showButton && !existingButton) {
        const btnHtml = `
            <div class="col-12 text-center mt-4">
                <button id="transferCartButton" class="btn-red" onclick="transferCartToPurchases()">
                    <i class="fas fa-exchange-alt me-2"></i>
                    Перенести товары из корзины в историю покупок
                </button>
            </div>
        `;
        const purchaseHistoryListEl = document.getElementById('purchaseHistoryList');
        if (purchaseHistoryListEl) {
            purchaseHistoryListEl.insertAdjacentHTML('beforeend', btnHtml);
        }
    } else if (!showButton && existingButton) {
        existingButton.remove(); // Удаляем кнопку, если она больше не нужна
    }
}

// --- Функция для переноса товаров из корзины в историю покупок ---
function transferCartToPurchases() {
    const cartItems = getItemsFromStorage('cart');
    if (cartItems.length === 0) {
        showToast("Корзина пуста.", "info");
        return;
    }

    const purchases = getItemsFromStorage('bloody_purchases');
    
    cartItems.forEach(item => {
        // Добавляем дату покупки, если ее нет
        if (!item.purchaseDate) {
            item.purchaseDate = new Date().toISOString().split('T')[0];
        }
        // Проверяем, не было ли такого товара уже добавлено из корзины
        if (!purchases.some(p => p.id === item.id && p.purchaseDate === item.purchaseDate)) {
             purchases.push(item);
        }
    });

    saveItemsToStorage('bloody_purchases', purchases);
    saveItemsToStorage('cart', []); // Очищаем корзину после переноса
    showToast(`Товары из корзины (${cartItems.length} шт.) добавлены в историю покупок!`, "success");
    renderPurchaseHistory(); // Перерисовываем секцию
}


// --- Tab Navigation Logic ---
function switchTab(tabId, el) {
    const allTabs = document.querySelectorAll('.tab-content');
    allTabs.forEach(t => t.classList.add('d-none'));
    
    const allNavLinks = document.querySelectorAll('.nav-link-custom');
    allNavLinks.forEach(n => n.classList.remove('active'));

    const targetTab = document.getElementById('tab-' + tabId);
    if (targetTab) targetTab.classList.remove('d-none');
    if (el) el.classList.add('active');

    // Special handling for settings tab to show the first sub-tab
    if (tabId === 'settings') {
        const generalLink = document.querySelector('#tab-settings .settings-nav .nav-link'); 
        if (generalLink) {
            switchSettingsTab('general', generalLink);
        }
    }
}

function switchSettingsTab(tabId, el) {
    const allSettingsContent = document.querySelectorAll('.settings-tab-content');
    allSettingsContent.forEach(t => t.classList.add('d-none'));
    
    const allSettingsNavLinks = document.querySelectorAll('.settings-nav .nav-link');
    allSettingsNavLinks.forEach(n => n.classList.remove('active'));
    
    const targetSettingsTab = document.getElementById('settings-' + tabId);
    if (targetSettingsTab) targetSettingsTab.classList.remove('d-none');
    if (el) el.classList.add('active');
}

// --- Wallet and Settings Actions ---
function applyPromo() {
    const promoInputEl = document.getElementById('promoInput');
    const code = promoInputEl ? promoInputEl.value.trim() : '';

    if (!code) { showToast("Введите промокод", "danger"); return; }

    // --- ЗАМЕНИТЕ НА ВАШУ ЛОГИКУ ОБРАБОТКИ ПРОМОКОДОВ ---
    // Пример:
    if (code === 'BLOODY2026') {
        const addedAmount = 50000;
        if (currentUser) {
            currentUser.balance += addedAmount;
            saveUser();
            showToast(`Промокод применен! +${formatCurrency(addedAmount)}`, "success");
            render();
        } else {
            showToast("Ошибка: профиль пользователя не загружен.", "danger");
        }
    } else {
        showToast("Неверный промокод!", "danger");
    }
    if (promoInputEl) promoInputEl.value = '';
}

function withdrawFunds() {
    const walletInput = document.getElementById('withdrawWallet');
    const amountInput = document.getElementById('withdrawAmount');
    const wallet = walletInput ? walletInput.value.trim() : '';
    const amount = parseFloat(amountInput ? amountInput.value : NaN);
    const minWithdraw = 1000;
    const commissionRate = 0.05; // 5%

    if (!wallet) {
        showToast("Укажите номер кошелька.", "danger");
        return;
    }
    if (isNaN(amount) || amount < minWithdraw) {
        showToast(`Минимальная сумма вывода ${formatCurrency(minWithdraw)}.`, "danger");
        return;
    }

    const commission = amount * commissionRate;
    const finalAmount = amount - commission;

    if (!currentUser) {
        showToast("Ошибка: профиль пользователя не загружен.", "danger");
        return;
    }
    if (amount > currentUser.balance) {
        showToast("Недостаточно средств на балансе!", "danger");
        return;
    }

    if (confirm(`Вывести ${formatCurrency(amount)} (${formatCurrency(finalAmount)} на кошелек) на ${wallet}? Комиссия составит ${formatCurrency(commission)}.`)) {
        currentUser.balance -= amount; 
        currentUser.spent += amount;   
        saveUser();
        showToast(`Запрос на вывод ${formatCurrency(finalAmount)} на ${wallet} отправлен!`, "success");
        render();
        if (walletInput) walletInput.value = '';
        if (amountInput) amountInput.value = '';
    }
}

function saveSettings() {
    const setNameInput = document.getElementById('setName');
    const setAvInput = document.getElementById('setAv');
    const newName = setNameInput ? setNameInput.value.trim() : '';
    const newAvatar = setAvInput ? setAvInput.value.trim() : '';
    
    if (!newName) {
        showToast("Имя не может быть пустым.", "danger");
        return;
    }
    
    if (currentUser) {
        currentUser.name = newName;
        currentUser.avatar = newAvatar || 'https://via.placeholder.com/100/e30707/ffffff?text=User';
        saveUser();
        showToast("Настройки сохранены!", "success");
        render(); 
    } else {
        showToast("Ошибка: профиль пользователя не загружен.", "danger");
    }
}

function logout(event) {
    if (event) event.preventDefault(); 
    console.log("Logging out...");
    localStorage.removeItem('isLoggedIn'); 
    localStorage.removeItem('bloody_user'); 
    localStorage.removeItem('cart'); // Очищаем корзину при выходе
    localStorage.removeItem('bloody_purchases'); // Очищаем историю покупок
    window.location.href = 'siklo.html'; 
}

// --- Login History Logic ---
async function getDeviceInfo() {
    let parser;
    try {
        if (typeof UAParser === 'undefined') {
            console.error("UAParser library is not loaded.");
            return { device: 'Неизвестное устройство (ошибка библиотеки)', ip: '?', time: '?', date: '?' };
        }
        parser = new UAParser();
    } catch(e) {
        console.error("Error initializing UAParser:", e);
        return { device: 'Неизвестное устройство (ошибка инициализации)', ip: '?', time: '?', date: '?' };
    }
    const result = parser.getResult();
    let ip = 'Неизвестно';
    
    try {
        const response = await fetch('https://api.ipify.org?format=json');
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        const data = await response.json();
        ip = data.ip;
    } catch (error) {
        console.warn("Failed to fetch IP address:", error);
        ip = 'Ошибка получения IP';
    }

    const deviceName = `${result.device.vendor ? result.device.vendor + ' ' : ''}${result.device.model || result.os.name || result.browser.name || 'Неизвестное устройство'}`;

    return {
        device: deviceName,
        ip: ip,
        time: new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }),
        date: new Date().toLocaleDateString('ru-RU')
    };
}

async function addLoginEntry() {
    if (!currentUser) {
         console.error("Cannot add login entry: currentUser is null.");
         return;
    }
    const deviceInfo = await getDeviceInfo();
    
    currentUser.loginHistory.unshift(deviceInfo); 
    if (currentUser.loginHistory.length > 20) {
        currentUser.loginHistory = currentUser.loginHistory.slice(0, 20);
    }
    saveUser();
}

function renderLoginHistory() {
    const tableBody = document.getElementById('loginHistoryTableBody');
    if (!tableBody) {
        console.error("Element 'loginHistoryTableBody' not found. Cannot render login history.");
        return;
    }

    if (!currentUser || !currentUser.loginHistory || currentUser.loginHistory.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="4" class="text-center text-muted">История входов пуста.</td></tr>';
        return;
    }

    tableBody.innerHTML = currentUser.loginHistory.map((entry, index) => `
        <tr key=${index}> 
            <td>${entry.device || 'Неизвестно'}</td>
            <td>${entry.ip || 'Неизвестно'}</td>
            <td>${entry.time || 'Неизвестно'}</td>
            <td>${entry.date || 'Неизвестно'}</td>
        </tr>
    `).join('');
}

// --- Initialization ---
document.addEventListener('DOMContentLoaded', async () => {
    console.log("DOMContentLoaded fired. Starting initialization.");
    currentUser = loadUser(); // loadUser handles redirection if not logged in
    
    if (currentUser) {
        console.log("User data loaded. Current user:", currentUser.name);
        await addLoginEntry(); // Add entry for the current login session
        render(); // Render all UI elements after user is loaded and login entry is added
        
        // Set the default active tab (Home)
        const homeNavLink = document.querySelector('.nav-link-custom[onclick*="switchTab(\'home\'"]');
        if (homeNavLink) {
            homeNavLink.classList.add('active');
        }
    } else {
        console.log("currentUser is null after loadUser. Likely redirected to siklo.html or initialization failed.");
    }
});

// --- END OF SCRIPT ---
