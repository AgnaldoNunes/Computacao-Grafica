
/*
Nome: Agnaldo Nunes de Oliveira
NUSP: 11221946
*/

// Constantes do inseticida
const BICO_INSETICIDA = 0.075;
const LAR_INSETICIDA = 0.05;
const ALT_MIN_INSETICIDA = 0.25;
const ALT_MAX_INSETICIDA = 0.75;
const ANG_MIN_INSETICIDA = -35;
const ANG_MAX_INSETICIDA = 75;
const COR_INSETICIDA_BASE = [0, 0.7, 0.9, 1];
const COR_INSETICIDA_PARAFUSO = [0, 0.2, 0.5, 1];
const COR_INSETICIDA_BICO = [0, 0.8, 1, 1];
const ALT_PASSO = 0.02;
const ANG_PASSO = 2;
let inseticidaX = 0.01; // Posição inicial do inseticida no eixo X
let inseticidaY = 0; // Posição inicial do inseticida no eixo Y

// Constantes do tiro
const TIRO_VX = 0.01;
const TIRO_VY = 0.01;
const COR_TIRO = [0, 0, 0, 1];
const G = -0.05;
const FATOR_VELOCIDADE_TIRO = 8;

//Constantes do mosquito
const ALT_DENGUE = 0.05;
const LAR_DENGUE = 0.05;
const MAX_VEL_DENGUE = 0.01;
const COR_DENGUE = [0.5, 0.3, 0.2, 1];
const BORDA = 0.15;

// Variáveis globais
let canvas;
let isPaused = false;
let simulationInterval;
let simulationSpeed = 3;
let inseticidaAltura = (ALT_MIN_INSETICIDA + ALT_MAX_INSETICIDA) / 2;
let inseticidaAngulo = 0;
let gl;
let program;
let tiro = null;
let mosquitos = [];

// Vertex shader para mosquitos
const vertexShaderSource = `
    attribute vec2 a_position;
    attribute vec2 a_mosquito_position;
    uniform vec2 u_size;
    uniform float u_rotation;
    void main() {
        vec2 rotatedPosition = vec2(
            a_position.x * cos(u_rotation) - a_position.y * sin(u_rotation),
            a_position.x * sin(u_rotation) + a_position.y * cos(u_rotation)
        );
        vec2 position = (rotatedPosition * u_size) + a_mosquito_position;
        gl_Position = vec4(position, 0.0, 1.0);
    }
`;

// Fragment shader para mosquitos
const fragmentShaderSource = `
    precision mediump float;
    uniform vec4 u_color;
    void main() {
        gl_FragColor = u_color;
    }
`;
// Vertex shader para inseticida e tiro
const vertexShaderSourceInseticida = `
    attribute vec2 a_position;
    void main() {
        gl_Position = vec4(a_position, 0.0, 1.0);
        gl_PointSize = 10.0;
    }
`;

// Fragment shader para inseticida e tiro
const fragmentShaderSourceInseticida = `
    precision mediump float;
    uniform vec4 u_color;
    void main() {
        gl_FragColor = u_color;
    }
`;

/**
 * Compila um shader.
 * @param {WebGLRenderingContext} gl - O contexto WebGL.
 * @param {number} type - O tipo de shader (gl.VERTEX_SHADER ou gl.FRAGMENT_SHADER).
 * @param {string} source - O código-fonte do shader.
 * @returns {WebGLShader} O shader compilado.
 */
function compileShader(gl, type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        console.error('Erro ao compilar o shader:', gl.getShaderInfoLog(shader));
        gl.deleteShader(shader);
        return null;
    }
    return shader;
}

/**
 * Inicializa o WebGL.
 * Cria o contexto WebGL, compila os shaders e configura os atributos e uniformes.
 */
