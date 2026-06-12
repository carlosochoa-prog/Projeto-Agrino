function iniciarJuego() {
    if (gameActive) return;
    gameActive = true;
    document.getElementById('menuOverlay').style.display = 'none';
    document.getElementById('gameUI').style.display = 'block';
    document.getElementById('crosshair').style.display = 'block';
    document.getElementById('weatherIcon').style.display = 'block';
    document.getElementById('vehiclePanel').style.display = 'flex';
    document.body.requestPointerLock();
    mostrarMensaje("🌾 ¡Bienvenido! Presiona E para subir a un vehículo", 3500);
    mostrarTutorial();

    // Pantalla completa automática si está activada en configuración
    let autoFull = document.getElementById('toggleFullscreenAuto');
    if (autoFull && autoFull.checked) {
        if (document.documentElement.requestFullscreen) {
            document.documentElement.requestFullscreen();
        }
    }
}// ========== ESTADO GLOBAL ==========
let gameActive = false;
let modo = "WALKING";
let vehiculoActivo = "TRACTOR";
let tutorialMostrado = false;

// Jugador
let posJugador, rotY = 0, rotX = 0;
let brazoAng = 0, piernaAng = 0;
let caminando = false;

// Vehículos
let tractor, cosechadora;
let vehiculoActual;

// Mundo
let tiempoMundo = 0;
let estacion = 0;
let clima = 0;
let lluvia = [];
let nieve = [];
let estaciones = ["🌸 Primavera", "☀️ Verano", "🍂 Otoño", "❄️ Invierno"];
let climasTexto = ["☀️ Soleado", "🌧️ Lluvia", "☁️ Nublado", "⛈️ Tormenta"];
let iconosClima = ["☀️", "🌧️", "☁️", "⛈️"];

// Economía
let dinero = 1500;
let inventarioCosechas = 0;
let inventarioMax = 50;
let semillaActual = "Tomate";
let zoomCam = 440;
let particulas = [];
let lucesEncendidas = false;

// Inventario de semillas
let semillasInventario = {
    Tomate: 10,
    Maiz: 10,
    Trigo: 10,
    Girasol: 10,
    Algodon: 10,
    Fresa: 5,
    Zanahoria: 5,
    Papa: 5,
    Cebolla: 5
};

// Precios
let seedCost = {
    Tomate: 5, Maiz: 6, Trigo: 4, Girasol: 8, Algodon: 10,
    Fresa: 12, Zanahoria: 8, Papa: 10, Cebolla: 7
};
let sellPrice = {
    Tomate: 32, Maiz: 28, Trigo: 26, Girasol: 45, Algodon: 55,
    Fresa: 45, Zanahoria: 30, Papa: 35, Cebolla: 25
};
let growthSpeed = {
    Tomate: 0.21, Maiz: 0.27, Trigo: 0.34, Girasol: 0.23, Algodon: 0.19,
    Fresa: 0.25, Zanahoria: 0.3, Papa: 0.28, Cebolla: 0.2
};
let colorsCrop = {
    Tomate: [55, 155, 55], Maiz: [45, 130, 45], Trigo: [210, 190, 80],
    Girasol: [240, 200, 40], Algodon: [255, 245, 210],
    Fresa: [220, 80, 80], Zanahoria: [255, 140, 50],
    Papa: [210, 150, 70], Cebolla: [200, 180, 160]
};
let listaSemillas = Object.keys(seedCost);
let marketPrices = Object.assign({}, sellPrice);

// Edificios
const MERCADO = { x: -750, z: -750 };
const GASOLINERA = { x: 780, z: -340 };

// Mundo estático
let arboles = [], rocas = [], cercas = [];
let cultivos = [];

// Sistema de nivel y XP
let xp = 0, nivel = 1;

// Mejoras
let mejoras = {
    tractorVel: { nivel: 0, coste: [100, 250, 500], valor: [1, 1.2, 1.5] },
    cosechadoraVel: { nivel: 0, coste: [100, 250, 500], valor: [1, 1.2, 1.5] },
    radioCosecha: { nivel: 0, coste: [150, 300, 600], valor: [1, 1.3, 1.6] },
    capacidadCombustible: { nivel: 0, coste: [200, 400, 800], valor: [1, 1.2, 1.4] },
    capacidadInventario: { nivel: 0, coste: [300, 600, 1200], valor: [50, 100, 150] }
};

// Misiones
let misiones = [
    { desc: "Cosechar 10 cultivos", objetivo: 10, progreso: 0, recompensa: 200, completada: false, tipo: "cosecha" },
    { desc: "Regar 5 cultivos", objetivo: 5, progreso: 0, recompensa: 100, completada: false, tipo: "regar" },
    { desc: "Vender 20 unidades", objetivo: 20, progreso: 0, recompensa: 300, completada: false, tipo: "vender" },
    { desc: "Comprar 10 semillas", objetivo: 10, progreso: 0, recompensa: 150, completada: false, tipo: "comprarSemilla" }
];
let contadorMisiones = { cosecha: 0, regar: 0, vender: 0, comprarSemilla: 0 };

// Logros
let logros = [
    { id: "primeraCosecha", nombre: "Primera Cosecha", desbloqueado: false, condicion: () => contadorMisiones.cosecha >= 1 },
    { id: "nivel10", nombre: "Granjero Nivel 10", desbloqueado: false, condicion: () => nivel >= 10 },
    { id: "millonario", nombre: "Millonario", desbloqueado: false, condicion: () => dinero >= 10000 },
    { id: "coleccionista", nombre: "Coleccionista de Semillas", desbloqueado: false, condicion: () => Object.values(semillasInventario).reduce((a, b) => a + b, 0) >= 100 },
    { id: "mejorador", nombre: "Mejorador Experto", desbloqueado: false, condicion: () => Object.values(mejoras).reduce((s, m) => s + m.nivel, 0) >= 5 }
];

