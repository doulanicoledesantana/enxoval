/* A cena noturna, atrás de todas as telas: lua, brilho e estrelas acompanham o progresso. */
import { faseDaLua, estrelas } from './regras.js';

const $ = (s) => document.querySelector(s);
const cena = $('#cena'), lua = $('#lua'), luz = $('#lua-luz'), miniLuz = $('#mini-luz'), ceu = $('#estrelas');
let kAtual = 0, quadro = 0;

function desenharLua(k) { kAtual = k; luz.setAttribute('d', faseDaLua(k, 50)); miniLuz.setAttribute('d', faseDaLua(k, 9)); }

function acenderLua(k, direto) {
  cancelAnimationFrame(quadro);
  if (direto || matchMedia('(prefers-reduced-motion: reduce)').matches) { desenharLua(k); return; }
  const de = kAtual, t0 = performance.now();
  (function passo(t) {
    const x = Math.min(1, Math.max(0, (t - t0) / 700));
    desenharLua(de + (k - de) * (1 - (1 - x) ** 4));
    if (x < 1) quadro = requestAnimationFrame(passo);
  })(t0);
}

/** uma estrela por item necessário; as acesas são tantas quantos os itens resolvidos */
function acenderEstrelas(feitos, total) {
  if (ceu.childElementCount !== total) {
    ceu.replaceChildren(...estrelas(total).map((s) => {
      const e = $('#icone-estrela').content.firstElementChild.cloneNode(true);
      e.classList.toggle('dir', s.dir);
      e.style.cssText = `--x:${s.x.toFixed(3)};--y:${(6 + s.y * 50).toFixed(1)}%;--t:${s.grande ? 20 : 11}px`;
      return e;
    }));
  }
  [...ceu.children].forEach((e, i) => e.classList.toggle('acesa', i < feitos));
}

/** fracao: 0 (nova) a 1 (cheia); arte: 'e' (varal) ou 'b' (bolsa); informa: a lua mostra progresso real; direto: sem animação */
export function pintarCena({ fracao, feitos, total, arte = 'e', informa = false, direto = false }) {
  if (informa) { lua.removeAttribute('aria-hidden'); lua.setAttribute('aria-label', `Lua ${Math.round(fracao * 100)}% iluminada`); }
  else lua.setAttribute('aria-hidden', 'true');
  cena.style.setProperty('--cheia', fracao.toFixed(3));
  cena.classList.toggle('lua-cheia', informa && total > 0 && feitos === total);
  $('#arte-e').toggleAttribute('hidden', arte !== 'e'); $('#arte-b').toggleAttribute('hidden', arte !== 'b');
  acenderEstrelas(feitos, total);
  acenderLua(fracao, direto);
}
