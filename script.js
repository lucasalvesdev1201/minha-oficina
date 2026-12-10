
const btnGravar = document.getElementById("btnGravar");
const status = document.getElementById("status");

const SpeechRecognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;


if (SpeechRecognition) {

    const reconhecimento = new SpeechRecognition();

    reconhecimento.lang = "pt-BR";
    reconhecimento.continuous = true;
    reconhecimento.interimResults = false;

    let gravando = false;
    let textoCompleto = "";

    btnGravar.addEventListener("click", () => {

        if (!gravando) {

            window.speechSynthesis.cancel();

            textoCompleto = "";
            gravando = true;

            reconhecimento.start();

        } else {

            gravando = false;
            btnGravar.disabled = true;

            reconhecimento.stop();

        }

    });

    reconhecimento.onstart = () => {

    status.textContent = "Estou ouvindo. Fale com calma...";

    btnGravar.textContent = "⏹ Finalizar gravação";
    btnGravar.style.backgroundColor = "#dc2626";

    if (modoCorrecao) {

        btnCorrigir.textContent = "⏹ Finalizar correção";
        btnCorrigir.style.backgroundColor = "#dc2626";

        status.textContent = "Corrigindo... Estou ouvindo.";

    }

};




    reconhecimento.onresult = (evento) => {

        for (let i = evento.resultIndex;
            i < evento.results.length; i++) {

            if (evento.results[i].isFinal) {

                textoCompleto +=
                    evento.results[i][0].transcript + " ";

            }

        }

        status.textContent = "Ouvindo: " + textoCompleto;

        console.log("Texto reconhecido:", textoCompleto);

    };

    reconhecimento.onerror = (evento) => {

        status.textContent = "Erro: " + evento.error;

        if (evento.error !== "no-speech") {
            gravando = false;
        }

    };

    reconhecimento.onend = () => {

        if (gravando) {

            reconhecimento.start();
            return;

        }

        btnGravar.textContent = "🎤 Falar orçamento";
        btnGravar.style.backgroundColor = "#198754";
        btnGravar.disabled = false;
        btnCorrigir.textContent = "✏️ Corrigir";
        btnCorrigir.style.backgroundColor = "";

        if (textoCompleto.trim() !== "") {

            interpretarComando(textoCompleto.trim());

        } else {

            status.textContent = "Nenhuma fala reconhecida.";

        }

    };

}   else {

    status.textContent = "Navegador incompatível.";
    btnGravar.disabled = true;

}


let pecas = [];
let maoObra = 0;
let modoCorrecao = false;

function formatarMoeda(valor) {
    return valor.toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL"
    });
}


function interpretarComando(texto) {

texto = texto.toLowerCase().trim();

texto = texto.replace(
    /(\d+)\s+l\b/g, "$1 litros"
);

texto = texto.replace(
    /(\d+)\s*x\s*/g, "$1x "
);

texto = texto.replace(
    /(\d+)\s*(?:reais?)?\s+e\s+(\d{1,2})(?:\s*centavos?)?\b/g,
    (original, reais, centavos) => {
        return reais + "," + centavos.padStart(2, "0");
    }
);

    if (modoCorrecao) {

    modoCorrecao = false;

    texto = texto.replace(/[.!?]+$/, "").trim();

    if (!texto.startsWith("remover ") &&
        texto !== "desfazer") {

        texto = texto.replace(
            /(?<![\p{L}\p{N}])(corrigir|custa|custe|custou|vale|valeu|fica|ficou|para|é|era)(?![\p{L}\p{N}])/gu,
            ""
        );

        texto = texto.replace(/\s+/g, " ").trim();
        texto = texto.replace(
            /\s+e\s+(?=(?:r\$\s*)?\d)/g,
            " "
);

        texto = texto.replace(/^(o|a|os|as)\s+/, "");

        const dados = texto.match(
            /^(.+?)\s+(?:r\$\s*)?(\d+(?:[.,]\d{1,2})?)\s*(?:reais?)?$/
        );

        if (dados) {

            texto = "corrigir " + dados[1] +
                " para " + dados[2];

        }
    }

    console.log("Comando de correção:", texto);

    if (!corrigirOrcamento(texto)) {

        status.textContent = "Correção não reconhecida.";

        falar("Não consegui corrigir. Tente novamente.");

    }

    return;
}


if (corrigirOrcamento(texto)) {
    return;
}

    const padrao = /((?:\d+\s*x?\s*)?[a-zÀ-ÿ][a-zÀ-ÿ\s\d]*?)\s+(?:R\$\s*)?(\d+(?:\.\d{3})*(?:,\d{1,2})?|\d+(?:\.\d{1,2})?)(?:\s*reais?)?(?=\s|[,;.!]|$)/gi;


    const resultados = [...texto.matchAll(padrao)];

    if (resultados.length === 0) {
        status.textContent = "Não consegui identificar os valores.";
        return;
    }

    resultados.forEach(resultado => {

    const nome = resultado[1]
        .trim()
        .replace(/\s+(e|é)$/i, "")
        .trim();

    const valor = Number(
        resultado[2]
            .replace(/\.(?=\d{3}(?:[.,]|$))/g, "")
            .replace(",", ".")
    );

    if (nome.toLowerCase().includes("mão de obra")) {

        maoObra = valor;

    } else {

        pecas.push({
            nome: nome,
            valor: valor
        });

    }

});

    atualizarOrcamento();

    status.textContent = "Orçamento atualizado!";


let resposta = "";

resultados.forEach(resultado => {

    resposta += resultado[1].trim() + ", " +
        resultado[2] + " reais. ";

});

const totalAtual = pecas.reduce(
    (soma, peca) => soma + peca.valor, 0
) + maoObra;

resposta += "Total do orçamento: " +
    formatarMoeda(totalAtual);

falar(resposta + ". O orçamento está correto?");

}


