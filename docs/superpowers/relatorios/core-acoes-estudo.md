# Estudo de habilidades e ações — Core (31/12/2026)

Consulta das seções relevantes do manual SWADE (Sistemas MD, edição Aventura) e contrato naval local, baseado no documento do Luiz. Em conflitos, o documento da mesa prevalece.

## Modelo de uso
- Atributos são características inatas e frequentemente resistem; perícias são treinadas e resolvem tarefas. Teste normalmente dificuldade 4, ampliação a cada +4; cartas selvagens rolam d6 selvagem além da característica; sem perícia d4-2. Áses e testes resistidos resolvidos na engine.
- Vantagens podem ser passivas, condicionais, modificadoras ou liberar ação; nem toda vantagem vira botão.
- Poder requer antecedente arcano, perícia, PP e alvo/alcance; falha normalmente gasta 1 PP, sucesso custo declarado; respeitar liberações específicas do mestre.
- Turno: recuperação de condições, declarar todas as ações regulares antes da primeira rolagem (1–3, penalidades respectivas 0/-2/-4 em TODAS), ordenar movimento e ações, executar no FG e resolver reações, encerrar. Ações livres/reações não contam no limite; não recalcular penalidade se ação posterior falhar.
- Fluxos especiais: Suporte (aliado + perícia), Desafio (abordagem, perícia, alvo, condição, resistência), ataque e dano subsequente, poderes e modificadores, Absorção de dano, Abalado, Defender (turno inteiro), Aguardar (interrupção nativa).
- Navio: capitão/oficial pode usar Persuadir ou Intimidar substituindo certas perícias navais; Persuadir -2 sob tensão, CP até +3 por teste. Não é Suporte adicional. Combate naval segue homebrew, não D-pad individual.

## Lacunas identificadas
- core-ui/src/services/api.js:149: consulta real do mapa com actions vazias.
- core-ui/src/character/Sheet.jsx:147–185: lista genérica de ações; sem economia de ações nem declaração completa.
- core-ui/src/services/projections.js:16–20: contexto mecânico insuficiente.
- core-ui/src/services/requests.js:17–45: validação de turno dependente de turnId.
- naval/fg/extension/scripts/mesa_pirata_acao.lua:202–296: não separa completamente ações regulares/reação; ACK comprova despacho, não resultado.
- mesa_pirata_defesa.lua e mesa_pirata_turno.lua: mecanismos nativos já existem para reações específicas e encerramento/espera.

## Referências para nova leitura
Manual MD: 933–980, 1170–1205, 3827–3905, 3991–4055, 4204–4228, 4268–4280, 4308–4316, 4514–4566, 4784–4808, 5560–5595, 5864–5879, 6410–6420, 6552–6620. Também docs/ficha-navio.md:109–130, docs/p5a-contrato-navio.md e docs/regras-criacao.md:57–69.
Proposta, não implementação: interface organizada por intenção (atacar, conjurar, teste, suporte, desafio, defesa e reação) com economia de 1–3 ações, conferência de estado e resultado autorizado pelo FG. Evitar duplicar engine.
