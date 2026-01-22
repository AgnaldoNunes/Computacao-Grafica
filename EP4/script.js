/**
 * Nome: Agnaldo Nunes de Oliveira
 * NUSP: 11221946
 */


// Shaders
const vertexShaderSource = `
  attribute vec3 aVertexPosition;
  attribute vec4 aVertexColor;

  uniform mat4 uModelViewMatrix;
  uniform mat4 uProjectionMatrix;
  uniform mat4 uViewMatrix;

  varying lowp vec4 vColor;

  void main(void) {
    gl_Position = uProjectionMatrix * uViewMatrix * uModelViewMatrix * vec4(aVertexPosition, 1.0);
    vColor = aVertexColor;
  }
`;

const fragmentShaderSource = `
  varying lowp vec4 vColor;

  void main(void) {
    gl_FragColor = vColor;
  }
`;

function initShaderProgram(gl, vsSource, fsSource) {
  const vertexShader = loadShader(gl, gl.VERTEX_SHADER, vsSource);
  const fragmentShader = loadShader(gl, gl.FRAGMENT_SHADER, fsSource);

  const shaderProgram = gl.createProgram();
  gl.attachShader(shaderProgram, vertexShader);
  gl.attachShader(shaderProgram, fragmentShader);
  gl.linkProgram(shaderProgram);

  if (!gl.getProgramParameter(shaderProgram, gl.LINK_STATUS)) {
    alert('Não foi possível inicializar o programa de shader: ' + gl.getProgramInfoLog(shaderProgram));
    return null;
  }

  return shaderProgram;
}

function loadShader(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);

  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    alert('Erro ao compilar o shader: ' + gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }

  return shader;
}

class Cubo {
  constructor(gl, pos, theta, escala, vtheta, vtrans, cores) {
    this.pos = pos;
    this.theta = theta;
    this.escala = escala;
    this.vtheta = vtheta;
    this.vtrans = vtrans;
    this.cores = cores;

    this.iniciarBuffers(gl);
  }

  iniciarBuffers(gl) {
    const vertices = [
      // Frente
      -0.5, -0.5,  0.5,
       0.5, -0.5,  0.5,
       0.5,  0.5,  0.5,
      -0.5,  0.5,  0.5,

      // Trás
      -0.5, -0.5, -0.5,
      -0.5,  0.5, -0.5,
       0.5,  0.5, -0.5,
       0.5, -0.5, -0.5,

      // Topo
      -0.5,  0.5, -0.5,
      -0.5,  0.5,  0.5,
       0.5,  0.5,  0.5,
       0.5,  0.5, -0.5,

      // Base
      -0.5, -0.5, -0.5,
       0.5, -0.5, -0.5,
       0.5, -0.5,  0.5,
      -0.5, -0.5,  0.5,

      // Direita
       0.5, -0.5, -0.5,
       0.5,  0.5, -0.5,
       0.5,  0.5,  0.5,
       0.5, -0.5,  0.5,

      // Esquerda
      -0.5, -0.5, -0.5,
      -0.5, -0.5,  0.5,
      -0.5,  0.5,  0.5,
      -0.5,  0.5, -0.5,
    ];

    const indices = [
      0,  1,  2,      0,  2,  3,    // Frente
      4,  5,  6,      4,  6,  7,    // Trás
      8,  9,  10,     8,  10, 11,   // Topo
      12, 13, 14,     12, 14, 15,   // Base
      16, 17, 18,     16, 18, 19,   // Direita
      20, 21, 22,     20, 22, 23,   // Esquerda
    ];

    this.positionBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.positionBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);

