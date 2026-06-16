// Referensi Elemen UI Utama
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const scoreEl = document.getElementById("score");
const birdsEl = document.getElementById("birds");
const surprisePhoto = null; // Tidak lagi digunakan sebagai HTML element

// Load gambar custom
const dewiImg = new Image();
dewiImg.src = "dewi.png";
const rehanImg = new Image();
rehanImg.src = "rehan.png";
const finalImg = new Image();
finalImg.src = "final.jpeg";

// Helper: gambar image dengan efek margin TRANSPARAN di tepi (pakai temp canvas + destination-out)
function drawImageWithFadeBorder(img, x, y, w, h, fadeSize) {
    const tmp = document.createElement('canvas');
    tmp.width = w; tmp.height = h;
    const tctx = tmp.getContext('2d');

    tctx.drawImage(img, 0, 0, w, h);

    // Hapus tepi pakai destination-out agar jadi transparan
    tctx.globalCompositeOperation = 'destination-out';

    // Fade kiri
    let gL = tctx.createLinearGradient(0, 0, fadeSize, 0);
    gL.addColorStop(0, 'rgba(0,0,0,1)'); gL.addColorStop(1, 'rgba(0,0,0,0)');
    tctx.fillStyle = gL; tctx.fillRect(0, 0, fadeSize, h);

    // Fade kanan
    let gR = tctx.createLinearGradient(w, 0, w - fadeSize, 0);
    gR.addColorStop(0, 'rgba(0,0,0,1)'); gR.addColorStop(1, 'rgba(0,0,0,0)');
    tctx.fillStyle = gR; tctx.fillRect(w - fadeSize, 0, fadeSize, h);

    // Fade atas
    let gT = tctx.createLinearGradient(0, 0, 0, fadeSize);
    gT.addColorStop(0, 'rgba(0,0,0,1)'); gT.addColorStop(1, 'rgba(0,0,0,0)');
    tctx.fillStyle = gT; tctx.fillRect(0, 0, w, fadeSize);

    // Fade bawah
    let gB = tctx.createLinearGradient(0, h, 0, h - fadeSize);
    gB.addColorStop(0, 'rgba(0,0,0,1)'); gB.addColorStop(1, 'rgba(0,0,0,0)');
    tctx.fillStyle = gB; tctx.fillRect(0, h - fadeSize, w, fadeSize);

    ctx.drawImage(tmp, x, y);
}

// Helper: gambar image dalam lingkaran dengan fade tepi transparan
function drawCircularImage(img, cx, cy, radius) {
    const size = (radius + 8) * 2;
    const tmp = document.createElement('canvas');
    tmp.width = size; tmp.height = size;
    const tctx = tmp.getContext('2d');

    tctx.drawImage(img, 0, 0, size, size);

    // Hapus area di luar lingkaran + fade tepi
    tctx.globalCompositeOperation = 'destination-out';
    let grad = tctx.createRadialGradient(size/2, size/2, radius - 3, size/2, size/2, size/2 + 2);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, 'rgba(0,0,0,1)');
    tctx.fillStyle = grad;
    tctx.fillRect(0, 0, size, size);

    ctx.drawImage(tmp, cx - size/2, cy - size/2);
}

// Pengaturan Fitur Layar Kunci (PIN Lock Screen)
const lockScreen = document.getElementById("lockScreen");
const lockCard = document.querySelector(".lock-card");
const dots = document.querySelectorAll(".dot");

// PASSWORD ULANG TAHUNMU (178101)
const correctPIN = "178101"; 
let currentInput = "";
let isUnlocked = false; // Memastikan loop game baru aktif setelah kunci terbuka

// Fungsi Input Angka Numpad
function pressKey(num) {
    if (currentInput.length >= 6 || isUnlocked) return;
    
    currentInput += num;
    updatePinDots();

    // Jalankan validasi otomatis ketika panjang digit sudah pas terpenuhi (6 digit)
    if (currentInput.length === correctPIN.length) {
        setTimeout(checkPIN, 250);
    }
}

// Fungsi Hapus Angka Belakang
function pressDelete() {
    if (currentInput.length === 0 || isUnlocked) return;
    currentInput = currentInput.slice(0, -1);
    updatePinDots();
}

// Sinkronisasi Jumlah Input dengan Visual Bulatan Lingkaran
function updatePinDots() {
    dots.forEach((dot, index) => {
        if (index < currentInput.length) {
            dot.classList.add("active");
        } else {
            dot.classList.remove("active");
        }
    });
}