// ========== FUNCIONES AUXILIARES ==========
function actualizarUI() {
    document.getElementById('money').innerText = Math.floor(dinero);
    document.getElementById('inv').innerText = inventarioCosechas;
    document.getElementById('maxInv').innerText = inventarioMax;
    if (vehiculoActual) document.getElementById('fuel').innerText = Math.floor(vehiculoActual.combustible);
    document.getElementById('level').innerText = nivel;
    document.getElementById('xp').innerText = Math.floor(xp);
    let qty = semillasInventario[semillaActual] || 0;
    document.getElementById('seedQty').innerText = qty;
    let fuelEl = document.getElementById('fuel');
    if (fuelEl && vehiculoActual) fuelEl.style.color = vehiculoActual.combustible < 15 ? "#ffaa55" : "#ffd966";
}

function actualizarSemillaUI() {
    document.getElementById('seedName').innerText = semillaActual;
    let qty = semillasInventario[semillaActual] || 0;
    document.getElementById('seedQty').innerText = qty;
}

function actualizarTextoVehiculo() {
    let el = document.getElementById('vehicleDisplay');
    if (vehiculoActivo === "TRACTOR") el.innerHTML = "🚜 Tractor";
    else el.innerHTML = "🌾 Cosechadora";
}

function mostrarMensaje(texto, duracion) {
    let msg = document.createElement('div');
    msg.style.position = 'fixed';
    msg.style.bottom = '80px';
    msg.style.left = '50%';
    msg.style.transform = 'translateX(-50%)';
    msg.style.background = 'rgba(0,0,0,0.9)';
    msg.style.color = '#d4e6c3';
    msg.style.padding = '12px 28px';
    msg.style.borderRadius = '50px';
    msg.style.fontSize = '0.9rem';
    msg.style.zIndex = '10000';
    msg.style.backdropFilter = 'blur(10px)';
    msg.style.fontWeight = 'bold';
    msg.style.fontFamily = 'monospace';
    msg.style.whiteSpace = 'nowrap';
    msg.style.borderLeft = '3px solid #7cb342';
    msg.innerText = texto;
    document.body.appendChild(msg);
    setTimeout(() => msg.remove(), duracion);
}

function agregarXP(cantidad) {
    xp += cantidad;
    let necesaria = nivel * 100;
    while (xp >= necesaria) {
        xp -= necesaria;
        nivel++;
        necesaria = nivel * 100;
        mostrarMensaje(`🎉 ¡Subiste al nivel ${nivel}!`, 2000);
        actualizarUI();
        verificarLogros();
    }
    actualizarUI();
}

function aplicarMejoras() {
    let multVelTractor = 1 + (mejoras.tractorVel.nivel > 0 ? mejoras.tractorVel.valor[mejoras.tractorVel.nivel - 1] : 1);
    tractor.velocidad = 8.2 * multVelTractor;
    let multVelCosech = 1 + (mejoras.cosechadoraVel.nivel > 0 ? mejoras.cosechadoraVel.valor[mejoras.cosechadoraVel.nivel - 1] : 1);
    cosechadora.velocidad = 7.5 * multVelCosech;
    let multInv = (mejoras.capacidadInventario.nivel > 0 ? mejoras.capacidadInventario.valor[mejoras.capacidadInventario.nivel - 1] : 0);
    inventarioMax = 50 + multInv;
    actualizarUI();
}

function comprarMejora(tipo, idx) {
    let mej = mejoras[tipo];
    if (mej.nivel < idx + 1 && dinero >= mej.coste[mej.nivel]) {
        dinero -= mej.coste[mej.nivel];
        mej.nivel++;
        mostrarMensaje(`✅ Mejora ${tipo} nivel ${mej.nivel} comprada!`, 1500);
        aplicarMejoras();
        actualizarUI();
        reproducirSonido("buy");
        verificarLogros();
    } else {
        mostrarMensaje("❌ Dinero insuficiente o ya tienes el máximo", 1200);
    }
}

function actualizarMision(tipo, cantidad = 1) {
    if (tipo === "cosecha") contadorMisiones.cosecha += cantidad;
    if (tipo === "regar") contadorMisiones.regar += cantidad;
    if (tipo === "vender") contadorMisiones.vender += cantidad;
    if (tipo === "comprarSemilla") contadorMisiones.comprarSemilla += cantidad;
    for (let i = 0; i < misiones.length; i++) {
        let m = misiones[i];
        if (!m.completada && m.tipo === tipo) {
            m.progreso = contadorMisiones[tipo];
            if (m.progreso >= m.objetivo) {
                m.completada = true;
                dinero += m.recompensa;
                agregarXP(m.recompensa / 10);
                mostrarMensaje(`🏆 Misión completada: ${m.desc} +$${m.recompensa}`, 2500);
                reproducirSonido("buy");
            }
        }
    }
    actualizarUI();
    renderizarMisiones();
}

function reiniciarMisionesDiarias() {
    for (let m of misiones) {
        m.completada = false;
        m.progreso = 0;
    }
    contadorMisiones = { cosecha: 0, regar: 0, vender: 0, comprarSemilla: 0 };
    renderizarMisiones();
    mostrarMensaje("📅 ¡Nuevas misiones diarias disponibles!", 2000);
}

function verificarLogros() {
    let cambio = false;
    for (let l of logros) {
        if (!l.desbloqueado && l.condicion()) {
            l.desbloqueado = true;
            dinero += 100;
            agregarXP(50);
            mostrarMensaje(`🏅 ¡Logro desbloqueado: ${l.nombre}! +100$`, 2500);
            cambio = true;
        }
    }
    if (cambio) {
        actualizarUI();
        renderizarLogros();
    }
}

function comprarSemillas(tipo, cantidad) {
    let costeTotal = seedCost[tipo] * cantidad;
    if (dinero >= costeTotal) {
        dinero -= costeTotal;
        semillasInventario[tipo] = (semillasInventario[tipo] || 0) + cantidad;
        actualizarMision("comprarSemilla", cantidad);
        mostrarMensaje(`🌱 Compraste ${cantidad} semilla(s) de ${tipo} por $${costeTotal}`, 1500);
        actualizarUI();
        renderizarMercadoSemillas();
        reproducirSonido("buy");
    } else {
        mostrarMensaje(`❌ Dinero insuficiente para ${cantidad} semillas de ${tipo}`, 1200);
    }
}

