"use strict";

const PROPRIEDADES_LUZ = {
  posicao: vec4(0.0, 5.0, 0.0, 1.0), 
  ambiente: vec4(0.1, 0.1, 0.1, 1.0), 
  difusa: vec4(1.0, 1.0, 1.0, 1.0),
  especular: vec4(1.0, 1.0, 1.0, 1.0),
};
const PROPRIEDADES_MATERIAL = {
  ambiente: vec4(0.2, 0.2, 0.2, 1.0),
  difusa: vec4(0.8, 0.8, 0.8, 1.0),
  especular: vec4(1.0, 1.0, 1.0, 1.0),
  brilho: 50.0,  
};
let gl;
const COR_FUNDO = [0.0, 0.0, 0.2, 1.0];
let elementoCanvas;
let shader = {}; 

let elementosCena = [];
let arrayPeixes = []; 
let arrayBolas = []; 

let iluminacaoHabilitada = true;

let contextoRenderizacao = {
  pausado: false,
  totalVertices: 0,
  matrizVisao: mat4(),
  matrizProjecao: mat4(),
  posicaoCamera: vec3(0, 1, 5),
  direcaoCamera: vec3(0, 0, -1),
  cimaCamera: vec3(0, 1, 0),
  deltaTempo: 0,
  tempoUltimoFrame: 0,
  anguloYaw: -90,
  anguloPitch: 0
};

const CAMPO_VISAO = 75;
const RAZAO_ASPECTO = 1;
const RECORTE_PROXIMO = 0.1;
const RECORTE_DISTANTE = 1000;

window.onload = inicializar;


function ajustarTamanhoCanvas() {
  elementoCanvas.width = window.innerWidth;
  elementoCanvas.height = window.innerHeight;
  gl.viewport(0, 0, elementoCanvas.width, elementoCanvas.height);
  contextoRenderizacao.matrizProjecao = perspective(CAMPO_VISAO, elementoCanvas.width / elementoCanvas.height, RECORTE_PROXIMO, RECORTE_DISTANTE);
  if (shader.uMatrizProjecao) {
    gl.uniformMatrix4fv(shader.uMatrizProjecao, false, flatten(contextoRenderizacao.matrizProjecao));
  }
}

function compilarShader(gl, tipo, fonte) {
  let shader = gl.createShader(tipo);
  gl.shaderSource(shader, fonte);
  gl.compileShader(shader);

  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.error("Erro ao compilar o shader:", gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function inicializarShaders() {
  shader.programa = criarProgramaShader(gl, fonteShaderVertice, fonteShaderFragmento);
  gl.useProgram(shader.programa);

  let bufferVertice = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, bufferVertice);
  gl.bufferData(gl.ARRAY_BUFFER, flatten(posicoesVertices), gl.STATIC_DRAW);

  let aPosicao = gl.getAttribLocation(shader.programa, "aPosicao");
  gl.vertexAttribPointer(aPosicao, 3, gl.FLOAT, false, 0, 0);
  gl.enableVertexAttribArray(aPosicao);

  let bufferTextura = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, bufferTextura);
  gl.bufferData(gl.ARRAY_BUFFER, flatten(coordenadasTextura), gl.STATIC_DRAW);

  let aCoordTextura = gl.getAttribLocation(shader.programa, "aCoordTextura");
  gl.vertexAttribPointer(aCoordTextura, 2, gl.FLOAT, false, 0, 0);
  gl.enableVertexAttribArray(aCoordTextura);

  let bufferNormal = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, bufferNormal);
  gl.bufferData(gl.ARRAY_BUFFER, flatten(normaisVertices), gl.STATIC_DRAW);

  let aNormal = gl.getAttribLocation(shader.programa, "aNormal");
  gl.vertexAttribPointer(aNormal, 3, gl.FLOAT, false, 0, 0);
  gl.enableVertexAttribArray(aNormal);

  shader.uMatrizVisaoModelo = gl.getUniformLocation(shader.programa, "uMatrizVisaoModelo");
  shader.uMatrizProjecao = gl.getUniformLocation(shader.programa, "uMatrizProjecao");
  shader.uMatrizNormal = gl.getUniformLocation(shader.programa, "uMatrizNormal");
  shader.uAmostradorTextura = gl.getUniformLocation(shader.programa, "uAmostradorTextura");

  shader.uPosicaoLuz = gl.getUniformLocation(shader.programa, "uPosicaoLuz");
  shader.uCorAmbiente = gl.getUniformLocation(shader.programa, "uCorAmbiente");
  shader.uCorDifusa = gl.getUniformLocation(shader.programa, "uCorDifusa");
  shader.uCorEspecular = gl.getUniformLocation(shader.programa, "uCorEspecular");
  shader.uBrilho = gl.getUniformLocation(shader.programa, "uBrilho");

  contextoRenderizacao.matrizProjecao = perspective(CAMPO_VISAO, elementoCanvas.width / elementoCanvas.height, RECORTE_PROXIMO, RECORTE_DISTANTE);
  gl.uniformMatrix4fv(shader.uMatrizProjecao, false, flatten(contextoRenderizacao.matrizProjecao));

  shader.uIluminacaoHabilitada = gl.getUniformLocation(shader.programa, "uIluminacaoHabilitada");
  gl.uniform1i(shader.uIluminacaoHabilitada, iluminacaoHabilitada);

  gl.uniform4fv(shader.uPosicaoLuz, PROPRIEDADES_LUZ.posicao);
  gl.uniform4fv(shader.uCorAmbiente, mult(PROPRIEDADES_LUZ.ambiente, PROPRIEDADES_MATERIAL.ambiente));
  gl.uniform4fv(shader.uCorDifusa, mult(PROPRIEDADES_LUZ.difusa, PROPRIEDADES_MATERIAL.difusa));
  gl.uniform4fv(shader.uCorEspecular, PROPRIEDADES_LUZ.especular);
  gl.uniform1f(shader.uBrilho, PROPRIEDADES_MATERIAL.brilho);
}

