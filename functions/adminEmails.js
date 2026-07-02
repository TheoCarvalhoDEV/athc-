// Lista de e-mails de administrador usada como fallback enquanto a migração
// para custom claims (`admin: true`) não cobre 100% das contas.
//
// ATENÇÃO: esta NÃO é a única cópia da lista. Ao adicionar/remover um admin,
// atualize também (as rules e o client não conseguem importar este módulo):
//   - firestore.rules  (função isAdmin)
//   - storage.rules    (função isAdmin)
//   - src/lib/storage.ts (isAdminEmail, usado pela UI)
const ADMIN_EMAILS = [
  'admin@atche.com.br',
  'theotheteo@gmail.com',
  'allanjipa123@gmail.com'
].map(e => e.toLowerCase());

function isAdminEmail(email) {
  return ADMIN_EMAILS.includes((email || '').toLowerCase());
}

// Política completa de autorização de admin: custom claim OU fallback por e-mail.
// Quando a migração para claims estiver concluída, remova o fallback AQUI e a
// mudança vale para todos os endpoints de uma vez.
function isCallerAdmin(token) {
  return token != null && (token.admin === true || isAdminEmail(token.email));
}

module.exports = { ADMIN_EMAILS, isAdminEmail, isCallerAdmin };