function initWebGL() {
    canvas = document.getElementById('glcanvas');
    gl = canvas.getContext('webgl');
    if (!gl) {
        console.error('Não foi possível inicializar o WebGL');
        return;
    }

    const vertexShader = compileShader(gl, gl.VERTEX_SHADER, vertexShaderSource);
    const fragmentShader = compileShader(gl, gl.FRAGMENT_SHADER, fragmentShaderSource);

    program = gl.createProgram();
    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        console.error('Erro ao vincular o programa:', gl.getProgramInfoLog(program));
        return;
    }

    gl.useProgram(program);

    // Obtem a localização dos atributos e uniformes
    const positionAttributeLocation = gl.getAttribLocation(program, 'a_position');
    const sizeUniformLocation = gl.getUniformLocation(program, 'u_size');
    const colorUniformLocation = gl.getUniformLocation(program, 'u_color');

    // Define os valores padrão para os uniformes
    gl.uniform2fv(sizeUniformLocation, [1, 1]); // Tamanho padrão (1, 1)
    gl.uniform4fv(colorUniformLocation, [1, 1, 1, 1]); // Cor padrão (branco)

    // Habilita o atributo de posição
    gl.enableVertexAttribArray(positionAttributeLocation);

    // Compilação dos shaders para o inseticida e o tiro
    const vertexShaderInseticida = compileShader(gl, gl.VERTEX_SHADER, vertexShaderSourceInseticida);
    const fragmentShaderInseticida = compileShader(gl, gl.FRAGMENT_SHADER, fragmentShaderSourceInseticida);

    programInseticida = gl.createProgram();
    gl.attachShader(programInseticida, vertexShaderInseticida);
    gl.attachShader(programInseticida, fragmentShaderInseticida);
    gl.linkProgram(programInseticida);

    if (!gl.getProgramParameter(programInseticida, gl.LINK_STATUS)) {
        console.error('Erro ao vincular o programa do inseticida:', gl.getProgramInfoLog(programInseticida));
        return;
    }

    gl.clearColor(0.5, 0.5, 0.5, 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT);
}

/**
 * Cria um buffer.
 * @param {WebGLRenderingContext} gl - O contexto WebGL.
 * @param {Array} data - Os dados do buffer.
 * @returns {WebGLBuffer} O buffer criado.
 */
function createBuffer(gl, data) {
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    return buffer;
}

/**
 * Desenha o inseticida.
 * Renderiza o inseticida usando WebGL.
 */
function drawInseticida() {
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    const basePositions = [
        inseticidaX, inseticidaY,
        inseticidaX + LAR_INSETICIDA, inseticidaY,
        inseticidaX + LAR_INSETICIDA, inseticidaY + inseticidaAltura,
        inseticidaX, inseticidaY + inseticidaAltura,
    ];

    const parafusoPositions = [
        inseticidaX + LAR_INSETICIDA / 2 - LAR_INSETICIDA / 4, inseticidaY + inseticidaAltura - LAR_INSETICIDA / 4,
        inseticidaX + LAR_INSETICIDA / 2 + LAR_INSETICIDA / 4, inseticidaY + inseticidaAltura - LAR_INSETICIDA / 4,
        inseticidaX + LAR_INSETICIDA / 2 + LAR_INSETICIDA / 4, inseticidaY + inseticidaAltura + LAR_INSETICIDA / 4,
        inseticidaX + LAR_INSETICIDA / 2, inseticidaY + inseticidaAltura + LAR_INSETICIDA / 2,
        inseticidaX + LAR_INSETICIDA / 2 - LAR_INSETICIDA / 4, inseticidaY + inseticidaAltura + LAR_INSETICIDA / 4,
        inseticidaX + LAR_INSETICIDA / 2 - LAR_INSETICIDA / 4, inseticidaY + inseticidaAltura,
    ];

    const bicoPositions = [
        inseticidaX + LAR_INSETICIDA / 2,
        inseticidaY + inseticidaAltura,
        inseticidaX + LAR_INSETICIDA / 2 + BICO_INSETICIDA * Math.cos((inseticidaAngulo + 20) * Math.PI / 180),
        inseticidaY + inseticidaAltura + BICO_INSETICIDA * Math.sin((inseticidaAngulo + 20) * Math.PI / 180),
        inseticidaX + LAR_INSETICIDA / 2 + BICO_INSETICIDA * Math.cos((inseticidaAngulo - 20) * Math.PI / 180),
        inseticidaY + inseticidaAltura + BICO_INSETICIDA * Math.sin((inseticidaAngulo - 20) * Math.PI / 180),
    ];

    const positions = [...basePositions, ...parafusoPositions, ...bicoPositions];
    const adjustedPositions = positions.map(coord => coord * 2 - 1);

    const positionBuffer = createBuffer(gl, adjustedPositions);
    const positionAttributeLocation = gl.getAttribLocation(programInseticida, 'a_position');
    gl.enableVertexAttribArray(positionAttributeLocation);
    gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
    gl.vertexAttribPointer(positionAttributeLocation, 2, gl.FLOAT, false, 0, 0);

    // Certifica de que o programa shader correto esteja sendo usado
    gl.useProgram(programInseticida);

    const colorUniformLocation = gl.getUniformLocation(programInseticida, 'u_color');
    gl.uniform4fv(colorUniformLocation, COR_INSETICIDA_BASE);

    gl.drawArrays(gl.TRIANGLE_FAN, 0, 4);
    gl.uniform4fv(colorUniformLocation, COR_INSETICIDA_PARAFUSO);
    gl.drawArrays(gl.TRIANGLE_FAN, 4, 6);
    gl.uniform4fv(colorUniformLocation, COR_INSETICIDA_BICO);
    gl.drawArrays(gl.TRIANGLES, 10, 3);
}

