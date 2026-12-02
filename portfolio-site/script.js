// Обраний фреймворк: React 18 (через CDN + Babel standalone).
// Обґрунтування: React 18 дозволяє будувати інтерфейс із незалежних функціональних компонентів за допомогою хука useState та декларативного синтаксису JSX.
// Перевірка підключення скрипта
console.log('script.js підключено');

// Модель даних портфоліо з унікальним ідентифікатором id
const defaultWorks = [
    {
        id: 1,
        title: 'Вебсайт книжкового магазину',
        year: 2024,
        category: 'Web',
        imageUrl: 'assets/img/boss.jpg',
        description: 'Адаптивний інтернет-магазин із каталогом книг та кошиком замовлень.'
    },
    {
        id: 2,
        title: 'Десктопний застосунок на C#',
        year: 2026,
        category: 'Desktop',
        imageUrl: 'assets/img/boss.jpg',
        description: 'Клієнтський WPF-застосунок із патерном MVVM для візуалізації алгоритмів.'
    },
    {
        id: 3,
        title: 'Консольний трекер завдань',
        year: 2023,
        category: 'Console',
        imageUrl: 'assets/img/boss.jpg',
        description: 'CLI-утиліта для планування навчальних дедлайнів та експорту у JSON.'
    },
    {
        id: 4,
        title: 'Редизайн мобільного застосунку',
        year: 2022,
        category: 'Design',
        imageUrl: 'assets/img/boss.jpg',
        description: 'Мінімалістичний UI/UX-концепт мобільного портфоліо фотографа.'
    }
];

// Робота з localStorage
const STORAGE_KEY = 'portfolioWorks';

function saveToLocalStorage(items) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

function loadFromLocalStorage() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        return raw ? JSON.parse(raw) : [];
    } catch (error) {
        console.error('Пошкоджені дані в localStorage', error);
        return [];
    }
}

// Схема бази даних IndexedDB
const DB_NAME = 'PortfolioDB';
const DB_VERSION = 1;
const STORE_NAME = 'works';

// Відкриття бази даних IndexedDB та створення object store у Promise
function openDB() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onupgradeneeded = (event) => {
            const db = event.target.result;
            if (!db.objectStoreNames.contains(STORE_NAME)) {
                db.createObjectStore(STORE_NAME, { keyPath: 'id' });
            }
        };

        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

// Асинхронні CRUD-операції для об'єктного сховища IndexedDB
async function saveWork(work) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put(work);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
    });
}

async function getAllWorks() {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const request = tx.objectStore(STORE_NAME).getAll();
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

async function deleteWork(id) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
    });
}

// Одноразова міграція даних із localStorage в IndexedDB
const MIGRATION_FLAG = 'portfolioMigrated';

async function migrateFromLocalStorage() {
    if (localStorage.getItem(MIGRATION_FLAG) === 'true') return;

    const existingWorks = await getAllWorks();
    const localWorks = loadFromLocalStorage();

    if (existingWorks.length === 0 && localWorks.length > 0) {
        for (const work of localWorks) {
            await saveWork(work);
        }
    }

    localStorage.setItem(MIGRATION_FLAG, 'true');
}

// =========================================================================
// SPA-РОУТЕР ТА КЛІЄНТСЬКА МАРШРУТИЗАЦІЯ (Практична робота №13, Варіант 2)
// =========================================================================

const appContainer = document.querySelector('#app');
let isAnimationPaused = false;

// Допоміжна функція отримання актуальних робіт з IndexedDB
async function fetchWorksFromDB() {
    await migrateFromLocalStorage();
    let works = await getAllWorks();

    if (works.length === 0) {
        for (const item of defaultWorks) {
            await saveWork(item);
        }
        works = await getAllWorks();
    }
    return works;
}