function criarProgramaShader(gl, vertexShaderSource, fragmentShaderSource) {
  let vertexShader = compilarShader(gl, gl.VERTEX_SHADER, vertexShaderSource);
  if (!vertexShader) {
    console.error("Erro ao compilar o shader de vértice.");
    return null;
  }

  let fragmentShader = compilarShader(gl, gl.FRAGMENT_SHADER, fragmentShaderSource);
  if (!fragmentShader) {
    console.error("Erro ao compilar o shader de fragmento.");
    return null;
  }

  let program = gl.createProgram();
  gl.attachShader(program, vertexShader);
  gl.attachShader(program, fragmentShader);
  gl.linkProgram(program);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error("Erro ao linkar o programa de shader:", gl.getProgramInfoLog(program));
    gl.deleteProgram(program);
    return null;
  }
  return program;
}


function carregarTextura(url) {
  return new Promise((resolve, reject) => {
    let textura = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, textura);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 0, 0, 255]));

    let img = new Image();
    img.src = url;
    img.crossOrigin = "anonymous";
    img.addEventListener('load', function () {
      gl.bindTexture(gl.TEXTURE_2D, textura);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, img.width, img.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.generateMipmap(gl.TEXTURE_2D);
      resolve(textura);
    });
    img.addEventListener('error', function () {
      reject(new Error(`Falha ao carregar textura: ${url}`));
    });
  });
}





let fonteShaderVertice = `#version 300 es
in vec3 aPosicao;
in vec2 aCoordTextura;
in vec3 aNormal;

uniform mat4 uMatrizVisaoModelo;
uniform mat4 uMatrizProjecao;
uniform mat4 uMatrizNormal;

out vec2 vCoordTextura;
out vec3 vNormal;
out vec3 vLuz;
out vec3 vVisao;

uniform vec4 uPosicaoLuz;

void main() {
  mat4 modeloVisao = uMatrizVisaoModelo;
  gl_Position = uMatrizProjecao * modeloVisao * vec4(aPosicao, 1);

  vNormal = mat3(uMatrizNormal) * aNormal;
  vec4 pos = modeloVisao * vec4(aPosicao, 1);

  vLuz = (uPosicaoLuz - pos).xyz;
  vVisao = -pos.xyz;

  vCoordTextura = aCoordTextura; 
}
`;

