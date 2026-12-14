'use strict';
const $=id=>document.getElementById(id);
const money=n=>n.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const today=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const iso=s=>s.split('/').reverse().join('-');
const br=s=>s.split('-').reverse().join('/');
const key='controle-entregas-v2';
const uid=()=>globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`;
const validNum=n=>typeof n==='number'&&Number.isFinite(n)&&n>=0;
const validDate=s=>typeof s==='string'&&/^\d{2}\/\d{2}\/\d{4}$/.test(s)&&!Number.isNaN(Date.parse(iso(s)));
function validate(s){if(!s||s.version!==2||!Array.isArray(s.rotas)||!Array.isArray(s.veiculos)||!Array.isArray(s.despesas)||!validNum(s.meta))throw Error('Backup inválido');if(!s.rotas.every(r=>r&&r.id!=null&&validDate(r.data)&&validNum(r.valor)&&validNum(r.combustivel)&&(r.km==null||validNum(r.km))))throw Error('Rotas inválidas');if(!s.veiculos.every(v=>v&&typeof v.id==='string'&&typeof v.nome==='string'&&v.nome.trim()))throw Error('Veículos inválidos');if(!s.despesas.every(d=>d&&d.id!=null&&validDate(d.data)&&validNum(d.valor)&&typeof d.descricao==='string'&&typeof d.categoria==='string'))throw Error('Despesas inválidas');for(const a of [s.rotas,s.veiculos,s.despesas])if(new Set(a.map(x=>String(x.id))).size!==a.length)throw Error('IDs duplicados');return s;}
let state, blocked=false;
try{const raw=localStorage.getItem(key);if(raw!==null)state=validate(JSON.parse(raw));else{const old=JSON.parse(localStorage.getItem('entregas')||'[]');if(!Array.isArray(old))throw Error('Dados antigos inválidos');state=validate({version:2,rotas:old.map(r=>({...r,id:String(r.id),veiculo:'',km:null})),veiculos:[],despesas:[],meta:0,tema:'light'});localStorage.setItem(key,JSON.stringify(state));}}catch(e){blocked=true;state={version:2,rotas:[],veiculos:[],despesas:[],meta:0,tema:'light'};alert('Não foi possível carregar os dados. Nenhum registro será sobrescrito. '+e.message);}
function msg(s){$('status').textContent=s;$('statusVeiculo').textContent=s;}
function commit(next){if(blocked){msg('Armazenamento bloqueado para proteger os dados.');return false;}try{validate(next);localStorage.setItem(key,JSON.stringify(next));state=next;render();return true;}catch(e){msg('Não foi possível salvar: '+e.message);return false;}}
function inPeriod(d,p=$('periodo').value){const x=iso(d),t=today();if(p==='hoje')return x===t;if(p==='mes')return x.slice(0,7)===t.slice(0,7);if(p==='semana'){const l=new Date(t+'T12:00:00');l.setDate(l.getDate()-6);return x>=`${l.getFullYear()}-${String(l.getMonth()+1).padStart(2,'0')}-${String(l.getDate()).padStart(2,'0')}`&&x<=t;}return true;}
const filtered=a=>a.filter(x=>inPeriod(x.data)&&($('filtroParceiro').value==='*'||(x.parceiro||'')===$('filtroParceiro').value)&&($('filtro').value==='*'||(x.veiculo||'')===$('filtro').value));
const sum=(a,k)=>a.reduce((n,x)=>n+(x[k]||0),0);
const vehicleLabel=v=>[v.nome,(v.placa||'').slice(-4).toUpperCase()].filter(Boolean).join(' ');
const name=id=>{const v=state.veiculos.find(v=>v.id===id);return v?vehicleLabel(v):'Veículo não informado';};
function options(){for(const el of [$('filtro'),...document.querySelectorAll('.veiculo')]){const prev=el.value;el.replaceChildren();if(el.id==='filtro')el.add(new Option('Todos os veículos','*'));el.add(new Option('Não informado',''));state.veiculos.forEach(v=>el.add(new Option(vehicleLabel(v),v.id)));if([...el.options].some(o=>o.value===prev))el.value=prev;else el.selectedIndex=0;}}
function element(tag,text,cls){const e=document.createElement(tag);e.textContent=text;if(cls)e.className=cls;return e;}
function tab(id){document.querySelectorAll('.tab').forEach(e=>e.hidden=e.id!==id);document.querySelectorAll('[data-tab]').forEach(e=>e.setAttribute('aria-current',String(e.dataset.tab===id)));}
function entry(root,text,edit,del){const e=element('div','','entry'),a=element('div',text),b=element('div','','actions');const eb=element('button','Editar'),db=element('button','Excluir','danger');eb.onclick=edit;db.onclick=del;b.append(eb,db);e.append(a,b);root.append(e);}
function render(){options();applyTheme();renderVehicleHeader();$('avisoGeral').textContent=$('filtroParceiro').value==='*'?'Inclui despesas gerais e registros antigos.':'Despesas gerais não são rateadas neste painel; consulte o painel geral.';document.body.classList.toggle('dark',state.tema==='dark');const r=filtered(state.rotas),d=filtered(state.despesas),rev=sum(r,'valor'),fuel=sum(r,'combustivel'),extra=sum(d,'valor'),net=rev-fuel-extra,km=sum(r,'km');const complete=r.length>0&&r.every(x=>x.km>0);const metrics=[['Faturamento',money(rev)],['Combustível',money(fuel)],['Outras despesas',money(extra)],['Resultado após despesas registradas',money(net)],['Rotas',String(r.length)],['Média após combustível por rota',money(r.length?(rev-fuel)/r.length:0)],['Margem após despesas',rev?(net/rev*100).toFixed(1)+'%':'—'],['Distância informada',km.toLocaleString('pt-BR')+' km'],['Custo por km',complete?money((fuel+extra)/km):'— (km incompletos)']];$('indicadores').replaceChildren();for(const [k,v] of metrics){const e=element('div','','metric');e.append(element('small',k),element('strong',v,k.startsWith('Resultado')?(net<0?'negative':'positive'):k==='Combustível'||k==='Outras despesas'?'negative':''));$('indicadores').append(e);}const monthly=sum(state.rotas.filter(x=>inPeriod(x.data,'mes')),'valor');$('meta').elements.valor.value=state.meta; $('progresso').textContent=money(monthly)+' / '+money(state.meta);bar($('progresso'),state.meta?monthly/state.meta*100:0);const g=$('grafico');g.replaceChildren();const months=[...new Set([...r,...d].map(x=>iso(x.data).slice(0,7)))].sort().slice(-12);const rows=months.map(m=>{const rr=r.filter(x=>iso(x.data).startsWith(m)),dd=d.filter(x=>iso(x.data).startsWith(m));return [m,sum(rr,'valor'),sum(rr,'combustivel')+sum(dd,'valor')];});const max=Math.max(1,...rows.flatMap(x=>x.slice(1)));for(const [m,a,b] of rows){g.append(element('div',m+' · Receita '+money(a)+' · Despesas '+money(b)));bar(g,a/max*100);bar(g,b/max*100,true);}if(!rows.length)g.textContent='Sem dados no período.';list('listaRotas',r,'rotas',x=>`${x.data} · ${partnerName(x.parceiro)} · ${name(x.veiculo)} · Receita ${money(x.valor)} · Combustível ${money(x.combustivel)} · ${x.km??'—'} km`,'rota');list('listaDespesas',d,'despesas',x=>`${x.data} · ${partnerName(x.parceiro)} · ${name(x.veiculo)} · ${x.categoria}: ${x.descricao} · ${money(x.valor)}`,'despesa');list('listaVeiculos',state.veiculos,'veiculos',x=>`${x.nome} · ${typeName(x.tipo)} · ${x.placa||'Sem placa'} · ${x.ano||'Ano não informado'} · ${x.odometro??'—'} km`,'veiculo');}
function bar(root,p,cost=false){const b=element('div','','bar'+(cost?' cost':'')),s=element('span','');s.style.width=Math.max(0,Math.min(100,p))+'%';b.append(s);root.append(b);}
function list(id,arr,collection,describe,form){const root=$(id);root.replaceChildren();if(!arr.length)root.textContent='Nenhum registro.';for(const x of [...arr].sort((a,b)=>a.data&&b.data?iso(b.data).localeCompare(iso(a.data)):0))entry(root,describe(x),()=>{const f=$(form);f.dataset.edit=String(x.id);for(const e of f.elements)if(e.name)e.value=e.name==='data'?iso(x.data):x[e.name]??'';if(form==='veiculo')syncType(f);f.scrollIntoView({behavior:'smooth'});},()=>{if(collection==='veiculos'&&[...state.rotas,...state.despesas].some(y=>y.veiculo===x.id)){msg('Veículo vinculado a registros. Edite os vínculos antes de excluir.');return;}if(confirm('Excluir este registro?'))commit({...state,[collection]:state[collection].filter(y=>y.id!==x.id)});});}
for(const [form,collection] of [['rota','rotas'],['veiculo','veiculos'],['despesa','despesas']]){const f=$(form);f.addEventListener('reset',()=>{delete f.dataset.edit;queueMicrotask(()=>{if(f.elements.data)f.elements.data.value=today();if(f.elements.parceiro)f.elements.parceiro.value=defaultPartner(form);if(f.elements.veiculo)f.elements.veiculo.value=state.veiculos.some(v=>v.id===$('filtro').value)?$('filtro').value:'';});});f.addEventListener('submit',e=>{e.preventDefault();const x=Object.fromEntries(new FormData(f));if(form==='veiculo'&&!types.some(t=>t[0]===x.tipo)){msg('Selecione o tipo de veículo.');return;}for(const k of ['valor','combustivel','km','ano','odometro'])if(k in x)x[k]=x[k]===''?null:Number(x[k]);if(x.data)x.data=br(x.data);if(form==='rota')x.lucro=x.valor-x.combustivel;x.id=f.dataset.edit||uid();const a=state[collection].filter(y=>String(y.id)!==x.id);if(commit({...state,[collection]:[...a,x]})){f.reset();msg('Registro salvo.');}});if(f.elements.data)f.elements.data.value=today();}
$('nav').onclick=e=>{if(e.target.dataset.tab)tab(e.target.dataset.tab);};$('periodo').onchange=render;$('filtro').onchange=render;$('tema').onclick=()=>commit({...state,tema:state.tema==='dark'?'light':'dark'});$('meta').onsubmit=e=>{e.preventDefault();commit({...state,meta:Number(e.target.elements.valor.value)});};
function download(content,filename,type){const u=URL.createObjectURL(new Blob([content],{type}));const a=document.createElement('a');a.href=u;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000);}
$('backup').onclick=()=>{if(!blocked)download(JSON.stringify(state,null,2),'backup-entregas-'+today()+'.json','application/json');};
$('restore').onchange=async e=>{const file=e.target.files[0];if(!file)return;try{const next=validate(JSON.parse(await file.text()));if(confirm('Restaurar backup e substituir todos os dados atuais?')){if(commit(next))msg('Backup restaurado.');}}catch(err){msg('Backup recusado: '+err.message);}e.target.value='';};
const csvCell=x=>'"'+String(x??'').replace(/^[=+\-@\t\r]/,"'$&").replaceAll('"','""')+'"';const dec=x=>x==null?'':x.toFixed(2).replace('.',',');
$('csv').onclick=()=>{const rows=[['Tipo','Data','Parceiro','Veículo','Receita','Combustível','Outras despesas','Km','Descrição']];filtered(state.rotas).forEach(x=>rows.push(['Rota',x.data,partnerName(x.parceiro),name(x.veiculo),dec(x.valor),dec(x.combustivel),'',dec(x.km),'']));filtered(state.despesas).forEach(x=>rows.push(['Despesa',x.data,partnerName(x.parceiro),name(x.veiculo),'','',dec(x.valor),'',x.categoria+': '+x.descricao]));download('\uFEFF'+rows.map(r=>r.map(csvCell).join(';')).join('\r\n'),'relatorio-entregas.csv','text/csv;charset=utf-8');};
const partners=[['ml','Mercado Livre','#ffe600','#23336b'],['amazon','Amazon','#232f3e','#ff9900'],['shopee','Shopee','#ee4d2d','#fff'],['uber','Uber','#111','#fff'],['autonomo','Autônomo','#2563eb','#fff']];
function partnerName(id){return partners.find(p=>p[0]===id)?.[1]||(id==='geral'?'Despesa geral':'Parceiro não informado');}
function defaultPartner(form){const p=$('filtroParceiro').value;return partners.some(x=>x[0]===p)?p:form==='despesa'?'geral':'';}
function applyTheme(){const p=$('filtroParceiro').value;document.body.dataset.partner=p;$('empresa').textContent=p==='*'?'Painel geral':partnerName(p);}
for(const [id,first] of [['filtroParceiro',[['*','Todos os parceiros'],['','Parceiro não informado'],['geral','Despesas gerais']]],['rotaParceiro',[['','Parceiro não informado']]],['despesaParceiro',[['geral','Despesa geral'],['','Parceiro não informado']]]]){for(const [v,n] of [...first,...partners])$(id).add(new Option(n,v));}
// O campo vazio permite editar registros antigos sem inventar um parceiro.
$('rotaParceiro').required=false;
const types=[['carro','Carro de passeio'],['utilitario','Utilitário'],['moto','Motocicleta'],['picape','Picape'],['van','Van'],['caminhao','Caminhão'],['bicicleta','Bicicleta'],['outros','Outros']];
const shapes={
carro:'<path d="M12 64 L15 51 L42 45 L59 25 Q65 22 75 22 H99 L123 44 L145 51 L150 65 H12Z"/><path d="M49 44 L64 28 H81 V44Z M87 28 H98 L116 44 H87Z M85 47 V63"/>',
utilitario:'<path d="M15 63 V22 Q15 17 21 17 H88 V32 H111 L135 52 L144 55 V66 H15Z"/><path d="M93 36 H109 L126 51 H93Z M88 32 V62 M18 57 H78"/>',
picape:'<path d="M12 40 H60 V24 H100 L122 44 L144 50 V65 H12Z"/><path d="M12 47 H60 M60 40 V61 M66 30 H80 V44 H66Z M86 30 H98 L114 44 H86Z"/>',
van:'<path d="M13 65 V19 Q13 13 22 13 H109 L137 42 L149 53 V65Z"/><path d="M108 20 L129 43 H108Z M22 23 H55 V42 H22Z M62 23 H99 V42 H62Z M103 18 V64"/>',
caminhao:'<rect x="8" y="12" width="91" height="45" rx="2"/><path d="M103 25 H132 L148 45 V65 H103Z M108 30 H130 L140 44 H108Z M9 61 H148"/>',
moto:'<circle cx="35" cy="61" r="19"/><circle cx="125" cy="61" r="19"/><circle cx="35" cy="61" r="12"/><circle cx="125" cy="61" r="12"/><path d="M35 61 L62 39 L85 61Z M62 39 L49 29 L25 29 L20 24 H58 L72 35 M85 61 L102 31 L125 61 M102 31 L96 16 H86 M96 16 L105 13"/><path d="M61 33 Q74 17 90 26 L102 34 L87 44 H66Z M61 44 L77 44 L87 55 L78 65 H61 L54 55Z M59 50 H76 M58 55 H79 M57 60 H76 M83 68 H45 M112 31 H122 V41 H115"/>',
bicicleta:'<circle cx="34" cy="59" r="24"/><circle cx="126" cy="59" r="24"/><path d="M34 59 L61 26 L83 59Z M61 26 H109 L83 59 M126 59 L105 17 L116 13 M61 26 L56 16 M46 16 H65 M83 59 L90 69 H97"/><circle cx="83" cy="59" r="5"/>',
outros:'<rect x="42" y="18" width="76" height="57" rx="12" stroke-dasharray="5 4"/><path d="M80 34 V60 M67 47 H93"/>'};
function vehicleIcon(tipo){const t=Object.hasOwn(shapes,tipo)?tipo:'outros';const e=element('span','','vehicleIcon');const wheels=['carro','utilitario','picape','van','caminhao'].includes(t)?(t==='caminhao'?[28,57,127]:[39,122]).map(x=>`<circle cx="${x}" cy="66" r="11" fill="var(--panel)"/><circle cx="${x}" cy="66" r="4"/>`).join(''):'';e.innerHTML=`<svg viewBox="0 0 160 90" aria-hidden="true" fill="currentColor" fill-opacity=".09" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">${shapes[t]}${wheels}</svg>`;return e;}
function typeName(t){return types.find(x=>x[0]===t)?.[1]||'Tipo não informado';}
function syncType(f){const s=f.elements.tipo;for(const b of f.querySelectorAll('[data-type]'))b.setAttribute('aria-pressed',String(b.dataset.type===s.value));}
function initTypes(){for(const f of [$('cadastroInicial'),$('veiculo')]){const s=f.elements.tipo;for(const [id,n] of types){s.add(new Option(n,id));const b=element('button','','typeChoice');b.type='button';b.dataset.type=id;b.append(vehicleIcon(id),element('span',n));b.onclick=()=>{s.value=id;syncType(f);};f.querySelector('.typeChoices').append(b);}s.onchange=()=>syncType(f);f.addEventListener('reset',()=>queueMicrotask(()=>syncType(f)));syncType(f);}}
function renderVehicleHeader(){const root=$('veiculoCabecalho');root.replaceChildren();const v=state.veiculos.find(x=>x.id===$('filtro').value);if(v)root.append(vehicleIcon(v.tipo),element('span',vehicleLabel(v)));else root.append(element('span',$('filtro').value==='*'?'Todos os veículos':'Veículo não informado'));}

