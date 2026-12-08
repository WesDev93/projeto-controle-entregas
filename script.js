function calcularLucro() { 

    let valorEntrega = Number(document.getElementById("valor-rota").value);

    let gastoCombustivel = Number(document.getElementById("gasto-combustivel").value);
    
    let lucro = valorEntrega - gastoCombustivel;
    
    document.getElementById("resultado").innerText = "Lucro: R$ " + lucro;
}