function renderizarMercadoSemillas() {
    let div = document.getElementById('seedMarketContent');
    if (!div) return;
    div.innerHTML = '';
    for (let sem of listaSemillas) {
        let precio = seedCost[sem];
        let stock = semillasInventario[sem] || 0;
        div.innerHTML += `
            <div class="semilla-item">
                <b>${sem}</b> - Precio: $${precio} | Tienes: ${stock}<br>
                <button onclick="comprarSemillas('${sem}',1)">Comprar 1</button>
                <button onclick="comprarSemillas('${sem}',5)">Comprar 5</button>
                <button onclick="comprarSemillas('${sem}',10)">Comprar 10</button>
            </div>
        `;
    }
}

function renderizarTienda() {
    let div = document.getElementById('shopContent');
    if (!div) return;
    div.innerHTML = '';
    for (let [key, mej] of Object.entries(mejoras)) {
        let nivelActual = mej.nivel;
        let maxNivel = mej.coste.length;
        let btnHtml = '';
        if (nivelActual < maxNivel) {
            let coste = mej.coste[nivelActual];
            btnHtml = `<button onclick="comprarMejora('${key}', ${nivelActual})">Mejorar (${coste}$)</button>`;
        } else {
            btnHtml = `<span>✅ MÁXIMO</span>`;
        }
        div.innerHTML += `<div class="mejora-item"><b>${key}</b> Nv.${nivelActual} ${btnHtml}</div>`;
    }
}

function renderizarMisiones() {
    let div = document.getElementById('missionsContent');
    if (!div) return;
    div.innerHTML = '';
    for (let m of misiones) {
        let estado = m.completada ? "✅ COMPLETADA" : `📌 ${m.progreso}/${m.objetivo}`;
        div.innerHTML += `<div class="mision-item"><b>${m.desc}</b><br>${estado} (${m.recompensa}$)</div>`;
    }
}

function renderizarLogros() {
    let div = document.getElementById('logrosList');
    if (!div) return;
    div.innerHTML = '';
    for (let l of logros) {
        let estado = l.desbloqueado ? "✅" : "🔒";
        div.innerHTML += `<div class="logro-item">${estado} ${l.nombre}</div>`;
    }
}

let audioCtx = null;
function reproducirSonido(tipo) {
    let toggle = document.getElementById('toggleMusic');
    if (toggle && !toggle.checked) return;
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    let osc = audioCtx.createOscillator();
    let gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.type = "sine";
    let freq = tipo === "cosecha" ? 800 : tipo === "agua" ? 600 : tipo === "buy" ? 400 : 300;
    osc.frequency.value = freq;
    gain.gain.value = 0.1;
    osc.start();
    gain.gain.exponentialRampToValueAtTime(0.00001, audioCtx.currentTime + 0.3);
    osc.stop(audioCtx.currentTime + 0.3);
}

// ========== DIBUJO DEL MUNDO (funciones corregidas) ==========
function dibujarTerreno() {
    push();
    rotateX(HALF_PI);
    fill(42, 110, 35);
    plane(8500, 8500);
    for (let i = -20; i <= 20; i += 3) {
        for (let j = -18; j <= 18; j += 3) {
            fill(50 + (i + j) * 0.4, 105, 42);
            push();
            translate(i * 145, 2, j * 145);
            plane(140, 140);
            pop();
        }
    }
    pop();
}

function dibujarEdificios() {
    push();
    translate(0, -55, -580);
    fill(210, 190, 160);
    box(160, 130, 140);
    fill(140, 60, 40);
    translate(0, -95, 0);
    cone(120, 85);
    pop();

    push();
    translate(-750, -65, -750);
    fill(80, 110, 230);
    box(220, 155, 220);
    fill(240, 85, 85);
    translate(0, -120, 0);
    cylinder(70, 65);
    pop();

    push();
    translate(780, -55, -340);
    fill(65);
    box(60, 130, 60);
    fill(140);
    translate(0, 30, 0);
    box(100, 15, 100);
    fill(250, 210, 40);
    translate(35, -50, 40);
    sphere(18);
    pop();
}

function dibujarCerca(x, z, rot) {
    push();
    translate(x, -48, z);
    rotateY(rot);
    fill(150, 100, 55);
    box(15, 50, 9);
    translate(0, -25, 0);
    box(60, 7, 8);
    translate(0, 30, 0);
    box(60, 7, 8);
    pop();
}

function dibujarArbol(x, z, t) {
    push();
    translate(x, -58, z);
    scale(t);
    fill(80, 50, 25);
    cylinder(25, 140);
    translate(0, -110, 0);
    fill(45, 120, 45);
    sphere(60);
    pop();
}

function dibujarRoca(x, z, t) {
    push();
    translate(x, -8, z);
    fill(100, 95, 85);
    sphere(t * 0.6);
    pop();
}

function dibujarCultivo(c) {
    push();
    translate(c.x, -5, c.z);
    noStroke();
    fill(c.regado ? "#8b5a2b" : "#a07040");
    box(125, 10, 125);
    if (c.crecimiento > 0) {
        let h = c.crecimiento / 2.2;
        translate(0, -h / 2, 0);
        let col = colorsCrop[c.tipo] || [80, 140, 80];
        fill(col[0], col[1], col[2]);
        box(20, Math.max(6, h), 20);
        if (c.crecimiento >= 100) {
            translate(0, -h / 2 - 15, 0);
            if (c.tipo === "Tomate") {
                fill(255, 50, 50);
                sphere(16);
            } else if (c.tipo === "Maiz") {
                fill(255, 235, 50);
                box(14, 35, 14);
            } else if (c.tipo === "Trigo") {
                fill(230, 200, 95);
                sphere(14);
            } else if (c.tipo === "Girasol") {
                fill(255, 210, 40);
                cylinder(13, 28);
            } else if (c.tipo === "Algodon") {
                fill(250, 250, 245);
                sphere(15);
            } else {
                fill(200, 100, 50);
                sphere(12);
            }
        }
    }
    pop();
}

function dibujarVehiculos() {
    if (tractor) dibujarTractor();
    if (cosechadora) dibujarCosechadora();
}