/**
 * Desenha o tiro.
 * Renderiza o tiro usando WebGL.
 */
function drawTiro() {
    if (tiro) {
        const positionBuffer = createBuffer(gl, [tiro.x, tiro.y]);
        const positionAttributeLocation = gl.getAttribLocation(programInseticida, 'a_position');
        gl.enableVertexAttribArray(positionAttributeLocation);
        gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
        gl.vertexAttribPointer(positionAttributeLocation, 2, gl.FLOAT, false, 0, 0);

        // Certifica de que o programa shader correto esteja sendo usado
        gl.useProgram(programInseticida);

        const colorUniformLocation = gl.getUniformLocation(programInseticida, 'u_color');
        gl.uniform4fv(colorUniformLocation, COR_TIRO);

        gl.drawArrays(gl.POINTS, 0, 1);
    }
}

/**
 * Atualiza a posição do tiro.
 * @param {number} dt - O intervalo de tempo desde o último quadro.
 */
function updateTiro(dt) {
    if (tiro) {
        tiro.vy += G * dt;
        tiro.x += tiro.vx * dt;
        tiro.y += tiro.vy * dt;

        const tolerancia = 0.03; // Tolerância para colisão

        for (let i = 0; i < mosquitos.length; i++) {
            const mosquito = mosquitos[i];
            if (mosquito.vivo &&
                tiro.x >= mosquito.x - LAR_DENGUE / 2 - tolerancia &&
                tiro.x <= mosquito.x + LAR_DENGUE / 2 + tolerancia &&
                tiro.y >= mosquito.y - ALT_DENGUE / 2 - tolerancia &&
                tiro.y <= mosquito.y + ALT_DENGUE / 2 + tolerancia) {
                mosquito.vivo = false;
                tiro = null;
                break; // Interrompe o loop após a primeira colisão
            }
        }

        if (tiro && (tiro.y < -1 || tiro.x < -1 || tiro.x > 1)) {
            tiro = null;
        }
    }
}
/**
 * Cria um novo tiro.
 * Inicializa as propriedades do tiro com base na posição e ângulo do inseticida.
 */
    function criarTiro() {
        const angleRad = (inseticidaAngulo * Math.PI) / 180;
        const bicoX = inseticidaX + LAR_INSETICIDA / 2 + BICO_INSETICIDA * Math.cos(angleRad);
        const bicoY = inseticidaY + inseticidaAltura + BICO_INSETICIDA * Math.sin(angleRad);
        const velocidadeTiro = parseFloat(document.getElementById("bVel").value);
        const vx = TIRO_VX * velocidadeTiro * Math.cos(angleRad) * FATOR_VELOCIDADE_TIRO;
        const vy = TIRO_VY * velocidadeTiro * Math.sin(angleRad) * FATOR_VELOCIDADE_TIRO;
    
        tiro = {
            x: (bicoX * 2 - 1),
            y: (bicoY * 2 - 1),
            vx: vx,
            vy: vy,
        };
    }
    /**
 * Cria um novo mosquito.
 * @returns {Object} O objeto do mosquito criado.
 */
    function criarMosquito() {
        const x = Math.random() * (1 - 2 * BORDA) + BORDA;
        const y = Math.random() * (1 - 2 * BORDA) + BORDA;
        const vx = (Math.random() - 0.5) * MAX_VEL_DENGUE;
        const vy = (Math.random() - 0.5) * MAX_VEL_DENGUE;
        const corAsas = [Math.random(), Math.random(), Math.random(), 1];
        const corOlhos = [Math.random(), Math.random(), Math.random(), 1];
    
        return {
            x: x * 2 - 1, // Mapeia x para o intervalo [-1, 1]
            y: y * 2 - 1, // Mapeia y para o intervalo [-1, 1]
            vx: vx,
            vy: vy,
            corAsas: corAsas,
            corOlhos: corOlhos,
            anguloAsas: 0,
            vivo: true,
        };
    }
    /**
 * Atualiza a posição e animação do mosquito.
 * @param {Object} mosquito - O objeto do mosquito.
 * @param {number} dt - O intervalo de tempo desde o último quadro.
 */
    function updateMosquito(mosquito, dt) {
        if (mosquito.vivo) {
            mosquito.x += mosquito.vx * dt;
            mosquito.y += mosquito.vy * dt;
    
            if (mosquito.x < -1 || mosquito.x > 1) {
                mosquito.vx *= -1;
            }
            if (mosquito.y < -1 || mosquito.y > 1) {
                mosquito.vy *= -1;
            }
    
            if (!mosquito.tempoAnimacao) {
                mosquito.tempoAnimacao = 0;
            }
            mosquito.tempoAnimacao += 0.1;
            mosquito.anguloAsas = Math.sin(mosquito.tempoAnimacao) * 0.5;
        }
    }
    
    /**
 * Desenha um mosquito.
 * Renderiza um mosquito usando WebGL.
 * @param {Object} mosquito - O objeto do mosquito.
 */
    function drawMosquito(mosquito) {
        gl.useProgram(program)
        if (mosquito.vivo) {
            // Desenhar a cabeça do mosquito
            const positionBuffer = createBuffer(gl, [
                -0.5, -0.5,
                0.5, -0.5,
                -0.5, 0.5,
                0.5, 0.5,
            ]);
            const positionAttributeLocation = gl.getAttribLocation(program, 'a_position');
            gl.enableVertexAttribArray(positionAttributeLocation);
            gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
            gl.vertexAttribPointer(positionAttributeLocation, 2, gl.FLOAT, false, 0, 0);
    
            const mosquitoPositionAttributeLocation = gl.getAttribLocation(program, 'a_mosquito_position');
            gl.vertexAttrib2f(mosquitoPositionAttributeLocation, mosquito.x, mosquito.y);
    
            const sizeUniformLocation = gl.getUniformLocation(program, 'u_size');
            gl.uniform2fv(sizeUniformLocation, [LAR_DENGUE, ALT_DENGUE]);
    
            const colorUniformLocation = gl.getUniformLocation(program, 'u_color');
            gl.uniform4fv(colorUniformLocation, COR_DENGUE);
    
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    
// Desenha as asas do mosquito
const asaEsquerdaBuffer = createBuffer(gl, [
    -0.5, 0,
    -0.8, 0.2,
    -0.8, -0.2,
]);
const asaDireitaBuffer = createBuffer(gl, [
    0.5, 0,
    0.8, 0.2,
    0.8, -0.2,
]);

const asaPositionAttributeLocation = gl.getAttribLocation(program, 'a_position');
gl.enableVertexAttribArray(asaPositionAttributeLocation);

const asaColorUniformLocation = gl.getUniformLocation(program, 'u_color');
gl.uniform4fv(asaColorUniformLocation, mosquito.corAsas);

const asaRotationUniformLocation = gl.getUniformLocation(program, 'u_rotation');

// Desenha a asa esquerda
gl.bindBuffer(gl.ARRAY_BUFFER, asaEsquerdaBuffer);
gl.vertexAttribPointer(asaPositionAttributeLocation, 2, gl.FLOAT, false, 0, 0);
gl.uniform1f(asaRotationUniformLocation, mosquito.anguloAsas);
gl.drawArrays(gl.TRIANGLES, 0, 3);

// Desenha a asa direita
gl.bindBuffer(gl.ARRAY_BUFFER, asaDireitaBuffer);
gl.vertexAttribPointer(asaPositionAttributeLocation, 2, gl.FLOAT, false, 0, 0);
gl.uniform1f(asaRotationUniformLocation, -mosquito.anguloAsas);
gl.drawArrays(gl.TRIANGLES, 0, 3);

// Desenha os olhos do mosquito
const olhoEsquerdoBuffer = createBuffer(gl, [
    -0.3, -0.1,
    -0.1, -0.1,
    -0.3, 0.1,
    -0.1, 0.1,
]);
const olhoDireitoBuffer = createBuffer(gl, [
    0.1, -0.1,
    0.3, -0.1,
    0.1, 0.1,
    0.3, 0.1,
]);

const olhoPositionAttributeLocation = gl.getAttribLocation(program, 'a_position');
gl.enableVertexAttribArray(olhoPositionAttributeLocation);

const olhoColorUniformLocation = gl.getUniformLocation(program, 'u_color');
gl.uniform4fv(olhoColorUniformLocation, mosquito.corOlhos);

// Desenha o olho esquerdo
gl.bindBuffer(gl.ARRAY_BUFFER, olhoEsquerdoBuffer);
gl.vertexAttribPointer(olhoPositionAttributeLocation, 2, gl.FLOAT, false, 0, 0);
gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

// Desenha o olho direito
gl.bindBuffer(gl.ARRAY_BUFFER, olhoDireitoBuffer);
gl.vertexAttribPointer(olhoPositionAttributeLocation, 2, gl.FLOAT, false, 0, 0);
gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
}
    }
    /**
 * Cria múltiplos mosquitos.
 * @param {number} quantidade - A quantidade de mosquitos a serem criados.
 */
    function criarMosquitos(quantidade) {
        for (let i = 0; i < quantidade; i++) {
            mosquitos.push(criarMosquito());
        }
    }

