/**
 * MyShift PWA Logic - Overnight Support (Datetime Local)
 */

import { initializeApp } from "https://www.gstatic.com/firebasejs/9.23.0/firebase-app.js";
import {
    getFirestore,
    collection,
    addDoc,
    updateDoc,
    deleteDoc,
    doc,
    onSnapshot,
    query,
    orderBy,
    serverTimestamp,
    Timestamp
} from "https://www.gstatic.com/firebasejs/9.23.0/firebase-firestore.js";

// ==========================================
// 🚨 CONFIGURATION 🚨
// ==========================================
const firebaseConfig = {
    apiKey: "AIzaSyBneU-jCljSut8btkD3wYaNSOqBAqJXQOk",
    authDomain: "myshift151.firebaseapp.com",
    projectId: "myshift151",
    storageBucket: "myshift151.firebasestorage.app",
    messagingSenderId: "744794438549",
    appId: "1:744794438549:web:7dd6158583ced5cbaad49c",
    measurementId: "G-X9FYBLWWLR"
};

let db;
try {
    const app = initializeApp(firebaseConfig);
    db = getFirestore(app);
} catch (error) {
    console.error("Firebase init error", error);
    alert("שגיאת התחברות ל-Firebase");
}

// ==========================================
// STATE
// ==========================================
let currentShiftId = null;
let currentShiftStart = null;
let shiftTicker = null;
let selectedShiftType = 'regular';

let allShiftsRaw = [];
let currentViewDate = new Date();
let els = {};

// ==========================================
// INIT
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
    els = {
        currentDate: document.getElementById('current-date'),
        currentClock: document.getElementById('current-clock'),
        activeTimer: document.getElementById('active-timer'),
        statusIndicator: document.getElementById('status-indicator'),
        statusText: document.getElementById('status-text'),
        mainBtn: document.getElementById('main-action-btn'),
        btnText: document.getElementById('btn-text'),
        btnIcon: document.getElementById('btn-icon'),
        shiftsList: document.getElementById('shifts-list'),
        totalHours: document.getElementById('total-hours'),
        totalReserves: document.getElementById('total-reserves'),
        totalVacation: document.getElementById('total-vacation'),
        modal: document.getElementById('shift-modal'),
        modalTitle: document.getElementById('modal-title'),
        shiftTypeBtns: document.querySelectorAll('.shift-type-btn'),
        monthDisplay: document.getElementById('month-display'),

        exportBtn: document.getElementById('export-btn'),
        prevMonthBtn: document.getElementById('prev-month-btn'),
        nextMonthBtn: document.getElementById('next-month-btn'),
        manualAddBtn: document.getElementById('manual-add-btn'),

        // Modal Inputs (Updated)
        modalType: document.getElementById('modal-type'),
        modalStartDatetime: document.getElementById('edit-start-datetime'), // New ID
        modalEndDatetime: document.getElementById('edit-end-datetime'),     // New ID
        modalDeleteBtn: document.getElementById('modal-delete-btn'),
        modalCancelBtn: document.getElementById('modal-cancel-btn'),
        modalSaveBtn: document.getElementById('modal-save-btn'),
    };

    if (els.mainBtn) els.mainBtn.addEventListener('click', handleMainAction);

    els.shiftTypeBtns.forEach(btn => {
        btn.addEventListener('click', (e) => setShiftType(e.currentTarget.dataset.type));
    });

    if (els.prevMonthBtn) els.prevMonthBtn.onclick = () => changeMonth(-1);
    if (els.nextMonthBtn) els.nextMonthBtn.onclick = () => changeMonth(1);
    if (els.manualAddBtn) els.manualAddBtn.onclick = openManualModal;
    if (els.exportBtn) els.exportBtn.onclick = exportCSV;
    if (els.modalCancelBtn) els.modalCancelBtn.onclick = closeModal;
    if (els.modalSaveBtn) els.modalSaveBtn.onclick = saveShiftFromModal;
    if (els.modalDeleteBtn) els.modalDeleteBtn.onclick = deleteShift;

    init();
});

