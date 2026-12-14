
// Carregar entregas armazenadas

let entregas = [];

try {
    let dadosSalvos = JSON.parse(localStorage.getItem("entregas"));

    if (Array.isArray(dadosSalvos)) {
        entregas = dadosSalvos;
    }
} catch (erro) {
    console.error("Erro ao carregar entregas:", erro);
}

// Registrar entrega

function registrarEntrega(evento) {

    evento.preventDefault();

    let dataEntrega = document.getElementById("data-entrega").value;
    let campoValor = document.getElementById("valor-rota");
    let campoCombustivel = document.getElementById("gasto-combustivel");

    let valorEntrega = Number(campoValor.value);
    let gastoCombustivel = Number(campoCombustivel.value);

    if (!dataEntrega) {
        exibirMensagem("Selecione a data da entrega.", true);
        return;
    }

    if (
        campoValor.value === "" ||
        campoCombustivel.value === "" ||
        !Number.isFinite(valorEntrega) ||
        !Number.isFinite(gastoCombustivel) ||
        valorEntrega <= 0 ||
        gastoCombustivel < 0
    ) {
        exibirMensagem("Informe valores válidos.", true);
        return;
    }

    let entrega = {
        id: Date.now(),
        data: dataEntrega.split("-").reverse().join("/"),
        valor: valorEntrega,
        combustivel: gastoCombustivel,
        lucro: valorEntrega - gastoCombustivel
    };

    entregas.push(entrega);

    if (!salvarEntregas()) {
        entregas.pop();
        return;
    }

    atualizarPainel();

    campoValor.value = "";
    campoCombustivel.value = "";

    exibirMensagem("Entrega registrada com sucesso!");

    campoValor.focus();
}

// Salvar entregas

function salvarEntregas() {

    try {
        localStorage.setItem("entregas", JSON.stringify(entregas));
        return true;
    } catch (erro) {
        console.error("Erro ao salvar:", erro);
        exibirMensagem("Não foi possível salvar os dados.", true);
        return false;
    }
}

// Converter data brasileira

function converterData(data) {

    let [dia, mes, ano] = data.split("/");

    return new Date(
        Number(ano),
        Number(mes) - 1,
        Number(dia)
    );
}

// Filtrar entregas

function filtrarEntregas() {

    let periodo = document.getElementById("filtro-periodo").value;

    if (periodo === "todos") {
        return entregas;
    }

    let hoje = new Date();
    hoje.setHours(0, 0, 0, 0);

    if (periodo === "hoje") {

        return entregas.filter(function (entrega) {
            return converterData(entrega.data).getTime() === hoje.getTime();
        });

    }

    if (periodo === "semana") {

        let limite = new Date(hoje);
        limite.setDate(limite.getDate() - 6);

        return entregas.filter(function (entrega) {

            let data = converterData(entrega.data);

            return data >= limite && data <= hoje;

        });

    }

    if (periodo === "mes") {

        return entregas.filter(function (entrega) {

            let data = converterData(entrega.data);

            return data.getMonth() === hoje.getMonth() &&
                data.getFullYear() === hoje.getFullYear();

        });

    }

    return entregas;
}

// Atualizar painel financeiro

function atualizarPainel() {

    let faturamento = 0;
    let despesas = 0;
    let lucroTotal = 0;

    let entregasFiltradas = filtrarEntregas();

    entregasFiltradas.forEach(function (entrega) {

        faturamento += entrega.valor;
        despesas += entrega.combustivel;
        lucroTotal += entrega.lucro;

    });

    let totalEntregas = entregasFiltradas.length;
    let mediaLucro = 0;
    let margemLucro = 0;

    if (totalEntregas > 0) {
        mediaLucro = lucroTotal / totalEntregas;
    }

    if (faturamento > 0) {
        margemLucro = (lucroTotal / faturamento) * 100;
    }

    document.getElementById("faturamento").innerText =
        formatarMoeda(faturamento);

    document.getElementById("despesas").innerText =
        formatarMoeda(despesas);

    document.getElementById("lucro-total").innerText =
        formatarMoeda(lucroTotal);

    document.getElementById("total-entregas").innerText =
        totalEntregas;

    document.getElementById("media-lucro").innerText =
        formatarMoeda(mediaLucro);

    document.getElementById("margem-lucro").innerText =
        margemLucro.toLocaleString("pt-BR", {
            maximumFractionDigits: 1
        }) + "%";

    document.getElementById("lucro-total").classList.toggle(
        "valor-negativo", lucroTotal < 0
    );

    document.getElementById("media-lucro").classList.toggle(
        "valor-negativo", mediaLucro < 0
    );

    document.getElementById("margem-lucro").classList.toggle(
        "valor-negativo", margemLucro < 0
    );

    document.getElementById("botao-exportar").disabled =
        totalEntregas === 0;

    exibirHistorico(entregasFiltradas);
}

