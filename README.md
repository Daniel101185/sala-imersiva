# Sala Imersiva

Sala de aula em 3D no navegador: os alunos montam um avatar (pessoa com roupa, cabelo e acessórios trocáveis, ou robô) e se veem andando em tempo real, conversam por chat e reações, e o professor edita oito painéis com texto, imagem, vídeo e slides em PDF. Há cartões de comunicação alternativa, cantinho calmo, rotina visual, quadro de atividade em grupo e registro das interações para pesquisa. Funciona no computador, no celular e no navegador do Meta Quest.

Desenvolvida com auxílio de IA (Claude, da Anthropic) para pesquisa de doutorado sobre mediação docente em ambientes de realidade virtual imersiva com estudantes com TEA.

## Como colocar no ar (passo a passo)

Você vai precisar de três coisas: um servidor (VPS), um domínio e uns 20 minutos.

### 1. Contratar o servidor

Contrate um VPS com servidor no Brasil, sistema **Ubuntu 24.04**, pelo menos 2 vCPU e 4 GB de memória. Exemplos: plano KVM 2 da Hostinger ou um VPS equivalente da Locaweb. Na contratação, defina a senha do usuário `root` e anote o **endereço IP** do servidor (quatro números separados por pontos, como 191.252.10.20).

### 2. Registrar o domínio e apontar para o servidor

1. Registre um domínio (por exemplo no Registro.br).
2. No painel onde o domínio é administrado, crie um registro de DNS:
   - Tipo: `A`
   - Nome: `sala` (assim o endereço fica `sala.seudominio.com.br`)
   - Valor: o IP do servidor
3. Aguarde de 5 minutos a 1 hora para a mudança valer.

### 3. Rodar a instalação

1. Abra o terminal do servidor. Na Hostinger e na Locaweb há um botão de **terminal no navegador** no painel do VPS. Se pedir login, use `root` e a senha que você criou.
2. Cole este comando e aperte Enter:

```bash
curl -fsSL https://raw.githubusercontent.com/Daniel101185/sala-imersiva/main/instalar.sh | sudo bash
```

3. Responda às duas perguntas: o endereço da sala (`sala.seudominio.com.br`) e a senha do professor.
4. No fim aparecem os endereços da sala e do painel do professor.

### 4. Usar

1. Abra `https://sala.seudominio.com.br/professor` e entre com a senha.
2. Gere os códigos dos alunos. Guarde fora do servidor a lista que liga cada rótulo (T1-01, T1-02…) ao nome do aluno.
3. Clique em **Abrir a sala**.
4. Entregue a cada aluno o endereço `https://sala.seudominio.com.br` e o código dele.
5. No primeiro acesso, o aluno digita o código, monta o avatar e entra. A sala guarda o visual junto com o código: nas próximas vezes, em qualquer computador, o mesmo avatar volta. O nome que aparece sobre o avatar fica só no navegador, nunca no servidor. Cada código tem uma carteira fixa (T1-01 senta na carteira 1, T1-02 na 2, até 30). Do 31 em diante, o aluno entra sem carteira marcada.
6. Dentro da sala, a professora e o pesquisador têm o botão **Ferramentas**: chamar a turma para a roda, para as carteiras, para o cantinho calmo ou para um painel; pedir um momento de atenção (os alunos param de andar); mandar avisos; avançar a rotina da aula; montar a atividade do quadro; ficar invisível para observar. Os pedidos de ajuda aparecem num quadro amarelo até serem marcados como atendidos. Em Ferramentas também ficam os **grupos de conversa**: a professora coloca cada aluno num grupo (ou sorteia duplas, trios ou grupos de 4); quem está num grupo só lê o chat do próprio grupo, e os adultos leem todos.
7. Para se mexer: setas ou WASD para andar, **Pular** (barra de espaço), **Sentar** (tecla C; senta na cadeira, no pufe da roda ou no puff do cantinho mais perto, ou no chão) e **Acenar**. Andar faz o avatar levantar.
8. Os alunos têm os **Cartões** de comunicação alternativa (como estou, pedidos, respostas, conversa), o **Cantinho calmo** e o **Quadro** da atividade. Clicando no avatar de um colega, o aluno passa a falar com ele.
9. Para editar os painéis, clique em **Entrar na sala como professor** e depois num painel. Para usar slides, salve a apresentação como PDF e envie no painel; com a tela ampliada aberta, passe os slides pelos botões ou pelas setas do teclado, e todos veem a mesma página.

