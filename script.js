const container = document.querySelector(".container");
const left = document.querySelector(".left-character");
const right = document.querySelector(".right-character");
const form = document.querySelector("#registrationForm");
const submitButton = document.querySelector(".btn");

const OWNER_WHATSAPP_NUMBER = "919356519902";
const HOME_PAGE_LINK = "index.html";
const LOCAL_REGISTRATIONS_KEY = "localRegistrations";

if(container && left && right){
    container.addEventListener("mousemove",(e)=>{
        const x = (window.innerWidth / 2 - e.pageX) / 40;
        const y = (window.innerHeight / 2 - e.pageY) / 40;

        left.style.transform = `translate(${-x}px,${-y}px)`;
        right.style.transform = `translate(${x}px,${y}px)`;
    });
}

function playSuccessSound(){
    try{
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        const audioContext = new AudioContext();
        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();

        oscillator.type = "sine";
        oscillator.frequency.setValueAtTime(660, audioContext.currentTime);
        oscillator.frequency.setValueAtTime(880, audioContext.currentTime + 0.12);

        gain.gain.setValueAtTime(0.0001, audioContext.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.25, audioContext.currentTime + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, audioContext.currentTime + 0.45);

        oscillator.connect(gain);
        gain.connect(audioContext.destination);
        oscillator.start();
        oscillator.stop(audioContext.currentTime + 0.5);
    }
    catch(error){
        console.warn("Sound could not be played.", error);
    }
}

function speakSuccess(){
    if(!("speechSynthesis" in window)){
        return;
    }

    const speech = new SpeechSynthesisUtterance(
        "Welcome to Arjun Tak Dance Studio"
    );

    speech.volume = 1;
    speech.rate = 0.9;
    speech.pitch = 1;

    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(speech);
}

function showPopup(title, message, type = "success"){
    const oldPopup = document.querySelector(".success-popup");

    if(oldPopup){
        oldPopup.remove();
    }

    const popup = document.createElement("div");
    popup.classList.add("success-popup");

    const icon = type === "success" ? "fa-circle-check" : "fa-circle-exclamation";

    popup.innerHTML = `
        <div class="popup-box">
            <div class="check-icon ${type}">
                <i class="fa-solid ${icon}"></i>
            </div>
            <h2>${title}</h2>
            <p>${message}</p>
        </div>
    `;

    document.body.appendChild(popup);
}

function buildWhatsappMessage(registration){
    return [
        "New Dance Academy Registration",
        "",
        `Name: ${registration.fullName}`,
        `Email: ${registration.email}`,
        `Phone: ${registration.phone}`,
        `Age: ${registration.age}`,
        `Dance Style: ${registration.danceStyle}`,
        `Address: ${registration.address}`,
        `Date: ${new Date(registration.createdAt).toLocaleString()}`
    ].join("\n");
}

function buildWhatsappUrl(registration){
    if(OWNER_WHATSAPP_NUMBER.includes("X")){
        console.warn("Set OWNER_WHATSAPP_NUMBER in script.js to enable WhatsApp messages.");
        return "";
    }

    const message = encodeURIComponent(buildWhatsappMessage(registration));
    return `https://wa.me/${OWNER_WHATSAPP_NUMBER}?text=${message}`;
}

function openWhatsapp(registration, whatsappWindow){
    const whatsappUrl = buildWhatsappUrl(registration);

    if(!whatsappUrl){
        return;
    }

    if(whatsappWindow && !whatsappWindow.closed){
        whatsappWindow.location.href = whatsappUrl;
        return;
    }

    window.open(whatsappUrl, "_blank", "noopener,noreferrer");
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

function saveLocalRegistration(payload){
    const record = {
        id:`local-${Date.now()}`,
        fullName:payload.fullName,
        email:payload.email,
        phone:payload.phone,
        age:Number(payload.age),
        danceStyle:payload.danceStyle,
        address:payload.address,
        status:"New",
        createdAt:new Date().toISOString()
    };

    const registrations = readLocalRegistrations();
    registrations.push(record);
    localStorage.setItem(LOCAL_REGISTRATIONS_KEY, JSON.stringify(registrations));

    return record;
}

async function saveRegistration(payload){
    try{
        const response = await fetch("/api/registrations", {
            method:"POST",
            headers:{
                "Content-Type":"application/json"
            },
            body:JSON.stringify(payload)
        });

        const result = await response.json();

        if(!response.ok || !result.success){
            const error = new Error(result.message || "Registration failed.");
            error.serverValidation = true;
            throw error;
        }

        return result.registration;
    }
    catch(error){
        if(error.serverValidation){
            throw error;
        }

        console.warn("Server registration failed. Saving local backup.", error);
        return saveLocalRegistration(payload);
    }
}

if(form){
    form.addEventListener("submit", async (e)=>{
        e.preventDefault();

        submitButton.disabled = true;
        submitButton.textContent = "Submitting...";
        const whatsappWindow = window.open("", "_blank");

        const formData = new FormData(form);
        const payload = Object.fromEntries(formData.entries());

        try{
            const registration = await saveRegistration(payload);

            form.reset();
            playSuccessSound();
            speakSuccess();
            openWhatsapp(registration, whatsappWindow);

            showPopup(
                "Registration Successful",
                "Welcome to Arjun Tak Dance Studio"
            );

            setTimeout(()=>{
                sessionStorage.setItem("registrationComplete", "yes");
                window.location.href = HOME_PAGE_LINK;
            }, 4500);
        }
        catch(error){
            if(whatsappWindow && !whatsappWindow.closed){
                whatsappWindow.close();
            }
            showPopup("Registration Failed", error.message, "error");
        }
        finally{
            submitButton.disabled = false;
            submitButton.textContent = "Register Now";
        }
    });
}