let fonteShaderFragmento = `#version 300 es
precision highp float;

in vec2 vCoordTextura;
in vec3 vNormal;
in vec3 vLuz;
in vec3 vVisao;

uniform sampler2D uAmostradorTextura;

uniform vec4 uCorAmbiente;
uniform vec4 uCorDifusa;
uniform vec4 uCorEspecular;
uniform float uBrilho;

out vec4 corSaida;
uniform bool uIluminacaoHabilitada;

void main() {
  vec3 normalV = normalize(vNormal);
  vec3 luzV = normalize(vLuz);
  vec3 visaoV = normalize(vVisao);
  vec3 meioV = normalize(luzV + visaoV);

  float kd = max(0.0, dot(normalV, luzV));
  vec4 difusa = kd * uCorDifusa;

  float ks = pow(max(0.0, dot(normalV, meioV)), uBrilho);
  vec4 especular = ks * uCorEspecular;

  vec4 corTextura = texture(uAmostradorTextura, vCoordTextura);
  if (uIluminacaoHabilitada) {
    corSaida = (uCorAmbiente + difusa + especular) * corTextura;
  } else {
    corSaida = corTextura;
  }
  corSaida.a = 1.0;
}
`;

let posicoesVertices = [];
let coordenadasTextura = [];
let normaisVertices = [];

function inicializar() {
  elementoCanvas = document.getElementById("glcanvas");
  gl = elementoCanvas.getContext('webgl2');
  if (!gl) alert("WebGL 2.0 não está disponível.");

  ajustarTamanhoCanvas();
  window.addEventListener('resize', ajustarTamanhoCanvas);

  const urlsTextura = [
    'https://images.unsplash.com/photo-1524704654690-b56c05c78a00?q=80&w=1469&auto=format&fit=crop&ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D', // Textura do peixe 1
    'https://images.unsplash.com/photo-1555037015-1498966bcd7c?q=80&w=1374&auto=format&fit=crop&ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D', // Textura da planta
    'https://images.unsplash.com/photo-1549645402-a9d655c5c344?q=80&w=1374&auto=format&fit=crop&ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D', // Textura da rocha
    'https://images.unsplash.com/photo-1534171472159-edb6d1e0b63c?q=80&w=1374&auto=format&fit=crop&ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D', // Textura da areia
    'https://images.unsplash.com/photo-1569715442753-2eef87d75db3?q=80&w=1470&auto=format&fit=crop&ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D', // Textura da bolha
    'https://images.unsplash.com/photo-1571752726703-5e7d1f6a986d?q=80&w=1465&auto=format&fit=crop&ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D', // Textura do peixe 2
    'https://images.unsplash.com/photo-1524704796725-9fc3044a58b2?q=80&w=1505&auto=format&fit=crop&ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D', // Textura do peixe 3
    'https://images.unsplash.com/photo-1534043464124-3be32fe000c9?q=80&w=1412&auto=format&fit=crop&ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D', // Textura do peixe 4
    'https://images.unsplash.com/photo-1516408388733-2f8364f2e00b?q=80&w=1414&auto=format&fit=crop&ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D'  // Textura do peixe 5
  ];

  Promise.all(urlsTextura.map(url => carregarTextura(url)))
    .then(texturas => {
      criarChao(20, 20, texturas[3]);

      for (let i = 0; i < 15; i++) {
        let texturaPeixe = texturas[Math.floor(Math.random() * 5) + 5];
        criarPeixe(0.5, 1, 0.5, Math.random() * 10 - 5, Math.random() * 2 - 1, Math.random() * 10 - 5, texturaPeixe);
      }

      for (let i = 0; i < 20; i++) {
        criarBolha(0.1, 0.1, 0.1, Math.random() * 10 - 5, Math.random() * 2 - 1, Math.random() * 10 - 5, texturas[4]);
      }

      inicializarShaders();
      configurarControlesCamera();
      renderizarCena();
    });

  gl.viewport(0, 0, elementoCanvas.width, elementoCanvas.height);
  gl.clearColor(COR_FUNDO[0], COR_FUNDO[1], COR_FUNDO[2], COR_FUNDO[3]);
  gl.enable(gl.DEPTH_TEST);
}


