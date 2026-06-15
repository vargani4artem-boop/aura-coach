/* ==========================================================================
   AURA - SOCRATIC SELF-COACHING APP LOGIC (4 SPHERES OF EXISTENCE)
   ========================================================================== */

// --- CORE QUESTIONS DEFINITIONS ---
const QUESTIONS = [
    "С каким вопросом или задачей ты пришел сегодня?", // Will be dynamically formatted with Sphere name
    "Как хочу чтобы было?",
    "Что мне это даст?",
    "Для чего большего мне это нужно?",
    "Мои действия",
    "Успешные действия",
    "Меняют ли тебя эти решения?",
    "Каков будет твой следующий шаг?",
    "Каков будет твой следующий шаг после следующего шага?"
];

const STEP_KEYS = [
    "question",
    "vision",
    "benefit",
    "purpose",
    "actions",
    "wins",
    "change",
    "nextStep",
    "afterNextStep"
];

const STEP_LABELS = [
    "Изначальный вопрос",
    "Как хочу чтобы было?",
    "Что мне это даст?",
    "Для чего большего мне это нужно?",
    "Мои действия",
    "Успешные действия",
    "Меняют ли тебя эти решения?",
    "Следующий шаг",
    "Шаг после следующего шага"
];

// --- 4 DYNAMICS SPHERES ---
const SPHERES = {
    self: { name: "Я и здоровье", icon: "fa-user-ninja" },
    family: { name: "Семья и близкие", icon: "fa-house-chimney" },
    business: { name: "Бизнес и команда", icon: "fa-briefcase" },
    society: { name: "Люди и общество", icon: "fa-users" }
};

// --- APP STATE ---
let state = {
    sessions: [],
    currentSession: {
        active: false,
        sphereId: "", // self | family | business | society
        currentIndex: 0,
        answers: {} // Map of stepKey -> string
    }
};

// --- INITIALIZATION ---
document.addEventListener("DOMContentLoaded", () => {
    loadStateFromStorage();
    setupEventListeners();
    applyStateToUI();
    
    // Register PWA service worker
    if ('serviceWorker' in navigator) {
        window.addEventListener('load', () => {
            navigator.serviceWorker.register('sw.js')
                .then(reg => console.log('Service Worker registered successfully!', reg.scope))
                .catch(err => console.error('Service Worker registration failed:', err));
        });
    }
});

// --- LOCAL STORAGE HANDLING ---
function loadStateFromStorage() {
    const saved = localStorage.getItem("aura_simple_coach_state");
    if (saved) {
        try {
            state = JSON.parse(saved);
            
            // Compatibility check
            if (!state.sessions) state.sessions = [];
            if (!state.currentSession) {
                state.currentSession = { active: false, sphereId: "", currentIndex: 0, answers: {} };
            }
        } catch (e) {
            console.error("Failed to parse state", e);
        }
    }
}

function saveStateToStorage() {
    localStorage.setItem("aura_simple_coach_state", JSON.stringify(state));
}

