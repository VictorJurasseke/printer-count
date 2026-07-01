const net = require("net");
const fs = require("fs");
const readline = require("readline/promises");

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

const ipImpressora = "192.168.1.250";
const nomeShareImpressora = "ZEBRATESTE";

function imprimirRede(zpl) {
    const client = new net.Socket();
    client.setTimeout(5000);

    client.on("connect", () => {
        console.log("CONEXÃO ESTABELECIDA, ENVIANDO ZPL");
        client.write(zpl);
        client.end();
    });

    client.on("error", (err) => {
        console.log("OCORREU UM ERRO\n");
        console.error(err);
    });

    client.on("timeout", () => {
        console.log("TIMEOUT — VERIFICAR IP OU PORTA DA IMPRESSORA");
        client.destroy();
    });

    client.on("close", () => {
        console.log("CONEXÃO ENCERRADA.");
    });

    client.connect(9100, ipImpressora);
}


const formatar = (n) => String(n).padStart(4, "0");

const imprimirShare = (zpl) => {
    fs.writeFile(`\\\\localhost\\${nomeShareImpressora}`, zpl, (err) => {
        if (err) return console.error("Erro:", err);
        console.log("Enviado");
    });
};

const main = async () => {
    const resposta = await rl.question("Digite a qtd de etiquetas: ");
    const numeroFinal = Number(resposta);

    if (!Number.isInteger(numeroFinal) || numeroFinal <= 0) {
        console.log("Valor inválido.");
        rl.close();
        return;
    }

    const zpl = [];
    const totalStr = String(numeroFinal);

    console.log(`\n\nINICIANDO PROCESSO DE IMPRESSÃO DE ${numeroFinal} ETIQUETAS`);

    for (let i = 1; i <= numeroFinal; i += 2) {
        const esq = formatar(i);
        const dir = (i + 1 <= numeroFinal) ? formatar(i + 1) : "";


        const stringZPLCode = `
^XA
^PW816
^LL200

^FO0,55
^FB400,1,0,C,0
^A0N,90,90
^FD${esq}^FS

^FO416,55
^FB400,1,0,C,0
^A0N,90,90
^FD${dir}^FS

^XZ
`;
        zpl.push(stringZPLCode);
    }

    console.log("FINALIZADO, INICIANDO CONEXÃO COM A IMPRESSORA");

    const zplFinal = zpl.join("");
    // imprimirRede(zplFinal);
    imprimirShare(zplFinal);

    rl.close();
};

main();