    this.indexBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.indexBuffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);

    this.colorBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.colorBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(this.cores), gl.STATIC_DRAW);
  }

  desenhar(gl, programInfo) {
    const numComponents = 3;
    const type = gl.FLOAT;
    const normalize = false;
    const stride = 0;
    const offset = 0;

    gl.bindBuffer(gl.ARRAY_BUFFER, this.positionBuffer);
    gl.vertexAttribPointer(
      programInfo.attribLocations.vertexPosition,
      numComponents,
      type,
      normalize,
      stride,
      offset
    );
    gl.enableVertexAttribArray(programInfo.attribLocations.vertexPosition);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.colorBuffer);
    gl.vertexAttribPointer(
      programInfo.attribLocations.vertexColor,
      4,
      type,
      normalize,
      stride,
      offset
    );
    gl.enableVertexAttribArray(programInfo.attribLocations.vertexColor);

    const modelViewMatrix = mat4.create();
    mat4.translate(modelViewMatrix, modelViewMatrix, this.pos);
    mat4.rotateX(modelViewMatrix, modelViewMatrix, this.theta[0]);
    mat4.rotateY(modelViewMatrix, modelViewMatrix, this.theta[1]);
    mat4.rotateZ(modelViewMatrix, modelViewMatrix, this.theta[2]);
    mat4.scale(modelViewMatrix, modelViewMatrix, this.escala);

    gl.uniformMatrix4fv(
      programInfo.uniformLocations.modelViewMatrix,
      false,
      modelViewMatrix
    );

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.indexBuffer);
    gl.drawElements(gl.TRIANGLES, 36, gl.UNSIGNED_SHORT, 0);
  }

  atualizar(deltaTime) {
    // Atualiza a posição
    const deltaPos = vec3.create();
    vec3.scale(deltaPos, this.vtrans, deltaTime);
    vec3.add(this.pos, this.pos, deltaPos);

    // Atualiza a orientação
    const deltaTheta = vec3.create();
    vec3.scale(deltaTheta, this.vtheta, deltaTime);
    vec3.add(this.theta, this.theta, deltaTheta);
  }
}

class Esfera {
  constructor(gl, pos, theta, escala, vtheta, vtrans, cores) {
    this.pos = pos;
    this.theta = theta;
    this.escala = escala;
    this.vtheta = vtheta;
    this.vtrans = vtrans;
    this.cores = cores;
    this.indices = [];
    this.latitudeBands = 30;
    this.longitudeBands = 30;

    this.iniciarBuffers(gl);
  }

  iniciarBuffers(gl) {
    const radius = 0.5;
  
    const numIndices = (this.latitudeBands - 1) * this.longitudeBands * 6;
    const indices = new Uint16Array(numIndices);
    let index = 0;
  
    const vertices = [];
    const cores = [];
  
    for (let latNumber = 0; latNumber <= this.latitudeBands; latNumber++) {
      const theta = latNumber * Math.PI / this.latitudeBands;
      const sinTheta = Math.sin(theta);
      const cosTheta = Math.cos(theta);
  
      for (let longNumber = 0; longNumber <= this.longitudeBands; longNumber++) {
        const phi = longNumber * 2 * Math.PI / this.longitudeBands;
        const sinPhi = Math.sin(phi);
        const cosPhi = Math.cos(phi);
  
        const x = cosPhi * sinTheta;
        const y = cosTheta;
        const z = sinPhi * sinTheta;
  
        vertices.push(radius * x, radius * y, radius * z);
        cores.push(x + 0.5, y + 0.5, z + 0.5, 1);
      }
    }
  
    for (let latNumber = 0; latNumber < this.latitudeBands; latNumber++) {
      for (let longNumber = 0; longNumber < this.longitudeBands; longNumber++) {
        const first = latNumber * (this.longitudeBands + 1) + longNumber;
        const second = first + this.longitudeBands + 1;
  
        indices[index++] = first;
        indices[index++] = second;
        indices[index++] = first + 1;
        indices[index++] = second;
        indices[index++] = second + 1;
        indices[index++] = first + 1;
      }
    }
  
    this.positionBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.positionBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);
  
    this.indexBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.indexBuffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
  