function criarQuad(vertices, a, b, c, d, coordsTextura) {
  let normal = normalize(cross(subtract(vertices[b], vertices[a]), subtract(vertices[c], vertices[b])));

  posicoesVertices.push(vertices[a]);
  coordenadasTextura.push(coordsTextura[0]);
  normaisVertices.push(normal);

  posicoesVertices.push(vertices[b]);
  coordenadasTextura.push(coordsTextura[1]);
  normaisVertices.push(normal);

  posicoesVertices.push(vertices[c]);
  coordenadasTextura.push(coordsTextura[2]);
  normaisVertices.push(normal);

  posicoesVertices.push(vertices[a]);
  coordenadasTextura.push(coordsTextura[0]);
  normaisVertices.push(normal);

  posicoesVertices.push(vertices[c]);
  coordenadasTextura.push(coordsTextura[2]);
  normaisVertices.push(normal);

  posicoesVertices.push(vertices[d]);
  coordenadasTextura.push(coordsTextura[3]);
  normaisVertices.push(normal);

  contextoRenderizacao.totalVertices += 6;
}

function criarChao(largura, profundidade, texturaAreia) {
  let vertices = [
    vec3(-largura / 2, 0, profundidade / 2),
    vec3(-largura / 2, 0, -profundidade / 2),
    vec3(largura / 2, 0, -profundidade / 2),
    vec3(largura / 2, 0, profundidade / 2)
  ];

  let coordsTextura = [
    vec2(0, 0),
    vec2(0, 1),
    vec2(1, 1),
    vec2(1, 0)
  ];

  let offset = contextoRenderizacao.totalVertices;
  criarQuad(vertices, 0, 1, 2, 3, coordsTextura);
  criarQuad(vertices, 3, 2, 1, 0, coordsTextura); 

  let contagemVertices = contextoRenderizacao.totalVertices - offset;
  elementosCena.push({ largura, profundidade, textura: texturaAreia, coordsTextura, offset, contagemVertices });
}

function renderizarCena() {
  let tempoFrameAtual = performance.now();
  contextoRenderizacao.deltaTempo = (tempoFrameAtual - contextoRenderizacao.tempoUltimoFrame) / 1000;
  contextoRenderizacao.tempoUltimoFrame = tempoFrameAtual;

  lidarComEntrada();

  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

  let matrizVisao = lookAt(contextoRenderizacao.posicaoCamera, add(contextoRenderizacao.posicaoCamera, contextoRenderizacao.direcaoCamera), contextoRenderizacao.cimaCamera);

  elementosCena.forEach(function(elemento) {
    let matrizModelo = mat4(); 
    let matrizVisaoModelo = mult(matrizVisao, matrizModelo);
    let matrizNormal = transpose(inverse(matrizVisaoModelo));

    gl.uniformMatrix4fv(shader.uMatrizVisaoModelo, false, flatten(matrizVisaoModelo));
    gl.uniformMatrix4fv(shader.uMatrizNormal, false, flatten(matrizNormal));
    gl.uniform1i(shader.uIluminacaoHabilitada, iluminacaoHabilitada);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, elemento.textura);
    gl.uniform1i(shader.uAmostradorTextura, 0);
    gl.drawArrays(gl.TRIANGLES, elemento.offset, elemento.contagemVertices);
  });

  arrayPeixes.forEach(function(peixe) {
    atualizarPosicaoPeixe(peixe);

    let matrizModelo = translate(peixe.x, peixe.y, peixe.z);
    let matrizVisaoModelo = mult(matrizVisao, matrizModelo);
    let matrizNormal = transpose(inverse(matrizVisaoModelo));

    gl.uniformMatrix4fv(shader.uMatrizVisaoModelo, false, flatten(matrizVisaoModelo));
    gl.uniformMatrix4fv(shader.uMatrizNormal, false, flatten(matrizNormal));
    gl.uniform1i(shader.uIluminacaoHabilitada, iluminacaoHabilitada);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, peixe.textura);
    gl.uniform1i(shader.uAmostradorTextura, 0);
    gl.drawArrays(gl.TRIANGLES, peixe.offset, peixe.contagemVertices);
  });

  arrayBolas.forEach(function(bolha) {
    bolha.y += bolha.dy * contextoRenderizacao.deltaTempo;

    if (bolha.y > 2.5) bolha.y = -2.5;

    let matrizModelo = translate(bolha.x, bolha.y, bolha.z);
    let matrizVisaoModelo = mult(matrizVisao, matrizModelo);
    let matrizNormal = transpose(inverse(matrizVisaoModelo));

    gl.uniformMatrix4fv(shader.uMatrizVisaoModelo, false, flatten(matrizVisaoModelo));
    gl.uniformMatrix4fv(shader.uMatrizNormal, false, flatten(matrizNormal));
    gl.uniform1i(shader.uIluminacaoHabilitada, iluminacaoHabilitada);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, bolha.textura);
    gl.uniform1i(shader.uAmostradorTextura, 0);
    gl.drawArrays(gl.TRIANGLES, bolha.offset, bolha.contagemVertices);
  });

  window.requestAnimationFrame(renderizarCena);
}