function atualizarOrcamento() {

    const lista = document.getElementById("listaPecas");

    lista.innerHTML = "";

    let total = 0;

    pecas.forEach(peca => {

        const item = document.createElement("li");

        const nomePeca = document.createElement("span");
        nomePeca.className = "nome-peca";
        nomePeca.textContent = peca.nome;

        const valorPeca = document.createElement("span");
        valorPeca.className = "valor-peca";
        valorPeca.textContent = formatarMoeda(peca.valor);

        item.appendChild(nomePeca);
        item.appendChild(valorPeca);

        lista.appendChild(item);

        total += peca.valor;
    });

    document.getElementById("totalPecas").textContent =
        formatarMoeda(total);

    document.getElementById("maoObra").textContent =
        formatarMoeda(maoObra);

    document.getElementById("totalGeral").textContent =
        formatarMoeda(total + maoObra);

        salvarOrcamento();
        solicitarConfirmacao();
}

const btnOuvir = document.getElementById("btnOuvir");

function falar(texto) {

    window.speechSynthesis.cancel();

    const voz = new SpeechSynthesisUtterance(texto);

    voz.lang = "pt-BR";
    voz.rate = 0.9;
    voz.pitch = 1;

    window.speechSynthesis.speak(voz);
}

btnOuvir.addEventListener("click", () => {

    if (pecas.length === 0 && maoObra === 0) {
        falar("Nenhum orçamento cadastrado.");
        return;
    }

    let mensagem = "Seu orçamento atual. ";

    let total = 0;

    pecas.forEach(peca => {

        mensagem += peca.nome + ", " +
            formatarMoeda(peca.valor) + ". ";

        total += peca.valor;

    });

    mensagem += "Total de peças e serviços: " +
        formatarMoeda(total) + ". ";

    mensagem += "Mão de obra: " +
        formatarMoeda(maoObra) + ". ";

    mensagem += "Valor total do orçamento: " +
        formatarMoeda(total + maoObra) + ".";

    falar(mensagem);
});

const btnCompartilhar = document.getElementById("btnCompartilhar");

btnCompartilhar.addEventListener("click", () => {

    if (pecas.length === 0 && maoObra === 0) {
        falar("Nenhum orçamento cadastrado.");
        return;
    }

    let mensagem = "🔧 *OFICINA DO CLAUDIÃO*\n";
mensagem += "_Orçamento automotivo_\n\n";
mensagem += "━━━━━━━━━━━━━━━━━\n\n";
mensagem += "📋 *PEÇAS E SERVIÇOS*\n\n";

let total = 0;

pecas.forEach(peca => {

    const nome = peca.nome.charAt(0).toUpperCase() +
        peca.nome.slice(1);

    mensagem += "• " + nome + " — " +
        formatarMoeda(peca.valor) + "\n";

    total += peca.valor;

});

mensagem += "\n━━━━━━━━━━━━━━━━━\n\n";

mensagem += "*Subtotal:* " +
    formatarMoeda(total) + "\n";

mensagem += "*Mão de obra:* " +
    formatarMoeda(maoObra) + "\n\n";

mensagem += "💰 *VALOR TOTAL: " +
    formatarMoeda(total + maoObra) + "*\n\n";

mensagem += "━━━━━━━━━━━━━━━━━\n\n";
mensagem += "Agradecemos pela preferência!\n";
mensagem += "_Oficina do Claudião_";

    const link = "https://wa.me/?text=" +
        encodeURIComponent(mensagem);

    window.open(link, "_blank");

});

