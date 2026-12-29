// @ts-check

const inputSorteados = /** @type {HTMLInputElement} */ (document.getElementById("sorteados"));
const textareaJogos = /** @type {HTMLTextAreaElement} */ (document.getElementById("textoJogos"));
const btnLimparTexto = /** @type {HTMLButtonElement} */ (document.getElementById("btnLimparTexto"));
const inputArquivo = /** @type {HTMLInputElement} */ (document.getElementById("arquivoTxt"));
const boxErro = /** @type {HTMLElement} */ (document.getElementById("mensagemErro"));
const btnConferir = /** @type {HTMLButtonElement} */ (document.getElementById("btnConferir"));
const painelFiltro = /** @type {HTMLElement} */ (document.getElementById("painelFiltro"));
const boxResumo = /** @type {HTMLElement} */ (document.getElementById("resumo"));
const selectPessoa = /** @type {HTMLSelectElement} */ (document.getElementById("filtroPessoa"));
const checkFiltroPremiados = /** @type {HTMLInputElement} */ (document.getElementById("filtroPremiados"));
const listaResultados = /** @type {HTMLElement} */ (document.getElementById("listaResultados"));

/** @param {string} mensagem * @param {HTMLElement | null} [campoComErro] */
function mostrarErro(mensagem, campoComErro = null) {
  limparErro();
  boxErro.textContent = mensagem;
  boxErro.classList.remove("oculto");

  if (campoComErro) {
    campoComErro.classList.add("input-invalido");
    campoComErro.focus();
  }
}

function limparErro() {
  boxErro.textContent = "";
  boxErro.classList.add("oculto");
  inputSorteados.classList.remove("input-invalido");
  textareaJogos.classList.remove("input-invalido");
}

/** @param {string} texto * @returns {number[]} */
function extrairNumeros(texto) {
  const encontrados = texto.match(/\d+/g);
  if (!encontrados) return [];
  return [...new Set(encontrados.map((n) => parseInt(n, 10)))];
}

/** @param {string} linha * @returns {boolean} */
function ehLinhaDeNome(linha) {
  return /[a-zA-ZÀ-ÿ]/.test(linha);
}

/** @param {string} texto * @returns {string} */
function escaparHtml(texto) {
  const div = document.createElement("div");
  div.textContent = texto;
  return div.innerHTML;
}

function aplicarFiltros() {
  const apenasPremiados = checkFiltroPremiados.checked;
  const pessoaSelecionada = selectPessoa.value;
  const cards = /** @type {NodeListOf<HTMLElement>} */ (listaResultados.querySelectorAll(".jogo-item"));
  let visiveis = 0;

  cards.forEach((card) => {
    const ehPremiado = card.classList.contains("ganhou") || card.classList.contains("parcial");
    const donoCard = card.dataset.pessoa || "";

    const passouPremio = !apenasPremiados || ehPremiado;
    const passouPessoa = pessoaSelecionada === "TODOS" || donoCard === pessoaSelecionada;

    if (passouPremio && passouPessoa) {
      card.classList.remove("oculto");
      visiveis++;
    } else {
      card.classList.add("oculto");
    }
  });

  const avisoAnterior = listaResultados.querySelector(".mensagem-vazia");
  if (avisoAnterior) avisoAnterior.remove();

  if (visiveis === 0 && cards.length > 0) {
    const aviso = document.createElement("div");
    aviso.className = "mensagem-vazia";
    aviso.textContent = "Nenhum bilhete encontrado com os filtros selecionados.";
    listaResultados.appendChild(aviso);
  }
}