function dibujarTractor() {
    push();
    translate(tractor.pos.x, -42, tractor.pos.z);
    rotateY(tractor.ang + HALF_PI);
    fill(28, 85, 28);
    specularMaterial(45, 115, 45);
    box(145, 55, 90);
    fill(32, 95, 32);
    push();
    translate(80, -8, 0);
    box(60, 42, 80);
    pop();
    fill(25, 25, 25);
    push();
    translate(-40, -32, 0);
    box(75, 82, 80);
    pop();
    fill(100, 150, 210, 170);
    push();
    translate(-40, -32, 28);
    box(70, 72, 7);
    pop();
    push();
    translate(-40, -32, -28);
    box(70, 72, 7);
    pop();
    fill(20, 20, 20);
    push();
    translate(-40, -68, 0);
    box(82, 12, 85);
    pop();
    push();
    translate(108, -11, 32);
    if (lucesEncendidas && vehiculoActivo === "TRACTOR" && modo === "DRIVING") {
        emissiveMaterial(255, 210, 100);
        fill(255, 240, 170);
    } else fill(110);
    sphere(9);
    pop();
    push();
    translate(108, -11, -32);
    if (lucesEncendidas && vehiculoActivo === "TRACTOR" && modo === "DRIVING") {
        emissiveMaterial(255, 210, 100);
        fill(255, 240, 170);
    } else fill(110);
    sphere(9);
    pop();
    drawWheel(-55, 12, 62, 42, 28, tractor.ruedaRot, false);
    drawWheel(-55, 12, -62, 42, 28, tractor.ruedaRot, false);
    drawWheel(60, 12, 60, 34, 24, tractor.ruedaRot * 1.3, true, tractor.direccion);
    drawWheel(60, 12, -60, 34, 24, tractor.ruedaRot * 1.3, true, tractor.direccion);
    fill(80, 80, 85);
    push();
    translate(-30, -65, 45);
    cylinder(8, 45);
    pop();
    pop();
}

function dibujarCosechadora() {
    push();
    translate(cosechadora.pos.x, -42, cosechadora.pos.z);
    rotateY(cosechadora.ang + HALF_PI);
    fill(200, 90, 30);
    specularMaterial(210, 110, 40);
    box(180, 60, 140);
    fill(160, 70, 20);
    push();
    translate(100, -8, 0);
    box(90, 48, 110);
    pop();
    fill(40, 40, 40);
    push();
    translate(-60, -32, 0);
    box(90, 88, 90);
    pop();
    fill(120, 200, 250, 180);
    push();
    translate(-60, -32, 35);
    box(85, 78, 8);
    pop();
    push();
    translate(-60, -32, -35);
    box(85, 78, 8);
    pop();
    push();
    translate(115, -15, 0);
    rotateX(cosechadora.cuchillaRot);
    fill(180, 180, 70);
    cylinder(25, 80);
    fill(210, 140, 20);
    translate(0, 0, 40);
    sphere(12);
    translate(0, 0, -80);
    sphere(12);
    pop();
    drawWheel(-55, 12, 65, 38, 24, cosechadora.ruedaRot, false);
    drawWheel(-55, 12, -65, 38, 24, cosechadora.ruedaRot, false);
    drawWheel(75, 12, 65, 34, 20, cosechadora.ruedaRot * 1.2, true, cosechadora.direccion);
    drawWheel(75, 12, -65, 34, 20, cosechadora.ruedaRot * 1.2, true, cosechadora.direccion);
    if (lucesEncendidas && vehiculoActivo === "HARVESTER" && modo === "DRIVING") {
        push();
        translate(135, -8, 38);
        emissiveMaterial(255, 200, 70);
        sphere(8);
        pop();
        push();
        translate(135, -8, -38);
        sphere(8);
        pop();
    }
    pop();
}

function drawWheel(x, y, z, rad, ancho, rot, esDir, giro = 0) {
    push();
    translate(x, y, z);
    if (esDir) rotateY(giro);
    rotateZ(rot);
    fill(30, 30, 35);
    torus(rad, ancho * 0.35, 32, 32);
    fill(20, 20, 25);
    for (let i = 0; i < 8; i++) {
        let ang = (TWO_PI / 8) * i;
        push();
        rotateZ(ang);
        translate(rad - ancho * 0.15, 0, 0);
        box(ancho * 0.25, ancho * 0.4, ancho * 0.6);
        pop();
    }
    fill(180, 180, 195);
    cylinder(ancho * 0.5, ancho * 0.3);
    fill(160, 160, 170);
    cylinder(ancho * 0.35, ancho * 0.1);
    fill(210, 210, 220);
    for (let i = 0; i < 5; i++) {
        let ang = (TWO_PI / 5) * i;
        push();
        rotateZ(ang);
        translate(ancho * 0.22, 0, 0);
        cylinder(ancho * 0.08, ancho * 0.12);
        pop();
    }
    fill(140, 140, 155);
    cylinder(ancho * 0.15, ancho * 0.08);
    noStroke();
    pop();
}

function dibujarJugador() {
    push();
    translate(posJugador.x, -40, posJugador.z);
    rotateY(rotY);
    fill(55, 120, 210);
    box(26, 52, 20);
    push();
    translate(0, -42, 0);
    fill(245, 220, 175);
    sphere(15);
    pop();
    push();
    translate(-15, -20, 0);
    rotateZ(sin(brazoAng) * 0.9);
    box(11, 30, 9);
    pop();
    push();
    translate(15, -20, 0);
    rotateZ(-sin(brazoAng) * 0.9);
    box(11, 30, 9);
    pop();
    push();
    translate(-9, 14, 0);
    rotateX(sin(piernaAng) * 0.6);
    box(11, 30, 11);
    pop();
    push();
    translate(9, 14, 0);
    rotateX(-sin(piernaAng) * 0.6);
    box(11, 30, 11);
    pop();
    pop();
}