/**
 * Lida com eventos de teclado.
 * @param {KeyboardEvent} event - O evento de teclado.
 */
function keydownHandler(event) {
    if (isPaused) {
        return; // Retorna sem executar nenhuma ação se a simulação estiver pausada
    }

    switch (event.key) {
        case 'i':
            inseticidaAltura = Math.min(inseticidaAltura + ALT_PASSO, ALT_MAX_INSETICIDA);
            break;
        case 'k':
            inseticidaAltura = Math.max(inseticidaAltura - ALT_PASSO, ALT_MIN_INSETICIDA);
            break;
        case 'l':
            inseticidaAngulo = Math.max(inseticidaAngulo - ANG_PASSO, ANG_MIN_INSETICIDA);
            break;
        case 'j':
            inseticidaAngulo = Math.min(inseticidaAngulo + ANG_PASSO, ANG_MAX_INSETICIDA);
            break;
        case 't':
            if (!tiro) {
                criarTiro();
            }
            break;
    }
    drawInseticida(); // Redesenha o inseticida após a alteração da altura
}

/**
 * Inicia a simulação.
 * Chama a função updateSimulation se a simulação não estiver pausada.
 */
/**
 * Inicia ou retoma a simulação.
 * Atualiza o texto do botão "Executar/Pausar" e habilita/desabilita o botão "Passo".
 */
