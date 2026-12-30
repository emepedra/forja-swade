# Gosto Visual e Protocolo de Revisão — Pedra (Mesa Pirata AGGHHHH)

> **Leia antes de mexer em qualquer visual ou UI.** ~40 linhas para economizar tokens e evitar rodadas erradas.

## 1. Régua Visual Obrigatória (Mockups de Referência)
O site **precisa** manter a identidade visual e o nível de acabamento dos mockups aprovados — **nunca** desviar deles para um "site genérico".
- Referências principais: **Piratas do Caribe**, **One Piece** e **Sea of Thieves** (pirataria clássica + magia quando no tema Fantasia).
- Protótipos / referências no repositório e Drive:
  - `docs/prototipos/LEIA-ME.md`, `docs/prototipos/painel-do-mestre.html`, `docs/prototipos/trilhas-combate.html`, `docs/prototipos/referencias-criacao.md`
  - `G:\Meu Drive\Mesa Pirata\Assets Modelo\` e `G:\Meu Drive\Mesa Pirata\revisao-visual-20261228\`
- **Regra de ouro:** nota alta de IA (contraste, pixel, checklist técnico) **NÃO** vale como aprovação visual. Só vale **comparação lado a lado com o mockup + olho de Pedra**.

## 2. Lista Negra Visual (o que Pedra ODEIA ver)
1. **CSS chapado / antigo:** borda reta simples, bloco escuro genérico ou qualquer resquício/flash da interface antiga `v0.10.5`.
2. **Desvio do mockup:** entregar algo "funcional" que perdeu a cara de pergaminho/latão/mar/cartaz dos mockups.
3. **Espaço morto / mal aproveitado:** vãos grandes entre um atributo/item e seus botões de ação, ou cartões desproporcionais.
4. **Scroll preso dentro de painéis:** no celular, 1 único scroll nativo da página; sem caixas com sub-scroll brigando com o dedo (exceção: seleção/catálogo de skills/vantagens e gaveta/modal).
5. **Controles fora de lugar:** status de sync, copiar link ou ações secundárias poluindo o corpo da tela quando pertencem ao cabeçalho/Menu.
6. **Elementos não clicáveis na ficha:** ataques, perícias e atributos devem ser clicáveis (uso ou descrição oficial).
7. **Sobreposição / corte no celular:** teclado nativo quebrando tela, barra do Safari/iOS tampando conteúdo, borda sobrepondo texto ou texto encostando na moldura.

## 3. Protocolo Econômico de Feedback (Anti-Queima de Token)
- **Entrada de Pedra (pasta `G:\Meu Drive\Mesa Pirata\Feedback Pedra\` ou na conversa):**
  - **Fluxo / várias coisas (iPhone ou PC):** vídeo curto de **15–45s** gravando a tela e falando por cima (o agente lê 1 vez em modo econômico: transcrição + 1 frame a cada 2s em baixa resolução).
  - **1–2 telas paradas:** **print com risco/círculo vermelho** + 1 frase curta (menor gasto de token).
- **Trava antes de editar código:**
  1. A IA devolve **primeiro** um resumo curto (`Onde → O que incomodou → Como deve ficar comparado ao mockup`).
  2. **Só edita código após o "isso" / OK de Pedra.**
  3. Entrega **1 print lado a lado (Mockup vs. Resultado)** antes de disparar qualquer auditoria multi-IA (só rodar Opus/Codex quando Pedra pedir).
