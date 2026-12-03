# Content System 2027 · Kickoff

Página de apresentação interativa usada no kickoff de 02/12/2026. É uma página só (`index.html`) que funciona ao mesmo tempo como slide e como formulário: quem apresenta controla as telas e as rodadas de perguntas, e quem está na call responde pelo celular ou pelo computador.

## Como funciona

**Dois links, mesma página**

- `?apresentador=CHAVE` mostra a barra de comando no rodapé. Só quem apresenta usa esse link.
- O link sem parâmetro é o da plateia: segue a tela do apresentador sozinho e mostra os campos de resposta quando uma rodada está aberta.

**A estrutura de controle em cima das perguntas**

Cada rodada (`r1`, `r2`, `r3`) tem dois estados: `aberta` e `revelada`. A barra do apresentador muda conforme o momento:

| Momento | Botões |
|---|---|
| Rodada fechada, sem respostas | **Abrir rodada** |
| Rodada aberta | **2 min** / **3 min** (relógio pra todo mundo) · **Fechar e revelar** |
| Fechada com respostas | **Revelar** |
| Revelada | **Esconder** · **Reabrir** |
| Sempre que tiver resposta | **Zerar** (pede confirmação) |

Além disso: ← → (ou setas do teclado) trocam a tela de todo mundo, e um contador mostra quantas respostas já chegaram, sem mostrar o conteúdo antes da hora.

As respostas são anônimas. Cada aparelho gera um código aleatório (salvo no navegador) pra poder editar a própria resposta. Nunca vai nome nem e-mail. Na revelação, a ordem é embaralhada pra não entregar quem respondeu primeiro.

**As três rodadas do kickoff**

- `r1`: uma frase livre (até 280 caracteres)
- `r2`: distribuir 10 pontos entre Agência, Educação e Tecnologia, com um porquê
- `r3`: até 3 itens em cada coluna: fica / sai / entra

Pra trocar as perguntas, mexa nas telas do `index.html` e na função `limpar()` do Apps Script (ela valida o formato de cada rodada).

## Backend (Google Apps Script)

O "cérebro" fica em `apps-script/Code.gs` e grava tudo numa planilha do Google:

1. Crie uma planilha nova no Google Sheets.
2. Extensões > Apps Script. Cole o `Code.gs` inteiro e salve.
3. Troque `CHAVE` por uma chave sua (qualquer texto aleatório).
4. Implantar > Nova implantação > App da Web. Executar como: Eu. Quem pode acessar: Qualquer pessoa.
5. Copie a URL que termina em `/exec` e cole na `const API` no topo do script do `index.html`.

O estado das telas fica em cache (6 h) e nas propriedades do script. As respostas ficam na aba `respostas` da planilha, com histórico. O "Zerar" não apaga linhas, só marca como apagada.

## Modo ensaio

Com `const API = ''` (como está neste repositório), a página roda sozinha no navegador, sem backend: abre como apresentador e tudo funciona localmente. Bom pra ensaiar e pra adaptar o layout antes de ligar a planilha.

## Hospedagem

É HTML estático. Sobe em qualquer host (no nosso caso, o de sites da Koko). Só lembrar de não mandar o link com `?apresentador=` no chat da reunião.