/** @param {string} conteudo * @param {number[]} numerosSorteados */
function processarJogos(conteudo, numerosSorteados) {
  const linhas = conteudo
    .split(/\r?\n/)
    .map((linha) => linha.trim())
    .filter((linha) => linha.length > 0);

  listaResultados.innerHTML = "";
  let totalGanhos = 0;
  let totalParciais = 0;
  let jogosValidos = 0;

  let pessoaAtual = "Sem nome";
  /** @type {Set<string>} */
  const pessoasEncontradas = new Set();

  linhas.forEach((linha) => {
    if (ehLinhaDeNome(linha)) {
      pessoaAtual = linha.replace(/[:\-]+$/, "").trim();
      return;
    }

    const dezenasJogo = extrairNumeros(linha);
    if (dezenasJogo.length === 0) return;

    jogosValidos++;
    pessoasEncontradas.add(pessoaAtual);

    const acertos = dezenasJogo.filter((num) => numerosSorteados.includes(num));
    const qtdAcertos = acertos.length;

    let classeCard = "";
    let classeStatus = "nao-premiado";
    let textoStatus = `${qtdAcertos} acerto(s)`;

    if (qtdAcertos >= 6) {
      totalGanhos++;
      classeCard = "ganhou";
      classeStatus = "premiado";
      textoStatus = `GANHOU! (${qtdAcertos} acertos)`;
    } else if (qtdAcertos === 4 || qtdAcertos === 5) {
      totalParciais++;
      classeCard = "parcial";
      classeStatus = "parcial";
      textoStatus = `GANHOU / PARCIAL (${qtdAcertos} acertos)`;
    }

    const cardJogo = document.createElement("div");
    cardJogo.className = `jogo-item ${classeCard}`;
    cardJogo.dataset.pessoa = pessoaAtual;

    const bolinhasHtml = dezenasJogo
      .map((num) => {
        const acertou = numerosSorteados.includes(num);
        const formatado = String(num).padStart(2, "0");
        return `<span class="bola ${acertou ? "acerto" : ""}">${formatado}</span>`;
      })
      .join("");

    cardJogo.innerHTML = `
      <div>
        <div class="cabecalho-jogo">
          <span class="badge-pessoa">${escaparHtml(pessoaAtual)}</span>
          <small>Jogo #${jogosValidos}</small>
        </div>
        <div class="dezenas">${bolinhasHtml}</div>
      </div>
      <div class="status ${classeStatus}">
        ${textoStatus}
      </div>
    `;

    listaResultados.appendChild(cardJogo);
  });

  if (jogosValidos === 0) {
    painelFiltro.classList.add("oculto");
    mostrarErro("Nenhum jogo válido com números foi encontrado no texto ou arquivo.", textareaJogos);
    return;
  }

  limparErro();

  selectPessoa.innerHTML = `<option value="TODOS">Todas as pessoas (${pessoasEncontradas.size})</option>`;
  pessoasEncontradas.forEach((nome) => {
    const option = document.createElement("option");
    option.value = nome;
    option.textContent = nome;
    selectPessoa.appendChild(option);
  });

  const totalBilhetesPremiados = totalGanhos + totalParciais;

  painelFiltro.classList.remove("oculto");
  boxResumo.innerHTML = `
    <strong>Resumo:</strong> ${jogosValidos} jogo(s) conferido(s) &bull;
    <strong>${totalBilhetesPremiados}</strong> bilhete(s) premiado(s)
    (<span style="color:#4ade80"><strong>${totalGanhos}</strong> ganhou</span>,
    <span style="color:#fb923c"><strong>${totalParciais}</strong> parcial</span>)
  `;

  aplicarFiltros();
}

inputSorteados.addEventListener("input", limparErro);
textareaJogos.addEventListener("input", limparErro);

inputArquivo.addEventListener("change", () => {
  limparErro();
  const arquivo = inputArquivo.files?.[0];
  if (!arquivo) return;

  const leitor = new FileReader();
  leitor.onload = (evento) => {
    textareaJogos.value = String(evento.target?.result || "");
  };
  leitor.readAsText(arquivo, "UTF-8");
});

// Botão para limpar o texto e o input de arquivo
btnLimparTexto.addEventListener("click", () => {
  limparErro();
  textareaJogos.value = "";
  inputArquivo.value = "";
  textareaJogos.focus();
});

checkFiltroPremiados.addEventListener("change", aplicarFiltros);
selectPessoa.addEventListener("change", aplicarFiltros);

btnConferir.addEventListener("click", () => {
  const numerosSorteados = extrairNumeros(inputSorteados.value);
  const textoDigitado = textareaJogos.value.trim();

  if (numerosSorteados.length === 0) {
    mostrarErro("Digite os números sorteados antes de conferir.", inputSorteados);
    return;
  }

  if (!textoDigitado) {
    mostrarErro("Cole os jogos na caixa de texto ou selecione um arquivo .txt.", textareaJogos);
    return;
  }

  processarJogos(textoDigitado, numerosSorteados);
});
