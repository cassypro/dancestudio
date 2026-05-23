const studentsGrid = document.querySelector("#studentsGrid");
const totalStudents = document.querySelector("#totalStudents");
const todayStudents = document.querySelector("#todayStudents");
const popularStyle = document.querySelector("#popularStyle");
const refreshBtn = document.querySelector("#refreshBtn");
const searchInput = document.querySelector("#searchInput");
const ownerLogin = document.querySelector("#ownerLogin");
const ownerLoginForm = document.querySelector("#ownerLoginForm");
const ownerPinInput = document.querySelector("#ownerPinInput");
const ownerLoginError = document.querySelector("#ownerLoginError");
const ownerLogoutBtn = document.querySelector("#ownerLogoutBtn");
const LOCAL_REGISTRATIONS_KEY = "localRegistrations";
const OWNER_PASSWORD = "Tushar@1234";

let registrations = [];
let ownerPin = "";

function unlockOwner(){
    document.body.classList.remove("owner-locked");
    ownerLogin.style.display = "none";
}

function lockOwner(){
    document.body.classList.add("owner-locked");
    ownerLogin.style.display = "";
}

function readLocalRegistrations(){
    try{
        const saved = JSON.parse(localStorage.getItem(LOCAL_REGISTRATIONS_KEY) || "[]");
        return Array.isArray(saved) ? saved : [];
    }
    catch{
        return [];
    }
}

function mergeRegistrations(serverItems, localItems){
    const unique = new Map();

    [...serverItems, ...localItems].forEach(item => {
        unique.set(item.id || `${item.email}-${item.createdAt}`, item);
    });

    return [...unique.values()].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

function formatDate(dateString){
    return new Date(dateString).toLocaleString("en-IN", {
        day:"2-digit",
        month:"short",
        year:"numeric",
        hour:"2-digit",
        minute:"2-digit"
    });
}

function getPopularStyle(items){
    const counts = items.reduce((acc, item) => {
        acc[item.danceStyle] = (acc[item.danceStyle] || 0) + 1;
        return acc;
    }, {});

    return Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] || "-";
}

function renderStats(items){
    const today = new Date().toDateString();
    const todayCount = items.filter(item => new Date(item.createdAt).toDateString() === today).length;

    totalStudents.textContent = items.length;
    todayStudents.textContent = todayCount;
    popularStyle.textContent = getPopularStyle(items);
}

function renderStudents(items){
    if(!items.length){
        studentsGrid.innerHTML = `<div class="empty-state">No registrations found.</div>`;
        return;
    }

    studentsGrid.innerHTML = items.map((student, index) => `
        <article class="student-card" style="animation-delay:${index * 0.04}s">
            <div class="top-row">
                <div>
                    <h3>${student.fullName}</h3>
                    <span>${formatDate(student.createdAt)}</span>
                </div>
                <span class="status">${student.status}</span>
            </div>

            <div class="student-meta">
                <p><i class="fa-solid fa-envelope"></i>${student.email}</p>
                <p><i class="fa-solid fa-phone"></i>${student.phone}</p>
                <p><i class="fa-solid fa-calendar"></i>${student.age} years</p>
                <p><i class="fa-solid fa-music"></i>${student.danceStyle}</p>
                <p><i class="fa-solid fa-location-dot"></i>${student.address}</p>
            </div>
        </article>
    `).join("");
}

function applySearch(){
    const query = searchInput.value.trim().toLowerCase();

    const filtered = registrations.filter(student => {
        return [
            student.fullName,
            student.email,
            student.phone,
            student.danceStyle,
            student.address
        ].join(" ").toLowerCase().includes(query);
    });

    renderStats(filtered);
    renderStudents(filtered);
}

async function loadRegistrations(){
    studentsGrid.innerHTML = `<div class="empty-state">Loading registrations...</div>`;

    try{
        const response = await fetch("/api/registrations", {
            headers:{
                "x-owner-pin":ownerPin
            }
        });
        const result = await response.json();

        if(response.status === 401){
            ownerPin = "";
            ownerLoginError.textContent = "Wrong owner PIN. Please try again.";
            lockOwner();
            return;
        }

        if(!response.ok || !result.success){
            throw new Error(result.message || "Unable to load registrations.");
        }

        registrations = mergeRegistrations(result.registrations, readLocalRegistrations());
        applySearch();
    }
    catch(error){
        const localRegistrations = readLocalRegistrations();

        if(localRegistrations.length){
            registrations = mergeRegistrations([], localRegistrations);
            applySearch();
            return;
        }

        studentsGrid.innerHTML = `<div class="empty-state">${error.message}</div>`;
    }
}

refreshBtn.addEventListener("click", loadRegistrations);
searchInput.addEventListener("input", applySearch);
ownerLoginForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const enteredPin = ownerPinInput.value.trim();

    if(enteredPin !== OWNER_PASSWORD){
        ownerLoginError.textContent = "Wrong owner PIN. Please try again.";
        ownerPinInput.value = "";
        ownerPinInput.focus();
        return;
    }

    ownerPin = enteredPin;
    ownerLoginError.textContent = "";
    ownerPinInput.value = "";
    unlockOwner();
    loadRegistrations();
});

ownerLogoutBtn.addEventListener("click", () => {
    ownerPin = "";
    registrations = [];
    studentsGrid.innerHTML = `<div class="empty-state">Loading registrations...</div>`;
    renderStats([]);
    lockOwner();
    ownerPinInput.focus();
});

lockOwner();
ownerPinInput.focus();
