/* Configuração pública do Dashboard Geral na versão do GitHub.
 * Estes valores identificam o projeto, não são senhas: quem protege os dados
 * são as regras do Firestore (firestore.rules) e o login com Google. */
window.DASH_CONFIG = {
  firebase: {
    apiKey: "COLE_AQUI",
    authDomain: "dashboard-geral-2078c.firebaseapp.com",
    projectId: "dashboard-geral-2078c",
    storageBucket: "dashboard-geral-2078c.firebasestorage.app",
    messagingSenderId: "COLE_AQUI",
    appId: "COLE_AQUI"
  },
  /* ID do cliente OAuth (tipo Aplicativo da Web) usado para ler e criar eventos no Google Agenda. */
  googleClientId: "COLE_AQUI"
};