// --- SETUP EVENT LISTENERS ---
function setupEventListeners() {
    // Navigation tabs
    const navButtons = document.querySelectorAll(".nav-btn");
    navButtons.forEach(btn => {
        btn.addEventListener("click", () => {
            const targetScreenId = btn.getAttribute("data-target");
            
            // Toggle nav active state
            navButtons.forEach(b => b.classList.remove("active"));
            btn.classList.add("active");
            
            // Toggle screens active state
            const screens = document.querySelectorAll(".screen-content");
            screens.forEach(screen => {
                screen.classList.remove("active");
                if (screen.id === targetScreenId) {
                    screen.classList.add("active");
                }
            });
            
            // Screen specific loads
            if (targetScreenId === "screen-archive") {
                renderArchiveList();
            } else if (targetScreenId === "screen-session") {
                renderActiveWizardState();
            }
        });
    });

    // Sphere Select Buttons
    const sphereButtons = document.querySelectorAll(".sphere-select-btn");
    sphereButtons.forEach(btn => {
        btn.addEventListener("click", () => {
            const sphereId = btn.getAttribute("data-sphere-id");
            state.currentSession = {
                active: true,
                sphereId: sphereId,
                currentIndex: 0,
                answers: {}
            };
            saveStateToStorage();
            renderActiveWizardState();
        });
    });

    // Cancel Session Button
    const cancelSessionBtn = document.getElementById("btn-cancel-session");
    if (cancelSessionBtn) {
        cancelSessionBtn.addEventListener("click", () => {
            if (confirm("Отменить текущую сессию? Ваши ответы не будут сохранены.")) {
                resetCurrentSession();
            }
        });
    }

    // Wizard input checks
    const wizardInput = document.getElementById("wizard-input-field");
    const wizardNextBtn = document.getElementById("btn-wizard-next");
    
    if (wizardInput && wizardNextBtn) {
        wizardInput.addEventListener("input", () => {
            const hasText = wizardInput.value.trim().length > 0;
            wizardNextBtn.disabled = !hasText;
        });

        // Wizard Next Button
        wizardNextBtn.addEventListener("click", () => {
            const key = STEP_KEYS[state.currentSession.currentIndex];
            state.currentSession.answers[key] = wizardInput.value.trim();
            
            // Advance step
            state.currentSession.currentIndex++;
            saveStateToStorage();
            
            if (state.currentSession.currentIndex >= QUESTIONS.length) {
                completeSession();
            } else {
                loadWizardStep();
            }
        });
    }

    // Wizard Back Button
    const wizardBackBtn = document.getElementById("btn-wizard-back");
    if (wizardBackBtn) {
        wizardBackBtn.addEventListener("click", () => {
            if (state.currentSession.currentIndex > 0) {
                // Save current input before going back (if user wrote something)
                const key = STEP_KEYS[state.currentSession.currentIndex];
                const currentVal = wizardInput.value.trim();
                if (currentVal) {
                    state.currentSession.answers[key] = currentVal;
                }
                
                state.currentSession.currentIndex--;
                saveStateToStorage();
                loadWizardStep();
            }
        });
    }

    // Close summary screen
    const closeSummaryBtn = document.getElementById("btn-close-summary");
    if (closeSummaryBtn) {
        closeSummaryBtn.addEventListener("click", () => {
            resetCurrentSession();
        });
    }

    // Toggle Summary Blueprint visibility
    const toggleBlueprintBtn = document.getElementById("btn-toggle-blueprint");
    const summaryBlueprintContent = document.getElementById("summary-blueprint-content");
    if (toggleBlueprintBtn && summaryBlueprintContent) {
        toggleBlueprintBtn.addEventListener("click", () => {
            const isHidden = summaryBlueprintContent.classList.toggle("hidden");
            toggleBlueprintBtn.classList.toggle("active", !isHidden);
            const btnText = toggleBlueprintBtn.querySelector("span");
            if (btnText) {
                btnText.textContent = isHidden ? "Показать карту решений" : "Скрыть карту решений";
            }
        });
    }

    // Close Detail Modal
    const closeDetailModalBtn = document.getElementById("btn-close-detail-modal");
    if (closeDetailModalBtn) {
        closeDetailModalBtn.addEventListener("click", () => {
            document.getElementById("detail-modal").classList.add("hidden");
        });
    }
}

// --- APPLY STATE TO UI ---
function applyStateToUI() {
    renderActiveWizardState();
}

// --- WIZARD RENDER CONTROLLERS ---
function renderActiveWizardState() {
    const startState = document.getElementById("session-start-state");
    const wizardState = document.getElementById("session-wizard-state");
    const summaryState = document.getElementById("session-summary-state");

    if (!startState || !wizardState || !summaryState) return;

    // Hide all views first
    startState.classList.remove("active");
    wizardState.classList.remove("active");
    summaryState.classList.remove("active");

    if (!state.currentSession.active) {
        startState.classList.add("active");
    } else if (state.currentSession.currentIndex < QUESTIONS.length) {
        wizardState.classList.add("active");
        loadWizardStep();
    } else {
        summaryState.classList.add("active");
        renderSummaryBlueprint();
    }
}