## Manutenção

Atualizar para a versão mais nova:

```bash
sudo bash /opt/sala-imersiva/atualizar.sh
```

Cópias de segurança são feitas todo dia em `/opt/backups-sala`, guardando os últimos 14 dias.

Restaurar uma cópia (troque a data):

```bash
cd /opt/sala-imersiva && docker compose down && tar xzf /opt/backups-sala/sala-2026-12-01.tar.gz -C /opt/sala-imersiva && docker compose up -d
```

Ver se está rodando:

```bash
cd /opt/sala-imersiva && docker compose ps
```

Trocar a senha do professor: edite a linha `SENHA_PROFESSOR` do arquivo `/opt/sala-imersiva/.env` e rode o comando de atualizar.

## Problemas comuns

- **O endereço não abre ou dá erro de certificado:** o domínio ainda não aponta para o servidor. Confira o registro `A` e espere até 1 hora. O certificado HTTPS é criado sozinho quando o domínio passa a apontar certo.
- **Aluno diz que o código não funciona:** confira se a sala está aberta no painel do professor. O código pode ser digitado com ou sem o hífen, em maiúsculas ou minúsculas.
- **Arquivo não envia:** limite de 100 MB; formatos PDF, MP4, WebM, PNG, JPG, WebP ou GIF.

## Dados e privacidade

- O servidor guarda apenas rótulos e códigos de acesso, nunca nomes, e-mails ou fotos de alunos.
- O servidor guarda a aparência do avatar de cada código (roupa, cores, acessórios), sem nome.
- O registro de pesquisa só funciona quando o professor liga e mostra um aviso na tela dos alunos. Grava, pelo rótulo de cada código: entradas e saídas; reações, cartões e mensagens, com a pessoa a quem se dirigiram e se iniciaram ou responderam uma troca (resposta é um ato dirigido a alguém que tinha se dirigido a quem responde nos 30 segundos anteriores); episódios de proximidade (até 2 m por pelo menos 3 s), com duração e quem se aproximou; pedidos de ajuda e tempo até o atendimento; quando senta (e onde), levanta, pula e acena; comandos da professora; posição de cada participante a cada 10 s. O texto das mensagens do chat só é gravado se o professor marcar a opção "Gravar também o texto das mensagens do chat"; nesse caso, o aviso na tela dos alunos diz "Registro de pesquisa ativo, com o chat".
- O registro de eventos tem uma coluna com o grupo de conversa de quem agiu; mensagens dentro de um grupo aparecem com com_quem = GRUPO n, e é resposta quando outra pessoa do grupo escreveu nos 30 segundos anteriores. No painel do professor há três planilhas: registro de eventos, resumo das interações por par e posições.
- Tudo fica no servidor contratado por você (`/opt/sala-imersiva/dados`).

## Créditos e licenças

- Código: licença MIT.
- three.js (MIT).
- Personagens: pacotes Ultimate Modular Men, Ultimate Modular Women e Animated Mech, de Quaternius, e RobotExpressive, de Tomás Laulhé (Quaternius), todos CC0 (domínio público). Detalhes em `public/models/LICENCAS.md`.
- Desenhos dos cartões de comunicação: próprios do projeto (public/js/cartoes.js), licença MIT.
- Fonte Atkinson Hyperlegible (Braille Institute, licença OFL).
- pdf.js 3.11.174 (Mozilla, licença Apache 2.0), para mostrar slides em PDF.
