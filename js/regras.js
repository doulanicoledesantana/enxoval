/* Regras da tela, sem página nem rede (testadas em tests/tela.test.js). */

export const LISTAS = {
  e: { campo: 'enxoval', titulo: 'Enxoval', aba: 'Enxoval do bebê', rota: '' },
  b: { campo: 'bolsa', titulo: 'Bolsa', aba: 'Bolsa maternidade', rota: 'bolsa' }
};

/** ("Enxoval", bebê) -> ["Enxoval da", "Catarina"]; sem nome -> ["Enxoval", "do bebê"] */
export function tituloDaLista(l, bebe) {
  const t = LISTAS[l].titulo;
  if (!bebe || !bebe.nome) return [t, 'do bebê'];
  return [t + ' ' + ({ F: 'da', M: 'do' }[bebe.sexo] || 'de'), bebe.nome];
}

/** categorias da lista com seus produtos, na ordem definida pela Nicole; as vazias não aparecem: [{ nome, itens }] */
export function porCategoria({ categorias, produtos }, l) {
  const campo = LISTAS[l].campo;
  return categorias.filter((c) => c.lista === campo)
    .map((c) => ({ nome: c.nome, itens: produtos.filter((p) => p[campo] === c.id) })).filter((c) => c.itens.length);
}

/**
 * a lua conta só os necessários: um opcional sem marcar não impede a lua cheia. estado(id) = true (pronto), 'n' (não
 * necessário para esta família) ou false; os dois primeiros enchem a lua. dispensados = quantos dos feitos são 'n'
 */
export function progresso(itens, estado) {
  const r = { feitos: 0, dispensados: 0, total: 0, opcFeitos: 0, opcTotal: 0 };
  for (const p of itens) {
    const s = estado(p.id), m = s ? 1 : 0;
    if (p.necessario) { r.total++; r.feitos += m; if (s === 'n') r.dispensados++; } else { r.opcTotal++; r.opcFeitos += m; }
  }
  r.fracao = r.total ? r.feitos / r.total : r.opcTotal ? r.opcFeitos / r.opcTotal : 0;
  return r;
}

export function passaNoFiltro(p, filtro, estado) {
  if (filtro === 'faltam') return !estado(p.id);
  if (filtro === 'opcionais') return !p.necessario;
  return true;
}

const enderecoValido = (u) => { try { return new URL(u).protocol === 'https:'; } catch (_) { return false; } };

/** sugestões para este bebê: [{ rotulo, links }]; os do sexo dele primeiro, depois os neutros */
export function sugestoes(links, sexo) {
  const de = (g) => links.filter((l) => l.g === g && enderecoValido(l.url));
  const proprios = sexo === 'F' || sexo === 'M' ? de(sexo) : [], neutros = de('N'), r = [];
  if (proprios.length) r.push({ rotulo: sexo === 'F' ? 'Para menina' : 'Para menino', links: proprios });
  if (neutros.length) r.push({ rotulo: proprios.length ? 'Neutros' : '', links: neutros });
  return r;
}

/**
 * lugares fixos das n estrelas da cena, uma por item necessário: [{ dir, x, y, grande }]. Alternam os lados da lua;
 * x vai de 0 (borda da tela) a 1 (perto da lua) e y é a altura no céu, de 0 a 1. Espalhadas por sequência de Halton
 */
export function estrelas(n) {
  const halton = (i, base) => { let f = 1, r = 0; for (; i > 0; i = Math.floor(i / base)) { f /= base; r += f * (i % base); } return r; };
  return Array.from({ length: n }, (_, i) => {
    const k = Math.floor(i / 2) + 1, dir = i % 2 === 1;
    return { dir, x: halton(k + (dir ? 7 : 0), 2), y: halton(k + (dir ? 4 : 0), 3), grande: i % 5 === 0 };
  });
}

/**
 * contorno da parte iluminada da lua (centro 0,0, raio r) para a fração k, de 0 (nova) a 1 (cheia).
 * No hemisfério sul a lua crescente se ilumina pela esquerda.
 */
export function faseDaLua(k, r) {
  k = Math.min(1, Math.max(0, k));
  if (k === 0) return '';
  const rx = Math.abs(1 - 2 * k) * r;
  return `M0 ${-r}A${r} ${r} 0 0 0 0 ${r}A${rx.toFixed(3)} ${r} 0 0 ${k < 0.5 ? 1 : 0} 0 ${-r}Z`;
}

/**
 * a página foi aberta por dentro de um aplicativo (Instagram, Facebook…)? O Google recusa o login nesses navegadores.
 * -> null | { app: 'Instagram' | … | '', sistema: 'android' | 'ios' }
 */
export function navegadorEmbutido(ua) {
  const sistema = /iPhone|iPad|iPod/.test(ua) ? 'ios' : /Android/.test(ua) ? 'android' : '';
  if (!sistema) return null; /* no computador esses aplicativos abrem o navegador de verdade */
  const app = [['Instagram', /Instagram/], ['Facebook', /FBAN|FBAV|FB_IAB/], ['TikTok', /TikTok|musical_ly|BytedanceWebview/i], ['LinkedIn', /LinkedInApp/]]
    .find(([, r]) => r.test(ua));
  /* outros: no Android a janela interna se identifica com "; wv"; no iPhone, falta o "Safari/" do fim */
  if (app || /; wv\)/.test(ua) || (sistema === 'ios' && !/Safari\//.test(ua))) return { app: app ? app[0] : '', sistema };
  return null;
}
