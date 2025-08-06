document
    .getElementById("login-form")
    .addEventListener("submit", async (event) => {
        event.preventDefault();

        const username = document.getElementById("username").value;
        const password = document.getElementById("password").value;
        const errorMessageDiv = document.getElementById("error-message");
        const submitButton = event.target.querySelector("button");

        submitButton.disabled = true;
        submitButton.innerHTML =
            '<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> Entrando...';
        errorMessageDiv.classList.add("d-none");

        try {
            const response = await fetch("/api/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ username, password }),
            });

            if (response.ok) {
                window.location.href = "/index.html";
            } else {
                let errorMsg = "Usuário ou senha inválidos.";
                try {
                    const data = await response.json();
                    errorMsg = data.message || `Erro ${response.status}`;
                } catch (e) {}
                errorMessageDiv.textContent = errorMsg;
                errorMessageDiv.classList.remove("d-none");
            }
        } catch (error) {
            errorMessageDiv.textContent =
                "Não foi possível conectar ao servidor.";
            errorMessageDiv.classList.remove("d-none");
        } finally {
            submitButton.disabled = false;
            submitButton.innerHTML = "Entrar";
        }
    });