function lidarComEntrada() {
  let velocidadeCamera = 30 * contextoRenderizacao.deltaTempo;
  let direcao = vec3(0, 0, 0);

  if (estadoTecla['w'] || estadoTecla['W']) {
    direcao = add(direcao, contextoRenderizacao.direcaoCamera);
  }
  if (estadoTecla['s'] || estadoTecla['S']) {
    direcao = subtract(direcao, contextoRenderizacao.direcaoCamera);
  }
  if (estadoTecla['a'] || estadoTecla['A']) {
    direcao = subtract(direcao, normalize(cross(contextoRenderizacao.direcaoCamera, contextoRenderizacao.cimaCamera)));
  }
  if (estadoTecla['d'] || estadoTecla['D']) {
    direcao = add(direcao, normalize(cross(contextoRenderizacao.direcaoCamera, contextoRenderizacao.cimaCamera)));
  }

  contextoRenderizacao.anguloPitch = Math.max(-89.9, Math.min(89.9, contextoRenderizacao.anguloPitch));

  let frente = vec3();
  let yaw = radians(contextoRenderizacao.anguloYaw);
  let pitch = radians(contextoRenderizacao.anguloPitch);

  frente[0] = Math.cos(yaw) * Math.cos(pitch);
  frente[1] = Math.sin(pitch);
  frente[2] = Math.sin(yaw) * Math.cos(pitch);

  contextoRenderizacao.direcaoCamera = normalize(frente);

  if (length(direcao) > 0) {
    direcao = normalize(direcao);
    let novaPosicao = add(contextoRenderizacao.posicaoCamera, scale(velocidadeCamera, direcao));   
    novaPosicao[0] = Math.max(-10, Math.min(10, novaPosicao[0]));
    novaPosicao[1] = Math.max(0, novaPosicao[1]);
    novaPosicao[2] = Math.max(-10, Math.min(10, novaPosicao[2]));
    contextoRenderizacao.posicaoCamera = novaPosicao;
  }
}

function criarPeixe(altura, largura, profundidade, x, y, z, textura) {
  y = Math.max(y, 0.5); // Garante que os peixes nasçam acima do piso
  let vertices = [
    vec3(x - largura / 2, y - altura / 2, z + profundidade / 2),
    vec3(x - largura / 2, y + altura / 2, z + profundidade / 2),
    vec3(x + largura / 2, y + altura / 2, z + profundidade / 2),
    vec3(x + largura / 2, y - altura / 2, z + profundidade / 2),
    vec3(x - largura / 2, y - altura / 2, z - profundidade / 2),
    vec3(x - largura / 2, y + altura / 2, z - profundidade / 2),
    vec3(x + largura / 2, y + altura / 2, z - profundidade / 2),
    vec3(x + largura / 2, y - altura / 2, z - profundidade / 2)
  ];

  let coordsTextura = [
    vec2(0, 0),
    vec2(0, 1),
    vec2(1, 1),
    vec2(1, 0)
  ];

  let offset = contextoRenderizacao.totalVertices;
  criarQuad(vertices, 1, 0, 3, 2, coordsTextura);
  criarQuad(vertices, 2, 3, 7, 6, coordsTextura);
  criarQuad(vertices, 3, 0, 4, 7, coordsTextura);
  criarQuad(vertices, 6, 5, 1, 2, coordsTextura);
  criarQuad(vertices, 4, 5, 6, 7, coordsTextura);
  criarQuad(vertices, 5, 4, 0, 1, coordsTextura);

  let contagemVertices = contextoRenderizacao.totalVertices - offset;
  arrayPeixes.push({ altura, largura, profundidade, x, y, z, dx: Math.random() * 0.5, dy: Math.random() * 0.5, dz: Math.random() * 0.5, textura, coordsTextura, offset, contagemVertices });
}

