/* Conversa com o servidor (Apps Script) e guarda no aparelho a sessão e a última cópia dos dados. */
const CHAVE = { sessao: 'enxoval_sessao', dados: 'enxoval_dados', pendentes: 'enxoval_pendentes' };

export const guardado = {
  ler(c) { try { return JSON.parse(localStorage.getItem(CHAVE[c])); } catch (_) { return null; } },
  gravar(c, v) { try { localStorage.setItem(CHAVE[c], JSON.stringify(v)); } catch (_) { /* navegação privada ou cheio: segue só na memória */ } },
  limpar() { for (const c of Object.values(CHAVE)) try { localStorage.removeItem(c); } catch (_) { /* idem */ } }
};

export class SessaoEncerrada extends Error {}
export class SemConexao extends Error {}

/** POST sem cookies e como text/plain: assim o navegador não faz a consulta prévia que o Apps Script não responde */
export async function chamar(fn, ...args) {
  let resp;
  try {
    resp = await fetch(window.CONFIG.API_URL, { method: 'POST', credentials: 'omit', redirect: 'follow', keepalive: fn === 'marcar',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ fn, args }) });
  } catch (_) { throw new SemConexao('Sem conexão com a internet.'); }
  let d = null;
  try { d = await resp.json(); } catch (_) { /* página de erro do Google no lugar do JSON */ }
  if (!d) throw new Error('O servidor não respondeu como esperado. Tente de novo em instantes.');
  if (!d.ok) throw d.erro === 'SESSAO_INVALIDA' ? new SessaoEncerrada('Entre de novo para continuar.') : new Error(d.erro);
  return d.r;
}
