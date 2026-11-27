# Estoque Simples

Sistema web de **controle de estoque para almoxarifado**: cadastro de produtos, entradas, saídas (baixas), ajustes de inventário, alertas de reposição, relatórios gerenciais e gestão de equipe com perfis de acesso.

Feito com **Next.js 15 (App Router)**, **React 19** e **TypeScript**, com API REST própria, autenticação por sessão e validação de dados com **Zod**.

---

## Como rodar

Pré-requisito: **Node.js 18.18 ou mais novo** (recomendado: 20 ou 22).

```bash
npm install
npm run dev
```

Abra **http://localhost:3000**.

Na primeira execução o sistema cria o banco `data/db.json` com dados de exemplo: 26 produtos, 5 pessoas e duas semanas de movimentações.

### Contas de demonstração

Todas usam a senha **`123456`**. Na tela de login também dá para entrar com um clique.

| Perfil | E-mail | O que pode fazer |
|---|---|---|
| Administrador | guilherme@estoque.local | Tudo, inclusive equipe, exclusão, backup e restauração |
| Estoquista | carla@estoque.local | Produtos, entradas, saídas, ajustes e categorias |
| Colaborador | rafael@estoque.local | Registrar retiradas (saídas) e consultar |

### Versão de produção

```bash
npm run build
npm start
```

Para zerar os dados, apague `data/db.json` ou use **Configurações → Restaurar dados de exemplo** (como administrador).

### Publicar no Render

O repositório já tem um `render.yaml` (Blueprint).