// Partículas
function crearHumo(x, z) {
    particulas.push({ x: x + random(-10, 10), y: -75, z: z + random(-10, 10), vy: -1.2, vida: 160, col: [70, 70, 75] });
}
function crearEfectoAgua(x, z) {
    for (let i = 0; i < 15; i++) {
        particulas.push({ x: x + random(-60, 60), y: -25, z: z + random(-60, 60), vy: -1.5, vida: 180, col: [80, 200, 255] });
    }
}
function crearEfectoCosecha(x, z) {
    for (let i = 0; i < 12; i++) {
        particulas.push({ x: x + random(-50, 50), y: -28, z: z + random(-50, 50), vy: -0.9, vida: 130, col: [230, 190, 70] });
    }
}
function actualizarParticulas() {
    noStroke();
    for (let i = particulas.length - 1; i >= 0; i--) {
        let p = particulas[i];
        p.y += p.vy;
        p.vida -= 7;
        push();
        translate(p.x, p.y, p.z);
        fill(p.col[0], p.col[1], p.col[2], p.vida);
        sphere(4.5);
        pop();
        if (p.vida <= 0) particulas.splice(i, 1);
    }
}

// Minimapa
let ctxMini;
function dibujarMinimapa() {
    if (!ctxMini) {
        let canvas = document.getElementById('minimapa');
        if (canvas) ctxMini = canvas.getContext('2d');
        else return;
    }
    let size = 150;
    ctxMini.fillStyle = "#2a5a2a";
    ctxMini.fillRect(0, 0, size, size);
    for (let c of cultivos) {
        let mx = map(c.x, -1300, 1300, 5, size - 5);
        let mz = map(c.z, -1100, 1100, size - 5, 5);
        if (c.crecimiento > 0) ctxMini.fillStyle = "#8B4513";
        else ctxMini.fillStyle = "#654321";
        ctxMini.fillRect(mx - 2, mz - 2, 4, 4);
    }
    let px = modo === "WALKING" ? posJugador.x : vehiculoActual.pos.x;
    let pz = modo === "WALKING" ? posJugador.z : vehiculoActual.pos.z;
    let mxp = map(px, -1300, 1300, 5, size - 5);
    let mzp = map(pz, -1100, 1100, size - 5, 5);
    ctxMini.fillStyle = "#ff0";
    ctxMini.beginPath();
    ctxMini.arc(mxp, mzp, 4, 0, 2 * PI);
    ctxMini.fill();
    ctxMini.fillStyle = "#88f";
    let mxm = map(MERCADO.x, -1300, 1300, 5, size - 5);
    let mzm = map(MERCADO.z, -1100, 1100, size - 5, 5);
    ctxMini.fillRect(mxm - 3, mzm - 3, 6, 6);
    ctxMini.fillStyle = "#f88";
    let mxg = map(GASOLINERA.x, -1300, 1300, 5, size - 5);
    let mzg = map(GASOLINERA.z, -1100, 1100, size - 5, 5);
    ctxMini.fillRect(mxg - 3, mzg - 3, 6, 6);
}

// ========== CÁMARA, CONTROLES, DRAW ==========
function manejarCamara() {
    if (document.pointerLockElement) {
        rotY -= movedX * 0.0028;
        rotX = constrain(rotX - movedY * 0.0028, -0.7, 0.6);
    }
    let objetivo = modo === "WALKING" ? posJugador : vehiculoActual.pos;
    let yOff = modo === "WALKING" ? -115 : -165;
    let cx = objetivo.x - sin(rotY) * zoomCam;
    let cz = objetivo.z - cos(rotY) * zoomCam;
    let cy = objetivo.y + yOff + rotX * 200;
    camera(cx, cy, cz, objetivo.x, objetivo.y - 40, objetivo.z, 0, 1, 0);
}

function manejarControles() {
    if (keyIsDown(88)) zoomCam = constrain(zoomCam - 6, 300, 1200);
    if (keyIsDown(90)) zoomCam = constrain(zoomCam + 6, 300, 1200);
    if (keyIsDown(49)) { semillaActual = "Tomate"; actualizarSemillaUI(); mostrarMensaje("🌱 Tomate", 600); }
    if (keyIsDown(50)) { semillaActual = "Maiz"; actualizarSemillaUI(); mostrarMensaje("🌽 Maiz", 600); }
    if (keyIsDown(51)) { semillaActual = "Trigo"; actualizarSemillaUI(); mostrarMensaje("🌾 Trigo", 600); }
    if (keyIsDown(52)) { semillaActual = "Girasol"; actualizarSemillaUI(); mostrarMensaje("🌻 Girasol", 600); }
    if (keyIsDown(53)) { semillaActual = "Algodon"; actualizarSemillaUI(); mostrarMensaje("🌿 Algodón", 600); }
    if (keyIsDown(54)) { semillaActual = "Fresa"; actualizarSemillaUI(); mostrarMensaje("🍓 Fresa", 600); }
    if (keyIsDown(55)) { semillaActual = "Zanahoria"; actualizarSemillaUI(); mostrarMensaje("🥕 Zanahoria", 600); }
    if (keyIsDown(56)) { semillaActual = "Papa"; actualizarSemillaUI(); mostrarMensaje("🥔 Papa", 600); }
    if (keyIsDown(57)) { semillaActual = "Cebolla"; actualizarSemillaUI(); mostrarMensaje("🧅 Cebolla", 600); }
    if (keyIsDown(81) && frameCount % 25 === 0 && modo === "DRIVING") {
        if (vehiculoActivo === "TRACTOR") {
            vehiculoActivo = "HARVESTER";
            vehiculoActual = cosechadora;
            mostrarMensaje("🌾 COSECHADORA", 1000);
        } else {
            vehiculoActivo = "TRACTOR";
            vehiculoActual = tractor;
            mostrarMensaje("🚜 TRACTOR", 1000);
        }
        actualizarTextoVehiculo();
    }
    caminando = false;
    if (modo === "WALKING") {
        let vel = 6.2;
        if (keyIsDown(87)) { posJugador.x += sin(rotY) * vel; posJugador.z += cos(rotY) * vel; caminando = true; }
        if (keyIsDown(83)) { posJugador.x -= sin(rotY) * vel; posJugador.z -= cos(rotY) * vel; caminando = true; }
        if (keyIsDown(65)) { posJugador.x += sin(rotY + HALF_PI) * vel; posJugador.z += cos(rotY + HALF_PI) * vel; caminando = true; }
        if (keyIsDown(68)) { posJugador.x -= sin(rotY + HALF_PI) * vel; posJugador.z -= cos(rotY + HALF_PI) * vel; caminando = true; }
    } else if (vehiculoActual) {
        let moviendo = false;
        let spd = vehiculoActual.velocidad;
        let rev = spd * 0.65;
        if (vehiculoActual.combustible > 0) {
            if (keyIsDown(87)) {
                vehiculoActual.pos.x -= sin(vehiculoActual.ang) * spd;
                vehiculoActual.pos.z -= cos(vehiculoActual.ang) * spd;
                vehiculoActual.ruedaRot -= 0.28;
                vehiculoActual.combustible -= 0.045;
                moviendo = true;
            }
            if (keyIsDown(83)) {
                vehiculoActual.pos.x += sin(vehiculoActual.ang) * rev;
                vehiculoActual.pos.z += cos(vehiculoActual.ang) * rev;
                vehiculoActual.ruedaRot += 0.18;
                vehiculoActual.combustible -= 0.04;
                moviendo = true;
            }
            if (keyIsDown(65)) {
                vehiculoActual.ang += 0.045;
                vehiculoActual.direccion = lerp(vehiculoActual.direccion, 0.6, 0.25);
            } else if (keyIsDown(68)) {
                vehiculoActual.ang -= 0.045;
                vehiculoActual.direccion = lerp(vehiculoActual.direccion, -0.6, 0.25);
            } else {
                vehiculoActual.direccion = lerp(vehiculoActual.direccion, 0, 0.2);
            }
            vehiculoActual.combustible = max(0, vehiculoActual.combustible);
        }
        if (moviendo && frameCount % 2 === 0) crearHumo(vehiculoActual.pos.x, vehiculoActual.pos.z);
        document.getElementById('fuel').innerText = Math.floor(vehiculoActual.combustible);
    }
}

