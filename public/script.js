document.addEventListener("DOMContentLoaded", async () => {
    let currentUser = null;
    try {
        const sessionResponse = await fetch("/api/session");
        if (!sessionResponse.ok) {
            window.location.href = "/login.html";
            return;
        }
        currentUser = await sessionResponse.json();
        document.getElementById("username-display").textContent =
            currentUser.username;
        if (currentUser.role === "admin") {
            document.getElementById("admin-area").classList.remove("d-none");
        }
        await carregarDadosIniciais();
    } catch (error) {
        window.location.href = "/login.html";
        return;
    }

    const treinamentosContainer = document.getElementById(
        "treinamentos-container",
    );
    const form = document.getElementById("form-novo-treinamento");
    const formTitle = document.getElementById("form-title");
    const submitBtnText = document.getElementById("submit-btn-text");
    const botoesCategoriaContainer =
        document.getElementById("botoes-categoria");
    const tituloSecaoTreinamentos = document.getElementById(
        "titulo-secao-treinamentos",
    );
    const cancelEditBtn = document.getElementById("cancel-edit-btn");
    const deleteModal = new bootstrap.Modal(
        document.getElementById("deleteConfirmModal"),
    );
    const modalTreinamentoTitulo = document.getElementById(
        "modal-treinamento-titulo",
    );
    const confirmDeleteBtn = document.getElementById("confirm-delete-btn");
    let modoEdicao = false;
    let idEmEdicao = null;
    let todosOsTreinamentos = [];
    let idParaDeletar = null;

    const showAlert = (message, type = "success") => {
        const alertPlaceholder = document.getElementById("alert-placeholder");
        const wrapper = document.createElement("div");
        wrapper.innerHTML = `<div class="alert alert-${type} alert-dismissible fade show" role="alert">${message}<button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button></div>`;
        alertPlaceholder.append(wrapper);
        setTimeout(() => {
            wrapper.remove();
        }, 5000);
    };

    const exibirTreinamentos = (categoria = "todos") => {
        treinamentosContainer.innerHTML = "";
        const treinamentosFiltrados =
            categoria === "todos"
                ? todosOsTreinamentos
                : todosOsTreinamentos.filter((t) => t.categoria === categoria);
        tituloSecaoTreinamentos.textContent =
            categoria === "todos"
                ? "Todos os Treinamentos"
                : `Treinamentos: ${categoria}`;
        if (treinamentosFiltrados.length === 0) {
            treinamentosContainer.innerHTML = `<p class="text-muted col-12">Nenhum treinamento encontrado nesta categoria.</p>`;
            return;
        }
        treinamentosFiltrados.forEach((t) => {
            const adminButtons =
                currentUser.role === "admin"
                    ? `<button class="btn btn-sm btn-outline-primary edit-btn"><i class="fas fa-edit me-1"></i>Editar</button><button class="btn btn-sm btn-outline-danger delete-btn ms-2"><i class="fas fa-trash me-1"></i>Deletar</button>`
                    : "";
            const cardHtml = `<div class="col-lg-4 col-md-6 mb-4" data-id="${t.id}"><div class="card h-100 shadow-sm card-hover"><div class="ratio ratio-16x9"><iframe src="${t.linkVideo}" title="${t.titulo}" allowfullscreen></iframe></div><div class="card-body d-flex flex-column"><h5 class="card-title">${t.titulo}</h5><span class="badge bg-secondary align-self-start mb-2">${t.categoria}</span><p class="card-text text-muted small flex-grow-1">${t.descricao}</p><div class="mt-auto d-flex justify-content-between align-items-center"><div>${t.linkAnexo ? `<a href="${t.linkAnexo}" target="_blank" class="btn btn-sm btn-info text-white"><i class="fas fa-paperclip me-1"></i>Anexo</a>` : ""}</div><div class="admin-actions">${adminButtons}</div></div></div></div></div>`;
            treinamentosContainer.insertAdjacentHTML("beforeend", cardHtml);
        });
    };

    const carregarCategorias = async () => {
        const response = await fetch("/api/categorias");
        const categorias = await response.json();
        botoesCategoriaContainer.innerHTML =
            '<button class="btn btn-primary active" data-categoria="todos">Todos</button>';
        categorias.forEach((cat) => {
            botoesCategoriaContainer.insertAdjacentHTML(
                "beforeend",
                `<button class="btn btn-outline-primary ms-2" data-categoria="${cat}">${cat}</button>`,
            );
        });
    };

    const carregarDadosIniciais = async () => {
        const response = await fetch("/api/treinamentos");
        const data = await response.json();
        todosOsTreinamentos = data.treinamentos;
        await carregarCategorias();
        exibirTreinamentos();
    };

    const resetarFormulario = () => {
        form.reset();
        modoEdicao = false;
        idEmEdicao = null;
        formTitle.textContent = "Adicionar Novo Treinamento";
        submitBtnText.textContent = "Adicionar Treinamento";
        form.querySelector('button[type="submit"]').classList.replace(
            "btn-warning",
            "btn-success",
        );
        form.querySelector("i").className = "fas fa-plus-circle me-2";
        cancelEditBtn.classList.add("d-none");
    };

    document
        .getElementById("logout-btn")
        .addEventListener("click", async () => {
            await fetch("/api/logout");
            window.location.href = "/login.html";
        });

    botoesCategoriaContainer.addEventListener("click", (e) => {
        if (e.target.tagName === "BUTTON") {
            botoesCategoriaContainer
                .querySelector(".active")
                .classList.replace("btn-primary", "btn-outline-primary");
            botoesCategoriaContainer
                .querySelector(".active")
                .classList.remove("active");
            e.target.classList.add("active");
            e.target.classList.replace("btn-outline-primary", "btn-primary");
            exibirTreinamentos(e.target.dataset.categoria);
        }
    });

    treinamentosContainer.addEventListener("click", (e) => {
        if (currentUser.role !== "admin") return;
        const id = e.target.closest(".col-lg-4")?.dataset.id;
        if (!id) return;

        if (e.target.closest(".delete-btn")) {
            idParaDeletar = id;
            const treinamento = todosOsTreinamentos.find((t) => t.id == id);
            modalTreinamentoTitulo.textContent = treinamento.titulo;
            deleteModal.show();
        }

        if (e.target.closest(".edit-btn")) {
            const treinamentoParaEditar = todosOsTreinamentos.find(
                (t) => t.id == id,
            );
            form["titulo"].value = treinamentoParaEditar.titulo;
            form["categoria"].value = treinamentoParaEditar.categoria;
            form["descricao"].value = treinamentoParaEditar.descricao;
            form["linkVideo"].value = treinamentoParaEditar.linkVideo;
            form["linkAnexo"].value = treinamentoParaEditar.linkAnexo;
            modoEdicao = true;
            idEmEdicao = id;
            formTitle.textContent = "Editando Treinamento";
            submitBtnText.textContent = "Salvar Alterações";
            form.querySelector('button[type="submit"]').classList.replace(
                "btn-success",
                "btn-warning",
            );
            form.querySelector("i").className = "fas fa-save me-2";
            cancelEditBtn.classList.remove("d-none");
            adminArea.scrollIntoView({ behavior: "smooth" });
        }
    });

    confirmDeleteBtn.addEventListener("click", async () => {
        await fetch(`/api/treinamentos/${idParaDeletar}`, { method: "DELETE" });
        deleteModal.hide();
        showAlert("Treinamento excluído com sucesso!", "warning");
        await carregarDadosIniciais();
    });

    cancelEditBtn.addEventListener("click", resetarFormulario);

    form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const dadosDoForm = {
            titulo: form["titulo"].value,
            categoria: form["categoria"].value,
            descricao: form["descricao"].value,
            linkVideo: form["linkVideo"].value,
            linkAnexo: form["linkAnexo"].value,
        };
        const url = modoEdicao
            ? `/api/treinamentos/${idEmEdicao}`
            : "/api/treinamentos";
        const method = modoEdicao ? "PUT" : "POST";
        await fetch(url, {
            method,
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(dadosDoForm),
        });
        showAlert(
            `Treinamento ${modoEdicao ? "atualizado" : "adicionado"} com sucesso!`,
        );
        resetarFormulario();
        await carregarDadosIniciais();
    });
});
