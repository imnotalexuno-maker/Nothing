// Chats privados: número clásico (s.whatsapp.net) o identificador privado LID.
// Los grupos (g.us), difusiones y estados quedan fuera.
const PRIVATE_JID = /^[^@\s:]+@(?:s\.whatsapp\.net|lid)$/;

export function isPrivateJid(jid) {
  return typeof jid === 'string' && PRIVATE_JID.test(jid);
}
