/* Configuração pública do Dashboard Geral na versão do GitHub.
 * Estes valores identificam o projeto, não são senhas: quem protege os dados
 * são as regras do Firestore (firestore.rules) e o login com Google. */
window.DASH_CONFIG = {
  firebase: {
    apiKey: "AIzaSyATB9BbXUAm6vksjkz721bWbWKYxIuPfDo",
    authDomain: "dashboard-geral-2078c.firebaseapp.com",
    projectId: "dashboard-geral-2078c",
    storageBucket: "dashboard-geral-2078c.firebasestorage.app",
    messagingSenderId: "731558865766",
    appId: "1:731558865766:web:8d6fc3e65f7c6915a036a7"
  },
  /* ID do cliente OAuth (tipo Aplicativo da Web) usado para ler e criar eventos no Google Agenda. */
  googleClientId: "731558865766-6vlvtlrj36dnqfi3v3pq48gruo0q7jqm.apps.googleusercontent.com"
};