// Exibir histórico

function exibirHistorico(entregasFiltradas) {

    let lista = document.getElementById("lista-entregas");

    lista.innerHTML = "";

    if (entregasFiltradas.length === 0) {

        lista.innerHTML =
            "<p>Nenhuma entrega encontrada neste período.</p>";

        return;
    }

    let entregasOrdenadas = [...entregasFiltradas];

    entregasOrdenadas.sort(function (a, b) {

        return converterData(b.data) - converterData(a.data)
            || b.id - a.id;

    });

    entregasOrdenadas.forEach(function (entrega, indice) {

        let item = document.createElement("div");
        item.className = "entrega-item";

        let informacoes = document.createElement("div");

        informacoes.innerHTML = `
            <strong>Entrega #${indice + 1}</strong><br>
            Data: ${entrega.data}<br>
            Faturamento: ${formatarMoeda(entrega.valor)}<br>
            Combustível: ${formatarMoeda(entrega.combustivel)}<br>
            <span class="lucro-entrega ${entrega.lucro < 0 ? "valor-negativo" : ""}">
                Lucro: ${formatarMoeda(entrega.lucro)}
            </span>
        `;

        let botaoExcluir = document.createElement("button");

        botaoExcluir.innerText = "Excluir";
        botaoExcluir.className = "botao-excluir";
        botaoExcluir.type = "button";

        botaoExcluir.onclick = function () {
            excluirEntrega(entrega.id);
        };

        item.appendChild(informacoes);
        item.appendChild(botaoExcluir);

        lista.appendChild(item);

    });
}

// Excluir entrega

function excluirEntrega(id) {

    let confirmar = confirm(
        "Tem certeza de que deseja excluir esta entrega?"
    );

    if (!confirmar) {
        return;
    }

    let entregasAnteriores = entregas;

    entregas = entregas.filter(function (entrega) {
        return entrega.id !== id;
    });

    if (!salvarEntregas()) {
        entregas = entregasAnteriores;
        return;
    }

    atualizarPainel();

    exibirMensagem("Entrega excluída com sucesso!");
}

// Formatar moeda brasileira

function formatarMoeda(valor) {

    return valor.toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL"
    });

}

// Exibir mensagens

let temporizadorMensagem;

function exibirMensagem(texto, erro = false) {

    let mensagem = document.getElementById("mensagem");

    mensagem.innerText = texto;

    mensagem.classList.toggle("erro", erro);

    clearTimeout(temporizadorMensagem);

    temporizadorMensagem = setTimeout(function () {
        mensagem.innerText = "";
    }, 4000);

}

// Exportar histórico para CSV

function exportarCSV() {

    let entregasFiltradas = filtrarEntregas();

    if (entregasFiltradas.length === 0) {
        alert("Não existem entregas para exportar.");
        return;
    }

    let linhas = [
        "Data;Faturamento;Combustível;Lucro"
    ];

    entregasFiltradas.forEach(function (entrega) {

        let linha = [
            entrega.data,
            entrega.valor.toFixed(2).replace(".", ","),
            entrega.combustivel.toFixed(2).replace(".", ","),
            entrega.lucro.toFixed(2).replace(".", ",")
        ];

        linhas.push(linha.join(";"));

    });

    let conteudo = "\uFEFF" + linhas.join("\r\n");

    let arquivo = new Blob([conteudo], {
        type: "text/csv;charset=utf-8;"
    });

    let url = URL.createObjectURL(arquivo);

    let link = document.createElement("a");

    link.href = url;
    link.download = "historico-entregas.csv";

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(function () {
        URL.revokeObjectURL(url);
    }, 1000);

}

// Preencher data atual

function preencherDataAtual() {

    let hoje = new Date();

    let ano = hoje.getFullYear();
    let mes = String(hoje.getMonth() + 1).padStart(2, "0");
    let dia = String(hoje.getDate()).padStart(2, "0");

    document.getElementById("data-entrega").value =
        `${ano}-${mes}-${dia}`;

}

// Eventos do sistema

document.getElementById("form-entrega")
    .addEventListener("submit", registrarEntrega);

document.getElementById("filtro-periodo")
    .addEventListener("change", atualizarPainel);

document.getElementById("botao-exportar")
    .addEventListener("click", exportarCSV);

// Inicialização

preencherDataAtual();
atualizarPainel();
