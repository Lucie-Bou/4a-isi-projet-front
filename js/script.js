const url = "http://127.0.0.1:8000";

document.addEventListener("DOMContentLoaded", () => {
    //connexion d'un utilisateur
    const loginBtn = document.getElementById("loginBtn");
    if (loginBtn) {
        loginBtn.addEventListener("click", async (event) => {
            event.preventDefault();

            const name = document.getElementById("username").value;
            const password = document.getElementById("password").value;

            try {
                const response = await fetch(`${url}/auth/login`, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        name: name,
                        password: password
                    })
                });

                const data = await response.json();
                if(!response.ok) {
                    alert(data.detail || "Erreur lors de la connexion");
                    return;
                }
                localStorage.setItem("token", data.access_token);   //enregistre le token pour les utilisations futures
                localStorage.setItem("user", JSON.stringify(data.user));
                localStorage.setItem("isConnected", "true");    // signale la connexion
                
                window.location.href = "index.html";

            }catch (error) {
                console.error(error);
                alert("Impossible de contacter le serveur.");
            }
        });
    }
    
    //affichage de différents boutons après connexion
    const orderBtn = document.getElementById("orderBtn");
    const logoutBtn = document.getElementById("logoutBtn");
    const authBtn = document.getElementById("authBtn");
    if (orderBtn) {
        if (localStorage.getItem("isConnected") === "true") {
            orderBtn.style.display = "inline-block";
            logoutBtn.style.display = "inline-block";
            authBtn.style.display = "none";
        }
    }

    //déconnexion
    if(logoutBtn) {
        logoutBtn.addEventListener("click", () => {
            localStorage.removeItem("isConnected");
            localStorage.removeItem("token");
            localStorage.removeItem("user");
            orderBtn.style.display = "none";
            logoutBtn.style.display = "none";
            authBtn.style.display = "inline-block";
        })
    }
    
    //creation de compte
    const createAccountBtn = document.getElementById("create-accountBtn");
    if(createAccountBtn) {
        createAccountBtn.addEventListener("click", async () => {
            //trim() enlève les espaces au début et à la fin d'une string
            const nameSign = document.getElementById("usernameSign").value.trim();

            try {
                const response = await fetch(`${url}/auth/register`, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        name: nameSign
                    })
                });

                const data = await response.json();
                if(!response.ok) {
                    //"name already taken" (400) : data.detail est une string
                    // nom trop court/long (422) : data.detail est un array
                    const errorMessage = Array.isArray(data.detail)
                        ? data.detail[0].msg
                        : (data.detail || "Erreur lors de la création du compte");
                    alert(errorMessage);
                    return;
                }

                document.getElementById("generated-password").textContent = data.password;
                document.getElementById("signup-display").style.display = "none";
                document.getElementById("signup-success").style.display = "flex";
            }catch (error) {
                console.error(error);
                alert("Impossible de contacter le serveur.");
            }
        });
    }

    //envoi d'une commande
    const confirmOrderBtn = document.getElementById("confirm-orderBtn");
    if(confirmOrderBtn) {
        confirmOrderBtn.addEventListener("click", async () => {
            const retrievalDate = document.getElementById("retrieval-date").value;
            if(!retrievalDate) {
                alert("Veuillez sélectionner une date et une heure de récupération.");
                return;
            }

            const checkedProducts = document.querySelectorAll('#products input[type="checkbox"]:checked');
            const choosenProducts = Array.from(checkedProducts).map(checkbox => ({
                product_id: parseInt(checkbox.value, 10),
                quantity: 1
            }));

            const checkedMenus = document.querySelectorAll('#menus input[type="checkbox"]:checked');
            const choosenMenus = Array.from(checkedMenus).map(checkbox => ({
                menu_id: parseInt(checkbox.value, 10),
                quantity: 1
            }));
            
            if(choosenProducts.length === 0 && choosenMenus === 0) {
                alert("Veuillez sélectionner au moins un produit ou un menu.");
                return;
            }

            const token = localStorage.getItem("token");
            try {
                const response = await fetch(`${url}/orders`, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "Authorization": `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        retrieval_date: retrievalDate,
                        products: choosenProducts,
                        menus: choosenMenus
                    })
                });
                
                const data = await response.json();
                if(!response.ok) {
                    const errorMessage = Array.isArray(data.detail)
                        ? data.detail[0].msg
                        : (data.detail || "Erreur lors de l'envoi de la commande");
                    alert(errorMessage);
                    return;
                }
                document.getElementById("order-display").style.display = "none";
                document.getElementById("order-success").style.display = "flex";
            }catch (error) {
                console.error(error);
                alert("Impossible de contacter le serveur.");
            }
        });
    }

    //changement d'onglet
    const tabs = document.getElementById("tabs");
    if(tabs) {
        const products = document.getElementById("products");
        const menus = document.getElementById("menus");
        function selectView(n) {
            if(n === 1) {
                products.style.display = "flex";
                menus.style.display = "none";
            }
            else if(n === 2) {
                menus.style.display = "flex";
                products.style.display = "none";
            }
        }
        document.getElementById("products-tab").addEventListener("click", () => selectView(1));
        document.getElementById("menus-tab").addEventListener("click", () => selectView(2));

        //chargement des produits et des menus
        async function loadCatalog() {
            try {
                const resProducts = await fetch(`${url}/products?limit=20`);
                if(resProducts.ok) {
                    const result = await resProducts.json();
                    const activeProducts = result.data.filter(p => !p.is_deleted && p.stock > 0);
                    products.innerHTML = "";
                    activeProducts.forEach(product => {
                        const price = (product.price_cents / 100).toFixed(2);
                        const item = document.createElement("div");
                        item.className = "catalog-item";
                        item.innerHTML = `
                            <p><strong>${product.name}</strong> - ${price} € (${product.stock} en stock)</p>`;
                        const confirmOrderBtn = document.getElementById("confirm-orderBtn");
                        if(confirmOrderBtn) {
                            item.insertAdjacentHTML("beforeend", `
                                <input type="checkbox" id="product-${product.id}" value="${product.id}">
                                <label for="product-${product.id}">Sélectionner</label>
                            `)
                        }
                        products.appendChild(item);
                    });
                }

                const resMenus = await fetch(`${url}/menus`);
                if(resMenus.ok) {
                    const menusList = await resMenus.json();
                    const activeMenus = menusList.filter(m => m.is_available && !m.is_deleted);
                    menus.innerHTML = "";
                    activeMenus.forEach(menu => {
                        const price = (menu.price_cents / 100).toFixed(2);
                        const composition = menu.products
                            .map(p => `${p.quantity}x ${p.name}`)
                            .join(", ");
                        const item = document.createElement("div");
                        item.className = "catalog-item";
                        item.innerHTML = `
                            <p>
                                <strong>${menu.name}</strong> - ${price} € <br>
                                <small>Contient : ${composition}</small>
                            </p>`;
                        if(confirmOrderBtn) {
                            item.insertAdjacentHTML("beforeend", `
                                <input type="checkbox" id="menu-${menu.id}" value="${menu.id}">
                                <label for="menu-${menu.id}">Sélectionner</label>
                            `)
                        }
                        menus.appendChild(item);
                    });
                }
            }catch (error) {
                console.error(error);
                alert("Impossible de charger les produits et menus.");
            }
        }

        loadCatalog();
    }
});