const btnLimpar = document.getElementById("btnLimpar");
const confirmacaoLimpar = document.getElementById("confirmacaoLimpar");
const btnConfirmarLimpar = document.getElementById("btnConfirmarLimpar");
const btnCancelarLimpar = document.getElementById("btnCancelarLimpar");

btnLimpar.addEventListener("click", () => {

    confirmacaoLimpar.hidden = false;

    falar("Deseja apagar o orçamento atual e começar um novo?");

    confirmacaoLimpar.scrollIntoView({
        behavior: "smooth",
        block: "center"
    });

});

btnConfirmarLimpar.addEventListener("click", () => {

    pecas = [];
    maoObra = 0;

    atualizarOrcamento();

    confirmacaoLimpar.hidden = true;

    status.textContent = "Novo orçamento iniciado.";

    falar("Novo orçamento iniciado.");

});

btnCancelarLimpar.addEventListener("click", () => {

    confirmacaoLimpar.hidden = true;

    falar("Orçamento mantido.");

});

function salvarOrcamento() {

    const dados = {
        pecas: pecas,
        maoObra: maoObra
    };

    localStorage.setItem(
        "orcamentoOficina",
        JSON.stringify(dados)
    );
}

function carregarOrcamento() {

    const dadosSalvos = localStorage.getItem(
        "orcamentoOficina"
    );

    if (dadosSalvos) {

        const dados = JSON.parse(dadosSalvos);

        pecas = dados.pecas;
        maoObra = dados.maoObra;

        atualizarOrcamento();

        status.textContent = "Orçamento recuperado.";

    }
}


function corrigirOrcamento(texto) {

    texto = texto.toLowerCase().trim();
    texto = texto.replace(
    /\s+[eé]\s*(?=\d)/g,
    " "
);

    if (texto === "desfazer") {

        if (pecas.length > 0) {

            pecas.pop();

            atualizarOrcamento();

            falar("Última peça removida.");

        } else {

            falar("Não existem peças para remover.");

        }

        return true;
    }

    if (texto.startsWith("remover ")) {

        const nome = texto.replace("remover ", "").trim();

        const indice = pecas.findIndex(peca =>
            peca.nome.toLowerCase().includes(nome)
        );

        if (indice !== -1) {

            pecas.splice(indice, 1);

            atualizarOrcamento();

            falar("Peça removida com sucesso.");

        } else {

            falar("Peça não encontrada.");

        }

        return true;
    }

    const correcao = texto.match(
        /^corrigir (.+?) para (?:r\$\s*)?(\d+(?:[.,]\d{1,2})?)\s*(?:reais?)?$/i
    );

    if (correcao) {

        const nome = correcao[1].trim();
        const valor = Number(correcao[2].replace(",", "."));

        const peca = pecas.find(item =>
            item.nome.toLowerCase().includes(nome)
        );

        if (peca) {

            peca.valor = valor;

            atualizarOrcamento();

            falar("Valor corrigido para " + formatarMoeda(valor));

        } else {

            falar("Peça não encontrada.");

        }

        return true;
    }

    return false;
}

const btnConfirmar = document.getElementById("btnConfirmar");
const btnCorrigir = document.getElementById("btnCorrigir");
const confirmacao = document.getElementById("confirmacao");

function solicitarConfirmacao() {

    btnCompartilhar.disabled = true;

    confirmacao.hidden = 
        pecas.length === 0 && maoObra === 0;
}

btnConfirmar.addEventListener("click", () => {

    confirmacao.hidden = true;

    btnCompartilhar.disabled = false;

    status.textContent = "Orçamento confirmado.";

    falar("Orçamento confirmado. Você já pode enviar pelo WhatsApp.");

});

btnCorrigir.addEventListener("click", () => {

    if (btnGravar.disabled) {
        return;
    }

    if (modoCorrecao &&
        btnGravar.textContent.includes("Finalizar")) {

        btnGravar.click();
        return;
    }

    if (btnGravar.textContent.includes("Finalizar")) {
        return;
    }

    modoCorrecao = true;

    btnGravar.click();

});


solicitarConfirmacao();
carregarOrcamento();

