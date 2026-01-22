    /* ==================================================
        cronometro.js

        Nome: Agnaldo Nunes de Oliveira
        NUSP: 11221946

        Ao preencher esse cabeçalho com o meu nome e o meu número USP,
        declaro que todas as partes originais desse exercício programa (EP)
        foram desenvolvidas e implementadas por mim e que portanto não 
        constituem desonestidade acadêmica ou plágio.
        Declaro também que sou responsável por todas as cópias desse
        programa e que não distribui ou facilitei a sua distribuição.
        Estou ciente que os casos de plágio e desonestidade acadêmica
        serão tratados segundo os critérios divulgados na página da 
        disciplina.
        Entendo que EPs sem assinatura devem receber nota zero e, ainda
        assim, poderão ser punidos por desonestidade acadêmica.

        Abaixo descreva qualquer ajuda que você recebeu para fazer este
        EP.  Inclua qualquer ajuda recebida por pessoas (inclusive
        monitores e colegas). Com exceção de material da disciplina, caso
        você tenha utilizado alguma informação, trecho de código,...
        indique esse fato abaixo para que o seu programa não seja
        considerado plágio ou irregular.

        Exemplo:

            A minha função quicksort() foi baseada na descrição encontrada na 
            página https://www.ime.usp.br/~pf/algoritmos/aulas/quick.html.

        Descrição de ajuda ou indicação de fonte:
          Para a realização do EP foi utilizado como base o código encontrado na página
          https://panda.ime.usp.br/introcg/static/introcg/a01-programacao.html


    ================================================== */

// main() só é executada quando a página carregar

window.onload = main;

//Constantes e variáveis globais

//notação constantes em letras maiúsculas

const MSG = 'EP1 - Timer';

// notação g minúscula para variável global
// a Interface vai conter os elementos da interface
// para facilitar a organização do código

var gInterface = {
  inicio: 0,
  num: "",
  timedt: 0,
  ms: 0,
};

function main() {
  //Console exibe e a mensagem
  console.log(MSG);
  construaInterface();
  //função para animação quadro a quadro
  gereProximoQuadro();
}

function construaInterface() {
  //monta estrutura com os elementos da interface

  //botões
  gInterface.bt00 = document.getElementById('bt00');
  gInterface.bt01 = document.getElementById('bt01');
  gInterface.bt02 = document.getElementById('bt02');
  gInterface.bt03 = document.getElementById('bt03');
  gInterface.bt04 = document.getElementById('bt04');
  gInterface.bt05 = document.getElementById('bt05');
  gInterface.bt06 = document.getElementById('bt06');
  gInterface.bt07 = document.getElementById('bt07');
  gInterface.bt08 = document.getElementById('bt08');
  gInterface.bt09 = document.getElementById('bt09');
  gInterface.btcl = document.getElementById('btcl');
  gInterface.btct = document.getElementById('btct');
  gInterface.btstart = document.getElementById('btstart');
  gInterface.btpause = document.getElementById('btpause');
  

  //Relógios
  gInterface.timer = document.getElementById('timer');
  gInterface.clock = document.getElementById('clock');

  //registro das funções de callback

  gInterface.bt00.onclick = callbackNumber;
  gInterface.bt01.onclick = callbackNumber;
  gInterface.bt02.onclick = callbackNumber;
  gInterface.bt03.onclick = callbackNumber;
  gInterface.bt04.onclick = callbackNumber;
  gInterface.bt05.onclick = callbackNumber;
  gInterface.bt06.onclick = callbackNumber;
  gInterface.bt07.onclick = callbackNumber;
  gInterface.bt08.onclick = callbackNumber;
  gInterface.bt09.onclick = callbackNumber;
  gInterface.btcl.onclick = callbackClear;
  gInterface.btstart.onclick = callbackStart;
  gInterface.btpause.onclick = callbackPause;
  gInterface.btct.onclick = callbackTimer;
  

}

//callbackNumber

function callbackNumber(e) {
  //desabilita função caso o timer esteja rodando
  if (gInterface.btstart.value == "Stop"){
    console.log("tecla desabilitada");
    return;
  }
  bt = e.target.value;
  if(gInterface.num.length <4){
  gInterface.num += bt;
  }
  else{
    tmp = gInterface.num.substring(1,4);    
    gInterface.num = tmp + bt;   
  }
  switch(gInterface.num.length) {
    case 1:
      gInterface.timer.value = "00"+":"+"0"+gInterface.num;
      break;
    case 2:
      gInterface.timer.value = "00"+":"+gInterface.num;
      break;
    case 3:
      gInterface.timer.value = "0"+gInterface.num[0]+":"+gInterface.num.substring(1,3);
      break;
    case 4:
      gInterface.timer.value = gInterface.num.substring(0,2)+":"+gInterface.num.substring(2,4);
      break;
    default:
      console.log('erro');
  }

  console.log("Botão: ", bt , gInterface.num)
}

function callbackClear(e) {
    //desabilita função caso o timer esteja rodando
    if (gInterface.btstart.value == "Stop"){
      console.log("tecla desabilitada");
      return;
    }
  gInterface.timer.value = "00:00";
  gInterface.num = "";
  console.log("Cl: ",gInterface.btcl.id,0);
}

