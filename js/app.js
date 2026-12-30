/* Início: decide qual tela abrir (entrada, dados do bebê ou checklist) e liga as partes. */
import { chamar, guardado, SessaoEncerrada } from './api.js';
import { criarMarcacoes } from './marcacoes.js';
import { criarChecklist } from './checklist.js';
import { criarConta } from './conta.js';
import { criarBebe } from './bebe.js';
import { mostrarEntrada } from './entrada.js';
import { pintarCena } from './cena.js';

const $ = (s) => document.querySelector(s);
const TITULO = document.title, ROTA_BEBE = '#bebe';
const telas = { entrada: $('#entrada'), bebe: $('#bebe'), checklist: $('#checklist') };
/* dados = última cópia de { gestante, catalogo }; bebeSalvos conta as edições, para uma busca antiga não desfazer a nova */
let sessao = guardado.ler('sessao'), dados = null, marcacoes = null, bebeSalvos = 0, aberta = '', rotaDaLista = '';

const guardarDados = (d) => { dados = d; guardado.gravar('dados', d); };

/** focar: leva o leitor de tela e o teclado para o título da tela nova (não no carregamento da página) */
function abrir(nome, focar) {
  if (aberta === nome) return;
  aberta = nome;
  $('#palco').dataset.tela = nome;
  for (const [k, t] of Object.entries(telas)) t.hidden = k !== nome;
  $('#cabecalho').hidden = nome === 'entrada';
  document.title = (nome === 'bebe' ? 'Dados do bebê | ' : '') + TITULO;
  scrollTo(0, 0);
  if (focar) telas[nome].querySelector('h1').focus({ preventScroll: true });
}

const checklist = criarChecklist({ marcacoes: () => marcacoes, aoRepetir: () => carregar() });
const bebe = criarBebe({ aoSalvar: salvarBebe, aoVoltar: abrirLista });
const conta = criarConta({ aoEditar: editarBebe, aoSair: sair, aoExcluir: excluir });

/* ---- qual tela mostrar: sem bebê, o primeiro acesso; #bebe, a edição; o resto do endereço é do checklist ---- */
function trocarRota(hash) { history.replaceState(null, '', location.pathname + location.search + hash); }
/** entra no histórico: o botão voltar do celular volta para a lista, na mesma aba e filtro */
function editarBebe() { if (aberta !== 'bebe') { rotaDaLista = location.hash; location.hash = ROTA_BEBE; } }
function abrirLista() { trocarRota(rotaDaLista); mostrar(true); }
function mostrar(focar) {
  if (!sessao || !dados) return;
  const g = dados.gestante;
  conta.mostrar(g);
  if (!g.bebe || location.hash === ROTA_BEBE) {
    if (aberta === 'bebe') return; /* não apaga o que está sendo digitado */
    bebe.mostrar(g.bebe);
    if (!g.bebe) pintarCena({ fracao: 0, feitos: 0, total: 32, direto: true });
    abrir('bebe', focar);
  } else { abrir('checklist', focar); checklist.mostrar(dados); }
}
addEventListener('hashchange', () => mostrar(true));

/* ---- sessão ---- */
function abrirEntrada(msg, focar) {
  pintarCena({ fracao: 0.36, feitos: 12, total: 32, direto: true }); /* só enfeite: ainda não há lista */
  abrir('entrada', focar); mostrarEntrada(entrou, msg);
}
function encerrar(msg) {
  if (marcacoes) marcacoes.parar();
  guardado.limpar(); sessao = null; marcacoes = null; dados = null;
  conta.fechar(); checklist.esquecer();
  rotaDaLista = ''; trocarRota('');
  abrirEntrada(msg, true);
}
function entrou(r) { sessao = r.sessao; guardado.gravar('sessao', sessao); iniciar(r); }

/** a cópia do aparelho acompanha o que o servidor confirmou: abrir sem internet mostra as marcações certas */
async function enviarMarcacoes(alteracoes) {
  const minha = sessao, m = await chamar('marcar', minha, alteracoes);
  if (dados && minha === sessao) { dados.gestante.marcados = m; guardarDados(dados); }
  return m;
}

/** novos = resposta do login; sem eles, abre com a cópia do aparelho e busca os dados frescos */
function iniciar(novos) {
  const minha = sessao;
  dados = novos ? { gestante: novos.gestante, catalogo: novos.catalogo } : guardado.ler('dados');
  if (marcacoes) marcacoes.parar();
  marcacoes = criarMarcacoes({
    inicial: dados && dados.gestante.marcados, pendentes: guardado.ler('pendentes'),
    enviar: enviarMarcacoes, guardar: (p) => { if (minha === sessao) guardado.gravar('pendentes', p); },
    aoMudar: () => { if (minha === sessao) checklist.sincronia(marcacoes.situacao()); },
    aoEncerrar: (e) => {
      if (minha !== sessao) return true; /* resposta atrasada de quem já saiu */
      if (e instanceof SessaoEncerrada) { encerrar(e.message); return true; }
      return false;
    }
  });
  if (dados) { guardarDados(dados); mostrar(!!novos); }
  if (!novos) carregar();
}

/** busca os dados frescos; com cópia no aparelho, a tela já está aberta e uma falha não atrapalha */
async function carregar() {
  if (!dados) { conta.mostrar({}); abrir('checklist'); checklist.carregando(); }
  const minha = sessao, desde = marcacoes.envios(), salvos = bebeSalvos;
  try {
    const d = await chamar('carregar', minha);
    if (minha !== sessao) return; /* saiu ou trocou de conta enquanto carregava */
    marcacoes.atualizar(d.gestante.marcados, desde);
    d.gestante.marcados = marcacoes.atuais();
    if (salvos !== bebeSalvos) d.gestante.bebe = dados.gestante.bebe;
    guardarDados(d); mostrar();
  } catch (e) {
    if (minha !== sessao) return;
    if (e instanceof SessaoEncerrada) encerrar(e.message);
    else if (!dados) checklist.erro(e.message);
  }
}

/* ---- conta ---- */
async function salvarBebe(b) {
  const minha = sessao;
  try {
    const g = await chamar('salvarBebe', minha, b);
    if (minha !== sessao) return;
    bebeSalvos++; dados.gestante.bebe = g.bebe; guardarDados(dados);
    abrirLista();
  } catch (e) {
    if (minha !== sessao) return;
    if (e instanceof SessaoEncerrada) encerrar(e.message); else throw e;
  }
}

async function sair() {
  await marcacoes.sincronizar();
  if (marcacoes && marcacoes.situacao().pendentes && !confirm('Algumas marcações ainda não foram enviadas e vão se perder. Sair mesmo assim?')) return;
  encerrar();
}

async function excluir() {
  const minha = sessao;
  try { await chamar('excluirDados', minha); }
  catch (e) { if (!(e instanceof SessaoEncerrada)) throw e; } /* a conta já tinha sido excluída em outro aparelho */
  if (minha === sessao) encerrar('Pronto, seus dados foram excluídos.');
}

addEventListener('online', () => marcacoes && marcacoes.sincronizar());
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && marcacoes) marcacoes.sincronizar(); });

if (sessao && window.CONFIG.API_URL) iniciar(); else abrirEntrada();
