# Sala Imersiva

Sala de aula em 3D no navegador: os alunos montam um avatar (pessoa com roupa, cabelo e acessórios trocáveis, ou robô) e se veem andando em tempo real, conversam por chat e reações, e o professor edita oito painéis com texto, imagem, vídeo e slides em PDF. Funciona no computador, no celular e no navegador do Meta Quest.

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
5. Para editar os painéis, clique em **Entrar na sala como professor** e depois num painel. Para usar slides, salve a apresentação como PDF e envie no painel; com a tela ampliada aberta, passe os slides pelos botões ou pelas setas do teclado, e todos veem a mesma página.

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
- O registro de pesquisa só funciona quando o professor liga e mostra um aviso na tela dos alunos. Grava entradas, saídas e reações com data e hora. O chat não é gravado.
- Tudo fica no servidor contratado por você (`/opt/sala-imersiva/dados`).

## Créditos e licenças

- Código: licença MIT.
- three.js (MIT).
- Personagens: pacotes Ultimate Modular Men, Ultimate Modular Women e Animated Mech, de Quaternius, e RobotExpressive, de Tomás Laulhé (Quaternius), todos CC0 (domínio público). Detalhes em `public/models/LICENCAS.md`.
- Fonte Atkinson Hyperlegible (Braille Institute, licença OFL).
- pdf.js 3.11.174 (Mozilla, licença Apache 2.0), para mostrar slides em PDF.