// Verifikasi Kebenaran Password PIN
function checkPIN() {
    if (currentInput === correctPIN) {
        isUnlocked = true;
        // Efek transisi memudar halus keluar layar
        lockScreen.style.opacity = "0";
        lockScreen.style.transform = "scale(1.1)";
        setTimeout(() => {
            lockScreen.style.display = "none";
        }, 500);
    } else {
        // Efek getar jika tebakan salah
        lockCard.classList.add("shake");
        currentInput = "";
        setTimeout(() => {
            lockCard.classList.remove("shake");
            updatePinDots();
        }, 400);
    }
}

// Variabel Utama Logika Game
let score = 0;
let remainingBirds = 3;
let gameOver = false;
let gameWon = false; 
let currentLevel = 1; 
let levelTransition = false; 

const gravity = 0.22; 
const slingX = 150;
const slingY = 350;

let bird = {
    x: slingX,
    y: slingY,
    radius: 18, 
    vx: 0,
    vy: 0,
    isFlying: false,
    isDragging: false
};

let smokeParticles = [];
let floatingScores = [];

// DATA STRUKTUR TIGA LEVEL
const levelData = {
    1: [
        { x: 650, y: 390, width: 40, height: 60, type: "wood" },
        { x: 740, y: 390, width: 40, height: 60, type: "wood" },
        { x: 630, y: 360, width: 170, height: 30, type: "plank" },
        { x: 695, y: 300, width: 40, height: 60, type: "pig" }
    ],
    2: [
        { x: 610, y: 370, width: 35, height: 80, type: "wood" }, 
        { x: 720, y: 370, width: 35, height: 80, type: "wood" }, 
        { x: 590, y: 340, width: 180, height: 30, type: "plank" }, 
        { x: 660, y: 370, width: 45, height: 50, type: "pig" },  
        { x: 620, y: 280, width: 40, height: 60, type: "pig" },  
        { x: 700, y: 280, width: 40, height: 60, type: "pig" }   
    ],
    3: [
        { x: 700, y: 390, width: 40, height: 60, type: "wood" }, 
        { x: 780, y: 390, width: 40, height: 60, type: "wood" },
        { x: 680, y: 360, width: 160, height: 30, type: "plank" }, 
        { x: 720, y: 300, width: 35, height: 60, type: "wood" },
        { x: 720, y: 240, width: 100, height: 25, type: "plank" },
        { x: 710, y: 395, width: 45, height: 55, type: "pig" }, 
        { x: 750, y: 295, width: 45, height: 55, type: "pig" },
        { x: 750, y: 185, width: 45, height: 55, type: "pig" }  
    ]
};

let targets = [];

function initTargets() {
    targets = levelData[currentLevel].map(t => ({ ...t, alive: true }));
}

function nextLevel() {
    currentLevel++;
    levelTransition = false;
    remainingBirds = 3; 
    birdsEl.textContent = remainingBirds;
    smokeParticles = [];
    floatingScores = [];
    initTargets();
    resetBirdPosition();
}

function restartGame() {
    score = 0;
    remainingBirds = 3;
    currentLevel = 1; 
    gameOver = false;
    gameWon = false;
    levelTransition = false;
    smokeParticles = [];
    floatingScores = [];
    scoreEl.textContent = score;
    birdsEl.textContent = remainingBirds;
    // Sembunyikan win overlay
    const winOverlay = document.getElementById('winOverlay');
    if (winOverlay) winOverlay.classList.remove('show');
    initTargets();
    resetBirdPosition();
}

function resetBirdPosition() {
    bird.x = slingX;
    bird.y = slingY;
    bird.vx = 0;
    bird.vy = 0;
    bird.isFlying = false;
    bird.isDragging = false;
}

initTargets();

// Jalur Event Listener Drag Drop Mouse
canvas.addEventListener("mousedown", startDrag);
canvas.addEventListener("mousemove", drag);
canvas.addEventListener("mouseup", releaseBird);

window.addEventListener("keydown", function(e) {
    if (!isUnlocked) return; // Nonaktifkan spasi jika layar masih terkunci
    if (e.code === "Space") {
        e.preventDefault(); 
        if (gameOver || gameWon) {
            restartGame();
        } else if (levelTransition) {
            nextLevel();
        }
    }
});

function startDrag(e) {
    if (!isUnlocked || bird.isFlying || gameOver || gameWon || levelTransition) return;
    
    const rect = canvas.getBoundingClientRect();
    // Scale koordinat mouse ke canvas internal (karena canvas di-scale CSS)
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const mouseX = (e.clientX - rect.left) * scaleX;
    const mouseY = (e.clientY - rect.top) * scaleY;

    const dist = Math.hypot(mouseX - bird.x, mouseY - bird.y);
    if (dist < 35) {
        bird.isDragging = true;
    }
}

