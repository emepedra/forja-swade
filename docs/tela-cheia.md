# Tela cheia no navegador (sem instalar PWA)

A Mesa Pirata exibe um botão de **Tela cheia** ao lado das abas. Ele pede tela cheia da página inteira apenas após toque/clique, quando o navegador confirma que suporta a Fullscreen API. Pressionar **Sair da tela cheia**, ou sair pelo próprio navegador, restaura a indicação. Não importa dados nem altera a ficha. Se a página já estiver instalada em modo standalone, o botão é ocultado.

Em iPhones cujo Safari não oferece tela cheia de página, aparece **Como ampliar**, com a orientação de usar o comando do próprio navegador: Menu da Página → Mais (quando necessário) → Ocultar Barra de Ferramentas; tocar embaixo para exibir novamente. Isso **não** é fullscreen real. O botão não promete ocultar as barras do Safari via JavaScript, nem encaminha obrigatoriamente à instalação PWA. [Ajuda oficial da Apple](https://support.apple.com/pt-br/guide/iphone/-iphb3100d149/ios). Em outros navegadores sem suporte, o diálogo avisa que as barras continuam sob controle do navegador. Erro de autorização também tem orientação e não deixa o botão incorretamente marcado.

## Integração e reversão

Adicionar somente `naval/fullscreen.css` ao final da montagem de CSS e `naval/fullscreen.js` ao final da lista de módulos do `naval/build.cjs`. O módulo cria o controle ao carregar, sem editar manualmente index.html, e não mexe no DOM interno da ficha. Use o build da branch que vai receber o recurso. Para retirar: remova ambos os módulos da montagem e regenere o HTML; nenhum dado muda.

## Ensaios

- `node --test tests/fullscreen.test.cjs`: solicita/encerra, mudança de estado externa, API ausente, PWA, autorização negada, fullscreen de outro elemento e prefixo WebKit quando disponível.
- `node tests/fullscreen-browser.cjs`: Chromium desktop 1440×900 e mobile 390×844 com entrada e saída reais; iPhone com API desabilitada simulada, standalone simulado e erro de autorização; abas e largura verificadas.
- `node tests/criacao-guiada.cjs`: regressão da criação em ambos os tamanhos.
- **Pendente:** iPhone físico no Safari (não há WebKit real nesse ensaio), confirmar compreensão da orientação e toque no controle nativo do Safari. Nenhum deploy durante este teste.

