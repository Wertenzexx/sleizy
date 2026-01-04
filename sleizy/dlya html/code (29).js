
    // --- Global User Data ---
    let currentUser = null; // Будет загружен при DOMContentLoaded

    // --- Helper Functions ---
    function formatCurrency(amount) {
        return Number(amount).toLocaleString('ru-RU') + '₽';
    }

    function showToast(message, type = 'success') {
        const container = document.querySelector('.toast-container');
        const toast = document.createElement('div');
        toast.className = `bloody-toast bg-${type}`; // Используем Bootstrap классы для цвета
        toast.innerHTML = `<i class="fas fa-check-circle me-2"></i> ${message}`;
        container.appendChild(toast);

        setTimeout(() => toast.classList.add('show'), 100);
        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    }

    // --- User Management ---
    function loadUser() {
        const userDataString = localStorage.getItem('bloody_user');
        if (!userDataString) {
            // Если нет данных пользователя, перенаправляем на страницу авторизации
            window.location.href = 'siklo.html'; // siclo.html - твоя страница регистрации/авторизации
            return null;
        }
        
        try {
            const user = JSON.parse(userDataString);
            // Убедимся, что все нужные поля есть, иначе инициализируем их
            user.inventory = user.inventory || [];
            user.xp = user.xp || 0;
            user.spent = user.spent || 0; // Потраченные средства
            user.loginHistory = user.loginHistory || []; // История входов
            user.balance = user.balance !== undefined ? user.balance : 0; // Баланс
            user.id = user.id || Math.random().toString(36).substring(2, 9); // ID аккаунта
            user.name = user.name || "Пользователь"; // Имя
            user.avatar = user.avatar || 'https://via.placeholder.com/100'; // Аватарка
            return user;
        } catch (e) {
            console.error("Ошибка при загрузке данных пользователя:", e);
            // Если JSON некорректный, можно предложить пересоздать аккаунт или перенаправить
            localStorage.removeItem('bloody_user'); // Удаляем некорректные данные
            window.location.href = 'siklo.html';
            return null;
        }
    }

    function saveUser() {
        if (currentUser) {
            localStorage.setItem('bloody_user', JSON.stringify(currentUser));
        }
    }

    // --- Render UI ---
    function render() {
        if (!currentUser) return;

        // Обновление сайдбара
        document.getElementById('sideName').textContent = currentUser.name;
        document.getElementById('sideAvatar').src = currentUser.avatar;
        
        const lvl = Math.floor(currentUser.xp / 100) + 1;
        const progress = currentUser.xp % 100;
        document.getElementById('userLvl').textContent = lvl;
        document.getElementById('xpBar').style.width = progress + "%";

        // Обновление главной вкладки
        document.getElementById('uiBalance').textContent = formatCurrency(currentUser.balance);
        document.getElementById('uiId').textContent = "#" + currentUser.id;
        document.getElementById('uiInvCount').textContent = currentUser.inventory.length;
        document.getElementById('uiSpentTotal').textContent = formatCurrency(currentUser.spent);

        // Настройки: общие
        document.getElementById('setName').value = currentUser.name;
        document.getElementById('setAv').value = currentUser.avatar;

        // Инвентарь
        const invList = document.getElementById('invList');
        if (currentUser.inventory.length === 0) {
            invList.innerHTML = "<div class='col-12 text-muted'>Ваш инвентарь пуст.</div>";
        } else {
            invList.innerHTML = currentUser.inventory.map(i => `
                <div class="col-md-6">
                    <div class="inv-item">
                        <img src="${i.img || 'https://via.placeholder.com/60'}" class="inv-img">
                        <div class="flex-grow-1">
                            <div class="fw-bold">${i.name}</div>
                            <div class="small text-muted">${i.date}</div>
                        </div>
                        <div class="fw-bold text-danger">${formatCurrency(i.price)}</div>
                    </div>
                </div>
            `).join('');
        }

        renderLoginHistory(); // Обновляем историю входов
    }

    // --- Tab Switching ---
    function switchTab(tabId, el) {
        document.querySelectorAll('.tab-content').forEach(t => t.classList.add('d-none'));
        document.querySelectorAll('.nav-link-custom').forEach(n => n.classList.remove('active'));
        document.getElementById('tab-' + tabId).classList.remove('d-none');
        el.classList.add('active');

        // Для настроек: по умолчанию показываем 'general'
        if (tabId === 'settings') {
            switchSettingsTab('general', document.querySelector('#tab-settings .settings-nav .nav-link.active'));
        }
    }

    function switchSettingsTab(tabId, el) {
        document.querySelectorAll('.settings-tab-content').forEach(t => t.classList.add('d-none'));
        document.querySelectorAll('.settings-nav .nav-link').forEach(n => n.classList.remove('active'));
        document.getElementById('settings-' + tabId).classList.remove('d-none');
        el.classList.add('active');
    }

    // --- Wallet Functions ---
    function applyPromo() {
        const code = document.getElementById('promoInput').value.trim();
        if (!code) { showToast("Введите промокод", "danger"); return; }

        if (code === 'BLOODY2026' || code === 'TIZER666') {
            const addedAmount = 50000;
            currentUser.balance += addedAmount;
            saveUser();
            showToast(`Промокод применен! +${formatCurrency(addedAmount)}`, "success");
            render();
        } else {
            showToast("Неверный промокод!", "danger");
        }
        document.getElementById('promoInput').value = ''; // Очистка поля
    }

    function withdrawFunds() {
        const wallet = document.getElementById('withdrawWallet').value.trim();
        const amount = parseFloat(document.getElementById('withdrawAmount').value);
        const minWithdraw = 1000;
        const commissionRate = 0.05; // 5%

        if (!wallet || isNaN(amount) || amount < minWithdraw) {
            showToast(`Укажите кошелек и сумму от ${formatCurrency(minWithdraw)}`, "danger");
            return;
        }

        const commission = amount * commissionRate;
        const finalAmount = amount - commission;

        if (amount > currentUser.balance) {
            showToast("Недостаточно средств на балансе!", "danger");
            return;
        }

        if (confirm(`Вывести ${formatCurrency(amount)} (${formatCurrency(finalAmount)} на кошелек) на ${wallet}? Комиссия составит ${formatCurrency(commission)}.`)) {
            currentUser.balance -= amount; // Списываем полную сумму
            currentUser.spent += amount;   // Увеличиваем потраченное
            saveUser();
            showToast(`Запрос на вывод ${formatCurrency(finalAmount)} на ${wallet} отправлен!`, "success");
            render();
            document.getElementById('withdrawWallet').value = '';
            document.getElementById('withdrawAmount').value = '';
        }
    }

    // --- Settings Functions ---
    function saveSettings() {
        currentUser.name = document.getElementById('setName').value.trim();
        currentUser.avatar = document.getElementById('setAv').value.trim();
        saveUser();
        showToast("Настройки сохранены!", "success");
        render();
    }

    function logout() {
        localStorage.removeItem('isLoggedIn'); // Очищаем флаг авторизации
        localStorage.removeItem('bloody_user'); // Очищаем данные пользователя
        window.location.href = 'siklo.html'; // Перенаправляем на страницу входа/регистрации
    }

    // --- Login History ---
    async function getDeviceInfo() {
        const parser = new UAParser();
        const result = parser.getResult();
        let ip = 'Неизвестно';
        
        try {
            // Используем более надежный сервис для получения IP
            const response = await fetch('https://api.ipify.org?format=json');
            const data = await response.json();
            ip = data.ip;
        } catch (error) {
            console.warn("Не удалось получить IP:", error);
        }

        return {
            // Формируем строку с устройством и ОС/браузером
            device: `${result.device.vendor ? result.device.vendor + ' ' : ''}${result.device.model || result.os.name || result.browser.name || 'Неизвестное устройство'}`,
            ip: ip,
            time: new Date().toLocaleTimeString('ru-RU', { hour12: false }), // Формат 24ч
            date: new Date().toLocaleDateString('ru-RU')
        };
    }

    async function addLoginEntry() {
        if (!currentUser) return;
        const deviceInfo = await getDeviceInfo();
        
        // Добавляем новую запись в начало массива
        currentUser.loginHistory.unshift(deviceInfo); 
        // Ограничиваем историю, например, до 20 записей
        if (currentUser.loginHistory.length > 20) {
            currentUser.loginHistory = currentUser.loginHistory.slice(0, 20);
        }
        saveUser();
    }

    function renderLoginHistory() {
        const tableBody = document.getElementById('loginHistoryTableBody');
        if (!currentUser || !currentUser.loginHistory || currentUser.loginHistory.length === 0) {
            tableBody.innerHTML = '<tr><td colspan="4" class="text-center text-muted">История входов пуста.</td></tr>';
            return;
        }

        tableBody.innerHTML = currentUser.loginHistory.map(entry => `
            <tr>
                <td>${entry.device || 'Неизвестно'}</td>
                <td>${entry.ip || 'Неизвестно'}</td>
                <td>${entry.time || 'Неизвестно'}</td>
                <td>${entry.date || 'Неизвестно'}</td>
            </tr>
        `).join('');
    }

    // --- Initialization ---
    document.addEventListener('DOMContentLoaded', async () => {
        // Проверяем, авторизован ли пользователь
        if (localStorage.getItem('isLoggedIn') !== 'true') {
            window.location.href = 'siklo.html'; // Перенаправить на страницу авторизации
            return;
        }

        currentUser = loadUser(); // Загружаем пользователя
        if (currentUser) {
            await addLoginEntry(); // Добавляем запись о текущем входе
            render();
            // Устанавливаем активную вкладку по умолчанию (Главная)
            switchTab('home', document.querySelector('.nav-link-custom.active'));
        }
    });

    // UAParser Library (Необходимо подключить эту библиотеку!)
    // Для простоты, я включил ее прямо сюда. В реальном проекте лучше подключать через CDN:
    // <script src="https://cdn.jsdelivr.net/npm/ua-parser-js@1.0.3/dist/ua-parser.min.js"></script>
    // Если ты используешь CDN, удали этот блок кода.
    ;(function(window, undefined) {
        "use strict";
        var LIBVERSION = "1.0.3",
            EMPTY = "",
            UNKNOWN = "?",
            FUNC_TYPE = "function",
            UNDEF_TYPE = "undefined",
            OBJ_TYPE = "object",
            STR_TYPE = "string",
            MAJOR = "major", // deprecated
            MODEL = "model",
            NAME = "name",
            TYPE = "type",
            VENDOR = "vendor",
            VERSION = "version",
            ARCHITECTURE = "architecture",
            CONSOLE = "console",
            MOBILE = "mobile",
            TABLET = "tablet",
            SMARTTV = "smarttv",
            WEARABLE = "wearable",
            EMBEDDED = "embedded",
            UA_MAX_LENGTH = 2000;

        var util = {
            extend         : function (regexes, extensions) {
                var mergedRegexes = {};
                for (var i in regexes) {
                    if (extensions[i] && extensions[i].length % 2 === 0) {
                        mergedRegexes[i] = extensions[i].concat(regexes[i]);
                    } else {
                        mergedRegexes[i] = regexes[i];
                    }
                }
                return mergedRegexes;
            },
            has            : function (str1, str2) {
                return typeof str1 === STR_TYPE ? str2.toLowerCase().indexOf(str1.toLowerCase()) !== -1 : false;
            },
            lowerize       : function (str) {
                return str.toLowerCase();
            },
            major          : function (version) {
                return typeof version === STR_TYPE ? version.replace(/[^\d\.]/g, "").split(".")[0] : undefined;
            },
            trim           : function (str) {
                return str.replace(/^\s\s*/, "").replace(/\s\s*$/, "");
            }
        };

        var rgx = {
            os     : [[
                /(windows phone)(?: os)? ([\w\.]+) /, [NAME, VERSION],
                /(windows mobile)(?: os)? ([\w\.]+) /, [NAME, VERSION],
                /(windows nt|win32|win64|win98|win95|win93|win9x|windows) ([\w\.]+)/, [NAME, VERSION],
                /(liberate|libera revision) ([\w\.]+)/, [NAME, VERSION],
                /(os x|mac os x|mac_powerpc) ([\w\.]+)/, [NAME, VERSION],
                /(ios) ([\w\._-]+)/, [NAME, MAJOR, '_', '_'],
                /(android) ([\w\.]+)/, [NAME, VERSION],
                /(blackberry)[\w\.]* /, [NAME, VERSION],
                /(bb10).*mobile/, [NAME, VERSION],
                /(tizen) ([\w\.]+) /, [NAME, VERSION],
                /(linux) /, [NAME, MAJOR, '_', '_'],
                /(ubuntu)/, [NAME, MAJOR, '_', '_'],
                /(chromeos) ([\w\.]+) /, [NAME, VERSION],
                /(webos|hpwos) ([\w\.]+) /, [NAME, VERSION],
                /(bada)(?: os)? ([\w\.]+) /, [NAME, VERSION],
                /(meego).+mobile/, [NAME, MAJOR, '_', '_'],
                /(symbian)(?: os)? ([\w\.]+) /, [NAME, VERSION],
                /(hp-ux|aix|solaris|irix|sunos) ([\w\.]+)/, [NAME, VERSION],
                /(debian|kfreebsd|openbsd|netbsd|freebsd|sco|unix|openunix|dgux|plan9|minix|reactos|amigaos|beos|os\/2|warp|risc os|ultrix|tru64|qnx|sco|openvms|nextstep)/, [NAME, MAJOR, '_', '_'],
                /(palmos|webos|hpwos|bada|windows ce|windows phone|blackberry|bb10|tizen|android|ios|meego|symbian|palm os)/, [NAME, MAJOR, '_', '_'],
                /(macintosh|mac os x)/, [NAME, MAJOR, '_', '_'],
                /(mac os|darwin)/, [NAME, MAJOR, '_', '_'],
                /(win|freebsd|linux|unix)/, [NAME, MAJOR, '_', '_'],
                /([\w\.]+) (?:os|x)/, [NAME, VERSION]
            ]],
            browser: [[
                /(opera)[\/]([\w\.]+) /, [NAME, VERSION],
                /(opr)[\/]([\w\.]+) /, [NAME, VERSION],
                /(yabrowser)[\/]([\w\.]+) /, [NAME, VERSION],
                /(edge|edga|edgios|edg)\/(.+)/, [NAME, VERSION],
                /(vga) ([\w\.]+) /, [NAME, VERSION],
                /(vivaldi) ([\w\.]+) /, [NAME, VERSION],
                /(firefox|fxios)[\/]([\w\.]+) /, [NAME, VERSION],
                /(seamonkey|chimera|camino|k-meleon)[\/]([\w\.]+) /, [NAME, VERSION],
                /(chrome|crios|crmo)[\/]([\w\.]+) /, [NAME, VERSION],
                /(safari)[\/]([\w\.]+) /, [NAME, VERSION],
                /(phantomjs)[\/]([\w\.]+) /, [NAME, VERSION],
                /(webkit)[\/]([\w\.]+) /, [NAME, VERSION],
                /(msie|iemobile) ([\w\.]+) /, [NAME, VERSION],
                /(konqueror)[\/]([\w\.]+) /, [NAME, VERSION],
                /(flock)[\/]([\w\.]+) /, [NAME, VERSION],
                /(fennec)[\/]([\w\.]+) /, [NAME, VERSION],
                /(rockmelt)[\/]([\w\.]+) /, [NAME, VERSION],
                /(navigator|netscape)\/([\w\.]+) /, [NAME, VERSION],
                /(mozilla)[\/]([\w\.]+) /, [NAME, VERSION],
                /(opera|opr)/, [NAME, VERSION],
                /(yabrowser)/, [NAME, VERSION],
                /(edge|edga|edgios|edg)/, [NAME, VERSION],
                /(vivaldi)/, [NAME, VERSION],
                /(firefox|fxios)/, [NAME, VERSION],
                /(chrome|crios|crmo)/, [NAME, VERSION],
                /(safari)/, [NAME, VERSION],
                /(webkit)/, [NAME, VERSION],
                /(msie|iemobile)/, [NAME, VERSION],
                /(konqueror)/, [NAME, VERSION],
                /(flock)/, [NAME, VERSION],
                /(fennec)/, [NAME, VERSION],
                /(rockmelt)/, [NAME, VERSION],
                /(navigator|netscape)/, [NAME, VERSION],
                /(mozilla)/, [NAME, VERSION],
                /(opera|opr)/, [NAME, VERSION]
            ]],
            engine : [[
                /(webkit)[\/]([\w\.]+) /, [NAME, VERSION],
                /(trident)[\/]([\w\.]+) /, [NAME, VERSION],
                /(presto)[\/]([\w\.]+) /, [NAME, VERSION],
                /(gecko)[\/]([\w\.]+) /, [NAME, VERSION],
                /(goanna)[\/]([\w\.]+) /, [NAME, VERSION],
                /(edge) ([\w\.]+) /, [NAME, VERSION],
                /(mozilla)[\/]([\w\.]+) /, [NAME, VERSION],
                /(webkit)/, [NAME, VERSION],
                /(trident)/, [NAME, VERSION],
                /(presto)/, [NAME, VERSION],
                /(gecko)/, [NAME, VERSION],
                /(goanna)/, [NAME, VERSION],
                /(edge)/, [NAME, VERSION],
                /(mozilla)/, [NAME, VERSION]
            ]],
            device : [[
                /\((ipad|tablet);(?:[^\/]*rv:([\w\.]+))?.*mobile\)/, [MODEL, VERSION, TYPE, TABLET],
                /\((mobile|mobi|windows ce);(?:[^\/]*rv:([\w\.]+))?.*mobile\)/, [MODEL, VERSION, TYPE, MOBILE],
                /(tablet|kindle|playbook|hp-tablet|xoom|sch-i800)/, [MODEL, VERSION, TYPE, TABLET],
                /(fennec)\/([\w\.]+) /, [MODEL, VERSION, TYPE, MOBILE],
                /(mobile|mobi)/, [TYPE, MOBILE],
                /(smart-tv|smarttv|smarttv\d+\.\d+|smarttv\d+\.\d+\.\d+)/, [TYPE, SMARTTV],
                /(google tv|googleTV)/, [MODEL, TYPE, SMARTTV],
                /(galaxy tab|nexus 7|nexus 10|kindle fire|silk|tablet|playbook|hp-tablet|xoom|sch-i800)/, [MODEL, TYPE, TABLET],
                /(hp-tablet|xoom|sch-i800)/, [MODEL, TYPE, TABLET],
                /(kindle fire|silk)/, [MODEL, TYPE, TABLET],
                /(ip(ad|hone|od)|mac os x)/, [TYPE, MOBILE],
                /(smartwatch|watch|wearable)/, [TYPE, WEARABLE],
                /(tv|lenovo|smart-tv|smarttv|console)/, [TYPE, CONSOLE],
                /(embedded)/, [TYPE, EMBEDDED],
                /(desktop)/, [TYPE, UNKNOWN],
                /(mobile|mobi|pad|tablet|touch|hp-tablet|xoom|sch-i800|kindle fire|silk|fennec|smartwatch|watch|wearable|tv|lenovo|smart-tv|smarttv|console|embedded|google tv|googleTV|galaxy tab|nexus 7|nexus 10)/, [TYPE, UNKNOWN],
                /(ip(ad|hone|od)|mac os x|android|blackberry|bb10|tizen|windows phone|windows mobile|symbian|meego|webos|hpwos|bada|palmos|linux|ubuntu|chromeos|ios)/, [TYPE, UNKNOWN],
                /(win|mac|linux|unix)/, [TYPE, UNKNOWN]
            ]],
            cpu    : [[
                /(arm|arm\s+processor|aarch64|armv7|armv8)/, [ARCHITECTURE, 'ARM'],
                /(amd64|x64|ia64|x86_64)/, [ARCHITECTURE, 'AMD64'],
                /(ia32|x86)/, [ARCHITECTURE, 'IA32'],
                /(mips)/, [ARCHITECTURE, 'MIPS'],
                /(ppc|powerpc)/, [ARCHITECTURE, 'POWERPC'],
                /(sparc)/, [ARCHITECTURE, 'SPARC'],
                /(68k|motorola68k)/, [ARCHITECTURE, '68K'],
                /(alpha)/, [ARCHITECTURE, 'ALPHA'],
                /(risc)/, [ARCHITECTURE, 'RISC'],
                /(arc)/, [ARCHITECTURE, 'ARC'],
                /(aarch64)/, [ARCHITECTURE, 'AARCH64'],
                /(mips|sparc|68k|alpha|risc|arc)/, [ARCHITECTURE, UNKNOWN]
            ]]
        };

        var UAParser = function (uastring, extensions) {
            if (typeof uastring === OBJ_TYPE) {
                extensions = uastring;
                uastring = undefined;
            }
            if (!(this instanceof UAParser)) {
                return new UAParser(uastring, extensions).getResult();
            }
            var ua = uastring || ((window && window.navigator && window.navigator.userAgent) ? window.navigator.userAgent : EMPTY);
            var rg = extensions ? util.extend(rgx, extensions) : rgx;

            this.get      = function (key) { return this.data[key] || {}; };
            this.set      = function (key, value) { this.data[key] = value; };
            this.getBrowser = function () {
                var browser = { name: undefined, version: undefined };
                this.data.browser = browser;
                this.detect(rg.browser, browser);
                browser.major = util.major(browser.version);
                return browser;
            };
            this.getCPU = function () {
                var cpu = { architecture: undefined };
                this.data.cpu = cpu;
                this.detect(rg.cpu, cpu);
                return cpu;
            };
            this.getDevice = function () {
                var device = { vendor: undefined, model: undefined, type: undefined };
                this.data.device = device;
                this.detect(rg.device, device);
                return device;
            };
            this.getEngine = function () {
                var engine = { name: undefined, version: undefined };
                this.data.engine = engine;
                this.detect(rg.engine, engine);
                return engine;
            };
            this.getOS = function () {
                var os = { name: undefined, version: undefined };
                this.data.os = os;
                this.detect(rg.os, os);
                os.major = util.major(os.version);
                return os;
            };
            this.getResult = function () {
                return {
                    ua     : this.getUA(),
                    browser: this.getBrowser(),
                    engine : this.getEngine(),
                    os     : this.getOS(),
                    device : this.getDevice(),
                    cpu    : this.getCPU()
                };
            };
            this.getUA = function () { return this.data.ua; };
            this.setUA = function (uastring) {
                this.data = {
                    ua     : uastring.length > UA_MAX_LENGTH ? util.trim(uastring).slice(0, UA_MAX_LENGTH) : util.trim(uastring),
                    browser: {}, engine : {}, os     : {}, device : {}, cpu    : {}
                };
                return this;
            };
            this.detect = function (regexes, target) {
                var i = 0, k, l, m;
                while (i < regexes.length) {
                    k = regexes[i][0].exec(this.data.ua);
                    if (!!k) {
                        l = 0; m = regexes[i].length;
                        while (l < m) {
                            if (typeof regexes[i][l] === OBJ_TYPE) {
                                for (var n in regexes[i][l]) {
                                    if (Object.prototype.hasOwnProperty.call(regexes[i][l], n)) {
                                        target[n] = regexes[i][l][n];
                                    }
                                }
                            } else if (l + 1 < m && typeof regexes[i][l] === STR_TYPE && typeof regexes[i][l+1] === STR_TYPE) {
                                if (k[regexes[i][l+1]]) {
                                    target[regexes[i][l]] = k[regexes[i][l+1]];
                                }
                            }
                            l++;
                        }
                        break;
                    }
                    i++;
                }
                return target;
            };
            this.setUA(ua);
            return this;
        };
        UAParser.VERSION = LIBVERSION;
        if (typeof exports === OBJ_TYPE) {
            if (typeof module !== UNDEF_TYPE && module.exports) { exports = module.exports = UAParser; }
            exports.UAParser = UAParser;
        } else if (typeof define === FUNC_TYPE && define.amd) {
            define(function() { return UAParser; });
        } else if (window) {
            window.UAParser = UAParser;
        }
    })(typeof window === 'object' ? window : this);
</script>