function drag(e) {
    if (!bird.isDragging) return;

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const mouseX = (e.clientX - rect.left) * scaleX;
    const mouseY = (e.clientY - rect.top) * scaleY;

    const angle = Math.atan2(mouseY - slingY, mouseX - slingX);
    const dist = Math.min(Math.hypot(mouseX - slingX, mouseY - slingY), 90);

    bird.x = slingX + Math.cos(angle) * dist;
    bird.y = slingY + Math.sin(angle) * dist;
}

function releaseBird() {
    if (!bird.isDragging) return;
    bird.isDragging = false;
    bird.isFlying = true;

    bird.vx = (slingX - bird.x) * 0.20;
    bird.vy = (slingY - bird.y) * 0.20;
}

function checkCollision(b, t) {
    return b.x + b.radius > t.x &&
           b.x - b.radius < t.x + t.width &&
           b.y + b.radius > t.y &&
           b.y - b.radius < t.y + t.height;
}

function handleBirdReset() {
    remainingBirds--;
    if (remainingBirds < 0) remainingBirds = 0;
    birdsEl.textContent = remainingBirds;

    const anyPigsAlive = targets.some(t => t.alive && t.type === "pig");

    if (remainingBirds <= 0 && anyPigsAlive) {
        gameOver = true;
        return;
    }

    resetBirdPosition();
}