    this.colorBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.colorBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(cores), gl.STATIC_DRAW);
  }

  desenhar(gl, programInfo) {
    const numComponents = 3;
    const type = gl.FLOAT;
    const normalize = false;
    const stride = 0;
    const offset = 0;
  
    gl.bindBuffer(gl.ARRAY_BUFFER, this.positionBuffer);
    gl.vertexAttribPointer(
      programInfo.attribLocations.vertexPosition,
      numComponents,
      type,
      normalize,
      stride,
      offset
    );
    gl.enableVertexAttribArray(programInfo.attribLocations.vertexPosition);
  
    gl.bindBuffer(gl.ARRAY_BUFFER, this.colorBuffer);
    gl.vertexAttribPointer(
      programInfo.attribLocations.vertexColor,
      4,
      type,
      normalize,
      stride,
      offset
    );
    gl.enableVertexAttribArray(programInfo.attribLocations.vertexColor);
  
    const modelViewMatrix = mat4.create();
    mat4.translate(modelViewMatrix, modelViewMatrix, this.pos);
    mat4.rotateX(modelViewMatrix, modelViewMatrix, this.theta[0]);
    mat4.rotateY(modelViewMatrix, modelViewMatrix, this.theta[1]);
    mat4.rotateZ(modelViewMatrix, modelViewMatrix, this.theta[2]);
    mat4.scale(modelViewMatrix, modelViewMatrix, this.escala);
  
    gl.uniformMatrix4fv(
      programInfo.uniformLocations.modelViewMatrix,
      false,
      modelViewMatrix
    );
  
    const numIndices = (this.latitudeBands - 1) * this.longitudeBands * 6;
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.indexBuffer);
    gl.drawElements(gl.TRIANGLES, numIndices, gl.UNSIGNED_SHORT, 0);
  }

  atualizar(deltaTime) {
    // Atualiza a posição
    const deltaPos = vec3.create();
    vec3.scale(deltaPos, this.vtrans, deltaTime);
    vec3.add(this.pos, this.pos, deltaPos);

    // Atualiza a orientação
    const deltaTheta = vec3.create();
    vec3.scale(deltaTheta, this.vtheta, deltaTime);
    vec3.add(this.theta, this.theta, deltaTheta);
  }
}

let inicioAnimacao = null;
let tempoAnterior = 0;
let navePos = vec3.fromValues(0, 0, 200);
let naveTheta = vec3.create();
let naveVtrans = 0;


