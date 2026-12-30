/* Dados do bebê: a mesma tela serve ao primeiro acesso e à edição. */
const $ = (s) => document.querySelector(s);

export function criarBebe({ aoSalvar, aoVoltar }) {
  const form = $('#bebe-form'), aviso = $('#bebe-aviso'), botao = $('#bebe-salvar'), voltar = $('#bebe-voltar');
  let salvando = false, rotulo = '';

  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    if (salvando) return;
    const bebe = { nome: form.elements.nome.value.trim(), sexo: form.elements.sexo.value };
    if (!bebe.sexo) { aviso.textContent = 'Escolha uma das três opções para continuar.'; form.elements.sexo[0].focus(); return; }
    salvando = true; aviso.textContent = ''; botao.textContent = 'Salvando…'; botao.setAttribute('aria-disabled', 'true');
    try { await aoSalvar(bebe); }
    catch (e) { aviso.textContent = e.message + ' O que você preencheu continua aqui.'; }
    finally { salvando = false; botao.textContent = rotulo; botao.removeAttribute('aria-disabled'); }
  });
  form.addEventListener('change', () => { aviso.textContent = ''; });
  voltar.addEventListener('click', () => { if (!salvando) aoVoltar(); });

  return {
    /** bebe = null no primeiro acesso */
    mostrar(bebe) {
      const primeiro = !bebe;
      $('#bebe-titulo').textContent = primeiro ? 'Me conta sobre o bebê' : 'Dados do bebê';
      $('#bebe-texto').textContent = primeiro ? 'Com isso eu mostro as sugestões certas para vocês. Você pode mudar quando quiser, no menu da conta.'
        : 'A mudança vale para as duas listas. O que você já marcou continua marcado.';
      botao.textContent = rotulo = primeiro ? 'Ver minha lista' : 'Salvar';
      voltar.hidden = primeiro; aviso.textContent = '';
      form.elements.nome.value = bebe ? bebe.nome : '';
      for (const r of form.elements.sexo) r.checked = !!bebe && r.value === bebe.sexo;
    }
  };
}