initTypes();
function openVehicles(p){$('filtroParceiro').value=p;applyTheme();$('escolha').hidden=true;$('app').hidden=true;$('escolhaVeiculo').hidden=false;$('parceiroVeiculo').textContent=p==='*'?'Painel geral':partnerName(p);$('cadastroInicial').hidden=true;$('statusVeiculo').textContent='';showVehicles();}
function showVehicles(){const root=$('opcoesVeiculos');root.replaceChildren();for(const v of state.veiculos){const b=element('button',vehicleLabel(v),'vehicleChoice');b.prepend(vehicleIcon(v.tipo));b.append(element('small',[v.ano,typeName(v.tipo),v.apelido].filter(Boolean).join(' · ')));b.onclick=()=>enterVehicle(v.id);root.append(b);}if(state.veiculos.length||state.rotas.length||state.despesas.length){const b=element('button','Todos os veículos / registros antigos','secondary');b.onclick=()=>enterVehicle('*');root.append(b);}$('novoCadastro').textContent=state.veiculos.length?'+ Novo cadastro':'+ Cadastrar novo';}
function enterVehicle(id){const p=$('filtroParceiro').value;if(!blocked&&!commit({...state,parceiroAtual:p,veiculoAtual:id}))return;$('filtro').value=id;$('escolhaVeiculo').hidden=true;$('escolha').hidden=true;$('app').hidden=false;for(const f of [$('rota'),$('despesa')]){f.reset();delete f.dataset.edit;f.elements.parceiro.value=defaultPartner(f.id);f.elements.veiculo.value=id==='*'?'':id;}tab('painel');render();}
function choose(p){openVehicles(p);}
$('novoCadastro').onclick=()=>{$('cadastroInicial').hidden=false;$('cadastroInicial').elements.nome.focus();};
$('cancelarCadastro').onclick=()=>{$('cadastroInicial').reset();$('cadastroInicial').hidden=true;};
$('cadastroInicial').onsubmit=e=>{e.preventDefault();const f=e.target;const v=Object.fromEntries(new FormData(f));if(!types.some(t=>t[0]===v.tipo)){msg('Selecione o tipo de veículo.');return;}v.nome=v.nome.trim();v.apelido=v.apelido.trim();v.placa=v.placa.toUpperCase();v.ano=Number(v.ano);v.id=uid();v.odometro=null;if(!v.nome){msg('Informe o modelo.');return;}if(commit({...state,veiculos:[...state.veiculos,v]})){f.reset();f.hidden=true;showVehicles();msg('Veículo cadastrado. Selecione-o para continuar.');}};
$('voltarParceiro').onclick=()=>{$('escolhaVeiculo').hidden=true;$('escolha').hidden=false;};
$('trocarVeiculo').onclick=()=>openVehicles($('filtroParceiro').value);
const partnerLogos = {
    ml: 'assets/parceiros/mercado-livre.png',
    amazon: 'assets/parceiros/amazon.png',
    shopee: 'assets/parceiros/shopee.svg',
    uber: 'assets/parceiros/uber.png'
};