function keyPressed() {
    if (!gameActive) return;
    if (keyCode === 69) {
        let dT = dist(posJugador.x, posJugador.z, tractor.pos.x, tractor.pos.z);
        let dC = dist(posJugador.x, posJugador.z, cosechadora.pos.x, cosechadora.pos.z);
        let menor = min(dT, dC);
        if (modo === "WALKING" && menor < 150) {
            if (menor === dT) { vehiculoActivo = "TRACTOR"; vehiculoActual = tractor; }
            else { vehiculoActivo = "HARVESTER"; vehiculoActual = cosechadora; }
            modo = "DRIVING";
            actualizarTextoVehiculo();
            mostrarMensaje(`🚜 Conduciendo ${vehiculoActivo === "TRACTOR" ? "Tractor" : "Cosechadora"}`, 1500);
        } else if (modo === "DRIVING") {
            modo = "WALKING";
            posJugador.set(vehiculoActual.pos.x + 80, 0, vehiculoActual.pos.z + 80);
            mostrarMensaje("🧑‍🌾 Modo caminata", 1000);
        }
    }
    if (keyCode === 76) { lucesEncendidas = !lucesEncendidas; mostrarMensaje(lucesEncendidas ? "💡 Faros ON" : "🌙 Faros OFF", 1000); }
    if (modo === "DRIVING" && vehiculoActual) {
        if (keyCode === 82) {
            let regado = false;
            for (let c of cultivos) {
                if (dist(vehiculoActual.pos.x, vehiculoActual.pos.z, c.x, c.z) < 160 && c.crecimiento > 0 && !c.regado) {
                    c.regado = true;
                    crearEfectoAgua(c.x, c.z);
                    regado = true;
                    actualizarMision("regar");
                }
            }
            if (regado) reproducirSonido("agua");
            mostrarMensaje(regado ? "💧 Cultivos regados" : "❌ No hay cultivos para regar", 1500);
        }
        if (keyCode === 67) {
            let cosechado = false;
            let bonus = vehiculoActivo === "HARVESTER" ? 2 : 1;
            let rango = vehiculoActivo === "HARVESTER" ? 200 : 160;
            let multRadio = 1 + (mejoras.radioCosecha.nivel > 0 ? mejoras.radioCosecha.valor[mejoras.radioCosecha.nivel - 1] : 1);
            rango *= multRadio;
            for (let c of cultivos) {
                if (dist(vehiculoActual.pos.x, vehiculoActual.pos.z, c.x, c.z) < rango && c.crecimiento >= 100) {
                    if (inventarioCosechas + bonus <= inventarioMax) {
                        inventarioCosechas += bonus;
                        c.crecimiento = 0;
                        c.regado = false;
                        c.tipo = "none";
                        cosechado = true;
                        agregarXP(5);
                        actualizarMision("cosecha", bonus);
                        if (vehiculoActivo === "HARVESTER") crearEfectoCosecha(c.x, c.z);
                    } else {
                        mostrarMensaje("❌ Inventario lleno. Vende antes de seguir cosechando.", 1500);
                        break;
                    }
                }
            }
            if (cosechado) { reproducirSonido("cosecha"); mostrarMensaje(`🌾 Cosechado! (+${bonus} unidad)`, 1200); }
            else mostrarMensaje("❌ Sin cultivos maduros cerca", 1200);
            actualizarUI();
        }
    }
}

function mousePressed() {
    if (!gameActive) return;
    if (modo === "DRIVING" && vehiculoActivo === "TRACTOR" && vehiculoActual) {
        if (!document.pointerLockElement) { document.body.requestPointerLock(); return; }
        for (let c of cultivos) {
            if (dist(vehiculoActual.pos.x, vehiculoActual.pos.z, c.x, c.z) < 160 && c.tipo === "none") {
                let cant = semillasInventario[semillaActual];
                if (cant > 0) {
                    semillasInventario[semillaActual]--;
                    c.tipo = semillaActual;
                    c.crecimiento = 5;
                    c.regado = false;
                    actualizarUI();
                    renderizarMercadoSemillas();
                    mostrarMensaje(`🌱 Sembraste ${semillaActual} (te quedan ${semillasInventario[semillaActual]})`, 1500);
                    return;
                } else {
                    mostrarMensaje(`❌ No tienes semillas de ${semillaActual}. Cómpralas en el Mercado de Semillas`, 2000);
                    return;
                }
            }
        }
    }
}

