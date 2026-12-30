/* Itens marcados (prontos ou não necessários): mudam na tela na hora, ficam no aparelho e vão para o servidor em seguida. Sem internet, esperam. */

/** no servidor, cada lista guarda os prontos em e/b e os não necessários em ne/nb */
const tem = (m, chave, id) => (m[chave] || []).includes(id);

export function criarMarcacoes({ enviar, guardar, inicial, pendentes, aoMudar = () => {}, aoEncerrar = () => {}, espera = 800, novaTentativa = 15000 }) {
  let base = inicial || { e: [], b: [] };
  const pend = new Map(Object.entries(pendentes || {})); /* 'e:4' -> true | 'n' | false */
  let enviando = false, falhou = null, relogio = null, tentativas = 0, envios = 0;

  const agendar = (ms) => { clearTimeout(relogio); relogio = setTimeout(sincronizar, ms); };
  const salvar = () => guardar(Object.fromEntries(pend));

  async function sincronizar() {
    clearTimeout(relogio);
    if (enviando || !pend.size) return;
    enviando = true;
    const lote = [...pend];
    try {
      base = await enviar(lote.map(([k, m]) => ({ l: k[0], id: Number(k.slice(2)), m })));
      envios++;
      /* só sai da fila o que não mudou de novo durante o envio */
      for (const [k, m] of lote) if (pend.get(k) === m) pend.delete(k);
      salvar(); falhou = null; tentativas = 0;
    } catch (e) {
      falhou = e;
      if (aoEncerrar(e)) return;
    } finally { enviando = false; }
    aoMudar();
    if (pend.size) agendar(falhou ? Math.min(novaTentativa * 2 ** tentativas++, 300000) : espera);
  }

  if (pend.size) agendar(espera);
  return {
    /** true = pronto, 'n' = não necessário, false = falta */
    estado: (l, id) => (pend.has(l + ':' + id) ? pend.get(l + ':' + id) : tem(base, l, id) || (tem(base, 'n' + l, id) && 'n')),
    marcar(l, id, m) { pend.set(l + ':' + id, m); salvar(); aoMudar(); agendar(espera); },
    /**
     * dados frescos do servidor; o que ainda não foi enviado continua valendo por cima. desde = envios() no começo da
     * busca: se algo foi enviado nesse meio tempo, a resposta pode ser de antes do envio e é ignorada
     */
    atualizar(m, desde) { if (desde === envios && !enviando) base = m; aoMudar(); },
    envios: () => envios,
    atuais: () => base,
    sincronizar,
    parar() { clearTimeout(relogio); },
    situacao: () => ({ pendentes: pend.size, falhou })
  };
}