function init() {
    startClock();
    if (db) loadAllShifts();

    // Recovery
    const localActive = localStorage.getItem('myShift_active');
    if (localActive) {
        try {
            const data = JSON.parse(localActive);
            currentShiftId = data.id;
            currentShiftStart = new Date(data.startTime);
            selectedShiftType = data.type || 'regular';
            resumeTimer();
            updateUIState(true);
        } catch (e) { }
    }
}

function startClock() {
    setInterval(() => {
        const now = new Date();
        if (els.currentDate) els.currentDate.innerText = now.toLocaleDateString('he-IL', { weekday: 'long', day: 'numeric', month: 'numeric' });
        if (els.currentClock) els.currentClock.innerText = now.toLocaleTimeString('he-IL', { hour12: false });
    }, 1000);
}

// ==========================================
// MAIN ACTIONS
// ==========================================
function setShiftType(type) {
    if (currentShiftId) return;
    selectedShiftType = type;

    els.shiftTypeBtns.forEach(btn => {
        if (btn.dataset.type === type) btn.classList.add('active');
        else btn.classList.remove('active');
    });

    if (type === 'regular') {
        els.btnText.innerText = "כניסה למשמרת";
    } else {
        els.btnText.innerText = `הוסף ${getHebrewType(type)}`;
    }
}

async function handleMainAction() {
    if (!db) return alert("Firebase not configured!");

    if (selectedShiftType !== 'regular') return handleAutoLog();

    if (!currentShiftId) {
        // Start
        try {
            const now = new Date();
            const docRef = await addDoc(collection(db, "shifts"), {
                startTime: serverTimestamp(),
                endTime: null,
                type: 'regular',
                status: 'active'
            });

            currentShiftId = docRef.id;
            currentShiftStart = now;
            localStorage.setItem('myShift_active', JSON.stringify({
                id: currentShiftId,
                startTime: now.getTime(),
                type: 'regular'
            }));

            resumeTimer();
            updateUIState(true);

        } catch (e) { console.error(e); alert("שגיאה ביצירת משמרת"); }
    } else {
        // End
        try {
            await updateDoc(doc(db, "shifts", currentShiftId), {
                endTime: serverTimestamp(),
                status: 'completed'
            });

            stopTimer();
            currentShiftId = null;
            currentShiftStart = null;
            localStorage.removeItem('myShift_active');

            updateUIState(false);

        } catch (e) { alert("שגיאה בסיום משמרת"); }
    }
}

async function handleAutoLog() {
    if (!confirm(`האם להוסיף ${getHebrewType(selectedShiftType)} (8 שעות)?`)) return;

    try {
        const start = new Date();
        const end = new Date(start.getTime() + (8 * 60 * 60 * 1000));
        await addDoc(collection(db, "shifts"), {
            startTime: Timestamp.fromDate(start),
            endTime: Timestamp.fromDate(end),
            type: selectedShiftType,
            status: 'completed'
        });
        alert("נוסף!");
    } catch (e) { alert("שגיאה"); }
}

function updateUIState(isActive) {
    if (isActive) {
        els.statusText.innerText = "במשמרת";
        els.statusIndicator.classList.add('active');
        els.activeTimer.classList.add('active');
        els.btnText.innerText = "יציאה ממשמרת";
        els.btnIcon.innerText = "⏹";
        els.mainBtn.classList.add('stop');
        els.shiftTypeBtns.forEach(btn => btn.disabled = true);
    } else {
        els.statusText.innerText = "לא במשמרת";
        els.statusIndicator.classList.remove('active');
        els.activeTimer.classList.remove('active');
        els.activeTimer.innerText = "00:00:00";
        els.btnText.innerText = "כניסה למשמרת";
        els.btnIcon.innerText = "▶";
        els.mainBtn.classList.remove('stop');
        setShiftType('regular');
        els.shiftTypeBtns.forEach(btn => btn.disabled = false);
    }
}