function loadWizardStep() {
    const idx = state.currentSession.currentIndex;
    const key = STEP_KEYS[idx];
    const previousAnswer = state.currentSession.answers[key] || "";
    
    // Update labels and progress
    const badge = document.getElementById("wizard-step-badge");
    if (badge) {
        badge.textContent = `Вопрос ${idx + 1} из ${QUESTIONS.length}`;
    }
    
    const fill = document.getElementById("wizard-progress-fill");
    if (fill) {
        const pct = Math.round((idx / QUESTIONS.length) * 100);
        fill.style.width = `${pct}%`;
    }
    
    // Dynamic question phrasing based on selected sphere
    const qText = document.getElementById("wizard-question-text");
    if (qText) {
        if (idx === 0) {
            const sphere = SPHERES[state.currentSession.sphereId] || { name: "жизни" };
            qText.textContent = `С каким вопросом или задачей ты пришел сегодня в сфере «${sphere.name}»?`;
        } else {
            qText.textContent = QUESTIONS[idx];
        }
    }
    
    // Set input values
    const input = document.getElementById("wizard-input-field");
    if (input) {
        input.value = previousAnswer;
        input.placeholder = getPlaceholderForStep(idx);
        
        // Enable/disable next button
        const nextBtn = document.getElementById("btn-wizard-next");
        if (nextBtn) {
            nextBtn.disabled = (previousAnswer.trim().length === 0);
        }
        
        // Toggle back button visibility
        const backBtn = document.getElementById("btn-wizard-back");
        if (backBtn) {
            backBtn.style.visibility = (idx === 0) ? "hidden" : "visible";
        }
        
        input.focus();
    }
}

function getPlaceholderForStep(index) {
    const sphere = SPHERES[state.currentSession.sphereId] || { name: "жизни" };
    switch(index) {
        case 0: return `Например, вопрос в сфере «${sphere.name}»...`;
        case 1: return "Опишите ваше идеальное видение результата...";
        case 2: return "Какую ценность, свободу или выгоду вы от этого получите?";
        case 3: return "В чем высший смысл этой цели? Зачем большему это нужно?";
        case 4: return "Какие конкретные действия необходимо предпринять?";
        case 5: return "Что у вас уже получалось раньше в подобных делах?";
        case 6: return "Меняют ли вас эти решения как личность?";
        case 7: return "Какой ваш самый первый конкретный шаг?";
        case 8: return "Что вы сделаете сразу после первого шага?";
        default: return "Напишите ответ...";
    }
}

function completeSession() {
    const finalSession = {
        id: 'session_' + Date.now(),
        date: new Date().toISOString(),
        sphereId: state.currentSession.sphereId,
        answers: { ...state.currentSession.answers }
    };
    
    // Add to archive
    state.sessions.unshift(finalSession);
    
    // Update state
    state.currentSession.currentIndex = QUESTIONS.length; // Lock at summary index
    saveStateToStorage();
    
    // Render summary viewport
    renderActiveWizardState();
}

function resetCurrentSession() {
    state.currentSession = {
        active: false,
        sphereId: "",
        currentIndex: 0,
        answers: {}
    };
    saveStateToStorage();
    
    // Reset toggle blueprint state
    const toggleBlueprintBtn = document.getElementById("btn-toggle-blueprint");
    const summaryBlueprintContent = document.getElementById("summary-blueprint-content");
    if (summaryBlueprintContent) {
        summaryBlueprintContent.classList.add("hidden");
    }
    if (toggleBlueprintBtn) {
        toggleBlueprintBtn.classList.remove("active");
        const btnText = toggleBlueprintBtn.querySelector("span");
        if (btnText) {
            btnText.textContent = "Показать карту решений";
        }
    }
    
    renderActiveWizardState();
}

// --- RENDER RECAP & BLUEPRINT ---
function renderSummaryBlueprint() {
    const container = document.getElementById("summary-blueprint-content");
    if (!container) return;
    container.innerHTML = "";
    
    // Render compiled data
    STEP_KEYS.forEach((key, idx) => {
        const ans = state.currentSession.answers[key] || "";
        
        const row = document.createElement("div");
        row.className = "blueprint-row";
        row.innerHTML = `
            <label>${STEP_LABELS[idx]}</label>
            <p>${escapeHTML(ans)}</p>
        `;
        container.appendChild(row);
    });
}