// Повторно використовуваний рендер карток (з Практикуму 7 + 12) у переданий контейнер
function renderPortfolio(works, container, countElement = null, newWorkId = null) {
    if (!container) return;
    container.innerHTML = '';

    works.forEach((work, index) => {
        const card = document.createElement('article');
        card.classList.add('card', 'card--animated');
        card.dataset.id = work.id;

        const delay = work.id === newWorkId ? 0 : Math.min(index * 0.08, 0.6);
        card.style.animationDelay = `${delay}s`;

        const title = document.createElement('h3');
        const detailLink = document.createElement('a');
        detailLink.href = `#/works/${work.id}`;
        detailLink.setAttribute('data-link', '');
        detailLink.textContent = work.title;
        title.append(detailLink);

        const imgWrap = document.createElement('div');
        imgWrap.classList.add('card-img-wrap');

        const imgLink = document.createElement('a');
        imgLink.href = `#/works/${work.id}`;
        imgLink.setAttribute('data-link', '');

        const img = document.createElement('img');
        img.src = work.imageUrl || 'assets/img/pug.jpg';
        img.alt = work.title;
        img.onerror = () => {
            img.src = 'assets/img/pug2.jpg';
        };
        imgLink.append(img);
        imgWrap.append(imgLink);

        const info = document.createElement('p');
        info.textContent = `Рік: ${work.year} (${work.category})`;

        const desc = document.createElement('p');
        desc.textContent = work.description || 'Опис проєкту портфоліо.';

        const deleteBtn = document.createElement('button');
        deleteBtn.type = 'button';
        deleteBtn.textContent = 'Видалити';
        deleteBtn.addEventListener('click', async () => {
            try {
                await deleteWork(work.id);
                router();
            } catch (error) {
                console.error('Помилка видалення з IndexedDB:', error);
            }
        });

        card.append(title, imgWrap, info, desc, deleteBtn);
        container.append(card);
    });

    if (countElement) {
        countElement.textContent = `Кількість робіт: ${works.length}`;
    }
}

// View 1: Головна сторінка ('/') — усі роботи + форма додавання
async function renderHome() {
    appContainer.innerHTML = `
        <section id="about">
            <h2>Про мене</h2>
            <p>Студент 2 курсу ФІОТ КПІ. Займаюся вивченням веброзробки та системного програмування, створюю адаптивні вебсторінки та клієнтські застосунки.</p>
        </section>

        <section id="projects">
            <h2>Роботи</h2>
            <form id="add-project-form">
                <h3>Додати нову роботу</h3>
                <div>
                    <label for="project-title">Назва роботи:</label>
                    <input type="text" name="title" id="project-title" required>
                </div>
                <div>
                    <label for="project-year">Рік Створення:</label>
                    <input type="number" name="year" id="project-year" min="2000" required>
                </div>
                <div>
                    <label for="project-category">Категорія:</label>
                    <select name="category" id="project-category" required>
                        <option value="Web">Web</option>
                        <option value="Desktop">Desktop</option>
                        <option value="Console">Console</option>
                        <option value="Design">Design</option>
                    </select>
                </div>
                <button type="submit">Додати роботу</button>
            </form>

            <div class="gallery-controls">
                <p id="projects-count">Кількість робіт: 0</p>
                <button type="button" id="toggle-animation-btn">${isAnimationPaused ? 'Відновити анімацію' : 'Пауза анімації'}</button>
            </div>
            <div class="cards ${isAnimationPaused ? 'animations-paused' : ''}" id="gallery"></div>
        </section>

        <aside>
            <h2>Навички</h2>
            <ul>
                <li>HTML5 / CSS3</li>
                <li>C#</li>
                <li>Git</li>
            </ul>
        </aside>
    `;

    const gallery = appContainer.querySelector('#gallery');
    const countEl = appContainer.querySelector('#projects-count');
    const toggleBtn = appContainer.querySelector('#toggle-animation-btn');
    const form = appContainer.querySelector('#add-project-form');

    if (toggleBtn) {
        toggleBtn.addEventListener('click', () => {
            isAnimationPaused = !isAnimationPaused;
            gallery.classList.toggle('animations-paused', isAnimationPaused);
            toggleBtn.textContent = isAnimationPaused ? 'Відновити анімацію' : 'Пауза анімації';
        });
    }

    const works = await fetchWorksFromDB();
    renderPortfolio(works, gallery, countEl);

    if (form) {
        form.addEventListener('submit', async (event) => {
            event.preventDefault();
            const newWork = {
                id: Date.now(),
                title: appContainer.querySelector('#project-title').value.trim(),
                year: Number(appContainer.querySelector('#project-year').value),
                category: appContainer.querySelector('#project-category').value,
                imageUrl: 'assets/img/boss.jpg',
                description: 'Новий проєкт, доданий користувачем.'
            };
            await saveWork(newWork);
            const updated = await fetchWorksFromDB();
            renderPortfolio(updated, gallery, countEl, newWork.id);
            form.reset();
        });
    }
}