function resumeTimer() {
    if (shiftTicker) clearInterval(shiftTicker);
    updateTimerDisplay();
    shiftTicker = setInterval(updateTimerDisplay, 1000);
}

function updateTimerDisplay() {
    if (!currentShiftStart) return;
    const now = new Date();
    const diff = now - currentShiftStart;
    els.activeTimer.innerText = formatDuration(diff);
}

function stopTimer() {
    if (shiftTicker) clearInterval(shiftTicker);
    shiftTicker = null;
}

// ==========================================
// DATA
// ==========================================
function loadAllShifts() {
    const q = query(
        collection(db, "shifts"),
        orderBy("startTime", "desc")
    );

    onSnapshot(q, (snapshot) => {
        allShiftsRaw = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));
        renderFilteredShifts();
    });
}

function changeMonth(dir) {
    currentViewDate.setMonth(currentViewDate.getMonth() + dir);
    renderFilteredShifts();
}

function renderFilteredShifts() {
    const monthNames = ["ינואר", "פברואר", "מרץ", "אפריל", "מאי", "יוני", "יולי", "אוגוסט", "ספטמבר", "אוקטובר", "נובמבר", "דצמבר"];
    els.monthDisplay.innerText = `${monthNames[currentViewDate.getMonth()]} ${currentViewDate.getFullYear()}`;

    const targetMonth = currentViewDate.getMonth();
    const targetYear = currentViewDate.getFullYear();

    const filteredShifts = allShiftsRaw.filter(shift => {
        if (!shift.startTime) return false;
        const date = shift.startTime.toDate();
        return date.getMonth() === targetMonth && date.getFullYear() === targetYear;
    });

    els.shiftsList.innerHTML = '';

    let totalMs = 0;
    let vacation = 0;
    let reserves = 0;

    filteredShifts.forEach(shift => {
        const start = shift.startTime.toDate();
        let end = null;
        let isActive = false;

        if (shift.endTime) {
            end = shift.endTime.toDate();
            totalMs += (end - start);
        } else {
            isActive = true;
        }

        if (shift.type === 'vacation') vacation++;
        if (shift.type === 'reserves') reserves++;

        const li = document.createElement('li');
        li.className = 'shift-item';
        li.onclick = () => openEditModal(shift);

        let durStr = isActive ? `<span style="color:var(--accent-color);">פעיל כעת</span>` : formatDuration(end - start, true);
        const formatT = d => d.toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' });
        let timeRange = `${formatT(start)} - ${isActive ? '...' : formatT(end)}`;

        li.innerHTML = `
            <div class="shift-info">
                <span class="shift-date">${start.getDate()}/${start.getMonth() + 1} - ${getHebrewType(shift.type)}</span>
                <span class="shift-type">${timeRange}</span>
            </div>
            <div class="shift-duration">${durStr}</div>
        `;
        els.shiftsList.appendChild(li);
    });

    els.totalHours.innerText = formatDuration(totalMs, true);
    els.totalReserves.innerText = reserves;
    els.totalVacation.innerText = vacation;
}

// ==========================================
// MODAL (Overnight Support)
// ==========================================
let editingShiftId = null;

function openManualModal() {
    editingShiftId = null;
    els.modalTitle.innerText = "הוספת משמרת";
    els.modalDeleteBtn.classList.add('hidden');

    // Default: Today Now
    const now = new Date();
    els.modalType.value = 'regular';
    els.modalStartDatetime.value = toLocalISOString(now);
    els.modalEndDatetime.value = "";

    els.modal.classList.remove('hidden');
}

function openEditModal(shift) {
    editingShiftId = shift.id;
    els.modalTitle.innerText = "עריכת משמרת";
    els.modalDeleteBtn.classList.remove('hidden');

    const start = shift.startTime.toDate();
    els.modalType.value = shift.type;
    els.modalStartDatetime.value = toLocalISOString(start);

    if (shift.endTime) {
        els.modalEndDatetime.value = toLocalISOString(shift.endTime.toDate());
    } else {
        els.modalEndDatetime.value = "";
    }

    els.modal.classList.remove('hidden');
}