function callbackStart(e) {
    //desabilita função caso o timer esteja pausado, para evitar bugs
    if (gInterface.btpause.value == "Run"){
      console.log("tecla desabilitada");
      return;
    }
  let v = gInterface.btstart.value;

  if (v == "Start") {
    gInterface.ms = 0;
    //alterando valores do timer para caso o usuário digitar números maiores que 59 o valor é automaticamente setado para 59, e também é setado os valores em ms, para caso o botão timer esteja ativado.
    if(gInterface.num.length == 1) 
    gInterface.ms += parseInt(gInterface.num)*1000;

     if(gInterface.num.length == 2){
      if( gInterface.num.substring(0,2) > 59)
        gInterface.timer.value = "00"+":"+"59";
      gInterface.ms += parseInt(gInterface.num)*1000;
     }

    else if(gInterface.num.length == 3){ 
      if(gInterface.num.substring(1,3) > 59)
      gInterface.timer.value = "0"+gInterface.num[0]+":"+"59";
    gInterface.ms += (parseInt(gInterface.num[0])*1000) + (parseInt(gInterface.num.substring(1,3))*1000);
    }
    
    else if(gInterface.num.length == 4) {
      if (gInterface.num.substring(2,4) > 59) {
      if (gInterface.num.substring(0,2) > 59)
      gInterface.timer.value = "59"+":"+"59";
      else
      gInterface.timer.value = gInterface.num.substring(0,2)+":"+"59";
    }
     else if (gInterface.num.substring(0,2) > 59)
     gInterface.timer.value = "59"+":"+gInterface.num.substring(2,4);
     
     gInterface.ms += (parseInt(gInterface.num.substring(0,2))*1000) + (parseInt(gInterface.num.substring(2,4))*1000);
  }

    // botão muda seu valor
    gInterface.btstart.value = 'Stop'; 
    if(gInterface.btct.value == "Timer")
      gInterface.inicio = Date.now() + gInterface.ms;
    else
    gInterface.inicio = Date.now();
  }
  else {
    gInterface.btstart.value = 'Start'; // botão muda seu valor
    console.log("Relógio foi parado.");    
  }
}

function callbackPause(e) {
    //desabilita função caso o timer esteja parado
    if (gInterface.btstart.value == "Start"){
      console.log("tecla desabilitada");
      return;
    }
  let v = gInterface.btpause.value;
  if (v == "Pause"){
  gInterface.timedt = Date.now() - gInterface.inicio;
  console.log("pausado");
  gInterface.btpause.value = "Run";}
  else {
  gInterface.btpause.value = "Pause";
  console.log("rodando");
  gInterface.inicio = Date.now() - gInterface.timedt;  
  gereProximoQuadro();
}
}

function callbackTimer(e) {
    //desabilita função caso o timer esteja rodando
    if (gInterface.btstart.value == "Stop"){
      console.log("tecla desabilitada");
      return;
    }

    if(gInterface.btct.value == "Crono"){ 
    console.log("Modo Timer habilitado.");
    gInterface.btct.value = "Timer";}
    else gInterface.btct.value = "Crono";
}

/**
 * animação
 */
function gereProximoQuadro(e) {
  let v = gInterface.btstart.value;
    //função cronometro
  if (v == 'Stop' && gInterface.btct.value=="Crono")  {
    let now = Date.now();
    let dt = now - gInterface.inicio;

    let ms = Math.floor(dt / 10) % 100;
    dt = Math.floor(dt / 1000);
    let mm = Math.floor(dt / 60);
    let ss = dt - mm * 60;
    gInterface.clock.innerHTML = f2(mm) + ' : ' + f2(ss) + ' : ' + f2(ms)
    tmp = gInterface.clock.innerHTML.substring(0,2)+gInterface.clock.innerHTML.substring(5,7);
    tmp2 = gInterface.timer.value.substring(0,2)+gInterface.timer.value.substring(3,5);
    if(tmp == tmp2 || tmp > tmp2){
    //para que o valor final seja redondo, e não tenha ms.
    gInterface.clock.innerHTML = gInterface.clock.innerHTML.substring(0,10) + "00";
    gInterface.btstart.value = "Start";
    }
  
  }
  //função timer
  else if (v == 'Stop' && gInterface.btct.value=="Timer")  {
    let now = Date.now();
    let dt = gInterface.inicio - now ;

    let ms = Math.floor(dt / 10) % 100;
    dt = Math.floor(dt / 1000);
    let mm = Math.floor(dt / 60);
    let ss = dt - mm * 60;
    gInterface.clock.innerHTML = f2(mm) + ' : ' + f2(ss) + ' : ' + f2(ms)
    tmp = gInterface.clock.innerHTML.substring(0,2)+gInterface.clock.innerHTML.substring(5,7)+gInterface.clock.innerHTML.substring(10,12);
    if(tmp == "000000" || tmp < 0){
    //para evitar que o valor fique neegativo
    gInterface.clock.innerHTML = "00" + ' : ' + "00" + ' : ' + "00"
    gInterface.btstart.value = "Start";
    }
  
  }
  // pede para gerar o próximo quadro, eternamente...
  if (gInterface.btpause.value=="Pause")
  window.requestAnimationFrame(gereProximoQuadro);
}

function f2(x) {
  return ('00' + x).slice(-2);
}