function update() {
    if (!isUnlocked || gameOver || gameWon || levelTransition) return;

    if (bird.isFlying) {
        bird.vy += gravity;
        bird.x += bird.vx;
        bird.y += bird.vy;

        if (Math.random() < 0.4) {
            smokeParticles.push({ x: bird.x, y: bird.y, alpha: 0.6, radius: 4 + Math.random() * 4 });
        }

        targets.forEach(target => {
            if (target.alive && checkCollision(bird, target)) {
                target.alive = false;
                
                let pointsAdded = target.type === "pig" ? 5000 : 500;
                score += pointsAdded;
                scoreEl.textContent = score;

                floatingScores.push({
                    x: target.x + target.width / 2,
                    y: target.y,
                    text: pointsAdded,
                    alpha: 1,
                    yVelocity: -1.5 
                });
            }
        });

        if (bird.y > 450 || bird.x > canvas.width || bird.x < 0) {
            handleBirdReset();
        }
    }

    smokeParticles.forEach((p, index) => {
        p.alpha -= 0.015;
        p.radius += 0.1;
        if (p.alpha <= 0) smokeParticles.splice(index, 1);
    });

    floatingScores.forEach((fs, index) => {
        fs.y += fs.yVelocity;
        fs.alpha -= 0.02; 
        if (fs.alpha <= 0) floatingScores.splice(index, 1);
    });

    const pigs = targets.filter(t => t.type === "pig");
    if (pigs.every(p => !p.alive)) {
        if (currentLevel < 3) {
            levelTransition = true;
        } else {
            gameWon = true;
            // Tampilkan win overlay HTML dengan transisi full-screen
            const winOverlay = document.getElementById('winOverlay');
            if (winOverlay) winOverlay.classList.add('show');
        }
    }
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Langit Senja Gradasi
    let skyGrad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    skyGrad.addColorStop(0, "#3a7bd5");
    skyGrad.addColorStop(0.6, "#3a6073");
    skyGrad.addColorStop(0.9, "#616161");
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Cahaya Matahari Belakang
    ctx.fillStyle = "rgba(255, 255, 255, 0.06)";
    ctx.beginPath();
    ctx.arc(450, 250, 180, 0, Math.PI * 2);
    ctx.fill();

    // Jalur Jejak Asap
    smokeParticles.forEach(p => {
        ctx.fillStyle = `rgba(220, 220, 220, ${p.alpha})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
    });

    // Siluet Bukit Latar Belakang
    ctx.fillStyle = "#2c3e50";
    ctx.beginPath();
    ctx.arc(200, 520, 250, 0, Math.PI * 2);
    ctx.arc(700, 540, 300, 0, Math.PI * 2);
    ctx.fill();

    // Struktur Tanah Hijau
    ctx.fillStyle = "#27ae60";
    ctx.fillRect(0, 445, canvas.width, 55);
    ctx.fillStyle = "#1e824c"; 
    ctx.fillRect(0, 465, canvas.width, 35);

    // Indikator Teks Level Aktif
    ctx.fillStyle = "#FFCA28";
    ctx.font = "bold 22px 'Segoe UI', sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("⭐ LEVEL " + currentLevel, 20, 45);

    // Tiang Ketapel Kayu Bertekstur
    ctx.strokeStyle = "#5c3a21";
    ctx.lineWidth = 8;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(slingX, slingY);
    ctx.lineTo(slingX - 12, 450);
    ctx.moveTo(slingX, slingY);
    ctx.lineTo(slingX + 12, 450);
    ctx.stroke();

    if (bird.isDragging) {
        ctx.strokeStyle = "#d35400";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(slingX - 10, slingY - 5);
        ctx.lineTo(bird.x, bird.y);
        ctx.moveTo(slingX + 10, slingY - 5);
        ctx.lineTo(bird.x, bird.y);
        ctx.stroke();
    }

    // Render Blok Kayu & Karakter Babi Emoji
    targets.forEach(target => {
        if (target.alive) {
            ctx.save();
            ctx.shadowColor = "rgba(0,0,0,0.3)";
            ctx.shadowBlur = 4;
            ctx.shadowOffsetY = 3;

            if (target.type === "wood") {
                let woodGrad = ctx.createLinearGradient(target.x, target.y, target.x + target.width, target.y);
                woodGrad.addColorStop(0, "#ca8a04");
                woodGrad.addColorStop(1, "#a16207");
                ctx.fillStyle = woodGrad;
                ctx.fillRect(target.x, target.y, target.width, target.height);
                ctx.strokeStyle = "rgba(0,0,0,0.15)";
                ctx.lineWidth = 2;
                ctx.strokeRect(target.x, target.y, target.width, target.height);
            } 
            else if (target.type === "plank") {
                let plankGrad = ctx.createLinearGradient(target.x, target.y, target.x, target.y + target.height);
                plankGrad.addColorStop(0, "#eab308");
                plankGrad.addColorStop(1, "#ca8a04");
                ctx.fillStyle = plankGrad;
                ctx.fillRect(target.x, target.y, target.width, target.height);
                ctx.strokeStyle = "rgba(0,0,0,0.2)";
                ctx.strokeRect(target.x, target.y, target.width, target.height);
            } 
            else if (target.type === "pig") {
                // Gambar rehan.png sebagai ganti emoji babi
                let px = target.x;
                let py = target.y;
                let pw = target.width;
                let ph = target.height;
                drawImageWithFadeBorder(rehanImg, px, py, pw, ph, 6);
            }
            ctx.restore();
        }
    });

    // Karakter Burung (dewi.png) dengan transparent fade - pakai drawCircularImage
    if ((remainingBirds > 0 || bird.isFlying) && !levelTransition) {
        if (bird.isFlying) {
            ctx.save();
            ctx.translate(bird.x, bird.y);
            ctx.rotate(Math.atan2(bird.vy, bird.vx));
            drawCircularImage(dewiImg, 0, 0, bird.radius);
            ctx.restore();
        } else {
            drawCircularImage(dewiImg, bird.x, bird.y, bird.radius);
        }
    }

    // Menggambar Efek Teks Skor Melayang
    floatingScores.forEach(fs => {
        ctx.save();
        ctx.globalAlpha = fs.alpha;
        ctx.textAlign = "center";
        ctx.font = "bold 28px 'Impact', 'Arial Black', sans-serif";
        ctx.strokeStyle = "#000000";
        ctx.lineWidth = 5;
        ctx.strokeText(fs.text, fs.x, fs.y);
        ctx.fillStyle = fs.text === 5000 ? "#4ade80" : "#facc15";
        ctx.fillText(fs.text, fs.x, fs.y);
        ctx.restore();
    });

    // Tampilan Overlay Modals (Pemberitahuan)
    if (gameOver) {
        ctx.fillStyle = "rgba(20, 20, 20, 0.85)";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = "#ef4444";
        ctx.font = "bold 44px 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("💥 GAME OVER", canvas.width / 2, canvas.height / 2 - 20);
        ctx.fillStyle = "#FFFFFF";
        ctx.font = "18px sans-serif";
        ctx.fillText("Tekan SPASI untuk Mengulang dari Level 1", canvas.width / 2, canvas.height / 2 + 35);
    }

    if (levelTransition) {
        ctx.fillStyle = "rgba(20, 20, 20, 0.8)";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = "#ecc94b";
        ctx.font = "bold 42px 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("🎉 LEVEL SELESAI!", canvas.width / 2, canvas.height / 2 - 20);
        ctx.fillStyle = "#FFFFFF";
        ctx.font = "18px sans-serif";
        ctx.fillText("Tekan SPASI untuk Masuk Level " + (currentLevel + 1), canvas.width / 2, canvas.height / 2 + 35);
    }

    // gameWon: overlay ditampilkan via HTML div #winOverlay (lihat CSS/HTML)
    // Tidak perlu render di sini
}

function gameLoop() {
    update();
    draw();
    requestAnimationFrame(gameLoop);
}

gameLoop();