// View 2: Сторінка категорії ('/category/:category') — фільтрація + повторний рендер
async function renderCategory(params) {
    const categoryName = params.category;
    appContainer.innerHTML = `
        <section id="category-projects">
            <h2>Категорія: ${categoryName}</h2>
            <p><a href="#/" data-link>← Назад до всіх робіт</a></p>
            <p id="projects-count">Кількість робіт: 0</p>
            <div class="cards" id="gallery"></div>
        </section>
    `;

    const gallery = appContainer.querySelector('#gallery');
    const countEl = appContainer.querySelector('#projects-count');
    const works = await fetchWorksFromDB();
    const filtered = works.filter(w => w.category.toLowerCase() === categoryName.toLowerCase());

    renderPortfolio(filtered, gallery, countEl);
}

// View 3: Сторінка деталей однієї роботи на весь екран ('/works/:id')
async function renderWorkDetail(params) {
    const works = await fetchWorksFromDB();
    const work = works.find(w => String(w.id) === String(params.id));

    if (!work) {
        renderNotFound();
        return;
    }

    appContainer.innerHTML = `
        <section id="work-detail">
            <p><a href="#/" data-link>← Назад до галереї</a></p>
            <article class="card card--animated">
                <h2>${work.title}</h2>
                <div class="card-img-wrap">
                    <img src="${work.imageUrl || 'assets/img/pug.jpg'}" alt="${work.title}" onerror="this.src='assets/img/pug2.jpg'">
                </div>
                <p><strong>Рік створення:</strong> ${work.year}</p>
                <p><strong>Категорія:</strong> <a href="#/category/${work.category}" data-link>${work.category}</a></p>
                <p>${work.description || 'Опис проєкту портфоліо.'}</p>
            </article>
        </section>
    `;
}

// View 4: Сторінка 404 для неіснуючих маршрутів
function renderNotFound() {
    appContainer.innerHTML = `
        <section id="not-found">
            <h2>404 — Сторінку не знайдено</h2>
            <p>Запитаний маршрут не існує в застосунку.</p>
            <p><a href="#/" data-link>Повернутися на головну</a></p>
        </section>
    `;
}

// Таблиця маршрутів SPA (Варіант 2: Портфоліо фотографа/дизайнера)
const routes = [
    { path: '/', view: renderHome },
    { path: '/works/:id', view: renderWorkDetail },
    { path: '/category/:category', view: renderCategory }
];

// Зіставлення поточного шляху з таблицею маршрутів та витягування параметрів
function matchRoute(path) {
    const pathParts = path.split('/').filter(Boolean);

    for (const route of routes) {
        const routeParts = route.path.split('/').filter(Boolean);
        if (routeParts.length !== pathParts.length) continue;

        const params = {};
        const isMatch = routeParts.every((part, i) => {
            if (part.startsWith(':')) {
                params[part.slice(1)] = decodeURIComponent(pathParts[i]);
                return true;
            }
            return part === pathParts[i];
        });

        if (isMatch) {
            return { view: route.view, params };
        }
    }

    return null;
}

// Головна функція клієнтського роутера
async function router() {
    const path = location.hash.slice(1) || '/';
    const match = matchRoute(path);

    if (match) {
        await match.view(match.params);
    } else {
        renderNotFound();
    }
}

// Перехоплення кліків по внутрішніх посиланнях із атрибутом data-link
document.addEventListener('click', (event) => {
    const link = event.target.closest('a[data-link]');
    if (!link) return;

    event.preventDefault();
    const targetHash = link.getAttribute('href');
    if (location.hash !== targetHash) {
        location.hash = targetHash;
    } else {
        router();
    }
});

// Відстеження змін хеша (кнопки «Назад»/«Вперед» у браузері) та перше завантаження
window.addEventListener('hashchange', router);
window.addEventListener('DOMContentLoaded', router);