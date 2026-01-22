/*
    pescaria de MAC0420/MAC5744 - Pescaria

    Nome: Agnaldo Nunes de Oliveira
    NUSP: 11221946
 */

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const AREIA_ALT = 0.10; // Altura da praia
let jogoPausado = true;

function desenharFundo() {
    // Mar
    ctx.fillStyle = '#87CEEB';
    ctx.fillRect(0, 0, canvas.width, canvas.height * (1 - AREIA_ALT));

    // Praia
    ctx.fillStyle = '#F4A460';
    ctx.fillRect(0, canvas.height * (1 - AREIA_ALT), canvas.width, canvas.height * AREIA_ALT);
}

// Arpão
let arpaoX = canvas.width / 2;

function desenharArpao() {
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.moveTo(arpaoX, canvas.height * (1 - AREIA_ALT));
    ctx.lineTo(arpaoX - 10, canvas.height);
    ctx.lineTo(arpaoX + 10, canvas.height);
    ctx.fill();
}

function moverArpao(direcao) {
    const passo = 10;
    if (direcao === 'esquerda') arpaoX -= passo;
    if (direcao === 'direita') arpaoX += passo;
    arpaoX = Math.max(0, Math.min(arpaoX, canvas.width));
}

// Bolhas
let bolhas = [];

function atirarBolha() {
    bolhas.push({ x: arpaoX, y: canvas.height * (1 - AREIA_ALT), raio: 5 });
}

function atualizarBolhas() {
    bolhas.forEach((bolha, index) => {
        bolha.y -= 5;
        if (bolha.y < 0) bolhas.splice(index, 1);
    });
}

function desenharBolhas() {
    ctx.fillStyle = '#ADD8E6';
    bolhas.forEach(bolha => {
        ctx.beginPath();
        ctx.arc(bolha.x, bolha.y, bolha.raio, 0, Math.PI * 2);
        ctx.fill();
    });
}

// Peixes
let peixes = [];

function inicializarPeixes(n) {
    for (let i = 0; i < n; i++) {
        criarPeixe();
    }
}

function criarPeixe() {
    let speedFactor = document.getElementById('speedControl').value;
    let verticesOptions = [4, 8, 16]; // Opções para o número de vértices
    let vertices = verticesOptions[Math.floor(Math.random() * verticesOptions.length)]; // Escolhe aleatoriamente entre 4, 8 ou 16 vértices
    peixes.push({
        x: Math.random() * canvas.width,
        y: Math.random() * (canvas.height * (1 - AREIA_ALT)),
        vx: ((Math.random() - 0.5) * 4) * speedFactor,
        vy: ((Math.random() - 0.5) * 4) * speedFactor,
        raio: 20 + Math.random() * 10,
        cor: `#${Math.floor(Math.random() * 16777215).toString(16)}`,
        vertices: vertices
    });
}

function atualizarPeixes() {
    peixes.forEach(peixe => {
        peixe.x += peixe.vx;
        peixe.y += peixe.vy;
        if (peixe.x <= 0 || peixe.x >= canvas.width) peixe.vx *= -1;
        if (peixe.y <= 0 || peixe.y >= canvas.height * (1 - AREIA_ALT)) peixe.vy *= -1;
    });
}

function desenharPeixes() {
    peixes.forEach(peixe => {
        desenharPeixe(peixe);
    });
}

function desenharPeixe(peixe) {
    ctx.beginPath();
    const angleStep = (Math.PI * 2) / peixe.vertices; // Cálculo do ângulo entre os vértices

    for (let i = 0; i < peixe.vertices; i++) {
        // Cálculo da posição x e y de cada vértice
        const x = peixe.x + peixe.raio * Math.cos(i * angleStep);
        const y = peixe.y + peixe.raio * Math.sin(i * angleStep);
        if (i === 0) {
            ctx.moveTo(x, y);
        } else {
            ctx.lineTo(x, y);
        }
    }

    ctx.closePath();
    ctx.fillStyle = peixe.cor;
    ctx.fill();
}

function ajustarVelocidadePeixes() {
    let speedFactor = document.getElementById('speedControl').value;
    peixes.forEach(peixe => {
        peixe.vx = ((Math.random() - 0.5) * 4) * speedFactor;
        peixe.vy = ((Math.random() - 0.5) * 4) * speedFactor;
    });
}

// Jogo

function verificarColisoes() {
    bolhas.forEach((bolha, indexBolha) => {
        peixes.forEach((peixe, indexPeixe) => {
            let dx = bolha.x - peixe.x;
            let dy = bolha.y - peixe.y;
            if (Math.sqrt(dx * dx + dy * dy) < bolha.raio + peixe.raio) {
                peixes.splice(indexPeixe, 1);
                bolhas.splice(indexBolha, 1);
            }
        });
    });
}

function loopJogo() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    desenharFundo();
    desenharArpao();
    desenharPeixes();
    desenharBolhas();
    if (!jogoPausado) {
        atualizarPeixes();
        atualizarBolhas();
        verificarColisoes();
    }
    requestAnimationFrame(loopJogo);
}

// Outros (Eventos e inicialização)



document.addEventListener('keydown', (event) => {
    if(!jogoPausado){
    if (event.key === 'a') moverArpao('esquerda');
    if (event.key === 'd') moverArpao('direita');
    if (event.key === 's') atirarBolha();
    }
});

window.addEventListener('mousemove', (event) => {
    if(!jogoPausado){
    const mouseX = event.clientX - canvas.getBoundingClientRect().left;
    
    // Define a posição do arpão como a posição X do mouse
    arpaoX = mouseX;
    }
});

gameCanvas.addEventListener('click', () => {
    if(!jogoPausado)
     atirarBolha();  
});


document.addEventListener('DOMContentLoaded', () => {
    inicializarPeixes(5); // Cria 5 peixes iniciais
    loopJogo(); // Inicia o loop do jogo

    setInterval(() => {
        if (!jogoPausado) {
            if (peixes.length < 50) //evita adicionar peixes infinitamente
            criarPeixe(); // Adiciona um novo peixe periodicamente
        }
    }, 1000);
});

document.getElementById('playPauseButton').addEventListener('click', () => {
    if(!jogoPausado)
    document.getElementById("my_audio").pause();
    else
    document.getElementById("my_audio").play();
    jogoPausado = !jogoPausado;    
    document.getElementById('playPauseButton').textContent = jogoPausado ? 'Jogar' : 'Pausar';
});

document.getElementById('playPassButton').addEventListener('click', () => {
    if(jogoPausado) {
        atualizarPeixes();
        atualizarBolhas();
        verificarColisoes();
    }
});

//tocar música

window.onload=function(){
    document.getElementById("my_audio").play();
  }

window.addEventListener('resize', () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    desenharFundo(); // Redesenha o fundo ao redimensionar
});

document.getElementById('speedControl').addEventListener('input', ajustarVelocidadePeixes);

function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    desenharFundo(); //
}

resize();
loopJogo(); 