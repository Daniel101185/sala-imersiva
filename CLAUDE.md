# Contexto do projeto Sala Imersiva

Leia isto antes de qualquer tarefa neste repositório.

## Quem é o usuário

Daniel, professor da rede pública de Santa Catarina e doutorando em Educação. A tese investiga a mediação docente em ambientes de realidade virtual imersiva com estudantes com TEA, à luz da Teoria Histórico-Cultural (vínculos, interação social, pertencimento). Ele não é programador: explique passos de servidor clique a clique, em português, e nunca peça senhas pelo chat.

## O que é este repositório

Sala de aula em 3D no navegador (three.js r128) com avatares animados, presença ao vivo, chat, seis reações com gestos, modo calmo e oito painéis editáveis pelo professor (texto, imagem, vídeo e slides em PDF sincronizados via pdf.js 3.11, carregado sob demanda). Roda num VPS próprio com Docker e Caddy (HTTPS automático).

- `server.js`: Node 22, Express, WebSocket (`ws`), SQLite nativo (`node:sqlite`). Sessões assinadas por HMAC; professor entra com `SENHA_PROFESSOR`; alunos entram com código de acesso gerado no painel (`/professor`), sem dados pessoais.
- `public/index.html`: a sala. `public/professor.html`: painel do professor.
- `instalar.sh` (instala num Ubuntu novo), `atualizar.sh`, `docker-compose.yml`, `Caddyfile`.
- `public/js/avatares.js`: catálogo e montagem dos avatares. Pessoas juntam cabeça, parte de cima, parte de baixo e calçado de roupas diferentes do mesmo pacote (Quaternius, CC0) sobre um esqueleto só; cores de pele, cabelo e roupa; acessórios em geometria simples presos aos ossos. Os modelos de pessoa vêm sem animação: andar e gestos são calculados no código. Robôs (Animated Mech Pack e RobotExpressive, CC0) usam as animações próprias.
- Robozinhos (`public/js/robozinhos.js`): seis modelos de desenho próprio, feitos em geometria pelo código, com rosto em tela; cada reação tem uma expressão fixa (campo `rb`, como os outros robôs).
- Pessoas realistas (`t:'q'`, campo `rl`): 22 modelos Microsoft Rocketbox (MIT) em `public/models/realistas`, convertidos de FBX, com texturas de 1024 px. Roupa trocável dentro do mesmo corpo (criança, mulher, homem): `rt` cima, `rp` baixo, `rs` calçado (vazio = a do próprio modelo) e cores `cc`, `lc`, `fc`. `pecas.json` diz que triângulos são de cada peça; `*_pele.png` marca a pele, que acompanha o tom do rosto; `emendar()` e `prender()` fecham vãos e evitam que a camada de baixo atravesse. Miniaturas em `realistas/mini`; usam os mesmos gestos calculados das pessoas montáveis e piscam. Acessórios: `acessoriosReal()` mede a cabeça e o tronco de cada modelo (os mesmos cinco acessórios e a mesma cor das montáveis).
- Visual: sombras (luz `sun`, mapa de 2048), reflexo de ambiente nos personagens e `suavizar()` nas pessoas montáveis. Qualidade 2/1/0 (`sala.qual`) cai sozinha abaixo de 24 quadros por segundo.
- Modelos ficam no repositório, em `public/models/pessoas` e `public/models/robos` (licenças em `public/models/LICENCAS.md`). `scripts/baixar-modelos.sh` só apaga os antigos do Mixamo.
- Na presença, o campo do robô é `rb` (o `r` é a rotação).
- `public/js/cartoes.js`: cartões de comunicação alternativa (28, em 4 grupos), desenhos SVG próprios.
- Professor entra com a mesma senha escolhendo o papel (professora regente ou pesquisador); o rótulo no registro é PROFESSORA ou PESQUISADOR. Ferramentas na sala: chamar a turma, momento de atenção, avisos, rotina, quadro, invisível, fila de pedidos de ajuda.
- Registro de pesquisa (tabela `eventos` com colunas alvo, papel, duracao; tabela `posicoes`): atos (reação, cartão, mensagem; o texto da mensagem só entra com a opção registro_chat ligada, e o aviso na tela muda) com alvo escolhido ou o mais próximo até 3 m, papel iniciativa/resposta (janela de 30 s); proximidade ≤2 m por ≥3 s com quem se aproximou (quem mais andou nos 2 s anteriores); pedido_ajuda e ajuda_atendida com espera; posição a cada 10 s. Exporta eventos.csv, interacoes.csv e posicoes.csv (ponto e vírgula, vírgula decimal, horário de Brasília).
- Gravação da tela (30/12/2026): botão `gravBtn`, só para o papel pesquisador. O vídeo é montado no navegador (`quadroVideo`, 1600×720, com a cena em 1280 e, à direita, a coluna de conversas por código, `colunaConversas`; 25 qps, sem som; MP4 no Chrome e no Edge, WebM como alternativa), com data e hora do servidor no canto, e baixado em partes de 10 min; nada vai para o servidor. Mensagem `gravar` {ativo} → o servidor avisa todos com `gravacao` e a gravação só começa depois dessa confirmação. Enquanto grava, etiquetas e plaquinhas mostram o rótulo (`rot`, enviado só ao pesquisador) em vez do nome, e o texto do chat vira "(mensagem no chat)" se registro_chat estiver desligado. Registro: evento `gravacao`. Vista geral (`geralBtn`, só pesquisador; `setGeral`, `posGeral`): câmera do alto com o piso inteiro na tela, etiquetas e balões ampliados; a gravação começa nela e dá para alternar com Minha visão.
- Movimentos: velocidade 3,8 m/s (2,6 no modo calmo); pular (espaço), sentar (tecla C; ASSENTOS = 30 cadeiras, 7 pufes da roda, 3 puffs do cantinho, senão chão) e acenar. Presença: `ges` {k:'pular'|'acenar',ts,to} e `st` (altura do assento ou null). Registro: sentou (com o lugar), levantou, pulou, gesto (acenou, com alvo).
- Grupos de conversa: ajuste `grupos` {rótulo: n}; o servidor manda a presença pessoa a pessoa (enviarPresenca) e tira `say` de quem não é do grupo, não é adulto nem foi chamado. Eventos têm coluna grupo; mensagem de grupo sem alvo vai com alvo 'GRUPO n'. Ferramentas: definir grupo por aluno, sortear (2, 3, 4), desfazer.
- A barra do topo pode ter duas linhas: os cartões flutuantes usam a variável CSS --topH.
- Avatar guardado por código na coluna alunos.avatar (sem nome); nome só no localStorage. Carteira fixa: número do rótulo, 1 a 30 (do 31 em diante, sem carteira).
- Sala de 30×28 m (27/12/2026): z vai de -10 (frente) a 18 (fundo); 30 carteiras em 5 fileiras de 6, roda em (0; 14,4), cantinho calmo em (-11,2; 14,2). As posições estão repetidas em `public/index.html` (DESKS, RODA, CALMO) e `server.js` (CARTEIRAS_X, CARTEIRAS_Z, RODA, CALMO): mude nos dois. Distância entre assentos sempre acima de 2,5 m, para colegas sentados não virarem episódio de proximidade no registro. Até 15 grupos de conversa. `/api/entrar` limita só códigos errados (40 por minuto), porque a turma inteira usa o mesmo IP da escola.
- Especificação completa: https://claude.ai/artifact/PsQgiRzatSEF5narksQ2Ei
- Protótipo original no Claude: artefato 633ce96c-a944-4e75-84d8-2d30c1da876d

## Situação (dezembro de 2026)

- Etapa 1 pronta e instalada em 12/12/2026 numa VPS Hostinger KVM 1 (Ubuntu 24.04, Campinas, IP 189.11.176.91), no domínio https://salaimersiva.com.br (Registro.br, registro A na raiz). Contrato da VPS e domínio vencem em dezembro de 2028; a VPS renova sozinha.
- Etapa 2a pronta: sala 30×20 m (30×28 m desde 27/12/2026), oito painéis (p1–p8), slides em PDF com página sincronizada (POST /api/paineis/:id/pagina).
- Etapas seguintes: (2b) segundo ambiente de convivência; (3) avatares CC0 personalizáveis: pronta em 13/12/2026; (4) registro de interações e posição: pronto em 13/12/2026, aguardando emenda no CEP. Voz foi descartada: os alunos ficam no mesmo laboratório, sem fone nem microfone, e conversam presencialmente; a interação no jogo é por texto e reações.

## Regras

- Dados de alunos: nunca guardar nome, e-mail ou foto no servidor. Registro de pesquisa só com aviso visível na tela.
- Testar com dois navegadores (Playwright) antes de entregar mudanças na parte ao vivo.
- Escrever para o usuário em português, de forma simples e direta, sem jargão desnecessário.