function verificarInteracciones() {
    let pos = modo === "WALKING" ? posJugador : vehiculoActual.pos;
    if (dist(pos.x, pos.z, MERCADO.x, MERCADO.z) < 180 && inventarioCosechas > 0) {
        let precio = marketPrices[semillaActual];
        let ganancia = inventarioCosechas * precio;
        dinero += ganancia;
        actualizarMision("vender", inventarioCosechas);
        inventarioCosechas = 0;
        actualizarUI();
        mostrarMensaje(`💰 Vendiste por $${ganancia}! ($${precio}/ud)`, 2000);
        reproducirSonido("buy");
    }
    if (vehiculoActual && dist(pos.x, pos.z, GASOLINERA.x, GASOLINERA.z) < 140 && vehiculoActual.combustible < 100 && dinero > 0) {
        let maxComb = 100 + (mejoras.capacidadCombustible.nivel > 0 ? mejoras.capacidadCombustible.valor[mejoras.capacidadCombustible.nivel - 1] * 20 : 0);
        let necesario = min(maxComb - vehiculoActual.combustible, 30);
        let coste = necesario * 0.65;
        if (dinero >= coste) {
            dinero -= coste;
            vehiculoActual.combustible = min(maxComb, vehiculoActual.combustible + necesario);
            actualizarUI();
            mostrarMensaje(`⛽ +${necesario}% gasolina ($${coste.toFixed(0)})`, 1500);
        } else if (dinero > 3) {
            vehiculoActual.combustible += 8;
            dinero -= 2;
            actualizarUI();
            mostrarMensaje("⛽ Carga pequeña", 1000);
        }
    }
}

function mostrarTutorial() {
    if (tutorialMostrado) return;
    tutorialMostrado = true;
    let tutorialDiv = document.getElementById('tutorialOverlay');
    if (tutorialDiv) tutorialDiv.style.display = 'flex';
}

function iniciarJuego() {
    if (gameActive) return;
    gameActive = true;
    document.getElementById('menuOverlay').style.display = 'none';
    document.getElementById('gameUI').style.display = 'block';
    document.getElementById('crosshair').style.display = 'block';
    document.getElementById('weatherIcon').style.display = 'block';
    document.getElementById('vehiclePanel').style.display = 'flex';
    document.body.requestPointerLock();
    mostrarMensaje("🌾 ¡Bienvenido! Presiona E para subir a un vehículo", 3500);
    mostrarTutorial();

    // Pantalla completa automática si está activada en configuración
    let autoFull = document.getElementById('toggleFullscreenAuto');
    if (autoFull && autoFull.checked) {
        if (document.documentElement.requestFullscreen) {
            document.documentElement.requestFullscreen();
        }
    }
}

// ========== SETUP ==========
function setup() {
    createCanvas(windowWidth, windowHeight, WEBGL);
    setAttributes('antialias', true);

    posJugador = createVector(180, 0, 480);
    tractor = { pos: createVector(260, 0, 280), ang: 0, combustible: 100, ruedaRot: 0, direccion: 0, velocidad: 8.2 };
    cosechadora = { pos: createVector(180, 0, 520), ang: 0, combustible: 100, ruedaRot: 0, direccion: 0, cuchillaRot: 0, velocidad: 7.5 };
    vehiculoActual = tractor;

    for (let i = -9; i <= 9; i++) {
        for (let j = -7; j <= 7; j++) {
            cultivos.push({ x: i * 130, z: j * 140 + 80, crecimiento: 0, regado: false, tipo: "none" });
        }
    }
    for (let i = 0; i < 180; i++) {
        let a = random(TWO_PI);
        let r = random(950, 3600);
        arboles.push({ x: cos(a) * r, z: sin(a) * r, tam: random(0.8, 1.4) });
    }
    for (let i = 0; i < 80; i++) {
        let a = random(TWO_PI);
        let r = random(900, 3500);
        rocas.push({ x: cos(a) * r, z: sin(a) * r, tam: random(10, 25) });
    }
    for (let i = -950; i <= 950; i += 100) {
        cercas.push({ x: i, z: -920, rot: 0 }, { x: i, z: 880, rot: 0 }, { x: -950, z: i, rot: HALF_PI }, { x: 950, z: i, rot: HALF_PI });
    }

    actualizarUI();
    aplicarMejoras();
    renderizarTienda();
    renderizarMisiones();
    renderizarLogros();
    renderizarMercadoSemillas();

    // Eventos
    document.getElementById('startButton').onclick = iniciarJuego;
    document.getElementById('configButton').onclick = () => {
        let p = document.getElementById('configPanel');
        p.style.display = p.style.display === 'none' ? 'block' : 'none';
    };
    document.getElementById('closeConfig').onclick = () => document.getElementById('configPanel').style.display = 'none';
    document.getElementById('toggleFPS').onchange = (e) => document.getElementById('fpsCounter').style.display = e.target.checked ? 'block' : 'none';
    document.getElementById('closeTutorial').onclick = () => document.getElementById('tutorialOverlay').style.display = 'none';
    document.getElementById('fullscreenNowBtn').onclick = () => {
        if (document.documentElement.requestFullscreen) {
            document.documentElement.requestFullscreen();
        }
    };
    document.getElementById('btnTractor').onclick = () => { if (modo === "DRIVING") { vehiculoActivo = "TRACTOR"; vehiculoActual = tractor; actualizarTextoVehiculo(); mostrarMensaje("🚜 TRACTOR", 1000); } };
    document.getElementById('btnHarvester').onclick = () => { if (modo === "DRIVING") { vehiculoActivo = "HARVESTER"; vehiculoActual = cosechadora; actualizarTextoVehiculo(); mostrarMensaje("🌾 COSECHADORA", 1000); } };
    document.getElementById('openShop').onclick = () => { document.getElementById('panelTienda').style.display = 'block'; renderizarTienda(); };
    document.getElementById('openMissions').onclick = () => { document.getElementById('panelMisiones').style.display = 'block'; renderizarMisiones(); };
    document.getElementById('openSeedMarket').onclick = () => { document.getElementById('panelSeedMarket').style.display = 'block'; renderizarMercadoSemillas(); };
    document.getElementById('closeShop').onclick = () => document.getElementById('panelTienda').style.display = 'none';
    document.getElementById('closeMissions').onclick = () => document.getElementById('panelMisiones').style.display = 'none';
    document.getElementById('closeSeedMarket').onclick = () => document.getElementById('panelSeedMarket').style.display = 'none';

    setInterval(() => { if (gameActive) reiniciarMisionesDiarias(); }, 120000);
    setInterval(() => {
        if (gameActive) {
            for (let k in marketPrices) marketPrices[k] = Math.max(15, Math.floor(sellPrice[k] * random(0.85, 1.15)));
            mostrarMensaje("📊 ¡Precios actualizados!", 2000);
        }
    }, 35000);
}

