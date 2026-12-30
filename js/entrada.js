/* Entrada com o Google. O token vai para o servidor, que é quem confere. */
import { chamar } from './api.js';
import { navegadorEmbutido } from './regras.js';

const $ = (s) => document.querySelector(s);
const aviso = $('#aviso'), google_ = $('#google'), repetir = $('#google-repetir'), embutido = $('#embutido');
let script = null, iniciado = false, entrar = null, ignorarEmbutido = false;

const temGoogle = () => !!(window.google && google.accounts);
const carregarGoogle = () => (script = script || new Promise((ok) => {
  if (temGoogle()) { ok(); return; }
  const s = document.createElement('script');
  s.src = 'https://accounts.google.com/gsi/client';
  s.onload = ok;
  s.onerror = () => { script = null; s.remove(); ok(); };
  document.head.appendChild(s);
}));

async function recebeu(r) {
  if (!window.CONFIG.API_URL) { aviso.textContent = 'O login do Google está funcionando neste endereço.'; return; }
  aviso.textContent = 'Entrando… pode levar alguns segundos.'; google_.hidden = true;
  try { const d = await chamar('entrar', r.credential); aviso.textContent = ''; entrar(d); }
  catch (e) { aviso.textContent = e.message; }
  finally { google_.hidden = false; }
}

async function mostrarBotao(msg) {
  repetir.hidden = true;
  if (!window.CONFIG.GOOGLE_CLIENT_ID) { aviso.textContent = 'Em preparação.'; return; }
  aviso.textContent = msg || 'Carregando o botão do Google…';
  await carregarGoogle();
  if (!temGoogle()) { aviso.textContent = 'O botão do Google não carregou. Confira a internet e tente de novo.'; repetir.hidden = false; return; }
  if (!iniciado) {
    google.accounts.id.initialize({ client_id: window.CONFIG.GOOGLE_CLIENT_ID, callback: recebeu });
    google.accounts.id.renderButton(google_, { theme: 'outline', size: 'large', text: 'signin_with', shape: 'pill', locale: 'pt-BR', width: 280 });
    iniciado = true;
  }
  aviso.textContent = msg || '';
}
repetir.addEventListener('click', () => mostrarBotao());

/* ---- aberto por dentro do Instagram e parecidos: o Google recusa o login ali ---- */
function mostrarEmbutido({ app, sistema }) {
  $('#embutido-onde').textContent = app ? 'O Google não deixa entrar por dentro do ' + app + '.' : 'O Google não deixa entrar por dentro de outro aplicativo.';
  $('#embutido-passo').textContent = sistema === 'ios' ? 'Escolha “Abrir no navegador” ou “Abrir no Safari”.' : 'Escolha “Abrir no navegador” ou “Abrir no Chrome”.';
  $('#embutido-link').value = location.origin + location.pathname;
}
$('#embutido-copiar').addEventListener('click', async () => {
  const campo = $('#embutido-link'), dito = $('#embutido-aviso');
  let copiou = false;
  try { await navigator.clipboard.writeText(campo.value); copiou = true; }
  catch (_) { campo.focus(); campo.select(); try { copiou = document.execCommand('copy'); } catch (e) { /* fica selecionado para copiar à mão */ } }
  dito.textContent = copiou ? 'Link copiado. Agora é só colar no navegador.' : 'Segure o dedo sobre o link para copiar.';
});
$('#embutido-ignorar').addEventListener('click', () => { ignorarEmbutido = true; mostrarEntrada(entrar); });

export function mostrarEntrada(aoEntrar, msg) {
  entrar = aoEntrar;
  const dentro = !ignorarEmbutido && window.CONFIG.GOOGLE_CLIENT_ID && navegadorEmbutido(navigator.userAgent);
  embutido.hidden = !dentro; $('#entrar').hidden = !!dentro;
  if (dentro) mostrarEmbutido(dentro); else mostrarBotao(msg);
}
