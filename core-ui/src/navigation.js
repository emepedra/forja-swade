// Regras de navegação não concedem permissões; o serviço é quem autentica.
const playerRoutes = new Set(['creation', 'sheet', 'map', 'ship', 'unavailable']);
export function allowedRoute(session, route) {
  if (!session?.uid || !['player', 'master'].includes(session.role)) return 'login';
  if (route === 'login') return 'login';
  if (session.role === 'master') return 'master';
  return playerRoutes.has(route) ? route : 'sheet';
}

export function resolveInitialRoute(session, sheetResult) {
  if (!session?.uid || !['player', 'master'].includes(session.role)) return 'login';
  if (session.role === 'master') return 'master';
  // Pendência explícita de envio é diferente de ausência ou erro: a criação recupera o pedido existente.
  if (sheetResult?.pending === true) return 'creation';
  if (!sheetResult?.ok) return 'unavailable';
  // Não confundir falha de leitura com ausência de ficha; isso criaria duplicatas.
  return sheetResult.data == null ? 'creation' : 'sheet';
}

export function safeProfileList(profiles) {
  if (!Array.isArray(profiles)) return [];
  const ids = new Set();
  return profiles.flatMap(profile => {
    if (!profile?.id || typeof profile.id !== 'string' || !['player', 'master'].includes(profile.role) || ids.has(profile.id)) return [];
    ids.add(profile.id);
    return [{ ...profile, name: String(profile.name || 'Perfil'), requiresPin: profile.role === 'master' || Boolean(profile.requiresPin) }];
  });
}
