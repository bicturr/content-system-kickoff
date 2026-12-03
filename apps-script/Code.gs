/**
 * Content System 2027 · Kickoff (02/12/2026)
 * Cérebro (backend) da página index.html deste repositório
 *
 * COMO INSTALAR (5 min):
 * 1. Crie uma planilha nova no Google Sheets (nome sugerido: "Kickoff Content System · respostas").
 * 2. Menu Extensões > Apps Script. Apague o que estiver lá e cole ESTE arquivo inteiro. Salve.
 * 3. Botão azul "Implantar" > "Nova implantação" > engrenagem > "App da Web".
 *    - Executar como: Eu
 *    - Quem pode acessar: Qualquer pessoa
 * 4. Autorize (Avançado > acessar projeto). Copie a URL que termina em /exec e cole na const API do index.html.
 *
 * As respostas são anônimas: a página manda só um código aleatório do aparelho
 * (pra pessoa poder editar a própria resposta), nunca nome ou e-mail.
 */

const CHAVE = 'TROQUE-ESTA-CHAVE'; // chave do apresentador (vai no link ?apresentador=TROQUE-ESTA-CHAVE)
const RODADAS = ['r1', 'r2', 'r3'];
const TTL = 21600; // 6 h de cache

function doGet(e) {
  return saida(lerTudo());
}

function doPost(e) {
  let d = {};
  try { d = JSON.parse(e.postData.contents); } catch (err) { return saida({ erro: 'json' }); }
  const trava = LockService.getScriptLock();
  trava.waitLock(10000);
  try {
    if (d.a === 'responder') return saida(responder(d));
    if (d.a === 'controlar') {
      if (d.k !== CHAVE) return saida({ erro: 'chave' });
      return saida(controlar(d));
    }
    return saida({ erro: 'acao' });
  } finally {
    trava.releaseLock();
  }
}

/* ---------- estado ---------- */
function estadoPadrao() {
  const r = {};
  RODADAS.forEach(function (id) { r[id] = { aberta: false, revelada: false }; });
  return { tela: 0, rodadas: r, timer: 0 };
}

function lerEstado() {
  const c = CacheService.getScriptCache().get('estado');
  if (c) return JSON.parse(c);
  const p = PropertiesService.getScriptProperties().getProperty('estado');
  const est = p ? JSON.parse(p) : estadoPadrao();
  CacheService.getScriptCache().put('estado', JSON.stringify(est), TTL);
  return est;
}

function gravarEstado(est) {
  const s = JSON.stringify(est);
  CacheService.getScriptCache().put('estado', s, TTL);
  PropertiesService.getScriptProperties().setProperty('estado', s);
}

/* ---------- respostas ---------- */
function lerRespostas(id) {
  const c = CacheService.getScriptCache().get('resp_' + id);
  if (c) return JSON.parse(c);
  // reconstrói da planilha: última resposta de cada aparelho
  const aba = abaRespostas();
  const linhas = aba.getDataRange().getValues().slice(1);
  const mapa = {};
  linhas.forEach(function (l) {
    if (l[1] === id) {
      if (l[4] === 'apagada') delete mapa[l[2]];
      else mapa[l[2]] = JSON.parse(l[3]);
    }
  });
  CacheService.getScriptCache().put('resp_' + id, JSON.stringify(mapa), TTL);
  return mapa;
}

function responder(d) {
  const est = lerEstado();
  if (RODADAS.indexOf(d.r) < 0) return { erro: 'rodada' };
  if (!est.rodadas[d.r].aberta) return { erro: 'fechada' };
  const id = String(d.c || '').slice(0, 40);
  if (!id) return { erro: 'aparelho' };
  const v = limpar(d.r, d.v);
  if (!v) return { erro: 'valor' };
  const mapa = lerRespostas(d.r);
  mapa[id] = v;
  CacheService.getScriptCache().put('resp_' + d.r, JSON.stringify(mapa), TTL);
  abaRespostas().appendRow([new Date(), d.r, id, JSON.stringify(v), '']);
  return { ok: true };
}

function limpar(r, v) {
  const txt = function (s, n) { return String(s || '').replace(/\s+/g, ' ').trim().slice(0, n); };
  if (r === 'r1') { const f = txt(v && v.frase, 280); return f ? { frase: f } : null; }
  if (r === 'r2') {
    const a = Math.round(+v.agencia || 0), e = Math.round(+v.educacao || 0), t = Math.round(+v.tecnologia || 0);
    if (a < 0 || e < 0 || t < 0 || a + e + t !== 10) return null;
    return { agencia: a, educacao: e, tecnologia: t, porque: txt(v.porque, 200) };
  }
  if (r === 'r3') {
    const lista = function (x) { return (Array.isArray(x) ? x : []).map(function (s) { return txt(s, 140); }).filter(String).slice(0, 3); };
    const o = { fica: lista(v.fica), sai: lista(v.sai), entra: lista(v.entra) };
    return (o.fica.length + o.sai.length + o.entra.length) ? o : null;
  }
  return null;
}

/* ---------- apresentador ---------- */
function controlar(d) {
  const est = lerEstado();
  if (d.o === 'tela') est.tela = Math.max(0, Math.min(20, Math.round(+d.v || 0)));
  if (d.o === 'abrir' || d.o === 'fechar' || d.o === 'revelar' || d.o === 'esconder') {
    const r = est.rodadas[d.r]; if (!r) return { erro: 'rodada' };
    if (d.o === 'abrir') { r.aberta = true; r.revelada = false; }
    if (d.o === 'fechar') r.aberta = false;
    if (d.o === 'revelar') { r.aberta = false; r.revelada = true; }
    if (d.o === 'esconder') r.revelada = false;
  }
  if (d.o === 'timer') est.timer = d.v ? Date.now() + Math.round(+d.v) * 1000 : 0;
  if (d.o === 'zerar') {
    // apaga as respostas de uma rodada (só do jogo; a planilha guarda o histórico marcado como apagado)
    const mapa = lerRespostas(d.r);
    Object.keys(mapa).forEach(function (id) { abaRespostas().appendRow([new Date(), d.r, id, '{}', 'apagada']); });
    CacheService.getScriptCache().put('resp_' + d.r, '{}', TTL);
    if (est.rodadas[d.r]) { est.rodadas[d.r].revelada = false; }
  }
  gravarEstado(est);
  return lerTudo();
}

/* ---------- leitura pública ---------- */
function lerTudo() {
  const est = lerEstado();
  const rod = {};
  RODADAS.forEach(function (id) {
    const mapa = lerRespostas(id);
    const ids = Object.keys(mapa).sort(); // ordem neutra, não revela quem respondeu primeiro
    rod[id] = {
      aberta: est.rodadas[id].aberta,
      revelada: est.rodadas[id].revelada,
      n: ids.length,
      respostas: est.rodadas[id].revelada ? ids.map(function (k) { return mapa[k]; }) : null
    };
  });
  return { tela: est.tela, rodadas: rod, timer: est.timer, agora: Date.now() };
}

function abaRespostas() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let aba = ss.getSheetByName('respostas');
  if (!aba) {
    aba = ss.insertSheet('respostas');
    aba.appendRow(['quando', 'rodada', 'aparelho (aleatório)', 'resposta', 'obs']);
    aba.setFrozenRows(1);
  }
  return aba;
}

function saida(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
