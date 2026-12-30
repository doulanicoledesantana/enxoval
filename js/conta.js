/* Menu da conta, no cabeçalho, e a confirmação para excluir os dados. */
const $ = (s) => document.querySelector(s);

export function criarConta({ aoEditar, aoSair, aoExcluir }) {
  const conta = $('#conta'), botao = $('#conta-botao'), menu = $('#conta-menu'), dlg = $('#excluir'), aviso = $('#excluir-aviso'), sim = $('#excluir-sim');
  let excluindo = false;

  /* fecha ao tocar fora, ao sair dele com o teclado ou com Esc */
  function abrir(sim) { menu.hidden = !sim; botao.setAttribute('aria-expanded', String(sim)); }
  botao.addEventListener('click', () => abrir(menu.hidden));
  document.addEventListener('click', (ev) => { if (!ev.target.closest('#conta')) abrir(false); });
  conta.addEventListener('focusout', (ev) => { if (ev.relatedTarget && !ev.relatedTarget.closest('#conta')) abrir(false); });
  conta.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && !menu.hidden) { abrir(false); botao.focus(); } });

  $('#editar-bebe').addEventListener('click', () => { abrir(false); aoEditar(); });
  $('#sair').addEventListener('click', () => { abrir(false); aoSair(); });

  /* ---- excluir: só fecha depois da resposta do servidor ---- */
  $('#excluir-abrir').addEventListener('click', () => { abrir(false); aviso.textContent = ''; dlg.showModal(); });
  $('#excluir-nao').addEventListener('click', () => { if (!excluindo) dlg.close(); });
  dlg.addEventListener('cancel', (ev) => { if (excluindo) ev.preventDefault(); });
  dlg.addEventListener('close', () => { if (botao.isConnected) botao.focus(); });
  sim.addEventListener('click', async () => {
    if (excluindo) return;
    excluindo = true; sim.textContent = 'Excluindo…'; sim.setAttribute('aria-disabled', 'true'); aviso.textContent = '';
    try { await aoExcluir(); dlg.close(); }
    catch (e) { aviso.textContent = 'Não consegui confirmar a exclusão. ' + e.message; }
    finally { excluindo = false; sim.textContent = 'Excluir meus dados'; sim.removeAttribute('aria-disabled'); }
  });

  return {
    /** no primeiro acesso ainda não há bebê para editar */
    mostrar(gestante) {
      $('#conta-nome').textContent = (gestante.nome || '').split(' ')[0] || 'Conta';
      $('#conta-email').textContent = gestante.email || ''; $('#conta-email').hidden = !gestante.email;
      $('#editar-bebe').hidden = !gestante.bebe;
    },
    fechar() { abrir(false); if (dlg.open) dlg.close(); }
  };
}
