# Impressão de Etiquetas Zebra ZT230

Script Node.js para gerar e imprimir etiquetas numeradas sequencialmente em uma impressora Zebra ZT230, usando mídia de **duas colunas** (duas etiquetas lado a lado por avanço). O usuário informa a quantidade e o script monta o ZPL e envia para a impressora.

## Como funciona

1. Pergunta no terminal quantas etiquetas devem ser impressas.
2. Gera a numeração formatada com 4 dígitos e zeros à esquerda (`0001`, `0002`, ... `1000`).
3. Distribui os números **dois por avanço** (coluna esquerda e coluna direita).
4. Monta o ZPL de todas as etiquetas e envia para a impressora.

## Requisitos

- Node.js (v16+, por conta do `readline/promises`)
- Impressora Zebra ZT230 (203 dpi)
- Acesso à impressora por **rede** (porta 9100) **ou** por **compartilhamento Windows**

## Configuração

Ajuste as constantes no topo do arquivo conforme o seu ambiente:

```javascript
const ipImpressora = "192.168.1.250";     // IP da impressora na rede
const nomeShareImpressora = "ZEBRATESTE";  // nome do compartilhamento no Windows
```

## Métodos de impressão

O script traz dois métodos. Por padrão o de **compartilhamento** está ativo e o de **rede** comentado no `main()`:

```javascript
// imprimirRede(zplFinal);   // via TCP/IP porta 9100
imprimirShare(zplFinal);     // via compartilhamento Windows (\\localhost\ZEBRATESTE)
```

### `imprimirRede(zpl)`
Abre um socket TCP na porta 9100 (raw ZPL da Zebra) e envia o conteúdo. Tem tratamento de `connect`, `error`, `timeout` (5s) e `close`. Recomendado quando a impressora tem placa de rede ou está atrás de um print server.

### `imprimirShare(zpl)`
Escreve o ZPL diretamente no caminho de compartilhamento da impressora no Windows. Exige que a ZT230 esteja compartilhada com o nome definido em `nomeShareImpressora`.

## Uso

```bash
node index.js
```

Ao executar, o terminal pede:

```
Digite a qtd de etiquetas:
```

Digite um número inteiro positivo. O script valida a entrada e aborta se o valor for inválido.

## Formatação da numeração

A função `formatar` garante sempre 4 dígitos com zeros à esquerda:

```javascript
const formatar = (n) => String(n).padStart(4, "0");
// 1    -> "0001"
// 50   -> "0050"
// 1000 -> "1000"
```

> **Atenção:** valores acima de 9999 estouram os 4 dígitos. Se precisar imprimir mais de 9999 etiquetas, ajuste o `padStart`.

## Layout ZPL (duas colunas)

Cada bloco `^XA ... ^XZ` imprime **duas etiquetas** lado a lado. Os valores abaixo são calibrados para mídia de **50 mm × 25 mm** a 203 dpi (8 dots/mm):

| Comando | Valor | Significado |
|---|---|---|
| `^PW816` | 816 dots | Largura total da mídia (400 + gap 16 + 400) |
| `^LL200` | 200 dots | Altura da etiqueta (25 mm × 8) |
| `^FO0,55` | X=0 | Início da coluna esquerda |
| `^FO416,55` | X=416 | Início da coluna direita (400 + gap 16) |
| `^FB400,1,0,C,0` | 400 dots | Largura de cada coluna, texto centralizado |
| `^A0N,90,90` | 90 dots | Fonte (altura × largura) |

> **Calibração:** o `^PW` e o X da segunda coluna dependem do **gap horizontal** real entre as etiquetas da sua mídia. Ajuste esses números conforme a primeira impressão de teste. Se o texto cortar, reduza a fonte para `^A0N,60,60`.

## Distribuição dos números

O laço avança de 2 em 2, colocando um número em cada coluna. Se a quantidade for ímpar, a última coluna direita fica vazia:

```javascript
for (let i = 1; i <= numeroFinal; i += 2) {
    const esq = formatar(i);
    const dir = (i + 1 <= numeroFinal) ? formatar(i + 1) : "";
    // ...
}
```

## Estrutura do arquivo

- **Constantes de configuração** — IP e nome do compartilhamento
- **`imprimirRede`** — envio via socket TCP (porta 9100)
- **`imprimirShare`** — envio via compartilhamento Windows
- **`formatar`** — padroniza a numeração em 4 dígitos
- **`main`** — lê a entrada, gera o ZPL e dispara a impressão

## Observações

- O `rl.close()` no fim do `main()` libera o `readline` para o processo encerrar.
- Ao usar `imprimirRede`, o processo só encerra de fato quando o evento `close` do socket dispara — não force `process.exit()` antes, ou o envio pode ser cortado.