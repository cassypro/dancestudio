const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const PORT = process.env.PORT || 3000;
const OWNER_PIN = process.env.OWNER_PIN || "Tushar@1234";
const ROOT = __dirname;
const DATA_DIR = path.join(ROOT, "data");
const DATA_FILE = path.join(DATA_DIR, "registrations.json");

const contentTypes = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".mp4": "video/mp4"
};

function ensureDataFile(){
    if(!fs.existsSync(DATA_DIR)){
        fs.mkdirSync(DATA_DIR, { recursive:true });
    }

    if(!fs.existsSync(DATA_FILE)){
        fs.writeFileSync(DATA_FILE, "[]", "utf8");
    }
}

function readRegistrations(){
    ensureDataFile();

    try{
        const data = JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
        return Array.isArray(data) ? data : [];
    }
    catch{
        return [];
    }
}

function writeRegistrations(registrations){
    ensureDataFile();
    fs.writeFileSync(DATA_FILE, JSON.stringify(registrations, null, 2), "utf8");
}

function sendJson(res, statusCode, payload){
    res.writeHead(statusCode, { "Content-Type":"application/json; charset=utf-8" });
    res.end(JSON.stringify(payload));
}

function collectBody(req){
    return new Promise((resolve, reject) => {
        let body = "";

        req.on("data", chunk => {
            body += chunk;

            if(body.length > 1_000_000){
                reject(new Error("Request body too large"));
                req.destroy();
            }
        });

        req.on("end", () => resolve(body));
        req.on("error", reject);
    });
}

function sanitizeText(value){
    return String(value || "").trim().replace(/\s+/g, " ");
}

function publicRegistration(record){
    const { passwordHash, ...publicRecord } = record;
    return publicRecord;
}

function isOwnerAuthorized(req){
    return req.headers["x-owner-pin"] === OWNER_PIN;
}

async function handleApi(req, res){
    if(req.url === "/api/registrations" && req.method === "GET"){
        if(!isOwnerAuthorized(req)){
            return sendJson(res, 401, { success:false, message:"Owner password is required." });
        }

        const registrations = readRegistrations()
            .map(publicRegistration)
            .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

        return sendJson(res, 200, { success:true, registrations });
    }

    if(req.url === "/api/registrations" && req.method === "POST"){
        try{
            const body = await collectBody(req);
            const input = JSON.parse(body || "{}");

            const fullName = sanitizeText(input.fullName);
            const email = sanitizeText(input.email).toLowerCase();
            const phone = sanitizeText(input.phone);
            const age = Number(input.age);
            const danceStyle = sanitizeText(input.danceStyle);
            const address = sanitizeText(input.address);
            const password = String(input.password || "");

            if(!fullName || !email || !phone || !age || !danceStyle || !address || !password){
                return sendJson(res, 400, { success:false, message:"Please fill all required fields." });
            }

            if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){
                return sendJson(res, 400, { success:false, message:"Please enter a valid email address." });
            }

            if(!/^[0-9+\-\s]{7,15}$/.test(phone)){
                return sendJson(res, 400, { success:false, message:"Please enter a valid phone number." });
            }

            const registrations = readRegistrations();
            const record = {
                id: crypto.randomUUID(),
                fullName,
                email,
                phone,
                age,
                danceStyle,
                address,
                status:"New",
                passwordHash:crypto.createHash("sha256").update(password).digest("hex"),
                createdAt:new Date().toISOString()
            };

            registrations.push(record);
            writeRegistrations(registrations);

            return sendJson(res, 201, {
                success:true,
                message:"Registration saved successfully.",
                registration:publicRegistration(record)
            });
        }
        catch(error){
            return sendJson(res, 500, { success:false, message:"Server error. Please try again." });
        }
    }

    sendJson(res, 404, { success:false, message:"API route not found." });
}

function serveStatic(req, res){
    const requestedUrl = decodeURIComponent(req.url.split("?")[0]);
    const safeUrl = requestedUrl === "/" ? "/registration.html" : requestedUrl;
    const filePath = path.normalize(path.join(ROOT, safeUrl));

    if(!filePath.startsWith(ROOT)){
        res.writeHead(403);
        return res.end("Forbidden");
    }

    fs.readFile(filePath, (error, content) => {
        if(error){
            res.writeHead(404, { "Content-Type":"text/plain; charset=utf-8" });
            return res.end("Page not found");
        }

        const ext = path.extname(filePath).toLowerCase();
        res.writeHead(200, { "Content-Type":contentTypes[ext] || "application/octet-stream" });
        res.end(content);
    });
}

const server = http.createServer((req, res) => {
    if(req.url.startsWith("/api/")){
        handleApi(req, res);
        return;
    }

    serveStatic(req, res);
});

server.listen(PORT, () => {
    ensureDataFile();
    console.log(`Dance Academy server running on http://localhost:${PORT}`);
});
