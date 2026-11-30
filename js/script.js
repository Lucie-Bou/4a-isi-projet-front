const url = "http://127.0.0.1:8000";

document.addEventListener("DOMContentLoaded", () => {

    //afficher les erreurs FastAPI
    function showApiError(data, fallbackMsg) {
        const msg = Array.isArray(data.detail)
            ? data.detail[0].msg
            : (data.detail || fallbackMsg);
        alert(msg);
    }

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
    const passwordBtn = document.getElementById("passwordBtn");
    if (orderBtn) {
        if (localStorage.getItem("isConnected") === "true") {
            orderBtn.style.display = "inline-block";
            logoutBtn.style.display = "inline-block";
            authBtn.style.display = "none";
            passwordBtn.style.display = "inline-block";
        }
    }
    const userString = localStorage.getItem("user");
    const user = userString ? JSON.parse(userString) : null;
    const modifyBtn = document.getElementById("modifyBtn");
    if (user && user.role === "admin" && modifyBtn) {
        modifyBtn.style.display = "inline-block";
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
            modifyBtn.style.display = "none";
            passwordBtn.style.display = "none";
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

    //changement du mot de passe
    const updatePwdBtn = document.getElementById("update-pwdBtn");
    if(updatePwdBtn) {
        updatePwdBtn.addEventListener("click", async () => {
            const oldPassword = document.getElementById("old-password").value;
            const newPassword = document.getElementById("new-password").value;
            const userString = localStorage.getItem("user");
            const user = userString ? JSON.parse(userString) : null;
            const token = localStorage.getItem("token");

            try {
                const response = await fetch(`${url}/users/${user.id}/password`, {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json",
                        "Authorization": `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        old_password: oldPassword,
                        new_password: newPassword
                    })
                });

                if(!response.ok) {
                    const data = await response.json();
                    showApiError(data, "Erreur lors de la modification du produit.");
                    return;
                }

                localStorage.removeItem("isConnected");
                localStorage.removeItem("token");
                localStorage.removeItem("user");
                document.getElementById("updatePwd-display").style.display = "none";
                document.getElementById("updatePwd-success").style.display = "flex";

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
            
            if(choosenProducts.length === 0 && choosenMenus.length === 0) {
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
                    const activeProducts = confirmChangeBtn
                        ? result.data.filter(p => !p.is_deleted)
                        : result.data.filter(p => !p.is_deleted && p.stock > 0);
                    products.innerHTML = "";
                    activeProducts.forEach(product => {
                        const price = (product.price_cents / 100).toFixed(2);
                        const item = document.createElement("div");
                        item.className = "catalog-item";
                        item.innerHTML = `<p><strong>${product.name}</strong> - ${price} € </p>`;
                        const confirmOrderBtn = document.getElementById("confirm-orderBtn");
                        if(confirmOrderBtn) {
                            item.insertAdjacentHTML("beforeend", `
                                <p>(${product.stock} en stock)</p>
                                <input type="checkbox" id="product-${product.id}" value="${product.id}">
                                <label for="product-${product.id}">Sélectionner</label>
                            `)
                        }
                        const confirmChangeBtn = document.getElementById("confirm-changeBtn");
                        if(confirmChangeBtn) {
                            item.insertAdjacentHTML("beforeend", `
                                <p>(${product.stock} en stock)</p>
                                <button id="modifProduct-${product.id}">Modifier</button>
                                <button id="suppProduct-${product.id}" class="supp">Supprimer</button>
                            `)
                        }
                        products.appendChild(item);

                        if(confirmChangeBtn) {
                            document.getElementById(`modifProduct-${product.id}`).addEventListener("click", () => updateProduct(product));
                            document.getElementById(`suppProduct-${product.id}`).addEventListener("click", () => deleteProduct(product.id, product.name));
                        }
                    });
                }

                const resMenus = await fetch(`${url}/menus`);
                if(resMenus.ok) {
                    const menusList = await resMenus.json();
                    const activeMenus = confirmChangeBtn
                        ? menusList.filter(m => m.is_available && !m.is_deleted)
                        : menusList.filter(m => m.is_available && !m.is_deleted);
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
                        const confirmChangeBtn = document.getElementById("confirm-changeBtn");
                        if(confirmChangeBtn) {
                            item.insertAdjacentHTML("beforeend", `
                                <button id="modifMenu-${menu.id}">Modifier</button>
                                <button id="suppMenu-${menu.id}" class="supp">Supprimer</button>
                            `)
                        }
                        menus.appendChild(item);

                        if(confirmChangeBtn) {
                            document.getElementById(`modifMenu-${menu.id}`).addEventListener("click", () => updateMenu(menu));
                            document.getElementById(`suppMenu-${menu.id}`).addEventListener("click", () => deleteMenu(menu.id, menu.name));
                        }
                    });
                }
            }catch (error) {
                console.error(error);
                alert("Impossible de charger les produits et menus.");
            }
        }

        //fonctions admin

        async function addProduct() {
            const token = localStorage.getItem("token");
            const name = prompt("Nom du nouveau produit :");
            if(!name) return;
            const price = parseFloat(prompt("Prix en euros (utilisez un point à la place de la virgule) :"));
            if(isNaN(price) || price <= 0) {
                alert("Prix invalide.");
                return;
            }
            const stock = parseInt(prompt("Stock initial :"));
            if(isNaN(stock) || stock < 0) {
                alert("Stock invalide.");
                return;
            }

            const response = await fetch(`${url}/products`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
                },
                body: JSON.stringify({
                    name: name.trim(),
                    price_cents: Math.round(price * 100),
                    stock: stock
                })
            });

            if(!response.ok) {
                const data = await response.json();
                showApiError(data, "Erreur lors de l'ajout du produit.");
                return;
            }
            loadCatalog();
        }

        async function updateProduct(product) {
            const token = localStorage.getItem("token");
            const newName = prompt("Nouveau nom (laisser pour conserver) :", product.name);
            if (newName === null) return;
            const newPrice = parseFloat(prompt("Nouveau prix en euros (laisser pour conserver) :", (product.price_cents / 100).toFixed(2)));
            if(isNaN(newPrice) || newPrice <= 0) {
                alert("Prix invalide.");
                return;
            }
            const newStock = parseInt(prompt(`Changer le stock (stock actuel : ${product.stock}), ex: +5 ou -5: `, product.stock));
            if(isNaN(newStock)) {
                alert("Stock invalide.");
                return;
            }

            const dataModif = {};
            if(newName.trim().toLowerCase() !== product.name) dataModif.name = newName.trim();
            if(Math.round(newPrice * 100) !== product.price_cents) dataModif.price_cents = Math.round(newPrice * 100);
            if(newStock !== product.stock) dataModif.stock_change = newStock;
            if(Object.keys(dataModif).length === 0) return;

            const response = await fetch(`${url}/products/${product.id}`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
                },
                body: JSON.stringify(dataModif)
            });

            if(!response.ok) {
                const data = await response.json();
                showApiError(data, "Erreur lors de la modification du produit.");
                return;
            }
            loadCatalog();
        }

        async function deleteProduct(productId, productName) {
            if(!confirm(`Supprimer le produit "${productName}" ?`)) return;
            const token = localStorage.getItem("token");

            const response = await fetch(`${url}/products/${productId}`, {
                method: "DELETE",
                headers: {
                    "Authorization": `Bearer ${token}`
                }
            });

            if(!response.ok) {
                const data = await response.json();
                showApiError(data, "Erreur lors de la suppression du produit.");
                return;
            }
            loadCatalog();
        }

        async function addMenu() {
            const token = localStorage.getItem("token");
            const name = prompt("Nom du nouveau menu :");
            if(!name) return;
            const price = parseFloat(prompt("Prix en euros (utilisez un point à la place de la virgule) :"));
            if(isNaN(price) || price <= 0) {
                alert("Prix invalide.");
                return;
            }
            const items = prompt("Produits inclus (format id:quantité séparés par des virgules, ex: 1:1, 2:1) :");
            if(!items) return;
            const menuProducts = items.split(",").map(item => {
                const [idStr, qtyStr] = item.split(":");
                return {
                    product_id: parseInt(idStr.trim()),
                    quantity: parseInt((qtyStr || "1").trim())
                };
            }).filter(prod => !isNaN(prod.product_id) && prod.quantity > 0);
            if(menuProducts.length === 0) {
                alert("Format des produits invalide.");
                return;
            }

            const response = await fetch(`${url}/menus`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
                },
                body: JSON.stringify({
                    name: name.trim(),
                    price_cents: Math.round(price * 100),
                    products: menuProducts
                })
            });

            if(!response.ok) {
                const data = await response.json();
                showApiError(data, "Erreur lors de l'ajout du menu.");
                return;
            }
            loadCatalog();
        }

        async function updateMenu(menu) {
            const token = localStorage.getItem("token");
            const newName = prompt("Nouveau nom (laisser pour conserver) :", menu.name);
            if (newName === null) return;
            const newPrice = parseFloat(prompt("Nouveau prix en euros (laisser pour conserver) :", (menu.price_cents / 100).toFixed(2)));
            if(isNaN(newPrice) || newPrice <= 0) {
                alert("Prix invalide.");
                return;
            }

            const dataModif = {};
            if(newName.trim().toLowerCase() !== menu.name) dataModif.name = newName.trim();
            if(Math.round(newPrice * 100) !== menu.price_cents) dataModif.price_cents = Math.round(newPrice * 100);
            if(Object.keys(dataModif).length === 0) return;

            const response = await fetch(`${url}/menus/${menu.id}`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
                },
                body: JSON.stringify(dataModif)
            });

            if(!response.ok) {
                const data = await response.json();
                showApiError(data, "Erreur lors de la modification du menu.");
                return;
            }
            loadCatalog();
        }

        async function deleteMenu(menuId, menuName) {
            if(!confirm(`Supprimer le menu "${menuName}" ?`)) return;
            const token = localStorage.getItem("token");

            const response = await fetch(`${url}/menus/${menuId}`, {
                method: "DELETE",
                headers: {
                    "Authorization": `Bearer ${token}`
                }
            });

            if(!response.ok) {
                const data = await response.json();
                showApiError(data, "Erreur lors de la suppression du menu.");
                return;
            }
            loadCatalog();
        }

        const confirmChangeBtn = document.getElementById("confirm-changeBtn");
        if (confirmChangeBtn) {
            document.getElementById("add-product").addEventListener("click", addProduct);
            document.getElementById("add-menu").addEventListener("click", addMenu);
        }

        loadCatalog();
    }
});