function startSimulation() {
    isPaused = false;
    document.getElementById("bRun").value = "Pausar";
    document.getElementById("bStep").disabled = true;
    updateSimulation();
}

/**
 * Pausa a simulação.
 * Atualiza o texto do botão "Executar/Pausar" e habilita o botão "Passo".
 */
function pauseSimulation() {
    isPaused = true;
    document.getElementById("bRun").value = "Executar";
    document.getElementById("bStep").disabled = false;
}

/**
 * Executa um passo da simulação.
 * Chama a função updateSimulation se a simulação estiver pausada.
 */
function stepSimulation() {
    if (isPaused) {
        updateSimulation();
    }
}

/**
 * Verifica se o jogador venceu.
 * @returns {boolean} true se todos os mosquitos estiverem mortos, false caso contrário.
 */
function checkVictory() {
    for (let i = 0; i < mosquitos.length; i++) {
        if (mosquitos[i].vivo) {
            return false;
        }
    }
    return true;
}

/**
 * Exibe a mensagem de vitória.
 * Cria e exibe um elemento HTML com a mensagem de vitória.
 */
function showVictoryMessage() {
    const victoryMessage = document.createElement('div');
    victoryMessage.innerHTML = `
        <h2>Você venceu a dengue!</h2>
        <p>Parabéns por eliminar todos os mosquitos, mas lembre-se:</p>
        <ul>
            <li>Elimine os criadouros de mosquitos, como água parada em vasos, pneus e lixo.</li>
            <li>Mantenha a casa sempre limpa e livre de locais propícios para o desenvolvimento das larvas.</li>
            <li>Use repelentes e roupas compridas para evitar picadas de mosquitos.</li>
            <li>Se apresentar sintomas como febre alta, dores no corpo e manchas vermelhas, procure um médico imediatamente.</li>
        </ul>
        <p>Juntos podemos combater a dengue e proteger nossa saúde!</p>
    `;
    victoryMessage.style.position = 'absolute';
    victoryMessage.style.top = '50%';
    victoryMessage.style.left = '50%';
    victoryMessage.style.transform = 'translate(-50%, -50%)';
    victoryMessage.style.backgroundColor = 'white';
    victoryMessage.style.padding = '20px';
    victoryMessage.style.border = '2px solid green';
    victoryMessage.style.borderRadius = '10px';
    victoryMessage.style.textAlign = 'center';
    victoryMessage.style.zIndex = '9999';
    document.body.appendChild(victoryMessage)
}



