/* Tela principal: desenha a lista a partir dos dados e trata os toques. */
import { LISTAS, tituloDaLista, porCategoria, progresso, passaNoFiltro, sugestoes, faseDaLua } from './regras.js';
import { pintarCena } from './cena.js';

const $ = (s, r = document) => r.querySelector(s);
/** cria elemento; o texto entra sempre como texto, nunca como HTML */
function el(tag, props = {}, ...filhos) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'class') e.className = v; else if (k in e && typeof v !== 'string') e[k] = v; else e.setAttribute(k, v);
  }
  e.append(...filhos.filter((f) => f !== null && f !== undefined));
  return e;
}
const icone = (id) => $('#icone-' + id).content.firstElementChild.cloneNode(true);

export function criarChecklist({ marcacoes, aoRepetir }) {
  let pronto = false, catalogo = { categorias: [], produtos: [] }, bebe = null, lista = 'e', filtro = 'todos', visiveis = new Set();
  const raiz = $('#checklist'), painel = $('#painel');
  const estado = (id) => marcacoes().estado(lista, id); /* true = pronto, 'n' = não necessário, false = falta */
  const daLista = () => catalogo.produtos.filter((p) => p[LISTAS[lista].campo]);

  new IntersectionObserver(([x]) => $('#abas').classList.toggle('rolou', !x.isIntersecting)).observe($('#resumo'));
  /* enfeite do fim da lista: nova, crescente, quarto, quase cheia e cheia */
  [0, 0.25, 0.5, 0.75, 1].forEach((k, i) => {
    const l = icone('luinha'), g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.setAttribute('transform', `translate(${(i - 2) * 34} 0)`);
    $('.luz', l).setAttribute('d', faseDaLua(k, 9));
    g.append(...l.children); $('#fases').append(g);
  });

  function desenharResumo(jaPronta) {
    const p = progresso(daLista(), estado), [linha1, nome] = tituloDaLista(lista, bebe);
    $('#titulo-1').textContent = linha1;
    $('#titulo-2').textContent = nome;
    $('#titulo-2').classList.toggle('longo', nome.length > 12);
    const cheia = p.total > 0 && p.feitos === p.total;
    $('#contagem').replaceChildren(...(cheia ? ['Lua cheia: tudo o que você precisa está pronto.']
      : [el('b', {}, `${p.feitos} de ${p.total}`), p.dispensados ? ' itens resolvidos' : ' itens prontos']));
    $('#contagem-nao').textContent = p.dispensados ? `${p.feitos - p.dispensados} ${p.feitos - p.dispensados === 1 ? 'pronto' : 'prontos'}, ${p.dispensados} não ${p.dispensados === 1 ? 'necessário' : 'necessários'}` : '';
    $('#contagem-opc').textContent = p.opcTotal ? `Mais ${p.opcFeitos} de ${p.opcTotal} opcionais` : '';
    pintarCena({ fracao: p.fracao, feitos: p.feitos, total: p.total, arte: lista, informa: true, direto: jaPronta });
  }

  function desenharAbas() {
    for (const b of document.querySelectorAll('#abas button')) {
      const on = b.dataset.lista === lista;
      b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1;
      if (on) painel.setAttribute('aria-labelledby', b.id);
    }
  }
  /** carregando ou com erro, só a aba muda: a mensagem do painel continua */
  function desenhar(jaPronta) { desenharAbas(); if (pronto) { desenharResumo(jaPronta); desenharLista(); } }

  /* ---- lista ---- */
  /** mostra na linha se o item está pronto, não é necessário ou falta */
  function pintarItem(li) {
    const s = estado(Number(li.dataset.id));
    li.classList.toggle('pronto', s === true);
    li.classList.toggle('dispensado', s === 'n');
    $('input', li).checked = s === true;
    $('.nao', li).setAttribute('aria-pressed', String(s === 'n'));
    $('.nota-nao', li).hidden = s !== 'n';
  }

  function linhaDoItem(p) {
    const id = `i-${lista}-${p.id}`, grupos = sugestoes(p.links, bebe && bebe.sexo);
    const detalhe = [p.qtd && `Quantidade: ${p.qtd}`, p.obs].filter(Boolean).join('. ');
    const caixa = el('input', { type: 'checkbox', id });
    const nome = el('span', { class: 'nome-item' }, el('span', {}, p.nome), el('small', { class: 'nota-nao' }, 'Não necessário'),
      p.necessario ? null : el('small', {}, 'Opcional'), detalhe ? el('small', {}, detalhe) : null);
    /* com sugestões, tocar no produto abre os links e só a caixa marca; sem elas, a linha toda marca */
    const linha = el('div', { class: 'linha' }, el('label', { for: id }, caixa, grupos.length ? null : nome));
    const li = el('li', { class: 'item', 'data-id': String(p.id) }, linha);
    if (grupos.length) {
      caixa.setAttribute('aria-label', p.nome);
      linha.append(el('button', { type: 'button', class: 'ver', 'aria-expanded': 'false', 'aria-controls': id + '-s' },
        nome, el('span', { class: 'rotulo' }, 'Sugestões', icone('seta'))));
      const caixaS = el('div', { class: 'sugestoes', id: id + '-s', hidden: true });
      for (const g of grupos) {
        if (g.rotulo) caixaS.append(el('p', {}, g.rotulo));
        caixaS.append(el('ul', {}, ...g.links.map((l) => el('li', {},
          el('a', { href: l.url, target: '_blank', rel: 'noopener noreferrer' }, el('span', {}, l.titulo || l.loja || new URL(l.url).hostname),
            l.titulo && l.loja ? el('small', {}, l.loja) : null, icone('fora'), el('i', { class: 'so-leitor' }, ' (abre em outra aba)'))))));
      }
      li.append(caixaS);
    }
    linha.append(el('button', { type: 'button', class: 'nao', title: 'Não necessário', 'aria-label': 'Não necessário: ' + p.nome }, icone('nao')));
    pintarItem(li);
    return li;
  }

  function atualizarCategoria(sec, itens) {
    const p = progresso(itens, estado); /* conta o mesmo que a lua: os necessários */
    $('.quanto', sec).textContent = p.fracao === 1 ? 'Pronto' : `${p.feitos} de ${p.total}`;
    $('.luz', sec).setAttribute('d', faseDaLua(p.fracao, 9));
  }

  function desenharLista() {
    /* a escolha do que aparece é feita ao trocar o filtro: um item marcado em "Faltam" não some debaixo do dedo */
    visiveis = new Set(daLista().filter((p) => passaNoFiltro(p, filtro, estado)).map((p) => p.id));
    const temOpc = daLista().some((p) => !p.necessario);
    for (const b of document.querySelectorAll('#filtros button')) {
      b.setAttribute('aria-pressed', String(b.dataset.filtro === filtro));
      if (b.dataset.filtro === 'opcionais') b.hidden = !temOpc;
    }
    const secoes = porCategoria(catalogo, lista).map(({ nome, itens }) => {
      const mostrar = itens.filter((p) => visiveis.has(p.id));
      if (!mostrar.length) return null;
      const sec = el('section', { class: 'categoria' },
        el('header', {}, icone('luinha'), el('h2', {}, nome), el('span', { class: 'quanto' })), el('ul', {}, ...mostrar.map(linhaDoItem)));
      sec.itens = itens;
      atualizarCategoria(sec, itens);
      return sec;
    }).filter(Boolean);
    painel.className = secoes.length ? 'miolo categorias' : 'miolo';
    painel.replaceChildren(...(secoes.length ? secoes : [vazio()]));
  }

  function vazio() {
    if (!daLista().length) return el('div', { class: 'vazio' }, el('h2', {}, 'Esta lista ainda está sendo montada'), el('p', {}, 'Volte daqui a pouco para ver os itens.'));
    return el('div', { class: 'vazio' }, el('h2', {}, 'Não falta nada aqui'), el('p', {}, 'Todos os itens desta lista estão prontos ou marcados como não necessários.'),
      el('button', { type: 'button', class: 'botao', 'data-filtro': 'todos' }, 'Ver a lista completa'));
  }

  /* ---- endereço: #bolsa/faltam, para o botão voltar e o recarregar manterem a tela ---- */
  function lerRota() {
    const partes = location.hash.slice(1).split('/');
    lista = partes.includes('bolsa') ? 'b' : 'e';
    filtro = ['faltam', 'opcionais'].find((f) => partes.includes(f)) || 'todos';
    if (filtro === 'opcionais' && catalogo.produtos.length && !daLista().some((p) => !p.necessario)) filtro = 'todos';
  }
  function ir(novaLista, novoFiltro) {
    const h = [LISTAS[novaLista].rota, novoFiltro === 'todos' ? '' : novoFiltro].filter(Boolean).join('/');
    history.replaceState(null, '', h ? '#' + h : location.pathname + location.search);
    const trocou = novaLista !== lista;
    lerRota(); desenhar();
    if (trocou) { const r = $('#resumo'), topo = r.offsetTop + r.offsetHeight; if (scrollY > topo) scrollTo(0, topo); }
  }

  /* ---- toques e teclado ---- */
  function marcar(li, valor) {
    marcacoes().marcar(lista, Number(li.dataset.id), valor);
    pintarItem(li); desenharResumo();
    const sec = li.closest('.categoria');
    atualizarCategoria(sec, sec.itens);
  }
  raiz.addEventListener('change', (ev) => { const li = ev.target.closest('.item'); if (li) marcar(li, ev.target.checked); });
  raiz.addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (!b) return;
    if (b.dataset.lista) ir(b.dataset.lista, filtro === 'opcionais' ? 'todos' : filtro);
    else if (b.dataset.filtro) { ir(lista, b.dataset.filtro); if (!b.isConnected) $('#filtros button').focus(); }
    else if (b.classList.contains('ver')) {
      const abrir = b.getAttribute('aria-expanded') !== 'true';
      b.setAttribute('aria-expanded', String(abrir));
      document.getElementById(b.getAttribute('aria-controls')).hidden = !abrir;
    } else if (b.classList.contains('nao')) marcar(b.closest('.item'), b.getAttribute('aria-pressed') === 'true' ? false : 'n');
    else if (b.dataset.repetir !== undefined) aoRepetir();
  });
  $('#abas').addEventListener('keydown', (ev) => {
    if (ev.key !== 'ArrowLeft' && ev.key !== 'ArrowRight') return;
    ev.preventDefault();
    ir(lista === 'e' ? 'b' : 'e', filtro === 'opcionais' ? 'todos' : filtro);
    $('#abas [aria-selected=true]').focus();
  });

  return {
    mostrar(dados) {
      const primeira = !pronto;
      pronto = true;
      catalogo = dados.catalogo; bebe = dados.gestante.bebe;
      $('#filtros').hidden = false; painel.removeAttribute('aria-busy');
      lerRota(); desenhar(primeira);
    },
    carregando() {
      pronto = false; lerRota(); desenhar();
      $('#filtros').hidden = true; painel.className = 'miolo categorias'; painel.setAttribute('aria-busy', 'true');
      painel.replaceChildren(...[8, 6, 7].map((n) => el('div', { class: 'esqueleto' }, ...Array.from({ length: n }, () => el('i')))));
    },
    erro(msg) {
      pronto = false;
      $('#filtros').hidden = true; painel.className = 'miolo'; painel.removeAttribute('aria-busy');
      painel.replaceChildren(el('div', { class: 'vazio', role: 'alert' }, el('h2', {}, 'Não consegui abrir sua lista'), el('p', {}, msg),
        el('button', { type: 'button', class: 'botao', 'data-repetir': '' }, 'Tentar de novo')));
    },
    /** ao sair: nada da conta anterior fica na página */
    esquecer() { pronto = false; bebe = null; $('#aviso-rede').hidden = true; painel.replaceChildren(); },
    /** aviso discreto quando há marcações esperando para serem enviadas */
    sincronia({ pendentes, falhou }) {
      const a = $('#aviso-rede'), mostrar = !!(pendentes && falhou);
      if (a.hidden === mostrar) a.hidden = !mostrar;
      if (mostrar) $('p', a).textContent = navigator.onLine === false
        ? 'Você está sem internet. Pode continuar marcando: tudo fica guardado neste aparelho e é enviado quando a conexão voltar.'
        : 'Ainda não consegui enviar suas últimas marcações. Elas estão guardadas neste aparelho e vou tentar de novo.';
    }
  };
}
