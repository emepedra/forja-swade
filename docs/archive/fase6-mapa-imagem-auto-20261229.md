# Fase 6 — Imagem automática do mapa

D-MAP-20261229-01 · 29/12/2026 · Pedido de Pedra via agy, implementado por Codex no módulo isolado. A ponte e a interface continuam fora desta entrega. Próximo passo para quem integra é servir o buffer na rota autorizada e oferecer envio manual ao Mestre quando houver falha.

## API síncrona CommonJS

Exemplo a partir de naval/fg/ponte.cjs, dentro do handler autenticado de GET /movimento/mapa-imagem. Use a pasta e a campanha configuradas pelo Mestre e o mapa ativo autorizado pelo servidor. Não aceite caminhos arbitrários do cliente.

```js
const mapas = require('./mapa-imagem.cjs');
const opts = { fgDataDir, campaignName, mapPath, maxBytes: 8 * 1024 * 1024 };
const p = mapas.loadMapImagePayload(opts);
if (!p.ok) {
  res.writeHead(404, { 'Content-Type': 'application/json' });
  return res.end(JSON.stringify(p));
}
const tag = '"' + p.etag + '"';
res.setHeader('ETag', tag);
res.setHeader('Cache-Control', 'private, no-cache');
res.setHeader('X-Content-Type-Options', 'nosniff');
if (req.headers['if-none-match'] === tag) {
  res.writeHead(304);
  return res.end();
}
res.writeHead(200, { 'Content-Type': p.mime, 'Content-Length': p.buffer.length });
return res.end(p.buffer);
```

- `resolveMapImage(opts)` lê o registro de `image.id-00001.image` em db.xml. Retorna ok, filePath, size, mtimeMs, key, mime, source e metadados. Para module, o arquivo é o ZIP e buffer contém a entrada. Mantenha caminhos e chave internos no servidor.
- `loadMapImagePayload(opts)` prioriza o envio manual. Sucesso contém ok, mime, buffer, etag (24 dígitos hex de SHA-256), source (campaign, global, module ou manual), widthHint, heightHint, gridSize, gridOffset ({x,y} ou null) e occludersCount. Dimensões vêm do XML ou do cabeçalho PNG e podem ser null. A contagem inclui filhos diretos de occluders. O envio manual usa grade nula e contagem zero. O ETag cobre apenas bytes. Sirva a grade separadamente se ela puder mudar.
- `setManualMapImage(mapPath, {buffer, mime, maxBytes})` recebe Buffer e image/png, image/jpeg ou image/webp. Verifica assinatura básica e tamanho. Retorna payload ou falha. Restrinja ao Mestre e limite o corpo antes de acumulá-lo na memória.
- `getManualMapImage(mapPath)` devolve cópia do payload ou null. `setManualMapImage(mapPath, null)` remove a entrada e retorna booleano. Limpe cada override na troca de campanha ou use processo separado por campanha. IDs podem se repetir. O store dura até remoção ou reinício e não tem limite agregado.
- Falhas têm `{ok:false, reason, fallbackManual:true}`. Um .dat homônimo em vault ou modules ou entrada criptografada indica vault-encrypted. Ausência ou impossibilidade de localizar dá not-found. Outros motivos incluem invalid-path, unsupported-type, too-large, invalid-limit, invalid-zip, short-read, changed, invalid-xml e read-error.

## Escopo e limites

Escolhas de implementação de Codex em 29/12/2026 (D-MAP-20261229-02). Primeiro bitmap não vazio do registro, sem composição de camadas, névoa ou recorte de LOS. **A imagem original pode revelar áreas ocultas.** Confira a autorização de compartilhamento antes de enviar aos jogadores.

Busca em images da campanha, caminho relativo à campanha, images global e modules/Nome.mod. O nome após @ deve corresponder ao arquivo e a entrada ao caminho indicado. ZIP simples armazenado ou Deflate com CRC, diretório central até 16 MiB. Sem ZIP64, catálogo de aliases ou descriptografia. Extensões png, jpg, jpeg e webp. Limite padrão de 8 MiB por imagem. Não redimensiona nem recodifica. A leitura local confia na extensão e pressupõe pasta do Mestre confiável.

Cache de um XML interpretado e uma imagem por processo, por caminho real, mtimeMs e tamanho, mais ID ou entrada. Poll ainda consulta metadados e copia bytes em memória. Mudanças que preservem tamanho e data podem passar despercebidas. Arquivos são abertos para leitura sem solicitar bloqueio. O XML é lido inteiro ao mudar e pode ocupar a thread da ponte.

## Evidência

T-MAP-20261229-01 · 29/12/2026 · Codex · PC Windows · Node 24.24.0 · base b19d49d com arquivos locais novos · FG simulado. Na raiz, no PowerShell, execute:

```powershell
$env:NODE_OPTIONS='--test-isolation=none'
node --test tests/mapa-imagem.test.cjs
```

Resultado inicial e reteste após validar assinatura manual e isolar metadados em cache — 8 pass, 0 fail, 0 skipped. Casos em tests/mapa-imagem.test.cjs cobrem bitmap direto e camadas, prioridade local e global, ZIP métodos 0 e 8, limite, caminhos e junction, Vault e override, cache e alteração de bytes. Repetir ao alterar módulo ou fixtures. Sem campanha real, ponte HTTP, celular ou testes integrados.