/**
 * Atualiza a simulação a cada passo.
 * Desenha o inseticida, o tiro (se existir) e os mosquitos vivos.
 * Atualiza a posição do tiro e dos mosquitos.
 * Verifica se o jogador venceu e chama a função showVictoryMessage se necessário.
 * Chama a função updateSimulation novamente no próximo quadro, se o jogador ainda não venceu e a simulação não estiver pausada.
 */
function updateSimulation() {
    const dt = 1 / simulationSpeed;

    // Imprime o estado dos objetos no console
    console.log("Estado dos objetos:");
    if (tiro) {
        console.log("Tiro: x =", tiro.x, "y =", tiro.y);
    }

    drawInseticida();

    if (tiro) {
        drawTiro();
        updateTiro(dt);
    }

    mosquitos.forEach(mosquito => {
        if (mosquito.vivo) {
            drawMosquito(mosquito);
            updateMosquito(mosquito, dt);
        }
    });

    if (checkVictory()) {
        showVictoryMessage();
    } else if (!isPaused) {
        // Chama a função updateSimulation novamente no próximo frame apenas se a simulação não estiver pausada
        requestAnimationFrame(updateSimulation);
    }
}
/**
 * Atualiza a velocidade da simulação.
 * Lê o valor do controle deslizante de velocidade e atualiza a velocidade da simulação.
 * Reinicia a simulação se ela não estiver pausada.
 * Essa função contém bugs que podem afetar o funcionamento da simulação.
 */
function updateSimulationSpeed() {
    const speedSlider = document.getElementById("bVel");
    simulationSpeed = parseFloat(speedSlider.value);
    console.log("Velocidade da simulação atualizada para:", simulationSpeed);

    if (!isPaused) {
        clearInterval(simulationInterval);
        startSimulation();
    }
}
/**
 * Inicializa o programa.
 * Configura os event listeners para os botões e o controle deslizante de velocidade.
 * Inicializa o WebGL, cria os mosquitos e inicia a simulação.
 */
function init() {
    // Obter referências aos botões e ao controle deslizante de velocidade
    const runButton = document.getElementById("bRun");
    const stepButton = document.getElementById("bStep");
    const speedSlider = document.getElementById("bVel");

    // Adicionar event listeners aos botões e ao controle deslizante de velocidade
    runButton.addEventListener("click", function() {
        if (isPaused) {
            startSimulation();
        } else {
            pauseSimulation();
        }
    });

    stepButton.addEventListener("click", stepSimulation);
    speedSlider.addEventListener("input", updateSimulationSpeed);

    // Adiciona event listener para as teclas do inseticida
    document.addEventListener('keydown', keydownHandler);

    // Inicializa o WebGL
    initWebGL();

    const quantidadeMosquitos = 5; // Defina a quantidade desejada de mosquitos
    criarMosquitos(quantidadeMosquitos);

    // Iniciar a simulação
    startSimulation();
}
// Chamar a função init quando a página for carregada 
window.onload = init;

