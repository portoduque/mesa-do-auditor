# Mesa do Auditor: Protocolo Tributário — Guia de Extensibilidade Modular

Este jogo foi projetado para receber novos módulos de PDFs (ex.: *Limitações Constitucionais ao Poder de Tributar*, *Obrigação Tributária*, *Crédito Tributário*, etc.) **sem alterar o motor do jogo e sem apagar o progresso do estudante**.

## Como adicionar um novo conjunto de PDFs

1. Crie um novo arquivo em `game/src/content/`, por exemplo:
   `game/src/content/mod_02_limitacoes_poder_tributar.js`
2. Registre o módulo chamando `window.MesaAuditorRegistry.registerModule({ ... })` com:
   - `id`: identificador estável e único (ex.: `"mod_02_limitacoes"`)
   - `title`: título do módulo
   - `topics`: lista de tópicos com `id`, `beginnerOrder`, `fgvWeight`, `fgvLabel`, `title`, `shortTitle`, `summary` e `lessons` (cada lição com `id`, `title`, `sourceRef`, `analogy`, `terms`, `exceptions`, `miniLab`)
   - `cases`: lista de dossiês com `id`, `topicId`, `modes` (`["practice"]`, `["fgv"]` ou ambos), `type` (`"audit"`, `"melhoria_lab"` ou `"classify_bench"`), `protocol`, `title`, `context`, `sourceRef`, `explanation`, `consequenceOk`, `consequenceErr`
   - `vadeMecum`: verbetes pesquisáveis com `category`, `title`, `plain`, `official`, `sourceRef`, `tags`
   - `validationNotes`: eventuais divergências/pontos de validação detectados nos PDFs
3. Adicione uma única linha `<script src="src/content/mod_02_limitacoes_poder_tributar.js"></script>` em `game/index.html`, logo após o módulo anterior.

## Garantia de Preservação de Progresso

O armazenamento em `localStorage` (`mesa_auditor_save_v1`) indexa cada conquista por `lessonId` e `caseId`. Novos módulos são incorporados de forma aditiva ao domínio geral, à fila de Revisão Adaptativa e à progressão de carreira.