1. No [Render](https://render.com), clique em **New + → Blueprint** e escolha este repositório.
2. Confirme. O Render usa `npm ci && npm run build` para compilar e `npm start` para rodar, gera um `SESSION_SECRET` aleatório e liga o cookie seguro (HTTPS).
3. Quando o deploy terminar, abra o endereço `https://estoque-simples-xxxx.onrender.com`.

Se preferir criar à mão (**New + → Web Service**): Runtime **Node**, Build Command `npm ci && npm run build`, Start Command `npm start` e as variáveis `SESSION_SECRET` (um texto longo qualquer) e `COOKIE_SEGURO=1`.

> **Sobre os dados no plano gratuito:** o disco do Render é temporário. A cada novo deploy, ou quando o serviço gratuito "dorme" depois de uns 15 minutos sem acesso e acorda de novo, o `data/db.json` é recriado com os dados de exemplo. Para guardar os dados de forma permanente, adicione um **Persistent Disk** (plano pago) montado em `/opt/render/project/src/data` ou troque o repositório `src/lib/db.ts` por um banco PostgreSQL.

---

## Documentação do projeto

- **Protótipo navegável de baixa fidelidade (Figma):** [abrir no Figma](https://www.figma.com/make/Y5eHksCgFaUootBqjl5jF9/Naveg%C3%A1vel-prot%C3%B3tipo-de-baixa-fidelidade?p=f&t=JZaTanlY8ur84qtS-0)
- **Diagrama de atividades — Registrar movimentação de estoque:** [`docs/diagrama-de-atividades.pdf`](docs/diagrama-de-atividades.pdf)

### Do protótipo ao sistema

O sistema mantém as telas, os nomes e os fluxos do protótipo de baixa fidelidade, com o visual final e funcionalidades a mais.

| Protótipo (Figma) | No sistema |
|---|---|
| Login: e-mail, senha, "Lembrar de mim", "Esqueci minha senha", "Entrar no sistema" | `/login`. "Lembrar de mim" mantém a sessão por 30 dias; "Esqueci minha senha" orienta a pedir ao administrador (Configurações → Usuários) |
| Menu: Visão geral, Produtos, Novo item, Relatórios | Mesmo menu, mais Movimentações e Configurações |
| Visão geral: Total de produtos, Estoque baixo, Sem estoque, botão "Cadastrar item" | `/painel`: os mesmos três indicadores (clicáveis) + valor em estoque, gráfico de 14 dias, "Repor agora" e últimas movimentações |
| Status "Em estoque", "Estoque baixo", "Sem estoque" | Mesmos rótulos em todas as telas |
| Cadastrar novo item: 01 Informações básicas, 02 Controle de estoque, Observações, "Antes de salvar", "Progresso do cadastro" | `/produtos/novo`: mesmas seções e cartões, com o progresso calculado pelos campos obrigatórios preenchidos |
| Relatórios: tipo (Posição atual, Movimentações, Itens críticos), data inicial e final, "Gerar relatório", "Exportar PDF", Distribuição por categoria, Resumo do período | `/relatorios` → aba **Gerar relatório**: tudo isso com dados reais; "Exportar PDF" abre a impressão do navegador (Salvar como PDF) e Movimentações também exporta CSV |
| Mensagem "Produto salvo com sucesso" | Mesmo aviso após cadastrar |

### Diagrama de atividades → implementação

| Etapa do diagrama | Onde está |
|---|---|
| Fazer login / "E-mail ou senha incorretos" | `api/auth/login` e `LoginForm.tsx`: o usuário continua na tela de login |
| Abrir o produto e clicar em "Registrar movimentação" | Botão na ficha do produto (`ProdutoAcoes.tsx`); também pela Baixa rápida (`Ctrl + K`) |
| Escolher tipo, quantidade e motivo | Janela `Movimentar.tsx`: Saída / Entrada / Ajuste, quantidade e campo **Motivo** |
| Quantidade válida? → "A quantidade precisa ser maior que zero" | Validação na tela e no servidor (`validacao.ts`); o formulário continua aberto com o que foi digitado |
| Tipo é Saída? → Saldo suficiente? → "Saldo insuficiente" com o saldo atual | `servicos.ts → registrarMovimentacao` e na própria janela, antes de enviar |
| Fork/Join: gravar histórico e atualizar saldo | Feitos juntos dentro de `transacao()` (`db.ts`) |
| Banco salvou? → rollback e erro | Se a gravação falhar, nada é escrito (arquivo temporário + rename) e a tela mostra "Nada foi alterado; tente novamente" com o formulário preenchido |
| Saldo ≤ estoque mínimo? → gerar alerta de reposição | A API devolve `alertaReposicao`; o aviso aparece e o item entra em "Repor agora", no contador do menu e na lista de compras |
| Exibir "Movimentação registrada" e o novo saldo | Aviso "Movimentação registrada · novo saldo …", com o botão **Desfazer** |
| Sessão expirada → volta ao login e refaz | A API responde 401 e o sistema leva ao login; depois de entrar, volta para a mesma tela |

---

## Funcionalidades

**Visão geral**
- Título que já mostra quantos itens precisam de reposição
- Indicadores: total de produtos, estoque baixo, sem estoque e valor em estoque
- Gráfico de entradas e saídas dos últimos 14 dias
- Lista "Repor agora" com barra de nível (o traço marca o estoque mínimo)
- Últimas movimentações e itens mais retirados em 30 dias

**Baixa rápida (fluxo crítico em 3 cliques)**
- Abre de qualquer tela pelo botão ou com `Ctrl + K` (`⌘ + K` no Mac)
- Buscar o item → escolher → confirmar. Mostra o saldo antes e depois
- Bloqueia saída maior que o estoque disponível
- Botão **Desfazer** logo após registrar

**Produtos**
- Busca por nome, código, local ou fornecedor
- Filtros por categoria e situação (todos, para repor, zerados) e ordenação
- Cadastro com código SKU gerado pela categoria (ex.: `ESC-009`) e estoque inicial
- Edição e exclusão (o histórico é preservado para auditoria)
- **Ficha de estoque (Kardex)**: cada movimentação com o saldo após ela, consumo em 30 dias e cobertura em dias

**Movimentações**
- Entrada, saída e ajuste por contagem física
- Histórico agrupado por dia, com filtros por período, tipo, pessoa e busca
- **Exportar CSV** (abre direto no Excel)

**Relatórios**
- **Gerar relatório**: posição atual, movimentações ou itens críticos num período, com resumo de entradas e saídas, distribuição por categoria e exportação em PDF/CSV
- **Movimentação do dia**: totais, itens movimentados, quem movimentou
- **Reposição**: lista de compras agrupada por fornecedor, com custo estimado (copiar ou baixar .txt)
- **Consumo e cobertura**: em quantos dias cada item acaba no ritmo atual
- **Curva ABC**: classifica os itens pelo valor parado em estoque (A = 80%, B = 15%, C = 5%)

**Configurações**
- Perfil e troca de senha
- Gestão de usuários: adicionar pessoas, mudar perfil, ativar/desativar, redefinir senha
- Categorias
- Backup em JSON (sem senhas) e restauração dos dados de exemplo

**Interface**
- Responsiva: barra lateral no computador; barra inferior e botão flutuante de baixa no celular
- Visual do protótipo do Figma: verde `#234e3e`, marca em verde-limão, fonte Inter, barra lateral com "MENU PRINCIPAL" e topo com busca de produtos
- Atalhos: `Ctrl + K` baixa rápida · `/` buscar produtos · `N` novo produto · `Esc` fechar

---

## Arquitetura

```
docs/                        Diagrama de atividades (PDF)
render.yaml                  Configuração de deploy no Render
src/
├── middleware.ts            Bloqueia páginas e API sem sessão
├── app/
│   ├── login/               Tela de login (pública)
│   ├── (app)/               Área logada (layout com menu)
│   │   ├── painel/          Visão geral
│   │   ├── produtos/        Lista, novo, [id] (ficha), [id]/editar
│   │   ├── movimentacoes/
│   │   ├── relatorios/      ?aba=gerar | hoje | reposicao | consumo | abc
│   │   └── configuracoes/
│   └── api/                 API REST (Route Handlers)
├── components/              Componentes de interface (Server e Client)
└── lib/
    ├── types.ts             Tipos do domínio
    ├── db.ts                Repositório: leitura/escrita atômica do banco
    ├── servicos.ts          Casos de uso que alteram o estoque
    ├── estoque.ts           Regras de negócio puras (status, compras, ABC…)
    ├── permissoes.ts        Regra única de permissão por perfil
    ├── auth.ts              Sessão em cookie httpOnly assinado (HMAC)
    ├── senha.ts             Hash de senha com scrypt
    ├── validacao.ts         Esquemas Zod de entrada da API
    └── seed.ts              Dados de exemplo
```

**Decisões principais**

- **Server Components** leem os dados direto do repositório; **Client Components** cuidam da interação e chamam a API. Depois de cada alteração a tela é atualizada com `router.refresh()`.
- **Toda regra de negócio roda no servidor**: a API confere a permissão do perfil, valida os dados com Zod e impede saldo negativo. A interface só esconde botões; quem garante a regra é a API.
- **Banco em arquivo JSON** para rodar sem instalar nada. As escritas passam por uma fila e são gravadas de forma atômica (arquivo temporário + rename). Para usar PostgreSQL ou MySQL (por exemplo com Prisma), basta reimplementar `lerBanco` e `transacao` em `src/lib/db.ts`.
- **Senhas** guardadas com scrypt e sal aleatório; **sessão** em cookie `httpOnly` assinado com HMAC-SHA256, válida por 12 horas.
- **Movimentações são imutáveis**: o saldo só muda por entrada, saída ou ajuste, e cada registro guarda o saldo resultante (modelo Kardex). Só a última movimentação de um item pode ser desfeita.

### Regras de negócio

| Regra | Onde |
|---|---|
| Saída não pode ser maior que o saldo | `servicos.ts → registrarMovimentacao` |
| Item "para repor" quando saldo ≤ mínimo; "zerado" quando saldo = 0 | `estoque.ts → statusDe` |
| Compra sugerida leva o item ao dobro do mínimo | `estoque.ts → sugestaoCompra` |
| Cobertura = saldo ÷ média diária de saídas em 30 dias | `estoque.ts → cobertura` |
| Só desfaz a última movimentação do item, e só quem a fez (ou admin) | `servicos.ts → desfazerMovimentacao` |
| A equipe sempre mantém um administrador ativo | `api/usuarios/[id]` |

### API REST

| Método | Rota | Descrição | Permissão |
|---|---|---|---|
| POST | `/api/auth/login` | Entrar | pública |
| POST | `/api/auth/logout` | Sair | pública |
| GET | `/api/produtos` | Listar produtos | logado |
| POST | `/api/produtos` | Cadastrar produto | produto |
| GET | `/api/produtos/:id` | Produto + histórico | logado |
| PATCH | `/api/produtos/:id` | Editar produto | produto |
| DELETE | `/api/produtos/:id` | Excluir produto | excluir |
| GET | `/api/movimentacoes` | Listar (filtros: `periodo`, `tipo`, `usuario`, `q`; `formato=csv`) | logado |
| POST | `/api/movimentacoes` | Registrar entrada, saída ou ajuste | conforme o tipo |
| DELETE | `/api/movimentacoes/:id` | Desfazer movimentação | autor ou admin |
| GET | `/api/usuarios` | Listar equipe | logado |
| POST | `/api/usuarios` | Adicionar pessoa | equipe |
| PATCH | `/api/usuarios/:id` | Perfil, ativo, nova senha | equipe |
| PATCH | `/api/perfil` | Editar o próprio perfil | logado |
| POST | `/api/perfil/senha` | Trocar a própria senha | logado |
| POST / DELETE | `/api/categorias` | Adicionar / remover categoria | categorias |
| GET | `/api/relatorios/compras` | Lista de compras em texto | logado |
| GET | `/api/backup` | Backup em JSON | admin |
| POST | `/api/admin/restaurar` | Restaurar dados de exemplo | admin |

Exemplo de baixa pela API:

```http
POST /api/movimentacoes
Content-Type: application/json

{ "tipo": "saida", "produtoId": "p01", "quantidade": 2, "observacao": "Sala dos professores" }
```

Erros voltam como `{ "erro": "mensagem" }` com o status HTTP adequado (401, 403, 404, 409 ou 422).

---

## Roteiro de apresentação (3 minutos)

1. Entre como **Guilherme (Administrador)** e mostre a **Visão geral**: o título já diz quantos itens precisam de reposição.
2. Aperte `Ctrl + K`, digite "papel", tecle `Enter`, ajuste a quantidade e confirme: baixa em 3 passos. Mostre o **Desfazer**.
3. No painel, clique em **Repor** num item zerado e confirme a entrada sugerida.
4. Abra um produto, clique em **Registrar movimentação** e tente tirar mais do que o saldo: aparece "Saldo insuficiente", como no diagrama de atividades. Mostre a **ficha Kardex** com o saldo linha a linha.
5. Relatórios → **Gerar relatório** (escolha o tipo e o período, depois Exportar PDF), **Reposição** e **Curva ABC**.
6. Saia e entre como **Rafael (Colaborador)**: ele só consegue registrar retiradas. A API também bloqueia (403).

## Próximos passos possíveis

- Trocar o banco JSON por PostgreSQL com Prisma
- Leitura de código de barras pela câmera
- Envio da lista de compras por e-mail
- Testes automatizados (Vitest e Playwright)
