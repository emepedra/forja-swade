# Painel naval compartilhado — desenho aprovado 26/12/2026

- Um painel Navios dentro da Forja, um único navio por sala agora, modelo preparado para mais navios. Sem deploy; manter Forja estável local e GitHub Pages intocado.
- Seis modelos do Google Doc Navios Savage Worlds (fonte de verdade); nome, imagem, descrição, estatísticas, melhorias, valor base e EM; Nau sem EM no documento, deixar configurável. Custos e benefícios calculados; estado em jogo controlado manualmente: ferimentos, CP, moral, avarias e reparos; nenhuma rolagem ou débito automático.
- Tripulantes nomeados (NPC/especialista ou personagem vinculado) + marinheiros comuns. Limite mínimo operacional definido manualmente, ideal/máximo vêm do catálogo; sem pressupor metade. Perfis com upload. Riqueza coletiva: soma numérica dos dados dos jogadores vinculados (d6+d8=d14); apenas teste, sem débito; modo futuro configurável. Vida dos jogadores espelha a ficha, somente leitura no navio; proprietário controla a ficha pessoal.
- Mesmo projeto Firebase existente, caminhos forjaNaval isolados por link de convite aleatório e Auth anônimo; todos convidados editam o navio. Cloud Storage Blaze para imagens, prefixo independente; não substituir regras de outros apps. Testar no emulador/local e só integrar após aprovação futura. Compartilhar projeção explícita mínima da ficha, não a ficha inteira.
- Sincronizador: extrair dados mecânicos do Doc em JSON, validar campos e limites, detectar alterações, PR para revisão (nunca merge/deploy automático). Ambiguidade ou mudança semântica livre exige revisão; não publicar texto integral.

## Decisão posterior (26/12, noite)
- Publicação Firebase autorizada: MESA PIRATA AGGHHHH, domínio curto com redirect. Projeto existente, novo Hosting próprio. Login Google, autorização dinâmica por conta pelo proprietário/mestre; somente autorizados acessam o manual privado e navio. Um navio canônico para a campanha.