function closeModal() {
    els.modal.classList.add('hidden');
    editingShiftId = null;
}

async function saveShiftFromModal() {
    const type = els.modalType.value;
    const startVal = els.modalStartDatetime.value;
    const endVal = els.modalEndDatetime.value;

    if (!startVal) return alert("חסר זמן התחלה");

    const start = new Date(startVal);
    let end = null;
    let status = 'active';

    if (endVal) {
        end = new Date(endVal);
        if (end <= start) return alert("סיום חייב להיות אחרי התחלה");
        status = 'completed';
    }

    const payload = {
        type: type,
        startTime: Timestamp.fromDate(start),
        endTime: end ? Timestamp.fromDate(end) : null,
        status: status
    };

    try {
        if (editingShiftId) {
            await updateDoc(doc(db, "shifts", editingShiftId), payload);
        } else {
            await addDoc(collection(db, "shifts"), payload);
        }
        closeModal();
    } catch (e) { console.error(e); alert("שגיאה בשמירה"); }
}

async function deleteShift() {
    if (!editingShiftId || !db) return;
    if (!confirm("למחוק?")) return;

    try {
        await deleteDoc(doc(db, "shifts", editingShiftId));
        if (editingShiftId === currentShiftId) {
            stopTimer();
            currentShiftId = null;
            currentShiftStart = null;
            localStorage.removeItem('myShift_active');
            updateUIState(false);
        }
        closeModal();
    } catch (e) { alert("שגיאה במחיקה"); }
}

// ==========================================
// UTILS
// ==========================================
function exportCSV() {
    const targetMonth = currentViewDate.getMonth();
    const targetYear = currentViewDate.getFullYear();
    const filtered = allShiftsRaw.filter(shift => {
        if (!shift.startTime) return false;
        const d = shift.startTime.toDate();
        return d.getMonth() === targetMonth && d.getFullYear() === targetYear;
    });

    if (filtered.length === 0) return alert("אין נתונים");

    let csvContent = "\uFEFFתאריך,סוג,התחלה,סיום,משך\n";
    filtered.forEach(shift => {
        const start = shift.startTime.toDate();
        const end = shift.endTime ? shift.endTime.toDate() : null;
        const dStr = start.toLocaleDateString('he-IL');
        const tStr = getHebrewType(shift.type);
        const sStr = start.toLocaleTimeString('he-IL');
        const eStr = end ? end.toLocaleTimeString('he-IL') : "פעיל";
        const dur = end ? formatDuration(end - start, true) : "";
        csvContent += `${dStr},${tStr},${sStr},${eStr},${dur}\n`;
    });

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `myshift_${targetMonth + 1}_${targetYear}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

function getHebrewType(type) {
    const map = { 'regular': 'יום עבודה', 'vacation': 'חופש', 'reserves': 'מילואים' };
    return map[type] || type;
}

function formatDuration(ms, short = false) {
    if (ms < 0) ms = 0;
    const totalSeconds = Math.floor(ms / 1000);
    const h = Math.floor(totalSeconds / 3600);
    const m = Math.floor((totalSeconds % 3600) / 60);
    const s = totalSeconds % 60;
    const hh = String(h).padStart(2, '0');
    const mm = String(m).padStart(2, '0');
    const ss = String(s).padStart(2, '0');
    if (short) return `${hh}:${mm}`;
    return `${hh}:${mm}:${ss}`;
}

// Helper to format Date object for <input type="datetime-local"> 
// Returns: YYYY-MM-DDTHH:mm
function toLocalISOString(date) {
    const pad = (num) => String(num).padStart(2, '0');
    const year = date.getFullYear();
    const month = pad(date.getMonth() + 1);
    const day = pad(date.getDate());
    const hours = pad(date.getHours());
    const minutes = pad(date.getMinutes());
    return `${year}-${month}-${day}T${hours}:${minutes}`;
}
