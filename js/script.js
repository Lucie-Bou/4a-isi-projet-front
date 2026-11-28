document.addEventListener("DOMContentLoaded", () => {
    // vérifie la présence du bouton "loginBtn" pour savoir sur quel page l'utilisateur se trouve
    const loginBtn = document.getElementById("loginBtn");
    if (loginBtn) {
        loginBtn.addEventListener("click", () => {
            localStorage.setItem("estConnecte", "true");    // signale la connexion
        });
    }
    // idem avec "orderBtn"
    const orderBtn = document.getElementById("orderBtn");
    const logoutBtn = document.getElementById("logoutBtn");
    const authBtn = document.getElementById("authBtn");
    if (orderBtn) {
        if (localStorage.getItem("estConnecte") === "true") {
            orderBtn.style.display = "inline-block";
            logoutBtn.style.display = "inline-block";
            authBtn.style.display = "none";
        }
    }
    //déconnexion
    if(logoutBtn) {
        logoutBtn.addEventListener("click", () => {
            localStorage.removeItem("estConnecte");
            orderBtn.style.display = "none";
            logoutBtn.style.display = "none";
            authBtn.style.display = "inline-block";
        })
    }
    
    //creation de compte
    const createAccountBtn = document.getElementById("create-accountBtn");
    if(createAccountBtn) {
        createAccountBtn.addEventListener("click", () => {
            document.getElementById("signup-display").style.display = "none";
            document.getElementById("signup-success").style.display = "flex";
        })
    }

    //envoi d'une commande
    const confirmOrderBtn = document.getElementById("confirm-orderBtn");
    if(confirmOrderBtn) {
        confirmOrderBtn.addEventListener("click", () => {
            document.getElementById("order-display").style.display = "none";
            document.getElementById("order-success").style.display = "flex";
        })
    }
});