for (const [id, n, bg, fg] of [
    ...partners,
    ['*', 'Painel geral', '#475569', '#fff']
]) {

    const b = element('button', '');

    b.classList.add('partner-card');
    b.dataset.partner = id;
    b.style.background = bg;
    b.style.color = fg;
    b.setAttribute('aria-label', n);

    if (partnerLogos[id]) {

        const img = document.createElement('img');
        img.src = partnerLogos[id];
        img.alt = n;
        img.className = 'partner-logo';

        img.onerror = () => {
            img.remove();
            b.textContent = n;
        };

        b.appendChild(img);

    } else {

        const icon = document.createElement('span');
        icon.className = 'partner-icon';
        icon.innerHTML = id === '*' 
    ? `<svg viewBox="0 0 64 48" fill="currentColor">
        <rect x="8" y="26" width="12" height="16" rx="2"/>
        <rect x="26" y="16" width="12" height="26" rx="2"/>
        <rect x="44" y="5" width="12" height="37" rx="2"/>
       </svg>`
    : `<svg viewBox="0 0 64 48" fill="none"
        stroke="currentColor" stroke-width="2.8"
        stroke-linecap="round" stroke-linejoin="round">
        <rect x="5" y="7" width="32" height="29" rx="3"/>
        <path d="M37 17H48L58 27V36H37M44 18V27H57"/>
        <circle cx="17" cy="37" r="6"/>
        <circle cx="47" cy="37" r="6"/>
        <path d="M12 15H29M12 22H25"/>
       </svg>`;

        const label = document.createElement('span');
        label.textContent = n;

        b.appendChild(icon);
        b.appendChild(label);
    }

    b.onclick = () => choose(id);

    $('parceiros').append(b);
}

$('trocar').onclick=()=>{$('escolha').hidden=false;$('app').hidden=true;};
$('filtroParceiro').onchange=()=>{const p=$('filtroParceiro').value;if(!blocked)commit({...state,parceiroAtual:p});for(const id of ['rota','despesa'])if(!$(id).dataset.edit)$(id).elements.parceiro.value=defaultPartner(id);render();};
$('nova').onclick=()=>{$('rota').reset();tab('rotas');$('rota').scrollIntoView({block:'center',behavior:'smooth'});};
if([...partners.map(p=>p[0]),'*','','geral'].includes(state.parceiroAtual)){openVehicles(state.parceiroAtual);}else{$('app').hidden=true;$('escolha').hidden=false;tab('painel');render();}

