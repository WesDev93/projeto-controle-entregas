
let entregas = JSON.parse(localStorage.getItem("entregas")) || [];

function registrarEntrega() {

    let valorEntrega = Number(document.getElementById("valor-rota").value);
    let gastoCombustivel = Number(document.getElementById("gasto-combustivel").value);

    if (valorEntrega <= 0 || gastoCombustivel < 0) {
        alert("Informe valores válidos.");
        return;
    }

    let entrega = {
        id: Date.now(),
        data: new Date().toLocaleDateString("pt-BR"),
        valor: valorEntrega,
        combustivel: gastoCombustivel,
        lucro: valorEntrega - gastoCombustivel
    };

    entregas.push(entrega);

    salvarEntregas();
    atualizarPainel();

    document.getElementById("valor-rota").value = "";
    document.getElementById("gasto-combustivel").value = "";
}

function salvarEntregas() {
    localStorage.setItem("entregas", JSON.stringify(entregas));
}

function atualizarPainel() {

    let faturamento = 0;
    let despesas = 0;
    let lucroTotal = 0;

    entregas.forEach(function(entrega) {
        faturamento += entrega.valor;
        despesas += entrega.combustivel;
        lucroTotal += entrega.lucro;
    });

    document.getElementById("faturamento").innerText = formatarMoeda(faturamento);
    document.getElementById("despesas").innerText = formatarMoeda(despesas);
    document.getElementById("lucro-total").innerText = formatarMoeda(lucroTotal);

    exibirHistorico();
}

function exibirHistorico() {

    let lista = document.getElementById("lista-entregas");

    if (entregas.length === 0) {
        lista.innerHTML = "<p>Nenhuma entrega registrada.</p>";
        return;
    }

    lista.innerHTML = "";

    entregas.forEach(function(entrega, indice) {

        let item = document.createElement("div");
        item.className = "entrega-item";

        let informacoes = document.createElement("div");

        informacoes.innerHTML = `
            <strong>Entrega #${indice + 1}</strong><br>
            Data: ${entrega.data}<br>
            Faturamento: ${formatarMoeda(entrega.valor)}<br>
            Combustível: ${formatarMoeda(entrega.combustivel)}<br>
            Lucro: ${formatarMoeda(entrega.lucro)}
        `;

        let botaoExcluir = document.createElement("button");
        botaoExcluir.innerText = "Excluir";
        botaoExcluir.className = "botao-excluir";

        botaoExcluir.onclick = function() {
            excluirEntrega(entrega.id);
        };

        item.appendChild(informacoes);
        item.appendChild(botaoExcluir);

        lista.appendChild(item);
    });
}

function excluirEntrega(id) {

    entregas = entregas.filter(function(entrega) {
        return entrega.id !== id;
    });

    salvarEntregas();
    atualizarPainel();
}

function formatarMoeda(valor) {
    return valor.toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL"
    });
}

atualizarPainel();