// --- ARCHIVE HISTORY RENDERER ---
function renderArchiveList() {
    const container = document.getElementById("archive-list-container");
    if (!container) return;
    container.innerHTML = "";
    
    const emptyState = document.getElementById("archive-empty-state");
    
    if (state.sessions.length === 0) {
        if (emptyState) emptyState.classList.remove("hidden");
        return;
    }
    
    if (emptyState) emptyState.classList.add("hidden");
    
    state.sessions.forEach(session => {
        const card = document.createElement("div");
        card.className = "archive-card glass-card";
        
        const sphere = SPHERES[session.sphereId] || { name: "Сфера", icon: "fa-bullseye" };
        const dateFormatted = formatRussianDate(new Date(session.date));
        const firstQuestion = session.answers["question"] || "";
        const actionsPreview = session.answers["actions"] || "";
        
        card.innerHTML = `
            <div class="archive-card-header">
                <span style="color: var(--accent-primary); display: flex; align-items: center; gap: 6px; font-weight: 700;">
                    <i class="fa-solid ${sphere.icon}"></i> ${sphere.name}
                </span>
                <span>${dateFormatted}</span>
            </div>
            <h3>${escapeHTML(firstQuestion)}</h3>
            <p>${escapeHTML(actionsPreview)}</p>
        `;
        
        // Open details modal click
        card.addEventListener("click", () => {
            openSessionDetailModal(session);
        });
        
        container.appendChild(card);
    });
}

function openSessionDetailModal(session) {
    const title = document.getElementById("detail-modal-title");
    const body = document.getElementById("detail-modal-body");
    const deleteBtn = document.getElementById("btn-delete-archive-item");
    
    const sphere = SPHERES[session.sphereId] || { name: "Сфера", icon: "fa-bullseye" };
    
    if (title) {
        title.innerHTML = `
            <span style="color: var(--accent-primary); display: flex; align-items: center; gap: 8px; font-weight: 800; font-size: 16px;">
                <i class="fa-solid ${sphere.icon}"></i> ${sphere.name}
            </span>
        `;
    }
    
    if (body) {
        body.innerHTML = "";
        
        // Info Date Row
        const dateRow = document.createElement("div");
        dateRow.style.cssText = "font-size: 11px; color: var(--text-muted); font-weight: 600; margin-bottom: 10px;";
        dateRow.textContent = `Дата сессии: ${formatRussianDate(new Date(session.date))}`;
        body.appendChild(dateRow);

        STEP_KEYS.forEach((key, idx) => {
            const ans = session.answers[key] || "";
            const row = document.createElement("div");
            row.className = "blueprint-row";
            row.innerHTML = `
                <label style="font-size: 10px; color: var(--text-secondary); text-transform: uppercase; font-weight:700;">${STEP_LABELS[idx]}</label>
                <p style="font-size: 13px; line-height: 1.5; margin-top: 4px; color: var(--text-primary);">${escapeHTML(ans)}</p>
            `;
            body.appendChild(row);
        });
    }
    
    if (deleteBtn) {
        // Bind delete logic
        const newDeleteBtn = deleteBtn.cloneNode(true);
        deleteBtn.replaceWith(newDeleteBtn);
        
        newDeleteBtn.addEventListener("click", () => {
            if (confirm("Вы уверены, что хотите безвозвратно удалить эту сессию из архива?")) {
                state.sessions = state.sessions.filter(s => s.id !== session.id);
                saveStateToStorage();
                document.getElementById("detail-modal").classList.add("hidden");
                renderArchiveList();
            }
        });
    }

    const modal = document.getElementById("detail-modal");
    if (modal) modal.classList.remove("hidden");
}

// --- UTILITIES ---
function formatRussianDate(dateObj) {
    const months = [
        "января", "февраля", "марта", "апреля", "мая", "июня",
        "июля", "августа", "сентября", "октября", "ноября", "декабря"
    ];
    
    const day = dateObj.getDate();
    const month = months[dateObj.getMonth()];
    const hours = String(dateObj.getHours()).padStart(2, '0');
    const minutes = String(dateObj.getMinutes()).padStart(2, '0');
    
    return `${day} ${month}, ${hours}:${minutes}`;
}

// Escapes special characters to prevent HTML injection
function escapeHTML(str) {
    return str.replace(/[&<>'"]/g, 
        tag => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            "'": '&#39;',
            '"': '&quot;'
        }[tag] || tag)
    );
}