function criarBolha(altura, largura, profundidade, x, y, z, textura) {
  let vertices = [
    vec3(x - largura / 2, y - altura / 2, z + profundidade / 2),
    vec3(x - largura / 2, y + altura / 2, z + profundidade / 2),
    vec3(x + largura / 2, y + altura / 2, z + profundidade / 2),
    vec3(x + largura / 2, y - altura / 2, z + profundidade / 2),
    vec3(x - largura / 2, y - altura / 2, z - profundidade / 2),
    vec3(x - largura / 2, y + altura / 2, z - profundidade / 2),
    vec3(x + largura / 2, y + altura / 2, z - profundidade / 2),
    vec3(x + largura / 2, y - altura / 2, z - profundidade / 2)
  ];

  let coordsTextura = [
    vec2(0, 0),
    vec2(0, 1),
    vec2(1, 1),
    vec2(1, 0)
  ];

  let offset = contextoRenderizacao.totalVertices;
  criarQuad(vertices, 1, 0, 3, 2, coordsTextura);
  criarQuad(vertices, 2, 3, 7, 6, coordsTextura);
  criarQuad(vertices, 3, 0, 4, 7, coordsTextura);
  criarQuad(vertices, 6, 5, 1, 2, coordsTextura);
  criarQuad(vertices, 4, 5, 6, 7, coordsTextura);
  criarQuad(vertices, 5, 4, 0, 1, coordsTextura);

  let contagemVertices = contextoRenderizacao.totalVertices - offset;
  arrayBolas.push({ altura, largura, profundidade, x, y, z, dy: Math.random() * 0.5, textura, coordsTextura, offset, contagemVertices });
}

let estadoTecla = {};

function configurarControlesCamera() {
  document.addEventListener('keydown', (event) => {
    estadoTecla[event.key] = true;
  });

  document.addEventListener('keyup', (event) => {
    estadoTecla[event.key] = false;
  });

  elementoCanvas.addEventListener('mousedown', () => {
    elementoCanvas.requestPointerLock();
  });

  elementoCanvas.addEventListener('mousemove', (event) => {
    if (document.pointerLockElement === elementoCanvas ||
      document.mozPointerLockElement === elementoCanvas ||
      document.webkitPointerLockElement === elementoCanvas) {
      let movimentoX = event.movementX || event.mozMovementX || event.webkitMovementX || 0;
      let movimentoY = event.movementY || event.mozMovementY || event.webkitMovementY || 0;

      contextoRenderizacao.anguloYaw += movimentoX * 0.1;
      contextoRenderizacao.anguloPitch -= movimentoY * 0.1;

      contextoRenderizacao.anguloPitch = Math.max(-89.9, Math.min(89.9, contextoRenderizacao.anguloPitch));

      let frente = vec3();
      let yaw = radians(contextoRenderizacao.anguloYaw);
      let pitch = radians(contextoRenderizacao.anguloPitch);

      frente[0] = Math.cos(yaw) * Math.cos(pitch);
      frente[1] = Math.sin(pitch);
      frente[2] = Math.sin(yaw) * Math.cos(pitch);

      contextoRenderizacao.direcaoCamera = normalize(frente);
    }
  });

  document.addEventListener('pointerlockchange', alertaMudancaBloqueio, false);
  document.addEventListener('mozpointerlockchange', alertaMudancaBloqueio, false);
  document.addEventListener('webkitpointerlockchange', alertaMudancaBloqueio, false);

  function alertaMudancaBloqueio() {
    if (document.pointerLockElement === elementoCanvas ||
      document.mozPointerLockElement === elementoCanvas ||
      document.webkitPointerLockElement === elementoCanvas) {
      console.log(' pointer lock  bloqueado');
    } else {
      console.log(' pointer lock agora desbloqueado');
    }
  }
}



function atualizarPosicaoPeixe(peixe) {
  peixe.x += peixe.dx * contextoRenderizacao.deltaTempo;
  peixe.y += peixe.dy * contextoRenderizacao.deltaTempo;
  peixe.z += peixe.dz * contextoRenderizacao.deltaTempo;

  if (peixe.x > 10 || peixe.x < -10) peixe.dx = -peixe.dx;
  if (peixe.y > 2.5 || peixe.y < 0.5) peixe.dy = -peixe.dy;
  if (peixe.z > 10 || peixe.z < -10) peixe.dz = -peixe.dz;

  peixe.x = Math.max(-10, Math.min(10, peixe.x));
  peixe.y = Math.max(0.5, Math.min(2.5, peixe.y));
  peixe.z = Math.max(-10, Math.min(10, peixe.z));
}