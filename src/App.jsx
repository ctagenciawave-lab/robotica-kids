import { useState, useCallback, useEffect } from "react";

// ── SUPABASE CONFIG ──
const SUPABASE_URL = "https://dbpsosxfceqhfhwixbjv.supabase.co";
const SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRicHNvc3hmY2VxaGZod2l4Ymp2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQ0MTAyMTMsImV4cCI6MjA4OTk4NjIxM30.7heyeZszDkJQM5xt-mZPRPzyx3RepxVtV2EBJw2wBy4";

// Supabase mini client (no SDK needed)
const supabase = {
  auth: {
    signIn: async (email, password) => {
      const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "apikey": SUPABASE_KEY },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error_description || data.msg || "Login falhou");
      return data;
    },
    getUser: async (token) => {
      const res = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
        headers: { "Authorization": `Bearer ${token}`, "apikey": SUPABASE_KEY },
      });
      if (!res.ok) return null;
      return res.json();
    },
  },
  db: {
    get: async (token, userId) => {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/user_progress?user_id=eq.${userId}&select=*`, {
        headers: { "Authorization": `Bearer ${token}`, "apikey": SUPABASE_KEY },
      });
      const data = await res.json();
      return data[0] || null;
    },
    upsert: async (token, userId, progress) => {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/user_progress?user_id=eq.${userId}`, {
        method: "PATCH",
        headers: {
          "Authorization": `Bearer ${token}`,
          "apikey": SUPABASE_KEY,
          "Content-Type": "application/json",
          "Prefer": "return=minimal",
        },
        body: JSON.stringify(progress),
      });
      if (!res.ok) {
        // If no row exists yet, insert
        await fetch(`${SUPABASE_URL}/rest/v1/user_progress`, {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${token}`,
            "apikey": SUPABASE_KEY,
            "Content-Type": "application/json",
            "Prefer": "return=minimal",
          },
          body: JSON.stringify({ user_id: userId, ...progress }),
        });
      }
    },
  },
};

const LEVELS = [
  { level: 1, title: "Explorador", minXP: 0, emoji: "🐣", color: "#FFD600" },
  { level: 2, title: "Inventor Mirim", minXP: 100, emoji: "🧩", color: "#00E5FF" },
  { level: 3, title: "Eletricista Legal", minXP: 250, emoji: "⚡", color: "#FF6D00" },
  { level: 4, title: "Super Construtor", minXP: 500, emoji: "🦾", color: "#E040FB" },
  { level: 5, title: "Gênio Robótico", minXP: 800, emoji: "🧠", color: "#00E676" },
  { level: 6, title: "MESTRE SUPREMO!", minXP: 1200, emoji: "👑", color: "#FFD600" },
];

const ACHIEVEMENTS = [
  { id: "first_step", title: "Primeiro Passo!", desc: "Complete seu primeiro passo", emoji: "👣", condition: s => s.totalSteps >= 1 },
  { id: "first_project", title: "Robô #1", desc: "Complete seu primeiro projeto", emoji: "🎯", condition: s => s.completedProjects >= 1 },
  { id: "three_projects", title: "Trio Robótico", desc: "Complete 3 projetos", emoji: "🏆", condition: s => s.completedProjects >= 3 },
  { id: "five_projects", title: "Super 5!", desc: "Complete 5 projetos", emoji: "⭐", condition: s => s.completedProjects >= 5 },
  { id: "ten_projects", title: "Metade!", desc: "Complete 10 projetos", emoji: "🎯", condition: s => s.completedProjects >= 10 },
  { id: "all_projects", title: "LENDA!", desc: "Complete todos os 20!", emoji: "👑", condition: s => s.completedProjects >= 20 },
  { id: "ten_steps", title: "10 Passos!", desc: "Complete 10 passos", emoji: "🔥", condition: s => s.totalSteps >= 10 },
  { id: "twenty_steps", title: "Maratonista!", desc: "Complete 20 passos", emoji: "💪", condition: s => s.totalSteps >= 20 },
  { id: "level3", title: "Nível 3!", desc: "Alcance Eletricista Legal", emoji: "⚡", condition: s => s.level >= 3 },
  { id: "level5", title: "Gênio!", desc: "Alcance Gênio Robótico", emoji: "🧠", condition: s => s.level >= 5 },
];

const PROJECTS = [
  { id:1, emoji:"⚡", title:"Circuito Simples", category:"casa", difficulty:1, xpReward:50, description:"Faça uma lâmpada acender!", resultDesc:"Lâmpada acesa com bateria — seu primeiro circuito!", materials:["Suporte de bateria","Fios","Soquete","Lâmpada"], steps:[{title:"Exponha os fios",desc:"~1,3 cm de fio exposto no suporte."},{title:"Fio vermelho (+)",desc:"Enrole no terminal quadrado (positivo)."},{title:"Fio preto (−)",desc:"Enrole no terminal redondo (negativo)."},{title:"Ligue!",desc:"Rosqueie a lâmpada e ligue!"}], color:"#FFD600", bg:"#FFF9C4" },
  { id:2, emoji:"✨", title:"LED Throwie", category:"casa", difficulty:1, xpReward:50, description:"Luz magnética que gruda em metal!", resultDesc:"LED com ímã que gruda na geladeira!", materials:["LED","Bateria CR2032","Fita","Ímã"], steps:[{title:"Bateria + LED",desc:"CR2032 entre as pernas do LED."},{title:"Fixe com fita",desc:"Fita transparente segurando tudo."},{title:"Adicione imã",desc:"Ímã de neodímio e grude na geladeira!"}], warning:"Nunca coloque ímãs ou baterias na boca!", color:"#00E5FF", bg:"#E0F7FA" },
  { id:3, emoji:"🏠", title:"Luminária Robô", category:"casa", difficulty:2, xpReward:80, description:"Luminária noturna de robô!", resultDesc:"Robô com olhos que acendem feito de lata!", materials:["Bateria","Soquetes","Recipiente","Lata","Parafusos","Fio"], steps:[{title:"Circuito paralelo",desc:"Dois soquetes em paralelo para os olhos."},{title:"Corpo do robô",desc:"Lata = corpo, recipiente = cabeça."},{title:"Conecte tudo",desc:"Fios pelo corpo até a bateria."},{title:"Personalize!",desc:"Sorriso, antenas, criatividade!"}], color:"#FF1744", bg:"#FFEBEE" },
  { id:4, emoji:"🎨", title:"Robô Rabiscador", category:"entretenimento", difficulty:2, xpReward:80, description:"Robô artista que desenha sozinho!", resultDesc:"Tripé com marcadores que faz arte automática!", materials:["Motor vibratório","Tripé de pizza","2x CR2032","3 marcadores","Fita"], steps:[{title:"Motor no tripé",desc:"Motor fora do centro = padrões loucos!"},{title:"Baterias",desc:"Empilhe duas CR2032 no motor."},{title:"Marcadores",desc:"Cole nas pernas e tire as tampas!"}], color:"#E040FB", bg:"#F3E5F5" },
  { id:5, emoji:"💃", title:"Dançante Solar", category:"entretenimento", difficulty:3, xpReward:120, description:"Dança com energia do sol!", resultDesc:"Robô com molas que dança na luz solar!", materials:["Painel solar","Motor vibratório","Molas","Olhos","Cola"], steps:[{title:"Painel + motor",desc:"Solde fios do painel ao motor."},{title:"Monte a base",desc:"Motor + molas na base."},{title:"Decore!",desc:"Olhos, molas, decorações!"},{title:"Teste!",desc:"Sol direto, lanterna, lâmpada."}], color:"#FF6D00", bg:"#FFF3E0" },
  { id:6, emoji:"🐸", title:"Sapo Saltador", category:"entretenimento", difficulty:3, xpReward:120, description:"Robô sapo que salta pelo chão!", resultDesc:"Sapo com olhos esbugalhados que pula sem parar!", materials:["Motor eixo duplo","Rodas","Bateria 9V","Cola","Olhos"], steps:[{title:"Rodas desalinhadas",desc:"Eixos tortos = efeito de salto!"},{title:"Cola estratégica",desc:"Metade da borda de cada roda."},{title:"Bateria + olhos",desc:"9V ligada e olhos esbugalhados!"}], color:"#00E676", bg:"#E8F5E9" },
  { id:7, emoji:"🛸", title:"Orbitador Solar", category:"espaco", difficulty:4, xpReward:180, description:"Nave que orbita com energia solar!", resultDesc:"Nave equilibrada em arame que gira com luz solar!", materials:["Painel solar","Motor","Arame","Garrafa","Materiais leves"], steps:[{title:"Teste circuito",desc:"Painel + motor funcionando."},{title:"Construa a nave",desc:"Materiais leves para a estrutura."},{title:"Painéis solares",desc:"Fixe na nave."},{title:"Motor",desc:"Para criar rotação."},{title:"Equilibre!",desc:"Centro de gravidade perfeito!"}], color:"#2979FF", bg:"#E3F2FD" },
  { id:8, emoji:"🤖", title:"PB-D2", category:"espaco", difficulty:4, xpReward:180, description:"Robô tipo R2-D2 com pote!", resultDesc:"Robô que rola feito com pote plástico!", materials:["Pote 470ml","Motor","Rodas","Palitos","Rodinhas","Tinta"], steps:[{title:"Corpo",desc:"Pote limpo = torso do robô."},{title:"Motor",desc:"Eixo duplo no fundo com rodas."},{title:"Pernas",desc:"Palitos a 60° com rodinhas."},{title:"Decore!",desc:"Branco e azul ou seu estilo!"}], color:"#00B0FF", bg:"#E1F5FE" },
  { id:9, emoji:"🧹", title:"Robô Varredor", category:"trabalho", difficulty:3, xpReward:120, description:"Robô que limpa o chão sozinho!", resultDesc:"Disco giratório com franjas que varre tudo!", materials:["Papelão","3 rodízios","Motor grande","Tecido","Bateria"], steps:[{title:"Base",desc:"Círculo de papelão + 3 rodízios."},{title:"Franjas",desc:"Tecido cortado em tiras de 1,3 cm."},{title:"Motor",desc:"Centro da base + bateria."}], color:"#AA00FF", bg:"#F3E5F5" },
  { id:10, emoji:"⛵", title:"Barco Solar", category:"trabalho", difficulty:4, xpReward:180, description:"Barco sem bateria — só sol!", resultDesc:"Barco que navega com painéis solares e hélice!", materials:["Painéis solares","Motor","Hélice","Isopor","Fios"], steps:[{title:"Painéis",desc:"Captar energia do sol."},{title:"Circuito",desc:"Painéis em série ao motor."},{title:"Hélice",desc:"Fixe ao motor."},{title:"Navega!",desc:"Ajuste ângulo da hélice!"}], color:"#1DE9B6", bg:"#E0F2F1" },
  { id:11, emoji:"🚗", title:"Carrinho a Elástico", category:"casa", difficulty:1, xpReward:50, description:"Carro que anda sozinho com elástico!", resultDesc:"Carrinho de papelão que dispara usando energia elástica!", materials:["Papelão grosso","4 tampinhas de garrafa","2 palitos de churrasco","Elástico","Cola quente","Tesoura"], steps:[{title:"Chassis",desc:"Corte um retângulo de papelão 15x8cm — essa é a base do carro."},{title:"Eixos",desc:"Fure os lados e passe os palitos como eixos das rodas."},{title:"Rodas",desc:"Encaixe as tampinhas nas pontas dos palitos."},{title:"Motor elástico",desc:"Prenda o elástico no eixo traseiro e no chassis. Enrole e solte!"}], color:"#FF5252", bg:"#FFEBEE" },
  { id:12, emoji:"🪁", title:"Catapulta de Palito", category:"entretenimento", difficulty:1, xpReward:50, description:"Catapulta que lança bolinhas!", resultDesc:"Mini catapulta feita com palitos de picolé que lança objetos!", materials:["7 palitos de picolé","Elásticos","Tampa de garrafa","Cola","Bolinha de papel"], steps:[{title:"Base",desc:"Empilhe 5 palitos e prenda com elástico nas pontas."},{title:"Braço",desc:"Junte 2 palitos com elástico numa ponta."},{title:"Monte",desc:"Encaixe a pilha entre os 2 palitos do braço."},{title:"Cesto",desc:"Cole a tampinha na ponta do braço. Pressione e solte — lança!"}], color:"#FF9100", bg:"#FFF3E0" },
  { id:13, emoji:"🔦", title:"Lanterna Caseira", category:"casa", difficulty:1, xpReward:50, description:"Lanterna que você faz em 5 min!", resultDesc:"Lanterna funcional feita com rolo de papel e LED!", materials:["Rolo de papel toalha","LED branco","Bateria CR2032","Fita adesiva","Papel alumínio"], steps:[{title:"Refletor",desc:"Forre a parte interna de uma ponta do rolo com papel alumínio."},{title:"LED + bateria",desc:"Encaixe o LED na bateria CR2032 (perna longa no +)."},{title:"Fixe",desc:"Cole com fita o LED na ponta do rolo sobre o alumínio."},{title:"Teste!",desc:"Aponte e ilumine — sua lanterna caseira funciona!"}], color:"#FFC107", bg:"#FFF8E1" },
  { id:14, emoji:"🎵", title:"Guitarra de Caixa", category:"entretenimento", difficulty:2, xpReward:80, description:"Instrumento que toca de verdade!", resultDesc:"Guitarra feita com caixa de sapato e elásticos que produz sons!", materials:["Caixa de sapato","Elásticos de tamanhos diferentes","Rolo de papel toalha","Fita","Tesoura"], steps:[{title:"Corpo",desc:"Corte um buraco oval na tampa da caixa de sapato."},{title:"Braço",desc:"Fixe o rolo de papel toalha numa ponta da caixa com fita."},{title:"Cordas",desc:"Estique 4-5 elásticos de tamanhos diferentes ao redor da caixa, passando pelo buraco."},{title:"Toque!",desc:"Cada elástico faz um som diferente. Mais grosso = mais grave!"}], color:"#E91E63", bg:"#FCE4EC" },
  { id:15, emoji:"🌋", title:"Vulcão de Vinagre", category:"espaco", difficulty:2, xpReward:80, description:"Erupção vulcânica na sua mesa!", resultDesc:"Vulcão de argila que faz erupção com reação química!", materials:["Garrafa pequena","Argila ou massa de modelar","Vinagre","Bicarbonato de sódio","Corante vermelho","Detergente"], steps:[{title:"Vulcão",desc:"Molde a argila ao redor da garrafa em formato de montanha."},{title:"Lava",desc:"Coloque 3 colheres de bicarbonato dentro da garrafa."},{title:"Cor",desc:"Adicione corante vermelho e uma gota de detergente."},{title:"Erupção!",desc:"Despeje vinagre e veja a lava subir! É ácido + base = CO2!"}], color:"#FF3D00", bg:"#FBE9E7" },
  { id:16, emoji:"🧲", title:"Bússola Caseira", category:"espaco", difficulty:2, xpReward:80, description:"Descubra o norte como um explorador!", resultDesc:"Bússola funcional feita com agulha, ímã e água!", materials:["Agulha","Ímã","Pedaço de cortiça ou isopor","Prato fundo com água","Tesoura"], steps:[{title:"Magnetize",desc:"Esfregue a agulha no ímã 30 vezes na mesma direção."},{title:"Flutuador",desc:"Corte um disco pequeno de cortiça ou isopor."},{title:"Monte",desc:"Espete a agulha no disco e coloque na água."},{title:"Norte!",desc:"A agulha gira e aponta para o norte magnético!"}], color:"#3D5AFE", bg:"#E8EAF6" },
  { id:17, emoji:"🏎️", title:"Carro a Balão", category:"entretenimento", difficulty:2, xpReward:80, description:"Carro movido a jato de ar!", resultDesc:"Carrinho que acelera usando o ar de um balão — propulsão a jato!", materials:["Garrafa plástica pequena","Balão","4 tampinhas","2 palitos","Canudo","Fita adesiva"], steps:[{title:"Chassis",desc:"A garrafa deitada é o corpo do carro."},{title:"Eixos e rodas",desc:"Palitos nos lados com tampinhas nas pontas."},{title:"Propulsão",desc:"Encaixe o canudo no gargalo e prenda o balão no canudo."},{title:"Turbo!",desc:"Encha o balão pelo canudo, coloque no chão e solte!"}], color:"#00BFA5", bg:"#E0F2F1" },
  { id:18, emoji:"🎪", title:"Pião Maluco", category:"entretenimento", difficulty:1, xpReward:50, description:"Pião colorido que hipnotiza!", resultDesc:"Pião de papelão com padrões ópticos que cria ilusões ao girar!", materials:["Papelão","Canetinhas coloridas","Bolinha de gude","Palito de dente","Cola","Compasso ou copo redondo"], steps:[{title:"Disco",desc:"Corte um círculo de papelão (use um copo como molde)."},{title:"Arte",desc:"Desenhe espirais, listras ou padrões coloridos dos dois lados."},{title:"Eixo",desc:"Fure o centro e encaixe o palito de dente com cola."},{title:"Gira!",desc:"Rode entre os dedos e veja as cores se misturarem!"}], color:"#D500F9", bg:"#F3E5F5" },
  { id:19, emoji:"📡", title:"Telefone de Lata", category:"trabalho", difficulty:1, xpReward:50, description:"Comunicação à distância real!", resultDesc:"Telefone funcional feito com 2 latas e barbante que transmite som!", materials:["2 latas limpas","Barbante (3-5 metros)","Prego","Martelo (com adulto)"], steps:[{title:"Furos",desc:"Com ajuda de adulto, faça um furo no fundo de cada lata."},{title:"Barbante",desc:"Passe o barbante pelos furos e dê um nó dentro de cada lata."},{title:"Estique",desc:"Cada pessoa segura uma lata e estica o barbante bem reto."},{title:"Fale!",desc:"Um fala na lata, outro escuta. O som vibra pelo barbante!"}], warning:"Peça ajuda de um adulto para fazer os furos!", color:"#546E7A", bg:"#ECEFF1" },
  { id:20, emoji:"🌈", title:"Disco de Newton", category:"casa", difficulty:1, xpReward:50, description:"Todas as cores viram branco!", resultDesc:"Disco colorido com as 7 cores do arco-íris que parece branco ao girar!", materials:["Papelão","Lápis de cor ou canetinhas (7 cores)","Barbante","Tesoura","Compasso ou copo"], steps:[{title:"Disco",desc:"Corte um círculo de papelão de ~10cm de diâmetro."},{title:"Cores",desc:"Divida em 7 fatias iguais e pinte cada uma com uma cor do arco-íris."},{title:"Furos",desc:"Faça 2 furinhos perto do centro e passe o barbante formando um laço."},{title:"Gire!",desc:"Puxe as pontas do barbante alternadamente — as cores se misturam e parecem brancas!"}], color:"#00C853", bg:"#E8F5E9" },
];

const CATEGORIES = [
  { id:"todos", label:"Todos", emoji:"🌟" },
  { id:"casa", label:"Em Casa", emoji:"🏠" },
  { id:"entretenimento", label:"Diversão", emoji:"🎮" },
  { id:"espaco", label:"Espaço", emoji:"🚀" },
  { id:"trabalho", label:"Trabalho", emoji:"🔧" },
];

// ── SVG ILLUSTRATIONS (colorful kid style) ──
const Illust = {
  1: () => (<svg viewBox="0 0 300 160" xmlns="http://www.w3.org/2000/svg"><rect width="300" height="160" rx="20" fill="#FFF9C4"/><rect x="30" y="65" width="55" height="34" rx="8" fill="#F44336" stroke="#D32F2F" strokeWidth="2"/><rect x="85" y="73" width="8" height="18" rx="3" fill="#EF5350"/><text x="57" y="87" textAnchor="middle" fill="#fff" fontSize="10" fontWeight="700" fontFamily="sans-serif">9V</text><path d="M93 78L148 78L148 58" stroke="#F44336" strokeWidth="3" fill="none" strokeLinecap="round"/><path d="M93 92L130 92L130 110L162 110L162 96" stroke="#1565C0" strokeWidth="3" fill="none" strokeLinecap="round"/><rect x="140" y="44" width="24" height="22" rx="6" fill="#455A64"/><circle cx="152" cy="32" r="28" fill="#FFD600" opacity=".4"><animate attributeName="r" values="22;30;22" dur="2s" repeatCount="indefinite"/></circle><ellipse cx="152" cy="30" rx="14" ry="16" fill="#FFD600"><animate attributeName="opacity" values=".7;1;.7" dur="2s" repeatCount="indefinite"/></ellipse><ellipse cx="152" cy="30" rx="8" ry="10" fill="#FFF9C4" opacity=".7"/><text x="220" y="72" fill="#F44336" fontSize="15" fontWeight="800" fontFamily="sans-serif">Circuito</text><text x="220" y="92" fill="#1565C0" fontSize="15" fontWeight="800" fontFamily="sans-serif">Simples!</text><text x="220" y="112" fill="#FF6D00" fontSize="10" fontFamily="sans-serif">💡 Lâmpada acesa!</text></svg>),
  2: () => (<svg viewBox="0 0 300 160" xmlns="http://www.w3.org/2000/svg"><rect width="300" height="160" rx="20" fill="#E0F7FA"/><rect x="18" y="8" width="140" height="144" rx="14" fill="#B3E5FC" stroke="#4FC3F7" strokeWidth="2"/><rect x="24" y="14" width="128" height="132" rx="10" fill="#E1F5FE"/><circle cx="88" cy="72" r="26" fill="#00E5FF" opacity=".5"><animate attributeName="r" values="20;30;20" dur="1.5s" repeatCount="indefinite"/></circle><circle cx="88" cy="72" r="12" fill="#00E5FF"><animate attributeName="opacity" values=".6;1;.6" dur="1.5s" repeatCount="indefinite"/></circle><circle cx="88" cy="72" r="5" fill="#fff"/><rect x="82" y="86" width="12" height="8" rx="3" fill="#90A4AE"/><circle cx="50" cy="115" r="7" fill="#FF1744" opacity=".7"><animate attributeName="opacity" values=".3;.9;.3" dur="2s" repeatCount="indefinite"/></circle><circle cx="125" cy="38" r="7" fill="#FFD600" opacity=".7"><animate attributeName="opacity" values=".4;1;.4" dur="1.8s" repeatCount="indefinite"/></circle><text x="188" y="65" fill="#00838F" fontSize="16" fontWeight="800" fontFamily="sans-serif">LED</text><text x="188" y="88" fill="#00838F" fontSize="16" fontWeight="800" fontFamily="sans-serif">Throwie!</text><text x="188" y="110" fill="#FF6D00" fontSize="10" fontFamily="sans-serif">🧲 Gruda e brilha!</text></svg>),
  3: () => (<svg viewBox="0 0 300 160" xmlns="http://www.w3.org/2000/svg"><rect width="300" height="160" rx="20" fill="#FFEBEE"/><rect x="62" y="68" width="62" height="65" rx="10" fill="#EF5350" stroke="#F44336" strokeWidth="2"/><rect x="55" y="32" width="76" height="42" rx="12" fill="#F44336" stroke="#D32F2F" strokeWidth="2"/><circle cx="76" cy="50" r="10" fill="#FFD600"><animate attributeName="opacity" values=".6;1;.6" dur="2s" repeatCount="indefinite"/></circle><circle cx="110" cy="50" r="10" fill="#FFD600"><animate attributeName="opacity" values=".6;1;.6" dur="2s" repeatCount="indefinite" begin=".5s"/></circle><circle cx="76" cy="50" r="5" fill="#fff"/><circle cx="110" cy="50" r="5" fill="#fff"/><line x1="93" y1="32" x2="93" y2="16" stroke="#FF6D00" strokeWidth="3" strokeLinecap="round"/><circle cx="93" cy="13" r="6" fill="#FFD600"><animate attributeName="r" values="4;7;4" dur="1.5s" repeatCount="indefinite"/></circle><rect x="73" y="62" width="40" height="4" rx="2" fill="#FFD600" opacity=".7"/><rect x="45" y="78" width="17" height="7" rx="4" fill="#EF9A9A"/><rect x="124" y="78" width="17" height="7" rx="4" fill="#EF9A9A"/><rect x="65" y="133" width="22" height="10" rx="5" fill="#EF5350"/><rect x="99" y="133" width="22" height="10" rx="5" fill="#EF5350"/><text x="175" y="70" fill="#D32F2F" fontSize="14" fontWeight="800" fontFamily="sans-serif">Luminária</text><text x="175" y="90" fill="#D32F2F" fontSize="14" fontWeight="800" fontFamily="sans-serif">Robô! 🤩</text><text x="175" y="112" fill="#FF6D00" fontSize="9" fontFamily="sans-serif">Olhos que acendem!</text></svg>),
  4: () => (<svg viewBox="0 0 300 160" xmlns="http://www.w3.org/2000/svg"><rect width="300" height="160" rx="20" fill="#F3E5F5"/><rect x="12" y="95" width="276" height="55" rx="10" fill="#E1BEE7"/><path d="M38 120Q68 105 98 120Q128 135 158 115Q188 100 218 125Q248 138 270 112" stroke="#E040FB" strokeWidth="3" fill="none" opacity=".8"><animate attributeName="d" values="M38 120Q68 105 98 120Q128 135 158 115Q188 100 218 125Q248 138 270 112;M38 115Q68 130 98 112Q128 100 158 122Q188 135 218 110Q248 100 270 120;M38 120Q68 105 98 120Q128 135 158 115Q188 100 218 125Q248 138 270 112" dur="4s" repeatCount="indefinite"/></path><path d="M28 132Q58 118 88 132Q118 145 148 126Q178 114 208 135Q238 145 265 125" stroke="#FFD600" strokeWidth="2.5" fill="none" opacity=".6"/><path d="M48 138Q78 126 108 138Q138 148 168 132Q198 120 228 140" stroke="#2979FF" strokeWidth="2" fill="none" opacity=".5"/><polygon points="108,38 88,85 128,85" fill="none" stroke="#9C27B0" strokeWidth="3" strokeLinejoin="round"/><rect x="97" y="28" width="22" height="16" rx="5" fill="#9C27B0"/><circle cx="108" cy="36" r="5" fill="#FFD600"><animate attributeName="r" values="3;6;3" dur=".3s" repeatCount="indefinite"/></circle><rect x="85" y="78" width="8" height="22" rx="3" fill="#E040FB"/><rect x="100" y="78" width="8" height="22" rx="3" fill="#FFD600"/><rect x="115" y="78" width="8" height="22" rx="3" fill="#2979FF"/><text x="175" y="48" fill="#7B1FA2" fontSize="14" fontWeight="800" fontFamily="sans-serif">Rabiscador!</text><text x="175" y="68" fill="#FF6D00" fontSize="10" fontFamily="sans-serif">🎨 Arte automática!</text></svg>),
  5: () => (<svg viewBox="0 0 300 160" xmlns="http://www.w3.org/2000/svg"><rect width="300" height="160" rx="20" fill="#FFF3E0"/><circle cx="250" cy="30" r="22" fill="#FFD600"><animate attributeName="r" values="18;24;18" dur="3s" repeatCount="indefinite"/></circle>{[0,45,90,135,180,225,270,315].map((a,i)=><line key={i} x1={250+Math.cos(a*Math.PI/180)*26} y1={30+Math.sin(a*Math.PI/180)*26} x2={250+Math.cos(a*Math.PI/180)*34} y2={30+Math.sin(a*Math.PI/180)*34} stroke="#FFD600" strokeWidth="2.5" strokeLinecap="round" opacity=".7"><animate attributeName="opacity" values=".3;.8;.3" dur="2s" begin={`${i*.25}s`} repeatCount="indefinite"/></line>)}<rect x="55" y="48" width="46" height="28" rx="5" fill="#1565C0"/><line x1="67" y1="48" x2="67" y2="76" stroke="#0D47A1" strokeWidth="1"/><line x1="78" y1="48" x2="78" y2="76" stroke="#0D47A1" strokeWidth="1"/><line x1="89" y1="48" x2="89" y2="76" stroke="#0D47A1" strokeWidth="1"/><rect x="60" y="78" width="36" height="40" rx="8" fill="#FF6D00" stroke="#E65100" strokeWidth="2"/><circle cx="72" cy="92" r="6" fill="#FFD600"/><circle cx="84" cy="92" r="6" fill="#FFD600"/><circle cx="72" cy="92" r="2.5" fill="#333"/><circle cx="84" cy="92" r="2.5" fill="#333"/><path d="M60 118Q54 125 60 132Q66 139 60 146" stroke="#FFD600" strokeWidth="2" fill="none"><animate attributeName="d" values="M60 118Q54 125 60 132Q66 139 60 146;M60 118Q50 125 60 132Q70 139 60 146;M60 118Q54 125 60 132Q66 139 60 146" dur=".6s" repeatCount="indefinite"/></path><path d="M96 118Q90 125 96 132Q102 139 96 146" stroke="#FFD600" strokeWidth="2" fill="none"><animate attributeName="d" values="M96 118Q90 125 96 132Q102 139 96 146;M96 118Q86 125 96 132Q106 139 96 146;M96 118Q90 125 96 132Q102 139 96 146" dur=".6s" repeatCount="indefinite" begin=".1s"/></path><text x="140" y="95" fill="#E65100" fontSize="13" fontWeight="800" fontFamily="sans-serif">Dançante</text><text x="140" y="113" fill="#E65100" fontSize="13" fontWeight="800" fontFamily="sans-serif">Solar! ☀️</text></svg>),
  6: () => (<svg viewBox="0 0 300 160" xmlns="http://www.w3.org/2000/svg"><rect width="300" height="160" rx="20" fill="#E8F5E9"/><rect x="0" y="135" width="300" height="25" rx="0" fill="#C8E6C9"/><g><animateTransform attributeName="transform" type="translate" values="0,0;0,-20;0,0" dur=".8s" repeatCount="indefinite"/><ellipse cx="100" cy="105" rx="42" ry="30" fill="#4CAF50" stroke="#388E3C" strokeWidth="2"/><circle cx="76" cy="76" r="17" fill="#fff" stroke="#388E3C" strokeWidth="2"/><circle cx="124" cy="76" r="17" fill="#fff" stroke="#388E3C" strokeWidth="2"/><circle cx="78" cy="74" r="9" fill="#333"/><circle cx="126" cy="74" r="9" fill="#333"/><circle cx="81" cy="71" r="3.5" fill="#fff"/><circle cx="129" cy="71" r="3.5" fill="#fff"/><path d="M84 100Q100 110 116 100" stroke="#388E3C" strokeWidth="2.5" fill="none" strokeLinecap="round"/><circle cx="70" cy="130" r="12" fill="#F44336" stroke="#D32F2F" strokeWidth="2"/><circle cx="130" cy="130" r="12" fill="#F44336" stroke="#D32F2F" strokeWidth="2"/><circle cx="70" cy="130" r="4" fill="#FFCDD2"/><circle cx="130" cy="130" r="4" fill="#FFCDD2"/></g><text x="190" y="82" fill="#2E7D32" fontSize="14" fontWeight="800" fontFamily="sans-serif">Sapo</text><text x="190" y="102" fill="#2E7D32" fontSize="14" fontWeight="800" fontFamily="sans-serif">Saltador! 🐸</text></svg>),
  7: () => (<svg viewBox="0 0 300 160" xmlns="http://www.w3.org/2000/svg"><rect width="300" height="160" rx="20" fill="#E3F2FD"/>{[{x:20,y:18},{x:55,y:40},{x:220,y:22},{x:265,y:55},{x:180,y:14},{x:30,y:125},{x:275,y:130}].map((s,i)=><circle key={i} cx={s.x} cy={s.y} r="2" fill="#2979FF" opacity=".5"><animate attributeName="opacity" values=".2;.8;.2" dur={`${2+i*.3}s`} repeatCount="indefinite"/></circle>)}<ellipse cx="120" cy="85" rx="22" ry="38" fill="#42A5F5" stroke="#1E88E5" strokeWidth="2"/><rect x="111" y="45" width="18" height="12" rx="5" fill="#1E88E5"/><ellipse cx="120" cy="85" rx="68" ry="30" fill="none" stroke="#FF1744" strokeWidth="1.5" strokeDasharray="6 4" opacity=".5"/><g><animateTransform attributeName="transform" type="rotate" from="0 120 85" to="360 120 85" dur="4s" repeatCount="indefinite"/><g transform="translate(188,80)"><polygon points="0,-8 -6,6 6,6" fill="#FF1744"/><rect x="-10" y="-3" width="6" height="6" rx="1" fill="#1565C0"/><rect x="4" y="-3" width="6" height="6" rx="1" fill="#1565C0"/></g></g><text x="15" y="150" fill="#1565C0" fontSize="13" fontWeight="800" fontFamily="sans-serif">🛸 Orbitador Solar Móvel</text></svg>),
  8: () => (<svg viewBox="0 0 300 160" xmlns="http://www.w3.org/2000/svg"><rect width="300" height="160" rx="20" fill="#E1F5FE"/><rect x="78" y="28" width="58" height="82" rx="24" fill="#E0E0E0" stroke="#BDBDBD" strokeWidth="2"/><rect x="86" y="16" width="42" height="18" rx="8" fill="#F44336" stroke="#D32F2F" strokeWidth="2"/><circle cx="107" cy="56" r="11" fill="#2979FF" stroke="#1565C0" strokeWidth="2"/><circle cx="107" cy="56" r="6" fill="#E1F5FE"/><circle cx="109" cy="54" r="2" fill="#2979FF"/><rect x="84" y="82" width="46" height="4" rx="2" fill="#90CAF9" opacity=".5"/><line x1="84" y1="110" x2="60" y2="148" stroke="#BCAAA4" strokeWidth="7" strokeLinecap="round"/><line x1="130" y1="110" x2="154" y2="148" stroke="#BCAAA4" strokeWidth="7" strokeLinecap="round"/><circle cx="60" cy="150" r="9" fill="#F44336" stroke="#D32F2F" strokeWidth="2"/><circle cx="154" cy="150" r="9" fill="#F44336" stroke="#D32F2F" strokeWidth="2"/><circle cx="107" cy="115" r="12" fill="#FFD600" stroke="#F9A825" strokeWidth="2"/><circle cx="107" cy="115" r="5" fill="#F9A825"/><text x="190" y="68" fill="#1565C0" fontSize="20" fontWeight="800" fontFamily="sans-serif">PB-D2</text><text x="190" y="92" fill="#FF6D00" fontSize="10" fontFamily="sans-serif">🤖 Tipo R2-D2!</text></svg>),
  9: () => (<svg viewBox="0 0 300 160" xmlns="http://www.w3.org/2000/svg"><rect width="300" height="160" rx="20" fill="#F3E5F5"/><ellipse cx="110" cy="95" rx="62" ry="24" fill="#CE93D8" stroke="#AB47BC" strokeWidth="2"/><ellipse cx="110" cy="88" rx="62" ry="24" fill="#E1BEE7" stroke="#CE93D8" strokeWidth="1.5"/><rect x="94" y="68" width="32" height="20" rx="6" fill="#7B1FA2"/><circle cx="110" cy="78" r="6" fill="#FFD600"><animate attributeName="opacity" values=".4;1;.4" dur=".5s" repeatCount="indefinite"/></circle>{Array.from({length:14}).map((_,i)=>{const a=(i/14)*Math.PI*2;return<line key={i} x1={110+Math.cos(a)*58} y1={92+Math.sin(a)*21} x2={110+Math.cos(a)*68} y2={92+Math.sin(a)*28} stroke="#AB47BC" strokeWidth="2.5" strokeLinecap="round" opacity=".5"/>})}<circle cx="72" cy="110" r="6" fill="#7B1FA2"/><circle cx="148" cy="110" r="6" fill="#7B1FA2"/><circle cx="110" cy="114" r="6" fill="#7B1FA2"/><text x="200" y="75" fill="#7B1FA2" fontSize="13" fontWeight="800" fontFamily="sans-serif">Robô</text><text x="200" y="95" fill="#7B1FA2" fontSize="13" fontWeight="800" fontFamily="sans-serif">Varredor! 🧹</text></svg>),
  10: () => (<svg viewBox="0 0 300 160" xmlns="http://www.w3.org/2000/svg"><rect width="300" height="160" rx="20" fill="#E0F2F1"/><circle cx="255" cy="28" r="20" fill="#FFD600"><animate attributeName="r" values="16;22;16" dur="3s" repeatCount="indefinite"/></circle><path d="M0 108Q40 96 80 108Q120 120 160 108Q200 96 240 108Q280 120 300 108L300 160L0 160Z" fill="#4DD0E1" opacity=".5"><animate attributeName="d" values="M0 108Q40 96 80 108Q120 120 160 108Q200 96 240 108Q280 120 300 108L300 160L0 160Z;M0 108Q40 120 80 108Q120 96 160 108Q200 120 240 108Q280 96 300 108L300 160L0 160Z;M0 108Q40 96 80 108Q120 120 160 108Q200 96 240 108Q280 120 300 108L300 160L0 160Z" dur="3s" repeatCount="indefinite"/></path><path d="M0 115Q40 105 80 115Q120 125 160 115Q200 105 240 115Q280 125 300 115L300 160L0 160Z" fill="#26C6DA" opacity=".6"><animate attributeName="d" values="M0 115Q40 105 80 115Q120 125 160 115Q200 105 240 115Q280 125 300 115L300 160L0 160Z;M0 115Q40 125 80 115Q120 105 160 115Q200 125 240 115Q280 105 300 115L300 160L0 160Z;M0 115Q40 105 80 115Q120 125 160 115Q200 105 240 115Q280 125 300 115L300 160L0 160Z" dur="3.5s" repeatCount="indefinite"/></path><polygon points="75,102 175,102 160,125 90,125" fill="#795548" stroke="#5D4037" strokeWidth="2" strokeLinejoin="round"/><rect x="90" y="88" width="30" height="14" rx="3" fill="#1565C0"/><rect x="126" y="88" width="30" height="14" rx="3" fill="#1565C0"/><rect x="162" y="96" width="10" height="14" rx="3" fill="#8D6E63"/><line x1="172" y1="100" x2="186" y2="94" stroke="#BDBDBD" strokeWidth="2" strokeLinecap="round"><animate attributeName="y2" values="94;108;94" dur=".3s" repeatCount="indefinite"/></line><line x1="172" y1="108" x2="186" y2="114" stroke="#BDBDBD" strokeWidth="2" strokeLinecap="round"><animate attributeName="y2" values="114;100;114" dur=".3s" repeatCount="indefinite"/></line><text x="18" y="148" fill="#00695C" fontSize="14" fontWeight="800" fontFamily="sans-serif">⛵ Barco Solar!</text></svg>),
};

// ── COMPONENTS ──
function ExpandableCard({ item }) {
  const [o, so] = useState(false);
  return (
    <div onClick={() => so(!o)} style={{ background: o ? item.bg : "#F5F5F5", border: `2px solid ${o ? item.c + "60" : "#E0E0E0"}`, borderRadius: 16, padding: "12px 14px", cursor: "pointer", transition: "all .3s", marginBottom: 6 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <span style={{ fontSize: 28 }}>{item.e}</span>
        <div>
          <h3 style={{ fontFamily: "'Fredoka', sans-serif", fontSize: 15, color: o ? item.c : "#333", margin: 0, transition: "color .3s" }}>{item.p}</h3>
          {o && <p style={{ fontFamily: "'Nunito', sans-serif", fontSize: 12, color: "#666", margin: "3px 0 0 0", lineHeight: 1.35, animation: "fadeIn .3s" }}>{item.d}</p>}
        </div>
      </div>
    </div>
  );
}

function Stars({ count, max = 4 }) {
  return (<div style={{ display: "flex", gap: 2 }}>{Array.from({ length: max }).map((_, i) => (<span key={i} style={{ fontSize: 14, opacity: i < count ? 1 : .2, filter: i < count ? "none" : "grayscale(1)" }}>⭐</span>))}</div>);
}

function CelebrationOverlay({ show, xpGained, achievement, onDone }) {
  if (!show) return null;
  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 999, background: "rgba(0,0,0,.6)", display: "flex", alignItems: "center", justifyContent: "center", animation: "fadeIn .3s", backdropFilter: "blur(6px)" }} onClick={onDone}>
      <div style={{ background: "linear-gradient(135deg, #FFF9C4, #fff)", border: "4px solid #FFD600", borderRadius: 28, padding: "32px 28px", textAlign: "center", maxWidth: 310, width: "90%", animation: "celebPop .5s cubic-bezier(.17,.89,.32,1.49)", boxShadow: "0 12px 40px rgba(0,0,0,.2), 0 0 0 8px rgba(255,214,0,.15)" }}>
        {achievement ? (<>
          <div style={{ fontSize: 56, marginBottom: 10, animation: "wobble 1s ease-in-out infinite" }}>{achievement.emoji}</div>
          <div style={{ fontFamily: "'Fredoka', sans-serif", fontSize: 12, color: "#FF6D00", letterSpacing: 3, marginBottom: 4, textTransform: "uppercase" }}>Conquista Nova!</div>
          <div style={{ fontFamily: "'Fredoka', sans-serif", fontSize: 22, color: "#1565C0", marginBottom: 4 }}>{achievement.title}</div>
          <div style={{ fontFamily: "'Nunito', sans-serif", fontSize: 13, color: "#666", marginBottom: 14 }}>{achievement.desc}</div>
        </>) : (<>
          <div style={{ fontSize: 56, marginBottom: 10, animation: "wobble 1s ease-in-out infinite" }}>🎉</div>
          <div style={{ fontFamily: "'Fredoka', sans-serif", fontSize: 14, color: "#FF6D00", letterSpacing: 3, marginBottom: 14, textTransform: "uppercase" }}>Projeto Concluído!</div>
        </>)}
        {xpGained > 0 && <div style={{ background: "linear-gradient(135deg, #FFD600, #FF6D00)", borderRadius: 16, padding: "10px 24px", display: "inline-block", marginBottom: 10 }}><span style={{ fontFamily: "'Fredoka', sans-serif", fontSize: 24, color: "#fff", fontWeight: 700 }}>+{xpGained} XP</span></div>}
        <div style={{ fontFamily: "'Nunito', sans-serif", fontSize: 11, color: "#aaa", marginTop: 6 }}>Toque para continuar</div>
      </div>
    </div>
  );
}

function ProjectCard({ project, isCompleted, onClick }) {
  const [h, setH] = useState(false);
  return (
    <div onClick={() => onClick(project)} onMouseEnter={() => setH(true)} onMouseLeave={() => setH(false)}
      style={{ background: isCompleted ? `linear-gradient(135deg, ${project.bg}, #fff)` : "#fff", border: `3px solid ${isCompleted ? "#4CAF50" : h ? project.color : "#E0E0E0"}`, borderRadius: 20, padding: "14px 13px", cursor: "pointer", transition: "all .3s cubic-bezier(.4,0,.2,1)", transform: h ? "translateY(-4px) rotate(-1deg)" : "none", position: "relative", overflow: "hidden", boxShadow: h ? `0 8px 24px ${project.color}30` : "0 2px 8px rgba(0,0,0,.06)" }}>
      {isCompleted && <div style={{ position: "absolute", top: -2, right: -2, background: "#4CAF50", borderRadius: "0 17px 0 14px", width: 32, height: 32, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, color: "#fff" }}>✓</div>}
      <div style={{ position: "absolute", top: 0, left: 0, width: "100%", height: 5, background: `linear-gradient(90deg, ${project.color}, ${project.color}66)`, borderRadius: "20px 20px 0 0" }} />
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 6, marginTop: 4 }}>
        <span style={{ fontSize: 30, filter: "drop-shadow(0 2px 4px rgba(0,0,0,.15))" }}>{project.emoji}</span>
        <Stars count={project.difficulty} />
      </div>
      <h3 style={{ fontFamily: "'Fredoka', sans-serif", fontSize: 15, fontWeight: 600, color: "#333", margin: "0 0 3px 0" }}>{project.title}</h3>
      <p style={{ fontFamily: "'Nunito', sans-serif", fontSize: 11, color: "#888", margin: "0 0 8px 0", lineHeight: 1.3 }}>{project.description}</p>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span style={{ fontFamily: "'Fredoka', sans-serif", fontSize: 11, color: "#FF6D00", background: "#FFF3E0", borderRadius: 8, padding: "2px 8px" }}>+{project.xpReward} XP</span>
        <span style={{ fontSize: 10, color: "#bbb", fontFamily: "'Nunito', sans-serif" }}>{project.steps.length} passos</span>
      </div>
    </div>
  );
}

function ProjectDetail({ project, completedSteps, onToggleStep, isCompleted, onBack }) {
  const [showResult, setShowResult] = useState(false);
  const progress = Math.round((completedSteps.size / project.steps.length) * 100);
  const Il = Illust[project.id];
  return (
    <div style={{ animation: "slideIn .4s ease" }}>
      <button onClick={onBack} style={{ background: "#fff", border: `2px solid ${project.color}`, color: project.color, padding: "8px 16px", borderRadius: 14, cursor: "pointer", fontFamily: "'Fredoka', sans-serif", fontWeight: 600, fontSize: 13, marginBottom: 14, boxShadow: "0 2px 8px rgba(0,0,0,.06)" }}>← Voltar</button>
      {/* Header */}
      <div style={{ background: `linear-gradient(135deg, ${project.bg}, #fff)`, borderRadius: 22, padding: "18px 18px", border: `3px solid ${project.color}50`, marginBottom: 14, boxShadow: `0 4px 16px ${project.color}15` }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
          <span style={{ fontSize: 40, filter: "drop-shadow(0 3px 6px rgba(0,0,0,.15))" }}>{project.emoji}</span>
          <div>
            <h2 style={{ fontFamily: "'Fredoka', sans-serif", fontSize: 22, fontWeight: 700, color: "#333", margin: 0 }}>{project.title}</h2>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 4 }}>
              <Stars count={project.difficulty} />
              <span style={{ fontSize: 11, color: "#FF6D00", fontFamily: "'Fredoka', sans-serif", fontWeight: 600, background: "#FFF3E0", borderRadius: 8, padding: "1px 8px" }}>+{project.xpReward} XP</span>
            </div>
          </div>
        </div>
        <p style={{ fontFamily: "'Nunito', sans-serif", fontSize: 13, color: "#666", margin: 0, lineHeight: 1.4 }}>{project.description}</p>
      </div>
      {/* RESULT */}
      <div style={{ borderRadius: 20, overflow: "hidden", marginBottom: 14, border: `2px solid ${project.color}30`, background: "#fff", boxShadow: "0 2px 12px rgba(0,0,0,.04)" }}>
        <div onClick={() => setShowResult(!showResult)} style={{ padding: "12px 16px", display: "flex", justifyContent: "space-between", alignItems: "center", cursor: "pointer", background: project.bg }}>
          <span style={{ fontFamily: "'Fredoka', sans-serif", fontSize: 14, color: "#333", fontWeight: 600 }}>🎯 Como vai ficar</span>
          <span style={{ color: project.color, fontSize: 13, fontFamily: "'Fredoka', sans-serif", fontWeight: 700, background: "#fff", borderRadius: 10, padding: "2px 10px" }}>{showResult ? "▲" : "▼"}</span>
        </div>
        <div style={{ maxHeight: showResult ? 300 : 0, overflow: "hidden", transition: "max-height .5s cubic-bezier(.4,0,.2,1)" }}>
          <div style={{ padding: "8px 12px 14px" }}>
            {Il && <Il />}
            <p style={{ fontFamily: "'Nunito', sans-serif", fontSize: 12, color: "#888", margin: "8px 0 0 0", lineHeight: 1.4, textAlign: "center", fontStyle: "italic" }}>{project.resultDesc}</p>
          </div>
        </div>
      </div>
      {/* Progress */}
      <div style={{ background: "#fff", borderRadius: 18, padding: "14px 16px", marginBottom: 14, border: "2px solid #E0E0E0", boxShadow: "0 2px 8px rgba(0,0,0,.04)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
          <span style={{ fontFamily: "'Fredoka', sans-serif", fontSize: 13, color: isCompleted ? "#4CAF50" : "#333", fontWeight: 700 }}>{isCompleted ? "✅ Concluído!" : "Progresso"}</span>
          <span style={{ fontFamily: "'Fredoka', sans-serif", fontSize: 13, color: project.color, fontWeight: 700 }}>{progress}%</span>
        </div>
        <div style={{ background: "#F5F5F5", borderRadius: 10, height: 14, overflow: "hidden" }}>
          <div style={{ background: isCompleted ? "linear-gradient(90deg, #4CAF50, #81C784)" : `linear-gradient(90deg, ${project.color}, ${project.color}88)`, height: "100%", width: `${progress}%`, borderRadius: 10, transition: "width .5s cubic-bezier(.4,0,.2,1)" }} />
        </div>
      </div>
      {/* Materials */}
      <div style={{ background: "#FFF9C4", borderRadius: 18, padding: "14px 16px", marginBottom: 14, border: "2px solid #FFD60050" }}>
        <h3 style={{ fontFamily: "'Fredoka', sans-serif", fontSize: 14, color: "#F57F17", margin: "0 0 8px 0" }}>📦 Materiais</h3>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          {project.materials.map((m, i) => <span key={i} style={{ background: "#fff", border: "2px solid #FFD60060", borderRadius: 10, padding: "4px 10px", fontSize: 12, fontFamily: "'Nunito', sans-serif", color: "#666", fontWeight: 600 }}>{m}</span>)}
        </div>
      </div>
      {/* Steps */}
      <h3 style={{ fontFamily: "'Fredoka', sans-serif", fontSize: 14, color: "#1565C0", margin: "0 0 10px 0" }}>📋 Passo a Passo</h3>
      {project.steps.map((step, idx) => {
        const done = completedSteps.has(idx);
        return (<div key={idx} onClick={() => onToggleStep(project.id, idx)} style={{ background: done ? "#E8F5E9" : "#fff", border: `2px solid ${done ? "#4CAF50" : "#E0E0E0"}`, borderRadius: 16, padding: "12px 14px", marginBottom: 8, cursor: "pointer", transition: "all .3s", display: "flex", gap: 10, alignItems: "flex-start", boxShadow: done ? "0 2px 8px rgba(76,175,80,.15)" : "0 1px 4px rgba(0,0,0,.04)" }}>
          <div style={{ width: 32, height: 32, borderRadius: 12, flexShrink: 0, background: done ? "#4CAF50" : project.color, display: "flex", alignItems: "center", justifyContent: "center", transition: "all .3s", color: "#fff", fontFamily: "'Fredoka', sans-serif", fontSize: 14, fontWeight: 700, boxShadow: `0 2px 6px ${done ? "#4CAF50" : project.color}40` }}>{done ? "✓" : idx + 1}</div>
          <div>
            <h4 style={{ fontFamily: "'Fredoka', sans-serif", fontSize: 14, margin: "0 0 2px 0", color: done ? "#4CAF50" : "#333", transition: "color .3s", textDecoration: done ? "line-through" : "none" }}>{step.title}</h4>
            <p style={{ fontFamily: "'Nunito', sans-serif", fontSize: 12, color: "#999", margin: 0, lineHeight: 1.35 }}>{step.desc}</p>
          </div>
        </div>);
      })}
      {project.warning && <div style={{ background: "#FFF3E0", border: "2px solid #FF6D0040", borderRadius: 16, padding: "10px 14px", marginTop: 10, display: "flex", gap: 8, alignItems: "center" }}><span style={{ fontSize: 18 }}>⚠️</span><span style={{ fontFamily: "'Nunito', sans-serif", fontSize: 12, color: "#E65100", lineHeight: 1.35, fontWeight: 600 }}>{project.warning}</span></div>}
    </div>
  );
}

function ProfileTab({ xp, level, nextLevel, completedProjects, totalSteps, unlockedAchievements }) {
  const pct = nextLevel ? Math.min(((xp - level.minXP) / (nextLevel.minXP - level.minXP)) * 100, 100) : 100;
  return (
    <div style={{ animation: "slideIn .4s ease" }}>
      {/* Level card */}
      <div style={{ background: "linear-gradient(135deg, #FFF9C4, #fff)", borderRadius: 22, padding: "18px 18px", border: `3px solid ${level.color}60`, marginBottom: 16, boxShadow: `0 4px 16px ${level.color}15` }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
          <span style={{ fontSize: 40, animation: "wobble 2s ease-in-out infinite" }}>{level.emoji}</span>
          <div>
            <div style={{ fontFamily: "'Fredoka', sans-serif", fontSize: 18, color: "#333", fontWeight: 700 }}>Nível {level.level}</div>
            <div style={{ fontFamily: "'Fredoka', sans-serif", fontSize: 14, color: level.color, fontWeight: 600 }}>{level.title}</div>
            <div style={{ fontFamily: "'Nunito', sans-serif", fontSize: 11, color: "#999" }}>{xp} XP {nextLevel ? `/ ${nextLevel.minXP} XP` : "— MAX!"}</div>
          </div>
        </div>
        <div style={{ background: "#F5F5F5", borderRadius: 10, height: 14, overflow: "hidden" }}>
          <div style={{ background: `linear-gradient(90deg, ${level.color}, ${level.color}88)`, height: "100%", width: `${pct}%`, borderRadius: 10, transition: "width .8s cubic-bezier(.4,0,.2,1)", boxShadow: `0 0 8px ${level.color}30` }} />
        </div>
      </div>
      {/* Stats */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginBottom: 20 }}>
        {[{ l: "Projetos", v: completedProjects.size, e: "🤖", c: "#F44336", bg: "#FFEBEE" }, { l: "Passos", v: totalSteps, e: "👣", c: "#1565C0", bg: "#E3F2FD" }, { l: "Conquistas", v: unlockedAchievements.length, e: "🏆", c: "#FF6D00", bg: "#FFF3E0" }].map((s, i) => (
          <div key={i} style={{ background: s.bg, borderRadius: 18, padding: "14px 8px", textAlign: "center", border: `2px solid ${s.c}25`, boxShadow: `0 2px 8px ${s.c}10` }}>
            <span style={{ fontSize: 24, display: "block", marginBottom: 2 }}>{s.e}</span>
            <div style={{ fontFamily: "'Fredoka', sans-serif", fontSize: 24, color: s.c, fontWeight: 700 }}>{s.v}</div>
            <div style={{ fontFamily: "'Nunito', sans-serif", fontSize: 10, color: "#999", fontWeight: 600 }}>{s.l}</div>
          </div>
        ))}
      </div>
      {/* Achievements */}
      <h3 style={{ fontFamily: "'Fredoka', sans-serif", fontSize: 16, color: "#333", margin: "0 0 10px 0" }}>🏆 Conquistas</h3>
      {ACHIEVEMENTS.map(ach => {
        const u = unlockedAchievements.includes(ach.id);
        return (<div key={ach.id} style={{ background: u ? "#FFF9C4" : "#F5F5F5", border: `2px solid ${u ? "#FFD600" : "#E0E0E0"}`, borderRadius: 16, padding: "10px 14px", marginBottom: 8, display: "flex", gap: 10, alignItems: "center", opacity: u ? 1 : .4, transition: "all .3s" }}>
          <span style={{ fontSize: 26, filter: u ? "none" : "grayscale(1)" }}>{ach.emoji}</span>
          <div>
            <div style={{ fontFamily: "'Fredoka', sans-serif", fontSize: 13, color: u ? "#FF6D00" : "#999", fontWeight: 600 }}>{ach.title}</div>
            <div style={{ fontFamily: "'Nunito', sans-serif", fontSize: 11, color: "#aaa" }}>{ach.desc}</div>
          </div>
          {u && <span style={{ marginLeft: "auto", fontSize: 18 }}>✅</span>}
        </div>);
      })}
    </div>
  );
}

// ── LOGIN SCREEN ──
function LoginScreen({ onLogin }) {
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [showSenha, setShowSenha] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    setError("");
    if (!email.trim() || !senha.trim()) {
      setError("Preencha todos os campos");
      return;
    }
    if (!email.includes("@")) {
      setError("E-mail inválido");
      return;
    }
    setLoading(true);
    try {
      const data = await supabase.auth.signIn(email.trim(), senha);
      onLogin({ email: email.trim(), name: email.split("@")[0], token: data.access_token, userId: data.user.id });
    } catch (err) {
      setError(err.message === "Invalid login credentials" ? "E-mail ou senha incorretos" : err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ background: "linear-gradient(180deg, #1565C0 0%, #0D47A1 50%, #1A237E 100%)", minHeight: "100vh", fontFamily: "'Nunito', sans-serif", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "40px 20px", position: "relative", overflow: "hidden" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Fredoka:wght@400;500;600;700;800&family=Nunito:wght@400;600;700;800&display=swap');
        @keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-10px)}}
        @keyframes fadeIn{from{opacity:0;transform:translateY(20px)}to{opacity:1;transform:translateY(0)}}
        @keyframes pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.05)}}
        @keyframes shake{0%,100%{transform:translateX(0)}20%,60%{transform:translateX(-6px)}40%,80%{transform:translateX(6px)}}
        *{box-sizing:border-box}
        input::placeholder{color:#bbb}
      `}</style>

      {/* Decorative */}
      <div style={{ position: "absolute", top: -60, right: -60, width: 200, height: 200, borderRadius: "50%", background: "rgba(255,214,0,.08)" }} />
      <div style={{ position: "absolute", bottom: -80, left: -80, width: 250, height: 250, borderRadius: "50%", background: "rgba(244,67,54,.06)" }} />

      {/* Logo */}
      <div style={{ textAlign: "center", marginBottom: 32, animation: "fadeIn .6s ease" }}>
        <span style={{ fontSize: 64, display: "block", marginBottom: 8, animation: "float 3s ease-in-out infinite" }}>🤖</span>
        <h1 style={{ fontFamily: "'Fredoka', sans-serif", fontSize: 32, fontWeight: 800, color: "#fff", margin: "0 0 4px" }}>Robótica Kids</h1>
        <p style={{ fontFamily: "'Nunito', sans-serif", fontSize: 14, color: "rgba(255,255,255,.6)", margin: 0 }}>Construa, aprenda, divirta-se!</p>
      </div>

      {/* Login card */}
      <div style={{ background: "#fff", borderRadius: 28, padding: "32px 24px", width: "100%", maxWidth: 380, boxShadow: "0 16px 48px rgba(0,0,0,.2)", animation: "fadeIn .8s ease" }}>
        <h2 style={{ fontFamily: "'Fredoka', sans-serif", fontSize: 22, fontWeight: 700, color: "#333", textAlign: "center", margin: "0 0 4px" }}>Bem-vindo! 👋</h2>
        <p style={{ fontFamily: "'Nunito', sans-serif", fontSize: 13, color: "#999", textAlign: "center", margin: "0 0 24px" }}>Faça login para acessar seus projetos</p>

        {/* Email */}
        <div style={{ marginBottom: 16 }}>
          <label style={{ fontFamily: "'Nunito', sans-serif", fontSize: 13, fontWeight: 700, color: "#555", display: "block", marginBottom: 6 }}>📧 E-mail</label>
          <input
            type="email"
            placeholder="seu@email.com"
            value={email}
            onChange={e => { setEmail(e.target.value); setError(""); }}
            onKeyDown={e => e.key === "Enter" && handleLogin()}
            style={{ width: "100%", padding: "14px 16px", borderRadius: 14, border: "2px solid #E0E0E0", fontFamily: "'Nunito', sans-serif", fontSize: 15, color: "#333", outline: "none", transition: "border-color .3s", background: "#FAFAFA" }}
            onFocus={e => e.target.style.borderColor = "#1565C0"}
            onBlur={e => e.target.style.borderColor = "#E0E0E0"}
          />
        </div>

        {/* Senha */}
        <div style={{ marginBottom: 20 }}>
          <label style={{ fontFamily: "'Nunito', sans-serif", fontSize: 13, fontWeight: 700, color: "#555", display: "block", marginBottom: 6 }}>🔒 Senha</label>
          <div style={{ position: "relative" }}>
            <input
              type={showSenha ? "text" : "password"}
              placeholder="Sua senha"
              value={senha}
              onChange={e => { setSenha(e.target.value); setError(""); }}
              onKeyDown={e => e.key === "Enter" && handleLogin()}
              style={{ width: "100%", padding: "14px 48px 14px 16px", borderRadius: 14, border: "2px solid #E0E0E0", fontFamily: "'Nunito', sans-serif", fontSize: 15, color: "#333", outline: "none", transition: "border-color .3s", background: "#FAFAFA" }}
              onFocus={e => e.target.style.borderColor = "#1565C0"}
              onBlur={e => e.target.style.borderColor = "#E0E0E0"}
            />
            <button
              onClick={() => setShowSenha(!showSenha)}
              style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", fontSize: 18, padding: 4 }}
            >
              {showSenha ? "🙈" : "👁️"}
            </button>
          </div>
        </div>

        {/* Error */}
        {error && (
          <div style={{ background: "#FFEBEE", border: "1px solid #FFCDD2", borderRadius: 12, padding: "10px 14px", marginBottom: 16, animation: "shake .4s ease", textAlign: "center" }}>
            <span style={{ fontFamily: "'Nunito', sans-serif", fontSize: 13, color: "#D32F2F", fontWeight: 700 }}>⚠️ {error}</span>
          </div>
        )}

        {/* Login button */}
        <button
          onClick={handleLogin}
          disabled={loading}
          style={{
            width: "100%", padding: "16px", borderRadius: 16, border: "none", cursor: loading ? "wait" : "pointer",
            background: loading ? "#90CAF9" : "linear-gradient(135deg, #1565C0, #2979FF)",
            color: "#fff", fontFamily: "'Fredoka', sans-serif", fontSize: 18, fontWeight: 700,
            boxShadow: "0 4px 16px rgba(21,101,192,.3)", transition: "all .3s",
            animation: loading ? "none" : "pulse 2s ease-in-out infinite",
          }}
        >
          {loading ? "Entrando..." : "🚀 Entrar"}
        </button>

        {/* Forgot password */}
        <p style={{ textAlign: "center", marginTop: 16, marginBottom: 0 }}>
          <a href="#" onClick={e => { e.preventDefault(); alert("Entre em contato pelo suporte para redefinir sua senha."); }} style={{ fontFamily: "'Nunito', sans-serif", fontSize: 12, color: "#1565C0", textDecoration: "none", fontWeight: 600 }}>
            Esqueci minha senha
          </a>
        </p>
      </div>

      {/* Footer */}
      <div style={{ marginTop: 24, textAlign: "center", animation: "fadeIn 1s ease" }}>
        <p style={{ fontFamily: "'Nunito', sans-serif", fontSize: 11, color: "rgba(255,255,255,.35)" }}>
          🔒 Seus dados estão seguros<br />
          © 2026 Robótica Kids
        </p>
      </div>
    </div>
  );
}

// ── MAIN (with auth wrapper) ──
export default function App() {
  const [user, setUser] = useState(null);

  if (!user) {
    return <LoginScreen onLogin={setUser} />;
  }

  return <AppContent user={user} onLogout={() => setUser(null)} />;
}

function AppContent({ user, onLogout }) {
  const [tab, setTab] = useState("projetos");
  const [cat, setCat] = useState("todos");
  const [sel, setSel] = useState(null);
  const [search, setSearch] = useState("");
  const [xp, setXP] = useState(0);
  const [pSteps, setPSteps] = useState({});
  const [done, setDone] = useState(new Set());
  const [achs, setAchs] = useState([]);
  const [streak, setStreak] = useState(0);
  const [celeb, setCeleb] = useState({ show: false, xp: 0, ach: null });
  const [loadingData, setLoadingData] = useState(true);

  // Load progress from Supabase on mount
  useEffect(() => {
    async function loadProgress() {
      try {
        const data = await supabase.db.get(user.token, user.userId);
        if (data) {
          setXP(data.xp || 0);
          setDone(new Set(data.completed_projects || []));
          setAchs(data.unlocked_achievements || []);
          setStreak(data.streak || 0);
          // Restore project_steps (convert arrays back to Sets)
          const steps = data.project_steps || {};
          const restored = {};
          Object.keys(steps).forEach(k => { restored[k] = new Set(steps[k]); });
          setPSteps(restored);
        }
      } catch (e) { console.log("Error loading progress:", e); }
      setLoadingData(false);
    }
    loadProgress();
  }, [user.token, user.userId]);

  // Save progress to Supabase whenever it changes
  useEffect(() => {
    if (loadingData) return; // Don't save while loading
    const timer = setTimeout(async () => {
      try {
        // Convert Sets to arrays for JSON storage
        const stepsJson = {};
        Object.keys(pSteps).forEach(k => { stepsJson[k] = Array.from(pSteps[k]); });
        await supabase.db.upsert(user.token, user.userId, {
          email: user.email,
          xp,
          completed_projects: Array.from(done),
          project_steps: stepsJson,
          unlocked_achievements: achs,
          streak,
        });
      } catch (e) { console.log("Error saving progress:", e); }
    }, 1000); // Debounce 1s
    return () => clearTimeout(timer);
  }, [xp, done, pSteps, achs, streak, loadingData]);

  // Loading screen
  if (loadingData) {
    return (
      <div style={{ background: "linear-gradient(180deg, #E3F2FD 0%, #FFF9C4 50%, #FFEBEE 100%)", minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", fontFamily: "'Nunito', sans-serif" }}>
        <style>{`@import url('https://fonts.googleapis.com/css2?family=Fredoka:wght@400;500;600;700;800&family=Nunito:wght@400;600;700;800&display=swap');@keyframes spin{to{transform:rotate(360deg)}}@keyframes wobble{0%,100%{transform:rotate(0)}25%{transform:rotate(-8deg)}75%{transform:rotate(8deg)}}`}</style>
        <span style={{ fontSize: 56, animation: "wobble 2s ease-in-out infinite", marginBottom: 16 }}>🤖</span>
        <p style={{ fontFamily: "'Fredoka', sans-serif", fontSize: 18, color: "#1565C0", fontWeight: 700 }}>Carregando seus projetos...</p>
      </div>
    );
  }

  const lv = [...LEVELS].reverse().find(l => xp >= l.minXP) || LEVELS[0];
  const nlv = LEVELS.find(l => l.minXP > xp);
  const totalS = Object.values(pSteps).reduce((s, v) => s + v.size, 0);

  const checkAch = useCallback(stats => ACHIEVEMENTS.filter(a => !achs.includes(a.id) && a.condition(stats)), [achs]);

  const toggleStep = (pid, idx) => {
    const proj = PROJECTS.find(p => p.id === pid);
    if (!proj || done.has(pid)) return;
    setPSteps(prev => {
      const steps = new Set(prev[pid] || []);
      let dx = 0;
      if (steps.has(idx)) { steps.delete(idx); dx = -10; } else { steps.add(idx); dx = 10; }
      const ns = { ...prev, [pid]: steps };
      if (steps.size === proj.steps.length) {
        dx += proj.xpReward;
        setTimeout(() => {
          setDone(d => { const n = new Set(d); n.add(pid); return n; });
          setStreak(s => s + 1);
          const nt = Object.values(ns).reduce((s, v) => s + v.size, 0);
          const nc = done.size + 1;
          const lvl = ([...LEVELS].reverse().find(l => (xp + dx) >= l.minXP) || LEVELS[0]).level;
          const stats = { totalSteps: nt, completedProjects: nc, streak: streak + 1, level: lvl };
          const na = checkAch(stats);
          if (na.length > 0) { setAchs(p => [...p, ...na.map(a => a.id)]); setCeleb({ show: true, xp: proj.xpReward, ach: na[0] }); }
          else setCeleb({ show: true, xp: proj.xpReward, ach: null });
        }, 300);
      }
      setXP(p => Math.max(0, p + dx));
      const nt2 = Object.values(ns).reduce((s, v) => s + v.size, 0);
      const lvl2 = ([...LEVELS].reverse().find(l => (xp + dx) >= l.minXP) || LEVELS[0]).level;
      const sa = { totalSteps: nt2, completedProjects: done.size, streak, level: lvl2 };
      const na2 = checkAch(sa);
      if (na2.length > 0 && steps.size !== proj.steps.length) {
        setAchs(p => [...p, ...na2.map(a => a.id)]);
        setCeleb({ show: true, xp: 0, ach: na2[0] });
      }
      return ns;
    });
  };

  const filtered = PROJECTS.filter(p => {
    const mc = cat === "todos" || p.category === cat;
    const ms = p.title.toLowerCase().includes(search.toLowerCase()) || p.description.toLowerCase().includes(search.toLowerCase());
    return mc && ms;
  });

  const tabs = [{ id: "projetos", l: "Projetos", e: "🤖" }, { id: "aprender", l: "Aprender", e: "📚" }, { id: "perfil", l: "Perfil", e: "🏆" }];

  return (
    <div style={{ background: "linear-gradient(180deg, #E3F2FD 0%, #FFF9C4 50%, #FFEBEE 100%)", minHeight: "100vh", fontFamily: "'Nunito', sans-serif", color: "#333", maxWidth: 480, margin: "0 auto", position: "relative" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Fredoka:wght@400;500;600;700&family=Nunito:wght@400;600;700;800&display=swap');
        @keyframes slideIn{from{opacity:0;transform:translateY(20px)}to{opacity:1;transform:translateY(0)}}
        @keyframes fadeIn{from{opacity:0}to{opacity:1}}
        @keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}
        @keyframes celebPop{0%{transform:scale(.4) rotate(-5deg);opacity:0}100%{transform:scale(1) rotate(0deg);opacity:1}}
        @keyframes wobble{0%,100%{transform:rotate(0deg)}25%{transform:rotate(-8deg)}75%{transform:rotate(8deg)}}
        @keyframes bounce{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}
        *{box-sizing:border-box}
        ::-webkit-scrollbar{width:4px}::-webkit-scrollbar-thumb{background:#FFD600;border-radius:4px}
        input::placeholder{color:#bbb}
      `}</style>

      <CelebrationOverlay show={celeb.show} xpGained={celeb.xp} achievement={celeb.ach} onDone={() => setCeleb({ show: false, xp: 0, ach: null })} />

      {/* Header */}
      <div style={{ background: "linear-gradient(135deg, #1565C0, #2979FF)", borderRadius: "0 0 28px 28px", padding: "20px 20px 14px", boxShadow: "0 4px 20px rgba(21,101,192,.25)" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 30, animation: "wobble 2s ease-in-out infinite" }}>🤖</span>
            <div>
              <h1 style={{ fontFamily: "'Fredoka', sans-serif", fontSize: 22, fontWeight: 700, margin: 0, color: "#fff" }}>Robótica Kids</h1>
              <div style={{ fontFamily: "'Nunito', sans-serif", fontSize: 10, color: "rgba(255,255,255,.7)" }}>Construa, aprenda, divirta-se!</div>
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 5, background: "rgba(255,255,255,.2)", borderRadius: 20, padding: "4px 12px 4px 6px", backdropFilter: "blur(4px)" }}>
            <span style={{ fontSize: 16 }}>{lv.emoji}</span>
            <span style={{ fontFamily: "'Fredoka', sans-serif", fontSize: 13, color: "#FFD600", fontWeight: 700 }}>{xp} XP</span>
          </div>
        </div>
        {/* XP bar */}
        <div style={{ background: "rgba(255,255,255,.15)", borderRadius: 8, height: 8, overflow: "hidden" }}>
          <div style={{ background: "linear-gradient(90deg, #FFD600, #FF6D00)", height: "100%", borderRadius: 8, width: `${nlv ? Math.min(((xp - lv.minXP) / (nlv.minXP - lv.minXP)) * 100, 100) : 100}%`, transition: "width .8s cubic-bezier(.4,0,.2,1)", boxShadow: "0 0 8px rgba(255,214,0,.4)" }} />
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", marginTop: 4 }}>
          <span style={{ fontFamily: "'Nunito', sans-serif", fontSize: 9, color: "rgba(255,255,255,.5)" }}>Nível {lv.level}: {lv.title}</span>
          <span style={{ fontFamily: "'Nunito', sans-serif", fontSize: 9, color: "rgba(255,255,255,.5)" }}>{nlv ? `${nlv.minXP - xp} XP para nível ${nlv.level}` : "MAX!"}</span>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", gap: 6, padding: "12px 20px 8px" }}>
        {tabs.map(t => (
          <button key={t.id} onClick={() => { setTab(t.id); setSel(null); }}
            style={{ flex: 1, background: tab === t.id ? "#FFD600" : "#fff", border: tab === t.id ? "2px solid #F9A825" : "2px solid #E0E0E0", borderRadius: 14, padding: "9px 6px", cursor: "pointer", color: tab === t.id ? "#333" : "#999", fontFamily: "'Fredoka', sans-serif", fontSize: 12, fontWeight: 700, transition: "all .3s", display: "flex", alignItems: "center", justifyContent: "center", gap: 4, boxShadow: tab === t.id ? "0 3px 10px rgba(255,214,0,.3)" : "none", transform: tab === t.id ? "translateY(-2px)" : "none" }}>
            <span style={{ fontSize: 14 }}>{t.e}</span>{t.l}
          </button>
        ))}
      </div>

      {/* Content */}
      <div style={{ padding: "0 20px 100px", animation: "fadeIn .3s ease" }}>
        {tab === "projetos" && !sel && (<>
          <div style={{ background: "#fff", border: "2px solid #E0E0E0", borderRadius: 16, padding: "9px 14px", marginBottom: 10, display: "flex", alignItems: "center", gap: 8, boxShadow: "0 2px 8px rgba(0,0,0,.04)" }}>
            <span style={{ fontSize: 16 }}>🔍</span>
            <input type="text" placeholder="Buscar projeto..." value={search} onChange={e => setSearch(e.target.value)} style={{ background: "none", border: "none", outline: "none", color: "#333", fontFamily: "'Nunito', sans-serif", fontSize: 13, width: "100%", fontWeight: 600 }} />
          </div>
          <div style={{ display: "flex", gap: 5, overflowX: "auto", paddingBottom: 10 }}>
            {CATEGORIES.map(c => (
              <button key={c.id} onClick={() => setCat(c.id)} style={{ background: cat === c.id ? "#F44336" : "#fff", border: `2px solid ${cat === c.id ? "#D32F2F" : "#E0E0E0"}`, borderRadius: 20, padding: "5px 12px", cursor: "pointer", color: cat === c.id ? "#fff" : "#888", fontFamily: "'Fredoka', sans-serif", fontSize: 11, fontWeight: 600, whiteSpace: "nowrap", transition: "all .3s", display: "flex", alignItems: "center", gap: 3, boxShadow: cat === c.id ? "0 2px 8px rgba(244,67,54,.2)" : "none" }}>
                <span style={{ fontSize: 12 }}>{c.emoji}</span>{c.label}
              </button>
            ))}
          </div>
          {/* Progress bar */}
          <div style={{ background: "#fff", borderRadius: 16, padding: "10px 14px", marginBottom: 12, border: "2px solid #E0E0E0", display: "flex", alignItems: "center", gap: 10, boxShadow: "0 2px 8px rgba(0,0,0,.04)" }}>
            <span style={{ fontFamily: "'Fredoka', sans-serif", fontSize: 12, color: "#1565C0", whiteSpace: "nowrap" }}>{done.size}/20</span>
            <div style={{ flex: 1, background: "#F5F5F5", borderRadius: 8, height: 10, overflow: "hidden" }}>
              <div style={{ background: "linear-gradient(90deg, #F44336, #FF6D00, #FFD600)", height: "100%", width: `${(done.size / 20) * 100}%`, borderRadius: 8, transition: "width .5s" }} />
            </div>
            <div style={{ display: "flex", gap: 2 }}>{PROJECTS.map(p => <div key={p.id} style={{ width: 8, height: 8, borderRadius: "50%", background: done.has(p.id) ? "#4CAF50" : "#E0E0E0", transition: "background .3s" }} />)}</div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            {filtered.map(p => <ProjectCard key={p.id} project={p} isCompleted={done.has(p.id)} onClick={setSel} />)}
          </div>
          {filtered.length === 0 && <div style={{ textAlign: "center", padding: "36px 0" }}><span style={{ fontSize: 40, display: "block", marginBottom: 8 }}>🤔</span><p style={{ fontFamily: "'Fredoka', sans-serif", fontSize: 14, color: "#999" }}>Nenhum projeto encontrado</p></div>}
        </>)}

        {tab === "projetos" && sel && <ProjectDetail project={sel} completedSteps={pSteps[sel.id] || new Set()} onToggleStep={toggleStep} isCompleted={done.has(sel.id)} onBack={() => setSel(null)} />}

        {tab === "aprender" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 16, animation: "slideIn .4s ease" }}>
            <div style={{ background: "#fff", borderRadius: 22, padding: "18px", border: "2px solid #E0E0E0", boxShadow: "0 2px 12px rgba(0,0,0,.04)" }}>
              <h2 style={{ fontFamily: "'Fredoka', sans-serif", fontSize: 18, color: "#1565C0", margin: "0 0 12px 0", textAlign: "center" }}>🤖 O que faz um robô?</h2>
              {[{ p: "Sensor", e: "👁️", d: "Recebe informações — luz, som, temperatura!", c: "#FFD600", bg: "#FFF9C4" }, { p: "Controlador", e: "🧠", d: "O cérebro! Decide como reagir.", c: "#F44336", bg: "#FFEBEE" }, { p: "Atuador", e: "💪", d: "Músculos — motores e engrenagens!", c: "#4CAF50", bg: "#E8F5E9" }, { p: "Efetor + Energia", e: "🔋", d: "Mãos e pés + baterias ou sol!", c: "#2979FF", bg: "#E3F2FD" }].map((it, i) => (
                <ExpandableCard key={i} item={it} />
              ))}
            </div>
            <div style={{ background: "#fff", borderRadius: 22, padding: "18px", border: "2px solid #E0E0E0", boxShadow: "0 2px 12px rgba(0,0,0,.04)" }}>
              <h2 style={{ fontFamily: "'Fredoka', sans-serif", fontSize: 18, color: "#F44336", margin: "0 0 14px 0", textAlign: "center" }}>📜 História dos Robôs</h2>
              <div style={{ position: "relative", paddingLeft: 28 }}>
                <div style={{ position: "absolute", left: 9, top: 0, bottom: 0, width: 4, background: "linear-gradient(180deg, #F44336, #FFD600, #2979FF, #4CAF50)", borderRadius: 3 }} />
                {[{ y: "Grécia Antiga", ev: "Talos, gigante de bronze de Creta", e: "🏛️", c: "#F44336" }, { y: "1739", ev: "Pato Digestor mecânico", e: "🦆", c: "#FFD600" }, { y: "1960s", ev: "Shakey, primeiro robô verdadeiro", e: "🤖", c: "#2979FF" }, { y: "2000", ev: "Sistema Cirúrgico da Vinci", e: "🏥", c: "#4CAF50" }].map((it, i) => (
                  <div key={i} style={{ marginBottom: 14, position: "relative" }}>
                    <div style={{ position: "absolute", left: -24, top: 2, width: 14, height: 14, borderRadius: "50%", background: it.c, border: "3px solid #fff" }} />
                    <span style={{ fontFamily: "'Fredoka', sans-serif", fontSize: 12, color: it.c, fontWeight: 700 }}>{it.e} {it.y}</span>
                    <p style={{ fontFamily: "'Nunito', sans-serif", fontSize: 12, color: "#666", margin: "2px 0 0 0", lineHeight: 1.35 }}>{it.ev}</p>
                  </div>
                ))}
              </div>
            </div>
            <div style={{ background: "linear-gradient(135deg, #E3F2FD, #FFF9C4)", borderRadius: 22, padding: "18px", border: "2px solid #2979FF30", textAlign: "center" }}>
              <h3 style={{ fontFamily: "'Fredoka', sans-serif", fontSize: 16, color: "#1565C0", margin: "0 0 6px 0" }}>🔬 STEAM = Futuro!</h3>
              <p style={{ fontFamily: "'Nunito', sans-serif", fontSize: 12, color: "#666", margin: "0 0 10px 0", lineHeight: 1.45 }}>Ciência + Tecnologia + Engenharia + Arte + Matemática!</p>
              <div style={{ display: "flex", justifyContent: "center", gap: 14 }}>
                {["🔬", "💻", "⚙️", "🎨", "📐"].map((e, i) => <span key={i} style={{ fontSize: 26, animation: `bounce ${1.5 + i * .2}s ease-in-out infinite` }}>{e}</span>)}
              </div>
            </div>
          </div>
        )}

        {tab === "perfil" && (
          <>
            <ProfileTab xp={xp} level={lv} nextLevel={nlv} completedProjects={done} totalSteps={totalS} unlockedAchievements={achs} />
            {/* User info + Logout */}
            <div style={{ marginTop: 20, background: "#fff", borderRadius: 18, padding: "16px 18px", border: "2px solid #E0E0E0", textAlign: "center" }}>
              <p style={{ fontFamily: "'Nunito', sans-serif", fontSize: 13, color: "#888", margin: "0 0 4px" }}>Logado como:</p>
              <p style={{ fontFamily: "'Fredoka', sans-serif", fontSize: 15, color: "#333", margin: "0 0 14px", fontWeight: 700 }}>📧 {user.email}</p>
              <button onClick={onLogout} style={{ background: "#FFEBEE", border: "2px solid #FFCDD2", borderRadius: 14, padding: "10px 24px", cursor: "pointer", fontFamily: "'Fredoka', sans-serif", fontSize: 14, fontWeight: 700, color: "#D32F2F", transition: "all .3s" }}>
                Sair da conta
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
