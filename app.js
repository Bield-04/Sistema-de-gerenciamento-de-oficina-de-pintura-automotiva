const STORE_KEY='oficina_pintura_v1';
const stages=[
 {key:'waiting',label:'Recebido / orçamento',cls:'waiting'},
 {key:'approved',label:'Orçamento aprovado',cls:'approved'},
 {key:'prep',label:'Preparação / lixamento',cls:'prep'},
 {key:'paint',label:'Pintura',cls:'paint'},
 {key:'finish',label:'Polimento / acabamento',cls:'finish'},
 {key:'ready',label:'Pronto para entrega',cls:'ready'},
 {key:'delivered',label:'Entregue',cls:'delivered'}
];
let data=loadData(),currentView='dashboard',searchTerm='',filterStatus='all';
function loadData(){try{return JSON.parse(localStorage.getItem(STORE_KEY))||{clients:[],vehicles:[],orders:[]}}catch(e){return{clients:[],vehicles:[],orders:[]}}}
function save(){localStorage.setItem(STORE_KEY,JSON.stringify(data));}
function uid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,7)}
function money(v){return Number(v||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})}
function dateBR(v){if(!v)return '—';let d=new Date(v+'T12:00:00');return d.toLocaleDateString('pt-BR')}
function todayISO(){return new Date().toISOString().slice(0,10)}
function stage(key){return stages.find(s=>s.key===key)||stages[0]}
function client(id){return data.clients.find(c=>c.id===id)}
function vehicle(id){return data.vehicles.find(v=>v.id===id)}
function orderVehicle(o){return vehicle(o.vehicleId)}
function orderClient(o){let v=orderVehicle(o);return client(o.clientId)||client(v?.clientId)}
function statusBadge(key){let s=stage(key);return `<span class="status ${s.cls}">${s.label}</span>`}
function toast(msg){let el=document.getElementById('toast');el.textContent=msg;el.classList.add('show');setTimeout(()=>el.classList.remove('show'),2600)}
function nav(view){currentView=view;searchTerm='';filterStatus='all';document.querySelectorAll('.nav-item[data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===view));document.getElementById('sidebar').classList.remove('open');render()}
function setHead(title){document.getElementById('pageTitle').textContent=title}
function pageHead(title,sub,button=''){return `<div class="page-head"><div><h1>${title}</h1><p>${sub}</p></div>${button}</div>`}
function stat(label,value,icon,sub=''){return `<div class="stat-card"><div class="stat-top">${label}<span class="stat-icon">${icon}</span></div><div class="stat-value">${value}</div><div class="stat-sub">${sub}</div></div>`}
function render(){let c=document.getElementById('content');document.getElementById('navOrderCount').textContent=data.orders.filter(o=>o.status!=='delivered').length;switch(currentView){case'dashboard':setHead('Dashboard');c.innerHTML=dashboard();break;case'orders':setHead('Ordens de serviço');c.innerHTML=ordersView();break;case'vehicles':setHead('Veículos');c.innerHTML=vehiclesView();break;case'clients':setHead('Clientes');c.innerHTML=clientsView();break;case'finance':setHead('Financeiro');c.innerHTML=financeView();break;}wireSearch()}
function dashboard(){let active=data.orders.filter(o=>o.status!=='delivered'),ready=data.orders.filter(o=>o.status==='ready'),pending=data.orders.filter(o=>o.status==='waiting'),revenue=data.orders.reduce((sum,o)=>sum+Number(o.paid||0),0),receivable=data.orders.reduce((sum,o)=>sum+Math.max(0,Number(o.price||0)-Number(o.paid||0)),0);
let recent=[...data.orders].sort((a,b)=>(b.createdAt||'').localeCompare(a.createdAt||'')).slice(0,6);
let stageCounts=stages.filter(s=>s.key!=='delivered').map(s=>({s,count:data.orders.filter(o=>o.status===s.key).length}));
return `${pageHead('Dashboard','Resumo da oficina e acompanhamento dos trabalhos.',`<button class="button primary" onclick="openOrderModal()">＋ Nova ordem de serviço</button>`)}
<div class="stats-grid">${stat('VEÍCULOS EM SERVIÇO',active.length,'▰','Atualmente na oficina')}${stat('AGUARDANDO ORÇAMENTO',pending.length,'◷','Precisam de avaliação')}${stat('PRONTOS PARA ENTREGA',ready.length,'✓','Serviços finalizados')}${stat('VALOR A RECEBER',money(receivable),'＄','Saldo dos serviços')}</div>
<div class="dashboard-grid"><div class="panel"><div class="panel-head"><div><h2>Ordens recentes</h2><p>Últimos registros adicionados</p></div><button class="button small ghost" onclick="nav('orders')">Ver todas →</button></div><div class="table-wrap">${recent.length?ordersTable(recent,false):empty('Nenhuma ordem registrada ainda','Cadastre a primeira ordem de serviço para começar.')}</div></div>
<div class="panel"><div class="panel-head"><div><h2>Etapas de produção</h2><p>Veículos em cada fase</p></div></div><div class="progress-list">${stageCounts.map(x=>`<div class="stage-row"><div class="stage-icon">${stageEmoji(x.s.key)}</div><div class="stage-info"><strong>${x.s.label}</strong><small>${x.count} veículo(s)</small></div><div class="stage-count">${x.count}</div></div>`).join('')}</div></div></div>
<div class="panel section-gap"><div class="panel-head"><div><h2>Resumo financeiro</h2><p>Valores registrados nas ordens</p></div><button class="button small ghost" onclick="nav('finance')">Abrir financeiro →</button></div><div class="finance-cards" style="padding:14px">${financeCards()}</div></div>`}
function stageEmoji(key){return ({waiting:'◷',approved:'✓',prep:'⌁',paint:'◉',finish:'✦',ready:'✓',delivered:'↗'})[key]||'•'}
function empty(title,desc){return `<div class="empty-state"><div class="empty-icon">◇</div><strong>${title}</strong><p>${desc}</p></div>`}
function ordersTable(list,showActions=true){return `<table><thead><tr><th>Veículo / placa</th><th>Cliente</th><th>Serviço</th><th>Status</th><th>Valor</th>${showActions?'<th>Previsão</th><th>Ações</th>':''}</tr></thead><tbody>${list.map(o=>{let v=orderVehicle(o),cl=orderClient(o);return `<tr><td><div class="vehicle-main">${v?`${v.brand} ${v.model}`:'Veículo removido'}</div><div class="vehicle-sub">${v?.plate||'—'}</div></td><td>${cl?.name||'—'}</td><td>${o.service||'—'}</td><td>${statusBadge(o.status)}</td><td class="money">${money(o.price)}</td>${showActions?`<td>${dateBR(o.dueDate)}</td><td><div class="actions-cell"><button class="icon-button" title="Gerar PDF / Imprimir" onclick="printOrderPDF('${o.id}')">⎙</button><button class="icon-button" title="Editar" onclick="editOrder('${o.id}')">✎</button><button class="icon-button" title="Excluir" onclick="deleteOrder('${o.id}')">×</button></div></td>`:''}</tr>`}).join('')}</tbody></table>`}
function ordersView(){let list=data.orders.filter(o=>{let v=orderVehicle(o),cl=orderClient(o),txt=[v?.model,v?.brand,v?.plate,cl?.name,o.service,o.notes].join(' ').toLowerCase();return(!searchTerm||txt.includes(searchTerm))&&(filterStatus==='all'||o.status===filterStatus)}).sort((a,b)=>(b.createdAt||'').localeCompare(a.createdAt||''));return `${pageHead('Ordens de serviço','Gerencie os serviços, etapas e prazos dos veículos.',`<button class="button primary" onclick="openOrderModal()">＋ Nova OS</button>`)}<div class="toolbar"><input class="search" id="searchBox" placeholder="Buscar carro, placa, cliente..." value="${searchTerm}"><select class="filter-select" id="statusFilter"><option value="all">Todos os status</option>${stages.map(s=>`<option value="${s.key}" ${filterStatus===s.key?'selected':''}>${s.label}</option>`).join('')}</select></div><div class="panel table-panel"><div class="table-wrap">${list.length?ordersTable(list,true):empty('Nenhuma ordem encontrada','Tente mudar o filtro ou crie uma nova ordem.')}</div></div>`}
function vehiclesView(){let list=data.vehicles.filter(v=>[v.model,v.brand,v.plate,v.color].join(' ').toLowerCase().includes(searchTerm));return `${pageHead('Veículos','Cadastro e consulta dos veículos atendidos.',`<button class="button primary" onclick="openVehicleModal()">＋ Cadastrar veículo</button>`)}<div class="toolbar"><input class="search" id="searchBox" placeholder="Buscar por modelo, placa, cor..." value="${searchTerm}"></div><div class="panel table-panel"><div class="table-wrap">${list.length?`<table><thead><tr><th>Veículo</th><th>Placa</th><th>Cor</th><th>Cliente</th><th>Ordens</th><th>Ações</th></tr></thead><tbody>${list.map(v=>`<tr><td class="vehicle-main">${v.brand} ${v.model}</td><td>${v.plate}</td><td>${v.color||'—'}</td><td>${client(v.clientId)?.name||'—'}</td><td>${data.orders.filter(o=>o.vehicleId===v.id).length}</td><td><div class="actions-cell"><button class="icon-button" onclick="editVehicle('${v.id}')">✎</button><button class="icon-button" onclick="deleteVehicle('${v.id}')">×</button></div></td></tr>`).join('')}</tbody></table>`:empty('Nenhum veículo cadastrado','Cadastre um veículo para associá-lo a uma ordem de serviço.')}</div></div>`}
function clientsView(){let list=data.clients.filter(c=>[c.name,c.phone].join(' ').toLowerCase().includes(searchTerm));return `${pageHead('Clientes','Cadastro e histórico de clientes.',`<button class="button primary" onclick="openClientModal()">＋ Novo cliente</button>`)}<div class="toolbar"><input class="search" id="searchBox" placeholder="Buscar cliente ou telefone..." value="${searchTerm}"></div><div class="panel table-panel"><div class="table-wrap">${list.length?`<table><thead><tr><th>Nome</th><th>Telefone</th><th>Veículos</th><th>Ordens</th><th>Ações</th></tr></thead><tbody>${list.map(c=>`<tr><td class="vehicle-main">${c.name}</td><td>${c.phone||'—'}</td><td>${data.vehicles.filter(v=>v.clientId===c.id).length}</td><td>${data.orders.filter(o=>o.clientId===c.id).length}</td><td><div class="actions-cell"><button class="icon-button" onclick="editClient('${c.id}')">✎</button><button class="icon-button" onclick="deleteClient('${c.id}')">×</button></div></td></tr>`).join('')}</tbody></table>`:empty('Nenhum cliente cadastrado','Cadastre os clientes da oficina.')}</div></div>`}
function financeCards(){let total=data.orders.reduce((s,o)=>s+Number(o.price||0),0),paid=data.orders.reduce((s,o)=>s+Number(o.paid||0),0),due=total-paid;return `<div class="finance-card"><label>Valor total dos serviços</label><strong>${money(total)}</strong></div><div class="finance-card"><label>Recebido</label><strong style="color:var(--green)">${money(paid)}</strong></div><div class="finance-card"><label>Em aberto</label><strong style="color:var(--accent2)">${money(due)}</strong></div>`}
function financeView(){let list=data.orders.filter(o=>o.status!=='delivered'||Number(o.price)>0);return `${pageHead('Financeiro','Acompanhe os valores dos serviços, recebimentos e saldo em aberto.')}<div class="finance-cards">${financeCards()}</div><div class="panel"><div class="panel-head"><div><h2>Valores por ordem</h2><p>Controle de pagamentos e saldo de cada serviço</p></div></div><div class="table-wrap">${list.length?`<table><thead><tr><th>Veículo</th><th>Cliente</th><th>Serviço</th><th>Total</th><th>Pago</th><th>Saldo</th><th>Editar pagamento</th></tr></thead><tbody>${list.map(o=>{let v=orderVehicle(o),cl=orderClient(o),bal=Number(o.price||0)-Number(o.paid||0);return `<tr><td><div class="vehicle-main">${v?`${v.brand} ${v.model}`:'—'}</div><div class="vehicle-sub">${v?.plate||''}</div></td><td>${cl?.name||'—'}</td><td>${o.service||'—'}</td><td class="money">${money(o.price)}</td><td class="money green">${money(o.paid)}</td><td class="money">${money(bal)}</td><td><button class="button small" onclick="paymentModal('${o.id}')">Atualizar</button></td></tr>`}).join('')}</tbody></table>`:empty('Sem dados financeiros','Cadastre ordens de serviço para visualizar o financeiro.')}</div></div>`}
function wireSearch(){let s=document.getElementById('searchBox');if(s)s.addEventListener('input',e=>{searchTerm=e.target.value.toLowerCase();render()});let f=document.getElementById('statusFilter');if(f)f.addEventListener('change',e=>{filterStatus=e.target.value;render()})}
function modal(content){document.getElementById('modal').innerHTML=content;document.getElementById('modalBackdrop').hidden=false}
function closeModal(){document.getElementById('modalBackdrop').hidden=true}
function formField(label,name,value='',type='text',extra='',full=false){return `<div class="field ${full?'full':''}"><label>${label}</label><input name="${name}" type="${type}" value="${String(value??'').replaceAll('"','&quot;')}" ${extra}></div>`}
function openClientModal(id=null){let c=id?client(id):{};modal(`<h2>${id?'Editar cliente':'Novo cliente'}</h2><p class="modal-sub">Informações para contato e cadastro.</p><form id="clientForm"><div class="form-grid">${formField('Nome completo *','name',c?.name||'','text','required',true)}${formField('Telefone / WhatsApp','phone',c?.phone||'','tel')}${formField('Observações','notes',c?.notes||'','text','',true)}</div><div class="modal-actions"><button type="button" class="button" onclick="closeModal()">Cancelar</button><button class="button primary">Salvar cliente</button></div></form>`);document.getElementById('clientForm').onsubmit=e=>{e.preventDefault();let fd=new FormData(e.target),obj={name:fd.get('name').trim(),phone:fd.get('phone').trim(),notes:fd.get('notes').trim()};if(id)Object.assign(c,obj);else data.clients.push({id:uid(),...obj});save();closeModal();render();toast('Cliente salvo!')}}
function editClient(id){openClientModal(id)}
function deleteClient(id){if(!confirm('Excluir este cliente? Os veículos associados também serão removidos.'))return;let vehicleIds=data.vehicles.filter(v=>v.clientId===id).map(v=>v.id);data.vehicles=data.vehicles.filter(v=>v.clientId!==id);data.orders=data.orders.filter(o=>o.clientId!==id&&!vehicleIds.includes(o.vehicleId));data.clients=data.clients.filter(c=>c.id!==id);save();render();toast('Cliente removido')}
function openVehicleModal(id=null){let v=id?vehicle(id):{};if(!data.clients.length){toast('Cadastre um cliente antes de cadastrar o veículo.');openClientModal();return}modal(`<h2>${id?'Editar veículo':'Cadastrar veículo'}</h2><p class="modal-sub">Identificação do carro e proprietário.</p><form id="vehicleForm"><div class="form-grid">${formField('Marca *','brand',v?.brand||'','text','required')}${formField('Modelo *','model',v?.model||'','text','required')}${formField('Placa *','plate',v?.plate||'','text','required')}${formField('Cor','color',v?.color||'') }<div class="field full"><label>Cliente proprietário *</label><select name="clientId" required>${data.clients.map(c=>`<option value="${c.id}" ${v?.clientId===c.id?'selected':''}>${c.name}</option>`).join('')}</select></div>${formField('Ano','year',v?.year||'','number')}${formField('Observações','notes',v?.notes||'','text','',true)}</div><div class="modal-actions"><button type="button" class="button" onclick="closeModal()">Cancelar</button><button class="button primary">Salvar veículo</button></div></form>`);document.getElementById('vehicleForm').onsubmit=e=>{e.preventDefault();let fd=new FormData(e.target),obj={brand:fd.get('brand').trim(),model:fd.get('model').trim(),plate:fd.get('plate').trim().toUpperCase(),color:fd.get('color').trim(),clientId:fd.get('clientId'),year:fd.get('year'),notes:fd.get('notes')};if(id)Object.assign(v,obj);else data.vehicles.push({id:uid(),...obj});save();closeModal();render();toast('Veículo salvo!')}}
function editVehicle(id){openVehicleModal(id)}
function deleteVehicle(id){if(!confirm('Excluir este veículo e suas ordens de serviço?'))return;data.vehicles=data.vehicles.filter(v=>v.id!==id);data.orders=data.orders.filter(o=>o.vehicleId!==id);save();render();toast('Veículo excluído')}
function openOrderModal(id=null){if(!data.vehicles.length){toast('Cadastre primeiro um cliente e veículo.');openVehicleModal();return}let o=id?data.orders.find(x=>x.id===id):{};modal(`<h2>${id?'Editar ordem de serviço':'Nova ordem de serviço'}</h2><p class="modal-sub">Preencha os dados do trabalho de pintura.</p><form id="orderForm"><div class="form-grid"><div class="field full"><label>Veículo *</label><select name="vehicleId" required>${data.vehicles.map(v=>`<option value="${v.id}" ${o?.vehicleId===v.id?'selected':''}>${v.brand} ${v.model} — ${v.plate} (${client(v.clientId)?.name||'Cliente'})</option>`).join('')}</select></div>${formField('Serviço / peças a pintar *','service',o?.service||'','text','required',true)}<div class="field"><label>Status do serviço</label><select name="status">${stages.map(s=>`<option value="${s.key}" ${o?.status===s.key?'selected':''}>${s.label}</option>`).join('')}</select></div>${formField('Data de entrada','entryDate',o?.entryDate||todayISO(),'date')}${formField('Previsão de entrega','dueDate',o?.dueDate||'','date')}${formField('Valor do orçamento (R$)','price',o?.price||'','number','step="0.01" min="0"')}${formField('Valor já pago (R$)','paid',o?.paid||'','number','step="0.01" min="0"')}${formField('Código / referência da tinta','paintCode',o?.paintCode||'','text','',true)}<div class="field full"><label>Observações do serviço</label><textarea name="notes">${o?.notes||''}</textarea></div></div><div class="modal-actions"><button type="button" class="button" onclick="closeModal()">Cancelar</button><button class="button primary">Salvar ordem</button></div></form>`);document.getElementById('orderForm').onsubmit=e=>{e.preventDefault();let fd=new FormData(e.target),vid=fd.get('vehicleId'),v=vehicle(vid),obj={vehicleId:vid,clientId:v.clientId,service:fd.get('service').trim(),status:fd.get('status'),entryDate:fd.get('entryDate'),dueDate:fd.get('dueDate'),price:Number(fd.get('price')||0),paid:Number(fd.get('paid')||0),paintCode:fd.get('paintCode').trim(),notes:fd.get('notes').trim()};if(id)Object.assign(o,obj);else data.orders.push({id:uid(),...obj,createdAt:new Date().toISOString()});save();closeModal();render();toast('Ordem de serviço salva!')}}
function editOrder(id){openOrderModal(id)}
function deleteOrder(id){if(!confirm('Excluir esta ordem de serviço?'))return;data.orders=data.orders.filter(o=>o.id!==id);save();render();toast('Ordem excluída')}
function paymentModal(id){let o=data.orders.find(x=>x.id===id);modal(`<h2>Atualizar pagamento</h2><p class="modal-sub">Total do serviço: ${money(o.price)} · Pago atualmente: ${money(o.paid)}</p><form id="payForm"><div class="form-grid">${formField('Valor pago até agora (R$)','paid',o.paid,'number','step="0.01" min="0"',true)}</div><div class="modal-actions"><button type="button" class="button" onclick="closeModal()">Cancelar</button><button class="button primary">Salvar</button></div></form>`);document.getElementById('payForm').onsubmit=e=>{e.preventDefault();o.paid=Number(new FormData(e.target).get('paid')||0);save();closeModal();render();toast('Pagamento atualizado')}}
function exportBackup(){let blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`backup-oficina-${todayISO()}.json`;a.click();URL.revokeObjectURL(url);toast('Backup exportado')}
function importBackup(file){if(!file)return;let reader=new FileReader();reader.onload=()=>{try{let parsed=JSON.parse(reader.result);if(!parsed.clients||!parsed.vehicles||!parsed.orders)throw new Error('Arquivo inválido');if(!confirm('Importar backup? Isso substituirá os dados atuais.'))return;data=parsed;save();render();toast('Backup importado com sucesso')}catch(e){alert('Não foi possível importar: arquivo inválido.')}};reader.readAsText(file)}

function printOrderPDF(id) {
  const o = data.orders.find(x => x.id === id);
  if (!o) return;
  const v = orderVehicle(o);
  const cl = orderClient(o);
  const bal = Math.max(0, Number(o.price || 0) - Number(o.paid || 0));
  const logoUrl = new URL('assets/icon.jpeg', document.baseURI).href;

  const win = window.open('', '_blank', 'width=800,height=900');
  win.document.write(`
    <!doctype html>
    <html lang="pt-BR">
    <head>
      <meta charset="UTF-8">
      <title>OS - ${v?.plate || 'Cliente'}</title>
      <style>
        body { font-family: 'Segoe UI', Arial, sans-serif; color: #1a1d24; padding: 40px; max-width: 750px; margin: auto; }
        .header { display: flex; justify-content: space-between; border-bottom: 2px solid #f0a43a; padding-bottom: 16px; margin-bottom: 24px; }
        .brand { display: flex; align-items: center; gap: 12px; font-size: 22px; font-weight: 800; letter-spacing: 1px; }
        .brand img { width: 52px; height: 52px; object-fit: cover; border-radius: 12px; }
        .brand small { display: block; font-size: 11px; color: #666; font-weight: 600; }
        .meta { text-align: right; font-size: 13px; color: #555; }
        .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 24px; }
        .box { background: #f8f9fa; border: 1px solid #e2e5ec; border-radius: 8px; padding: 14px; }
        .box h3 { margin: 0 0 8px; font-size: 11px; text-transform: uppercase; color: #777; letter-spacing: 1px; }
        .box p { margin: 4px 0; font-size: 14px; }
        .service-box { border: 1px solid #e2e5ec; border-radius: 8px; padding: 16px; margin-bottom: 24px; }
        .service-box h3 { margin: 0 0 8px; font-size: 12px; text-transform: uppercase; color: #777; }
        .totals { width: 260px; margin-left: auto; border-collapse: collapse; }
        .totals td { padding: 8px 4px; border-bottom: 1px solid #eee; font-size: 14px; }
        .totals tr.final td { font-weight: 700; font-size: 16px; border-top: 2px solid #1a1d24; border-bottom: none; }
        .footer { margin-top: 60px; display: flex; justify-content: space-between; font-size: 12px; color: #666; }
        .sign { border-top: 1px solid #999; width: 220px; text-align: center; padding-top: 6px; }
        @media print { body { padding: 0; } }
      </style>
    </head>
    <body>
      <div class="header">
        <div class="brand"><img src="${logoUrl}" alt="Logo da oficina"><span>OFICINA<small>PINTURA AUTOMOTIVA</small></span></div>
        <div class="meta">
          <strong>Ordem de Serviço / Orçamento</strong><br>
          Emissão: ${new Date().toLocaleDateString('pt-BR')}<br>
          Status: ${stage(o.status).label}
        </div>
      </div>

      <div class="grid">
        <div class="box">
          <h3>Dados do Cliente</h3>
          <p><strong>${cl?.name || 'Não informado'}</strong></p>
          <p>Tel: ${cl?.phone || '—'}</p>
        </div>
        <div class="box">
          <h3>Dados do Veículo</h3>
          <p><strong>${v ? `${v.brand} ${v.model}` : '—'}</strong> (${v?.year || 'Ano N/I'})</p>
          <p>Placa: <strong>${v?.plate || '—'}</strong> · Cor: ${v?.color || '—'}</p>
          ${o.paintCode ? `<p>Cód. Tinta: ${o.paintCode}</p>` : ''}
        </div>
      </div>

      <div class="service-box">
        <h3>Descrição dos Serviços</h3>
        <p style="font-size:15px; font-weight:600; margin:0 0 8px;">${o.service}</p>
        ${o.notes ? `<p style="color:#555; font-size:13px; margin:0;">Obs: ${o.notes}</p>` : ''}
        <p style="font-size:12px; color:#666; margin-top:12px;">
          Entrada: ${dateBR(o.entryDate)} &nbsp;|&nbsp; Previsão de entrega: ${dateBR(o.dueDate)}
        </p>
      </div>

      <table class="totals">
        <tr><td>Valor Total:</td><td style="text-align:right">${money(o.price)}</td></tr>
        <tr><td>Valor Pago:</td><td style="text-align:right; color:#2e8b57">${money(o.paid)}</td></tr>
        <tr class="final"><td>Saldo Restante:</td><td style="text-align:right">${money(bal)}</td></tr>
      </table>

      <div class="footer">
        <div class="sign">Assinatura da Oficina</div>
        <div class="sign">Assinatura do Cliente</div>
      </div>

      <script>
        window.onload = () => { window.print(); };
      </script>
    </body>
    </html>
  `);
  win.document.close();
}

document.querySelectorAll('.nav-item[data-view]').forEach(b=>b.addEventListener('click',()=>nav(b.dataset.view)));
document.getElementById('exportBtn').addEventListener('click',exportBackup);
document.getElementById('importInput').addEventListener('change',e=>{importBackup(e.target.files[0]);e.target.value=''});
document.getElementById('menuToggle').addEventListener('click',()=>document.getElementById('sidebar').classList.toggle('open'));
document.getElementById('modalBackdrop').addEventListener('click',e=>{if(e.target.id==='modalBackdrop')closeModal()});
document.getElementById('today').textContent=new Date().toLocaleDateString('pt-BR',{weekday:'short',day:'2-digit',month:'short',year:'numeric'});
render();