function main() {
  const canvas = document.querySelector('#glcanvas');
  const gl = canvas.getContext('webgl');
  const objetos = [];


  if (!gl) {
    alert('Não foi possível inicializar o WebGL. Seu navegador ou máquina pode não suportá-lo.');
    return;
  }

  const shaderProgram = initShaderProgram(gl, vertexShaderSource, fragmentShaderSource);
  
  const programInfo = {
    program: shaderProgram,
    attribLocations: {
      vertexPosition: gl.getAttribLocation(shaderProgram, 'aVertexPosition'),
      vertexColor: gl.getAttribLocation(shaderProgram, 'aVertexColor'),
    },
    uniformLocations: {
      projectionMatrix: gl.getUniformLocation(shaderProgram, 'uProjectionMatrix'),
      modelViewMatrix: gl.getUniformLocation(shaderProgram, 'uModelViewMatrix'),
      viewMatrix: gl.getUniformLocation(shaderProgram, 'uViewMatrix'),
    },
  };


   const chaoPos = vec3.fromValues(0, 0, -10);
   const chaoTheta = vec3.create();
   const chaoEscala = vec3.fromValues(500, 500, 20);
   const chaoVtheta = vec3.create();
   const chaoVtrans = vec3.create();
   const chaoCores = [
     0, 0, 0, 1,
     1, 1, 1, 1,
     0, 0, 0, 1,
     1, 1, 1, 1,
     0, 0, 0, 1,
     1, 1, 1, 1,
   ];
   const chao = new Cubo(gl, chaoPos, chaoTheta, chaoEscala, chaoVtheta, chaoVtrans, chaoCores);
   objetos.push(chao);
 
 
   const bolaPos = vec3.fromValues(0, 0, 90);
   const bolaTheta = vec3.create();
   const bolaEscala = vec3.fromValues(30, 30, 30);
   const bolaVtheta = vec3.create();
   const bolaVtrans = vec3.create();
   const bolaCores = [
     1, 0, 0, 1,
     0, 1, 1, 1,
     0, 1, 0, 1,
     1, 0, 1, 1,
     0, 0, 1, 1,
     1, 1, 0, 1,
   ];
   const bola = new Cubo(gl, bolaPos, bolaTheta, bolaEscala, bolaVtheta, bolaVtrans, bolaCores);
   objetos.push(bola);
 
   const cubo1Pos = vec3.fromValues(50, 0, 0);
   const cubo1Theta = vec3.create();
   const cubo1Escala = vec3.fromValues(20, 20, 20);
   const cubo1Vtheta = vec3.fromValues(0, 0.5, 0);
   const cubo1Vtrans = vec3.fromValues(0.5, 0, 0);
   const cubo1Cores = [
     1, 0, 0, 1,
     0, 1, 0, 1,
     0, 0, 1, 1,
     1, 1, 0, 1,
     0, 1, 1, 1,
     1, 0, 1, 1,
   ];
   const cubo1 = new Cubo(gl, cubo1Pos, cubo1Theta, cubo1Escala, cubo1Vtheta, cubo1Vtrans, cubo1Cores);
   objetos.push(cubo1);
 
   const cubo2Pos = vec3.fromValues(-50, 0, 0);
   const cubo2Theta = vec3.create();
   const cubo2Escala = vec3.fromValues(25, 25, 25);
   const cubo2Vtheta = vec3.fromValues(0, -0.3, 0);
   const cubo2Vtrans = vec3.fromValues(0, -0.3, 0);
   const cubo2Cores = [
     0.5, 0.5, 0.5, 1,
     0.7, 0.7, 0.7, 1,
     0.9, 0.9, 0.9, 1,
     1, 1, 1, 1,
     0.2, 0.2, 0.2, 1,
     0.4, 0.4, 0.4, 1,
   ];
   const cubo2 = new Cubo(gl, cubo2Pos, cubo2Theta, cubo2Escala, cubo2Vtheta, cubo2Vtrans, cubo2Cores);
   objetos.push(cubo2);
 
   const esfera1Pos = vec3.fromValues(0, 50, 0);
   const esfera1Theta = vec3.create();
   const esfera1Escala = vec3.fromValues(15, 15, 15);
   const esfera1Vtheta = vec3.fromValues(0.2, 0, 0);
   const esfera1Vtrans = vec3.fromValues(-0.2, 0, 0);
   const esfera1Cores = [
     1, 0, 0, 1,
     0, 1, 0, 1,
     0, 0, 1, 1,
     1, 1, 0, 1,
   ];
   const esfera1 = new Esfera(gl, esfera1Pos, esfera1Theta, esfera1Escala, esfera1Vtheta, esfera1Vtrans, esfera1Cores);
   objetos.push(esfera1);
 
   const esfera2Pos = vec3.fromValues(0, -50, 0);
   const esfera2Theta = vec3.create();
   const esfera2Escala = vec3.fromValues(20, 20, 20);
   const esfera2Vtheta = vec3.fromValues(0, 0, 0.4);
   const esfera2Vtrans = vec3.fromValues(0, 0, -0.4);
   const esfera2Cores = [
     0.5, 0.5, 0.5, 1,
     0.7, 0.7, 0.7, 1,
     0.9, 0.9, 0.9, 1,
     1, 1, 1, 1,
   ];
   const esfera2 = new Esfera(gl, esfera2Pos, esfera2Theta, esfera2Escala, esfera2Vtheta, esfera2Vtrans, esfera2Cores);
   objetos.push(esfera2);


  let then = 0;
  let executando = false;
  let inicioAnimacao = null;
  let tempoAnterior = 0;

  function render(now) {
    if (inicioAnimacao === null) {
      inicioAnimacao = now;
    }
  
    const decorrido = now - inicioAnimacao;
    const deltaTime = (decorrido - tempoAnterior) * 0.001;
    tempoAnterior = decorrido;
  
    if (executando) {
      const dir = vec3.create();
      vec3.rotateX(dir, vec3.fromValues(0, 0, -1), vec3.create(), naveTheta[0]);
      vec3.rotateY(dir, dir, vec3.create(), naveTheta[1]);
      vec3.scale(dir, dir, naveVtrans * deltaTime);
      vec3.add(navePos, navePos, dir);
    
      objetos.forEach(objeto => objeto.atualizar(deltaTime));
    } else if (passo) {
      objetos.forEach(objeto => objeto.atualizar(1));
      passo = false;
  
      console.log("Posição da nave:", navePos);
      console.log("Orientação da nave (pitch, yaw, roll):", naveTheta);
      console.log("Velocidade de translação da nave:", naveVtrans);
    }

    gl.clearColor(0.0, 0.0, 0.0, 1.0);
    gl.clearDepth(1.0);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);

    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    const fieldOfView = 45 * Math.PI / 180;
    const aspect = gl.canvas.clientWidth / gl.canvas.clientHeight;
    const zNear = 0.1;
    const zFar = 1000.0;
    const projectionMatrix = mat4.create();

    mat4.perspective(projectionMatrix, fieldOfView, aspect, zNear, zFar);

    const cameraPos = navePos;
    const cameraTarget = vec3.create();
    vec3.rotateX(cameraTarget, vec3.fromValues(0, 0, -1), vec3.create(), naveTheta[0]);
    vec3.rotateY(cameraTarget, cameraTarget, vec3.create(), naveTheta[1]);
    vec3.rotateZ(cameraTarget, cameraTarget, vec3.create(), naveTheta[2]);
    vec3.add(cameraTarget, cameraTarget, cameraPos);
    const cameraUp = vec3.fromValues(0, 1, 0);
    const viewMatrix = mat4.create();
  
    mat4.lookAt(viewMatrix, cameraPos, cameraTarget, cameraUp);

    gl.useProgram(programInfo.program);
    gl.uniformMatrix4fv(
      programInfo.uniformLocations.projectionMatrix,
      false,
      projectionMatrix
    );
    gl.uniformMatrix4fv(
      programInfo.uniformLocations.viewMatrix,
      false,
      viewMatrix
    );

    objetos.forEach(objeto => objeto.desenhar(gl, programInfo));

    requestAnimationFrame(render);
  }

  requestAnimationFrame(render);

  const executarPausarButton = document.getElementById('executarPausar');
  executarPausarButton.addEventListener('click', () => {
    executando = !executando;
    executarPausarButton.textContent = executando ? 'Pausar' : 'Executar';
  });

  let passo = false;

  const passoButton = document.getElementById('passo');
  passoButton.addEventListener('click', () => {
    if (!executando) {     
      passo = true;
    }
  });

  document.addEventListener('keydown', event => {
    const tecla = event.key.toUpperCase();
  
    switch (tecla) {
      case 'J':
        naveVtrans -= 0.1;
        break;
      case 'L':
        naveVtrans += 0.1;
        break;
      case 'K':
        naveVtrans = 0;
        break;
      case 'W':
        naveTheta[0] += Math.PI / 180;
        break;
      case 'X':
        naveTheta[0] -= Math.PI / 180;
        break;
      case 'A':
        naveTheta[1] += Math.PI / 180;
        break;
      case 'D':
        naveTheta[1] -= Math.PI / 180;
        break;
      case 'Z':
        naveTheta[2] += Math.PI / 180;
        break;
      case 'C':
        naveTheta[2] -= Math.PI / 180;
        break;
    }
  });
}

window.onload = main;