// ========== DRAW PRINCIPAL ==========
function draw() {
    if (!gameActive) return;

    tiempoMundo += 0.003;
    if (frameCount % 5400 === 0) {
        estacion = (estacion + 1) % 4;
        document.getElementById('seasonText').innerHTML = estaciones[estacion];
        if (estacion === 3) clima = 2;
    }
    if (frameCount % 2800 === 0) {
        clima = floor(random(0, 4));
        if (estacion === 3 && clima === 1) clima = 2;
        document.getElementById('weatherText').innerHTML = climasTexto[clima];
        document.getElementById('weatherIcon').innerHTML = iconosClima[clima];
    }
    let intensidadSol = (sin(tiempoMundo) + 1) / 2;
    let cielo = lerpColor(color(30, 40, 75), color(135, 206, 235), intensidadSol);
    if (estacion === 3) cielo = lerpColor(color(55, 65, 90), color(180, 200, 230), intensidadSol);
    background(cielo);
    directionalLight(255, 240, 220, -sin(tiempoMundo) * 800, cos(tiempoMundo) * 600 + 400, -cos(tiempoMundo) * 800);
    ambientLight(80 + intensidadSol * 40, 70 + intensidadSol * 30, 100 + intensidadSol * 20);
    if (lucesEncendidas && modo === "DRIVING" && vehiculoActual) {
        let fx = -sin(vehiculoActual.ang);
        let fz = -cos(vehiculoActual.ang);
        spotLight(250, 240, 180, vehiculoActual.pos.x + fx * 80, -30, vehiculoActual.pos.z + fz * 80, fx, 0.2, fz, PI / 2.5, 20);
    }
    manejarCamara();
    manejarControles();

    for (let c of cultivos) {
        if (c.tipo !== "none" && c.crecimiento > 0 && c.crecimiento < 100) {
            let bE = estacion === 0 ? 1.2 : estacion === 1 ? 1.4 : estacion === 2 ? 0.9 : 0.6;
            let bA = c.regado ? 1.4 : 1;
            let bC = clima === 1 ? 1.2 : clima === 3 ? 0.8 : 1;
            c.crecimiento = min(100, c.crecimiento + growthSpeed[c.tipo] * bE * bA * bC);
            if (c.regado && frameCount % 120 === 0) c.regado = false;
        }
    }

    if (clima === 1 && frameCount % 2 === 0) lluvia.push({ x: random(-width, width), y: random(-100, 0), z: random(-800, 800), vida: 255 });
    if (estacion === 3 && clima !== 1 && frameCount % 3 === 0) nieve.push({ x: random(-width, width), y: random(-80, 0), z: random(-800, 800), vida: 200 });

    dibujarTerreno();
    dibujarEdificios();
    for (let f of cercas) dibujarCerca(f.x, f.z, f.rot);
    for (let a of arboles) dibujarArbol(a.x, a.z, a.tam);
    for (let r of rocas) dibujarRoca(r.x, r.z, r.tam);
    for (let c of cultivos) dibujarCultivo(c);
    dibujarVehiculos();
    if (modo === "WALKING") dibujarJugador();

    push();
    noStroke();
    for (let i = lluvia.length - 1; i >= 0; i--) {
        let r = lluvia[i];
        push();
        translate(r.x, r.y, r.z);
        fill(180, 220, 255, r.vida);
        sphere(2);
        pop();
        r.y += 10;
        r.vida -= 8;
        if (r.vida <= 0 || r.y > 250) lluvia.splice(i, 1);
    }
    for (let i = nieve.length - 1; i >= 0; i--) {
        let s = nieve[i];
        push();
        translate(s.x, s.y, s.z);
        fill(255, 255, 255, s.vida);
        sphere(3);
        pop();
        s.y += 3.5;
        s.x += random(-1, 1);
        s.vida -= 5;
        if (s.vida <= 0 || s.y > 180) nieve.splice(i, 1);
    }
    pop();

    actualizarParticulas();
    verificarInteracciones();

    if (modo === "WALKING" && caminando) {
        brazoAng += 0.25;
        piernaAng += 0.25;
    } else {
        brazoAng = lerp(brazoAng, 0, 0.1);
        piernaAng = lerp(piernaAng, 0, 0.1);
    }
    if (cosechadora && vehiculoActivo === "HARVESTER" && modo === "DRIVING") cosechadora.cuchillaRot += 0.3;
    else if (cosechadora) cosechadora.cuchillaRot = lerp(cosechadora.cuchillaRot, 0, 0.1);

    if (frameCount % 30 === 0) document.getElementById('fpsCounter').innerHTML = `FPS: ${Math.round(frameRate())}`;
    dibujarMinimapa();
}

function windowResized() {
    resizeCanvas(windowWidth, windowHeight);
}

// Exponer funciones globales para los botones HTML
window.comprarMejora = comprarMejora;
window.comprarSemillas = comprarSemillas;
window.setup = setup;
window.draw = draw;
window.keyPressed = keyPressed;
window.mousePressed = mousePressed;
window.windowResized = windowResized;