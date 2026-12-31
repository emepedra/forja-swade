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

## Selecionar alvos e fog — regras e consequências para a interface

- Visão e passagem do efeito são distintas: iluminação/ocultação (manual 4673–4683) aplica -2 penumbra, -4 escuridão (alvos não visíveis além de 10 quadrados), -6 breu ou alvo escondido/invisível quando cabível. Poderes que exigem ver o alvo podem ser impossíveis (6552–6568). Poder Teleporte distingue destino fora de visão (-2, 7968); não generalizar a pessoas ocultas. Invisibilidade e Visão Sombria têm regras específicas; não somar a mesma condição duas vezes.
- Cobertura (4453–4480) -2/-4/-6/-8 conforme proporção; atacar através de obstáculo penetrável depende do mestre e das regras de proteção. A função FG hasLineOfEffect é geometria da engine, não uma proibição universal que substitui as regras.
- Área (4375–4412): ponto/posição da explosão (diâmetros 4/8/12 m) ou orientação do cone; todos os tokens parcialmente dentro do modelo são afetados, inclusive ocultos e aliados conforme descrição. Dano separado por vítima. Efeito sólido/obstáculo reduz dano se aplicável; explosão falha pode desviar; cone normalmente falha sem efeito. Evasão só quando permitida e alvo ciente (4607–4611).
- Exemplos: Explosão MME base (7396–7413); Rajada cone (7837–7855); Devastação MME/cone (7247–7259); Cegar/Atordoar/Confusão/Enredar/Medo/Sono/Morosidade ganham área com modificadores, não são sempre área; Seletivo +1 PP (6652–6654) exclui escolhidos. Raio alvo individual (7815–7835); Varredura todos em alcance incluindo aliados (1834–1846); Agitador MME contra inimigos que veem e ouvem (2162–2180). CdT2+ permite distribuir os tiros declarados por alvos possíveis (4099–4107). Bombardeio indireto (3448) é exceção específica vinculada ao conhecimento da localização, não disponibilidade geral para armas.
- UX proposta: (a) selecionar token visível (um ou vários, respeitando custo/alcance); (b) selecionar posição conhecida/suspeita, sem identificar token escondido, com arbitragem do mestre; (c) posicionar modelo de área/direção; (d) self ou área ao redor, quando habilidade prevê. Mostrar requisitos de visão, alcance e trajetória separadamente. Resolver alvos atingidos, inclusive ocultos, no FG/host; navegador não recebe IDs, coordenadas, preview de contagem ou erros que revelem inimigos ocultos. Mestre pode confirmar casos ambíguos. Essa proposta é de UX, não afirma que a engine já automatiza todos os casos.

### Critério explícito de Pedra — aliados
A LoS é consultada da perspectiva de quem age para **aliados e inimigos**, inclusive cura, buff e Suporte. O vínculo de equipe não equivale a enxergar a posição atual, nem concede automaticamente permissão de selecionar o aliado. Respeitar alcance, requisito de visão, toque, comunicação e exceções específicas de cada poder/manobra; distinguir estado conhecido de posição atual, e visão compartilhada somente se a campanha explicitamente a permitir. Testes de aceite: aliado visível vs atrás de parede, aliado em escuridão, Cura por toque, buff com requisito de LoS, múltiplos receptores e área que inclua aliados ocultos. Não expor dados espaciais de aliado fora da visão salvo autorização prevista pelo FG.
