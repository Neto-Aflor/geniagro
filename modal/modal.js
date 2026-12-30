/* AFlow: fechamento com confirmação e formatPhoneLiteBR adaptados. */
(() => {
  'use strict';
  const homologacaoLocal = location.protocol === 'file:' ||
    ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
  // Habilitar somente após homologar a RPC, o Gateway e os textos legais.
  const novosFluxosAtivos = false;
  const ROTA_SOLICITACAO = 'https://ia-flow-gateway.analderneto.workers.dev/public/geniagro';
  const modal = document.getElementById('geniagroModal');
  const form = document.getElementById('geniagroForm');
  const submitButton = form.querySelector('button[type="submit"]');
  const title = document.getElementById('geniagroModalTitle');
  const titleText = document.getElementById('geniagroModalTitleText');
  const status = document.getElementById('geniagroFormStatus');
  const productList = document.getElementById('gProductList');
  const addProductButton = document.getElementById('gAddProduct');
  const commercialFields = document.getElementById('gComercialSection');
  const intent = document.getElementById('gIntencao');
  const itemType = document.getElementById('gTipoItem');
  const category = form.elements.produto_servico;
  const productOptions = [...category.options].slice(1);
  const productUnitOptions = [...productList.querySelector('[data-product-field="unit"]').options].slice(1);
  const serviceCategories = ['Torrefação', 'Educação e capacitação', 'Outros serviços'];
  const serviceUnits = ['horas', 'dias', 'sessões', 'turmas', 'unidades', 'Outro'];
  const integrationNote = document.getElementById('geniagroIntegrationNote');
  const productNote = integrationNote.textContent;
  const availabilityField = document.createElement('div');
  availabilityField.className = 'mfield';
  availabilityField.hidden = true;
  const availabilityLabel = document.createElement('label');
  availabilityLabel.htmlFor = 'gDisponibilidade';
  availabilityLabel.textContent = 'Disponibilidade dos produtos *';
  const availabilitySelect = document.createElement('select');
  availabilitySelect.id = 'gDisponibilidade';
  availabilitySelect.className = 'efield esel';
  availabilitySelect.disabled = true;
  [
    'Selecione a disponibilidade',
    'Disponível no momento',
    'Disponível em até 30 dias',
    'Disponível entre 1 e 3 meses',
    'Disponível após 3 meses',
    'Disponibilidade recorrente',
    'Em planejamento',
  ].forEach((label, index) => {
    const option = document.createElement('option');
    option.value = index === 0 ? '' : label;
    option.textContent = label;
    availabilitySelect.append(option);
  });
  availabilityField.append(availabilityLabel, availabilitySelect);
  document.getElementById('gTipo').closest('.mgrid').append(availabilityField);
  const observationsField = document.getElementById('gSolicitacao');
  const observationScripts = {
    "Hortaliças e legumes": {
      "Compra": "Variedade ou tipo desejado:\nPadrão de qualidade ou classificação:\nPreferência de embalagem/apresentação:\nPeriodicidade e prazo de abastecimento:\nOutras informações:",
      "Venda": "Área total da propriedade (ha):\nÁrea cultivada (ha):\nProdução média estimada por safra ou mês:\nÉpoca de colheita ou período de produção:\nOutras informações:"
    },
    "Frutas": {
      "Compra": "Variedade ou cultivar desejada:\nCalibre, classificação ou padrão de qualidade:\nGrau de maturação desejado:\nEmbalagem e período de abastecimento:\nOutras informações:",
      "Venda": "Área total da propriedade (ha):\nÁrea destinada à fruticultura (ha):\nProdução média estimada por safra:\nPeríodo de colheita e principais variedades:\nOutras informações:"
    },
    "Ovos, leite e derivados": {
      "Compra": "Tipo, classificação ou composição desejada:\nVolume de consumo por período:\nApresentação/embalagem preferida:\nExigências de conservação e qualidade:\nOutras informações:",
      "Venda": "Tipo de produção e capacidade média por período:\nApresentação e embalagem dos produtos:\nCondições de conservação e transporte:\nRegistro ou certificação aplicável, se houver:\nOutras informações:"
    },
    "Máquinas e equipamentos": {
      "Compra": "Finalidade ou aplicação pretendida:\nCaracterísticas técnicas e capacidade necessária:\nNovo ou usado; marcas de preferência:\nPrazo desejado para aquisição:\nOutras informações:",
      "Venda": "Marca, modelo e ano de fabricação:\nNovo ou usado; estado de conservação:\nHoras de uso, quando aplicável:\nHistórico de manutenção e documentação disponível:\nOutras informações:"
    },
    "Insumos agrícolas": {
      "Compra": "Cultura ou finalidade de aplicação:\nÁrea de aplicação ou consumo estimado por período:\nFormulação ou características técnicas necessárias:\nMarcas de preferência ou equivalentes aceitos:\nOutras informações:",
      "Venda": "Marca, fabricante e especificação/formulação:\nEmbalagem, apresentação e concentração:\nLote e prazo de validade, quando aplicável:\nRegistro aplicável e condições de armazenagem:\nOutras informações:"
    },
    "Outros produtos rurais": {
      "Compra": "Finalidade de utilização:\nEspecificações ou características desejadas:\nPadrão de qualidade exigido:\nNecessidade de fornecimento por período:\nOutras informações:",
      "Venda": "Origem e características principais:\nCapacidade de produção ou fornecimento:\nCondições de conservação ou armazenamento:\nPeríodo de produção ou fornecimento:\nOutras informações:"
    }
  };
  let initialObservations = '';
  let observationsEdited = false;

  function updateObservationScript() {
    if (observationsEdited) return;
    initialObservations = isService() ? '' : observationScripts[category.value]?.[form.dataset.modalidade] || '';
    observationsField.value = initialObservations;
  }

  const fields = () => [...form.querySelectorAll('input, select, textarea')];
  let opener = null;
  let previousOverflow = '';
  let envioEmAndamento = false;
  let successTimer = null;
  let nextProductId = 1;
  let hoverReady = true;
  let pointerFocus = false;

  function setHelpOpen(toggle, open) {
    const help = document.getElementById(toggle.getAttribute('aria-controls'));
    const label = toggle.closest('.solicitation-label');
    label.classList.remove('tooltip-above');
    help.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    if (open) {
      const bodyRect = modal.querySelector('.mbody').getBoundingClientRect();
      const labelRect = label.getBoundingClientRect();
      const helpRect = help.getBoundingClientRect();
      if (bodyRect.bottom - labelRect.bottom < helpRect.height + 8 &&
          labelRect.top - bodyRect.top > helpRect.height + 8) {
        label.classList.add('tooltip-above');
      }
    }
  }

  function closeHelp() {
    modal.querySelectorAll('.solicitation-help-toggle').forEach(toggle => setHelpOpen(toggle, false));
  }

  function openHelp(toggle) {
    closeHelp();
    setHelpOpen(toggle, true);
  }
  const successNotice = document.createElement('div');
  const successTitle = document.createElement('strong');
  const successText = document.createElement('span');
  successNotice.className = 'geniagro-success-notice';
  successNotice.setAttribute('role', 'status');
  successNotice.setAttribute('aria-live', 'polite');
  successNotice.setAttribute('aria-atomic', 'true');
  successNotice.hidden = true;
  successNotice.append(successTitle, successText);
  document.body.append(successNotice);

  function hideSuccessNotice() {
    if (successTimer !== null) clearTimeout(successTimer);
    successTimer = null;
    successNotice.hidden = true;
    successTitle.textContent = '';
    successText.textContent = '';
  }

  function showSuccessNotice(apenasCadastro) {
    hideSuccessNotice();
    successNotice.hidden = false;
    successTitle.textContent = apenasCadastro ? 'Cadastro institucional recebido!' : 'Solicitação enviada com sucesso!';
    successText.textContent = 'Recebemos suas informações. Nossa equipe entrará em contato.';
    successTimer = setTimeout(hideSuccessNotice, 7000);
  }

  function hasFilledData() {
    const initialCategory = opener?.dataset.geniagroProductCategory || opener?.dataset.geniagroServiceCategory || '';
    return fields().some(field => !field.matches(':disabled') && field !== itemType && (field === observationsField
      ? field.value.trim() !== '' && field.value !== initialObservations
      : field === category
      ? field.value !== '' && field.value !== initialCategory
      : field.value.trim() !== ''));
  }

  function clearStatus() {
    status.textContent = '';
    status.className = 'save-status';
  }

  function confirmDiscard(action) {
    return window.confirm('Há dados preenchidos. Deseja ' + action + '?');
  }

  function closeModal() {
    if (hasFilledData() && !confirmDiscard('sair e descartá-los')) return;
    modal.close();
  }

  function setConditionalField(idOrField, visible, required = false) {
    const field = typeof idOrField === 'string' ? document.getElementById(idOrField) : idOrField;
    field.closest('.mfield').hidden = !visible;
    field.disabled = !visible;
    field.required = visible && required;
    if (!visible) {
      field.value = '';
      field.setCustomValidity('');
      field.removeAttribute('aria-invalid');
    }
  }

  function isInstitution() {
    return form.dataset.formMode === 'institution';
  }

  function isService() {
    return form.dataset.itemType === 'service';
  }

  function resetItems() {
    productList.querySelectorAll('[data-product-row]:not(:first-child)').forEach(row => row.remove());
    productList.firstElementChild.querySelectorAll('input, select').forEach(field => {
      field.value = '';
      field.setCustomValidity('');
      field.removeAttribute('aria-invalid');
    });
    nextProductId = 1;
  }

  function setItemType(type) {
    if (form.dataset.itemType === type) return;
    form.dataset.itemType = type;
    resetItems();
    category.replaceChildren(new Option('Selecione', ''), ...(isService()
      ? serviceCategories.map(label => new Option(label))
      : productOptions.map(option => option.cloneNode(true))));
    const units = productList.querySelector('[data-product-field="unit"]');
    units.replaceChildren(new Option('Selecione', ''), ...(isService()
      ? serviceUnits.map(label => new Option(label))
      : productUnitOptions.map(option => option.cloneNode(true))));
  }

  function setLabel(id, text) {
    document.querySelector('label[for="' + id + '"]').textContent = text;
  }

  function updateItemConditions(row, sale, service) {
    const field = name => row.querySelector('[data-product-field="' + name + '"]');
    const label = input => row.querySelector('label[for="' + input.id + '"]');
    const hasMeasure = !service || field('measurement').value === 'incluir';
    const hasPrice = service ? field('pricing').value === 'valor' : sale;
    setConditionalField(field('measurement'), service, service);
    setConditionalField(field('pricing'), service, service);
    setConditionalField(field('quantity'), hasMeasure, hasMeasure);
    setConditionalField(field('unit'), hasMeasure, hasMeasure);
    setConditionalField(field('price'), hasPrice, hasPrice);
    label(field('name')).textContent = service ? 'Serviço *' : 'Produto *';
    if (service) field('name').placeholder = 'Especifique o serviço';
    else field('name').removeAttribute('placeholder');
    label(field('price')).textContent = service ? 'Valor (R$) *' : 'Preço por unidade (R$) *';
    const priceHelp = row.querySelector('.product-price .solicitation-tooltip');
    priceHelp.textContent = service ? 'Informe o valor do serviço.' : 'Se variar, informe um valor médio ou praticado hoje.';
    row.querySelector('.product-price .solicitation-help-toggle').setAttribute('aria-label',
      service ? 'Mostrar instruções para o valor do serviço' : 'Mostrar instruções para o preço por unidade');
  }

  function updateCommercialConditions() {
    const institutional = isInstitution();
    const service = isService();
    const commercial = !institutional || Boolean(form.dataset.modalidade);
    const sale = form.dataset.modalidade === 'Venda';
    commercialFields.hidden = !commercial;
    commercialFields.disabled = !commercial;
    document.getElementById('gInstitutionalIntent').hidden = !institutional;
    intent.disabled = !institutional;
    setConditionalField(itemType, institutional && commercial, institutional && commercial);
    if (itemType.disabled) itemType.value = 'product';
    setLabel('gEmpresa', institutional ? 'Nome da instituição *' : 'Empresa *');
    setLabel('gCargo', institutional ? 'Posição na instituição' : 'Posição na empresa');
    document.getElementById('gEndereco').required = commercial && !service;
    setLabel('gEndereco', !commercial ? 'Endereço (opcional)' : service ? 'Local de execução (opcional)'
      : sale ? 'Localização de fornecimento *' : 'Endereço de entrega *');
    setLabel('gProduto', service ? 'Categoria principal do serviço *' : 'Categoria principal do produto *');
    document.getElementById('gCategoriaHelp').textContent = service
      ? 'Selecione a categoria predominante dos serviços desta solicitação.'
      : 'Selecione a categoria predominante. Você pode incluir produtos de outras categorias.';
    document.getElementById('gComercialTitle').textContent = sale ? 'Sobre a venda' : 'Sobre a compra';
    document.getElementById('gListaTitle').textContent = service ? 'Lista de serviços' : 'Lista de produtos';
    addProductButton.textContent = service ? 'Adicionar serviço' : 'Adicionar produto';
    productList.querySelectorAll('[data-product-row]').forEach(row => updateItemConditions(row, sale, service));
    const productSale = commercial && sale && !service;
    document.getElementById('gEntregaSection').hidden = !productSale;
    setConditionalField('gDisponibilidade', productSale, productSale);
    setConditionalField('gEntrega', productSale, productSale);
    setConditionalField('gSiteRede', productSale);
    const delivery = productSale && document.getElementById('gEntrega').value === 'Sim';
    setConditionalField('gRegiaoEntrega', delivery, true);
    setConditionalField('gFrete', delivery, true);
  }

  function updateProductControls() {
    const rows = [...productList.querySelectorAll('[data-product-row]')];
    rows.forEach((row, index) => {
      const removeButton = row.querySelector('.product-remove');
      removeButton.hidden = index === 0;
      removeButton.setAttribute('aria-label', `Excluir ${isService() ? 'serviço' : 'produto'} ${index + 1}`);
    });
    addProductButton.hidden = rows.length >= 5;
  }

  addProductButton.addEventListener('click', () => {
    if (productList.querySelectorAll('[data-product-row]').length >= 5) return;
    closeHelp();
    const row = productList.firstElementChild.cloneNode(true);
    nextProductId += 1;
    const idMap = new Map();
    row.querySelectorAll('[id]').forEach(element => {
      const oldId = element.id;
      element.id = `${oldId}_${nextProductId}`;
      idMap.set(oldId, element.id);
    });
    row.querySelectorAll('[for]').forEach(label => {
      label.htmlFor = idMap.get(label.htmlFor);
    });
    row.querySelectorAll('[aria-describedby]').forEach(element => {
      element.setAttribute('aria-describedby', element.getAttribute('aria-describedby')
        .split(/\s+/).map(id => idMap.get(id) || id).join(' '));
    });
    row.querySelectorAll('[aria-controls]').forEach(element => {
      element.setAttribute('aria-controls', idMap.get(element.getAttribute('aria-controls')));
    });
    row.querySelectorAll('input, select').forEach(field => {
      field.value = '';
      field.setCustomValidity('');
      field.removeAttribute('aria-invalid');
    });
    productList.append(row);
    updateCommercialConditions();
    updateProductControls();
    clearStatus();
    row.querySelector('[data-product-field="name"]').focus();
  });

  productList.addEventListener('click', event => {
    const removeButton = event.target.closest('.product-remove');
    if (!removeButton) return;
    const row = removeButton.closest('[data-product-row]');
    if (row === productList.firstElementChild) return;
    closeHelp();
    row.remove();
    updateProductControls();
    clearStatus();
    addProductButton.focus();
  });

  document.querySelectorAll('[data-geniagro-modal], [data-geniagro-service], [data-geniagro-institution]').forEach(trigger => {
    const institutional = trigger.hasAttribute('data-geniagro-institution');
    const service = Boolean(trigger.dataset.geniagroService);
    const novoFluxo = institutional || service;
    if (novoFluxo && !homologacaoLocal && !novosFluxosAtivos) return;
    if (novoFluxo) trigger.disabled = false;
    trigger.addEventListener('click', event => {
      event.preventDefault();
      hideSuccessNotice();
      closeHelp();
      opener = trigger;
      form.dataset.formMode = institutional ? 'institution' : service ? 'service' : 'product';
      form.dataset.modalidade = trigger.dataset.geniagroModal || trigger.dataset.geniagroService || '';
      setItemType(service ? 'service' : 'product');
      category.value = trigger.dataset.geniagroProductCategory || trigger.dataset.geniagroServiceCategory || '';
      initialObservations = '';
      observationsEdited = false;
      updateObservationScript();
      const sale = form.dataset.modalidade === 'Venda';
      titleText.textContent = institutional ? 'Cadastrar instituição'
        : service ? (sale ? 'Oferecer serviços' : 'Contratar serviços') : (sale ? 'Quero vender' : 'Quero comprar');
      integrationNote.textContent = homologacaoLocal
        ? 'Homologação local. Você pode preencher e validar o formulário. Nenhum dado será enviado.'
        : productNote;
      form.querySelector('.consent-note').hidden = novoFluxo && homologacaoLocal;
      submitButton.textContent = institutional ? (homologacaoLocal ? 'Validar cadastro' : 'Enviar cadastro')
        : service && homologacaoLocal ? 'Validar solicitação' : 'Enviar solicitação';
      updateCommercialConditions();
      updateProductControls();
      previousOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      modal.showModal();
      modal.querySelector('.mbody').scrollTop = 0;
      title.focus({ preventScroll: true });
    });
  });

  modal.addEventListener('click', event => {
    const toggle = event.target.closest('.solicitation-help-toggle');
    pointerFocus = false;
    if (toggle) {
      const open = toggle.getAttribute('aria-expanded') !== 'true';
      closeHelp();
      if (open) setHelpOpen(toggle, true);
    } else {
      closeHelp();
    }
  });
  modal.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse' && hoverReady && event.target.matches('.solicitation-help-toggle')) {
      openHelp(event.target);
    }
  }, true);
  modal.addEventListener('pointerleave', event => {
    if (event.pointerType === 'mouse' && event.target.matches('.solicitation-help-toggle') &&
        !event.target.matches(':focus-visible')) closeHelp();
  }, true);
  modal.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || hoverReady || (!event.movementX && !event.movementY)) return;
    hoverReady = true;
    const toggle = event.target.closest('.solicitation-help-toggle');
    if (toggle) openHelp(toggle);
  });
  modal.addEventListener('focusin', event => {
    if (!pointerFocus && event.target.matches('.solicitation-help-toggle:focus-visible')) openHelp(event.target);
  });
  modal.addEventListener('focusout', event => {
    if (event.target.matches('.solicitation-help-toggle') && !event.target.matches(':hover')) closeHelp();
  });
  modal.querySelector('.mbody').addEventListener('scroll', () => {
    closeHelp();
    hoverReady = false;
  }, { passive: true });

  modal.querySelector('.mclose').addEventListener('click', closeModal);
  modal.addEventListener('cancel', event => {
    event.preventDefault();
    const toggle = modal.querySelector('.solicitation-help-toggle[aria-expanded="true"]');
    if (toggle) {
      closeHelp();
      toggle.focus();
      return;
    }
    closeModal();
  });
  modal.addEventListener('keydown', event => {
    if (event.key !== 'Tab') return;
    const controls = [...modal.querySelectorAll('button, input, select, textarea')]
      .filter(control => !control.disabled && control.getClientRects().length);
    const first = controls[0];
    const last = controls[controls.length - 1];
    if (event.shiftKey && (document.activeElement === first || document.activeElement === title)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });
  let pointerStartedOutside = false;
  function outsideDialog(event) {
    const bounds = modal.getBoundingClientRect();
    return event.clientX < bounds.left || event.clientX > bounds.right ||
      event.clientY < bounds.top || event.clientY > bounds.bottom;
  }
  modal.addEventListener('pointerdown', event => {
    pointerFocus = Boolean(event.target.closest('.solicitation-help-toggle'));
    pointerStartedOutside = event.target === modal && outsideDialog(event);
  });
  modal.addEventListener('pointercancel', () => { pointerFocus = false; });
  modal.addEventListener('click', event => {
    if (pointerStartedOutside && event.target === modal && outsideDialog(event)) closeModal();
    pointerStartedOutside = false;
  });
  modal.addEventListener('close', () => {
    closeHelp();
    hoverReady = true;
    form.reset();
    initialObservations = '';
    observationsEdited = false;
    resetItems();
    delete form.dataset.modalidade;
    delete form.dataset.formMode;
    setItemType('product');
    updateCommercialConditions();
    updateProductControls();
    fields().forEach(field => {
      field.setCustomValidity('');
      field.removeAttribute('aria-invalid');
    });
    clearStatus();
    document.body.style.overflow = previousOverflow;
    opener?.focus({ preventScroll: true });
  });

  function formatPhoneLiteBR(value) {
    let digits = String(value || '').replace(/\D/g, '');
    if (digits.startsWith('55') && (digits.length === 12 || digits.length === 13)) digits = digits.slice(2);
    digits = digits.slice(0, 11);
    if (digits.length <= 2) return digits;
    const firstSize = digits.length > 10 ? 5 : 4;
    return [digits.slice(0, 2), digits.slice(2, 2 + firstSize), digits.slice(2 + firstSize)].filter(Boolean).join(' ');
  }

  function parseMoneyNumber(value){
    if(value===null||value===undefined||value==='')return null;
    let s=String(value).trim().replace(/R\$/gi,'').replace(/\s+/g,'').replace(/[^0-9,.-]/g,'');
    if(!s)return null;
    const lastComma=s.lastIndexOf(','),lastDot=s.lastIndexOf('.');
    if(lastComma>=0&&lastDot>=0){
      s=lastComma>lastDot?s.replace(/\./g,'').replace(',','.'):s.replace(/,/g,'');
    }else if(lastComma>=0){
      s=s.replace(',','.');
    }
    const n=Number(s);
    return isNaN(n)?null:n;
  }

  function maskMoneyBR(value){
    const digits=String(value||'').replace(/\D/g,'');
    if(!digits)return '';
    const cents=parseInt(digits,10);
    return (cents/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'}).replace(/\u00A0/g,' ');
  }

  function validateField(field) {
    field.setCustomValidity('');
    if (field.matches(':disabled')) {
      field.removeAttribute('aria-invalid');
      return true;
    }
    if (field.required && !field.value.trim()) field.setCustomValidity('Preencha este campo.');
    else if (field.dataset.productField === 'quantity' && field.value !== '' &&
        (!Number.isFinite(Number(field.value)) || Number(field.value) <= 0)) {
      field.setCustomValidity('Informe um número maior que zero.');
    }
    else if (field.dataset.productField === 'price' && field.value !== '' &&
        (parseMoneyNumber(field.value) === null || !Number.isFinite(parseMoneyNumber(field.value)) || parseMoneyNumber(field.value) <= 0)) {
      field.setCustomValidity('Informe um número maior que zero.');
    }
    else if (field.id === 'gContato' && !/^\d{10,11}$/.test(field.value.replace(/\D/g, ''))) {
      field.setCustomValidity('Informe o telefone com DDD e 10 ou 11 dígitos.');
    }
    const valid = field.validity.valid;
    if (valid) field.removeAttribute('aria-invalid');
    else field.setAttribute('aria-invalid', 'true');
    return valid;
  }

  form.addEventListener('input', event => {
    const field = event.target;
    if (field === itemType) return;
    if (field === observationsField) observationsEdited = true;
    if (field.dataset.productField === 'price') field.value = maskMoneyBR(field.value);
    clearStatus();
    if (field.id === 'gEntrega') updateCommercialConditions();
    if (field.id === 'gUf') field.value = field.value.toUpperCase();
    if (fields().includes(field)) {
      field.setCustomValidity('');
      if (field.hasAttribute('aria-invalid')) validateField(field);
    }
  });
  form.addEventListener('change', event => {
    if (event.target === category) updateObservationScript();
    if (event.target === itemType && itemType.value !== form.dataset.itemType) {
      const hasItems = [...productList.querySelectorAll('[data-product-field]:enabled')]
        .some(field => field.value.trim() !== '');
      if (hasItems && !confirmDiscard('trocar o tipo e descartar os itens')) {
        itemType.value = form.dataset.itemType;
        return;
      }
    }
    if (event.target === intent || event.target === itemType) {
      closeHelp();
      form.dataset.modalidade = intent.value;
      setItemType(itemType.value || 'product');
      updateCommercialConditions();
      updateProductControls();
      if (intent.value) updateObservationScript();
      clearStatus();
    }
    if (['measurement', 'pricing'].includes(event.target.dataset.productField)) {
      closeHelp();
      updateItemConditions(event.target.closest('[data-product-row]'), form.dataset.modalidade === 'Venda', isService());
      clearStatus();
    }
    if (event.target.id === 'gEntrega') {
      clearStatus();
      updateCommercialConditions();
    }
  });
  // Formata ao sair do campo para preservar a edição e a posição do cursor.
  document.getElementById('gContato').addEventListener('blur', event => {
    event.target.value = formatPhoneLiteBR(event.target.value);
    if (event.target.hasAttribute('aria-invalid')) validateField(event.target);
  });

  function montarDescricaoComercial() {
    const value = id => document.getElementById(id).value.trim();
    const lines = ['PRODUTOS', ''];
    productList.querySelectorAll('[data-product-row]').forEach((row, index) => {
      const productValue = kind => row.querySelector(`[data-product-field="${kind}"]`).value.trim();
      const unit = productValue('unit');
      const quantity = new Intl.NumberFormat('pt-BR', { useGrouping: false, maximumFractionDigits: 20 })
        .format(Number(productValue('quantity')));
      lines.push(`${index + 1}. ${productValue('name')}`, 'Quantidade: ' + quantity + ' ' + unit);
      if (form.dataset.modalidade === 'Venda' && productValue('price')) {
        const price = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
          .format(parseMoneyNumber(productValue('price'))).replace(/\u00a0/g, ' ');
        lines.push('Preço unitário: ' + price);
      }
      lines.push('');
    });
    if (form.dataset.modalidade === 'Venda') {
      lines.push('Disponibilidade dos produtos: ' + value('gDisponibilidade'), '');
      lines.push('ENTREGA E FRETE');
      if (value('gEntrega') === 'Sim') {
        lines.push('Entrega: Sim', 'Região de entrega: ' + value('gRegiaoEntrega'), 'Frete: ' + value('gFrete'));
      } else {
        lines.push('Entrega: Não', 'Retirada no local');
      }
      lines.push('');
      const siteRede = value('gSiteRede');
      if (siteRede) lines.push('Site/Rede social: ' + siteRede, '');
    }
    const observations = value('gSolicitacao');
    if (observations) lines.push('OBSERVAÇÕES', observations);
    return lines.join('\n').trim();
  }

  function montarDescricaoServicos() {
    const lines = ['SERVIÇOS', ''];
    const quantityFormat = new Intl.NumberFormat('pt-BR', { useGrouping: false, maximumFractionDigits: 20 });
    const priceFormat = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
    productList.querySelectorAll('[data-product-row]').forEach((row, index) => {
      const value = kind => row.querySelector(`[data-product-field="${kind}"]`).value.trim();
      lines.push(`${index + 1}. ${value('name')}`);
      if (value('measurement') === 'incluir') {
        lines.push(`Quantidade: ${quantityFormat.format(Number(value('quantity')))} ${value('unit')}`);
      }
      const price = value('pricing') === 'valor'
        ? priceFormat.format(parseMoneyNumber(value('price'))).replace(/\u00a0/g, ' ') : 'Sob consulta';
      lines.push(`Valor: ${price}`, '');
    });
    const observations = observationsField.value.trim();
    if (observations) lines.push('OBSERVAÇÕES', observations);
    return lines.join('\n').trim();
  }

  function montarSolicitacao() {
    const data = new FormData(form);
    const texto = key => String(data.get(key) ?? '');
    const identificacao = {
      nome: texto('nome'),
      empresa: texto('empresa'),
      cargo: texto('cargo'),
      endereco: texto('endereco'),
      cidade: texto('cidade'),
      uf: texto('uf'),
      contato: texto('contato'),
      email: texto('email'),
      ...(isInstitution() ? { finalidade: 'institucional' } : {}),
    };
    if (isInstitution() && !form.dataset.modalidade) return identificacao;
    return {
      ...identificacao,
      categoria: form.dataset.modalidade || '',
      produto_servico: texto('produto_servico'),
      tipo_negocio: texto('tipo_negocio'),
      campo_pers_01: isService() ? montarDescricaoServicos() : montarDescricaoComercial(),
    };
  }

  updateProductControls();
  updateCommercialConditions();

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (envioEmAndamento) return;
    const invalid = fields().filter(field => !validateField(field));
    status.className = invalid.length ? 'save-status err' : 'save-status';
    status.textContent = invalid.length
      ? 'Revise os campos destacados. Os dados não foram enviados.'
      : 'Formulário validado para teste. Nenhum dado foi enviado.';
    if (invalid.length) {
      invalid[0].focus();
      invalid[0].reportValidity();
      return;
    }
    if (homologacaoLocal || (!novosFluxosAtivos && form.dataset.formMode !== 'product')) return;

    envioEmAndamento = true;
    submitButton.disabled = true;
    status.textContent = 'Enviando solicitação...';
    try {
      const payload = montarSolicitacao();
      const apenasCadastro = payload.finalidade === 'institucional' && !payload.categoria;
      const response = await fetch(ROTA_SOLICITACAO, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok || result?.success !== true) throw new Error('envio_nao_confirmado');
      modal.close();
      showSuccessNotice(apenasCadastro);
    } catch {
      status.className = 'save-status err';
      status.textContent = 'Não foi possível confirmar o envio. Verifique antes de tentar novamente.';
    } finally {
      envioEmAndamento = false;
      submitButton.disabled = false;
    }
  });
})();
